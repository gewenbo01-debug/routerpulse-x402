/**
 * Streamable HTTP & stdio MCP Server for RouterPulse x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  MODEL_CATALOG,
  PRESET_WORKLOADS,
  auditConfigText,
  compileRoutingPolicy,
} from "./routerEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "list_llm_model_rates",
    description:
      "Return the deterministic per-1M token input, cached-input, and output price matrix across 12 DeepSeek, OpenAI, Anthropic, Google, Qwen, GLM, and xAI models.",
    annotations: {
      title: "List LLM Model Rate Matrix",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        tier: {
          type: "string",
          enum: ["all", "fast", "balanced", "frontier", "shock", "baseline"],
          description: "Optional filter by routing tier",
        },
      },
    },
  },
  {
    name: "simulate_llm_price_hike_routing",
    description:
      "Simulate monthly bill impact of a 10x price hike and compile a 3-tier failover policy (LiteLLM YAML, OpenRouter fallback JSON, and zero-dep Node proxy snippet).",
    annotations: {
      title: "Simulate LLM Price-Hike & Failover Routing",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        preset: {
          type: "string",
          enum: Object.keys(PRESET_WORKLOADS),
          description: "Built-in workload preset",
        },
        currentModel: { type: "string", maxLength: 60, description: "Current model ID in catalog" },
        monthlyCalls: { type: "integer", minimum: 1, maximum: 1000000000 },
        avgInputTokens: { type: "integer", minimum: 1, maximum: 1000000 },
        avgOutputTokens: { type: "integer", minimum: 1, maximum: 200000 },
        cacheHitPct: { type: "number", minimum: 0, maximum: 95 },
        qualityTier: { type: "string", enum: ["cost-first", "balanced", "reasoning"] },
      },
    },
  },
  {
    name: "audit_llm_router_config",
    description:
      "Audit raw LiteLLM YAML, OpenRouter JSON, or Node/Python LLM proxy code for hardcoded API keys, missing timeouts, single-provider lock-in, and missing budget caps.",
    annotations: {
      title: "Audit LLM Router Config Security & Resilience",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        configText: { type: "string", maxLength: 30000, description: "Raw YAML/JSON/JS router config" },
      },
      required: ["configText"],
    },
  },
  {
    name: "compile_llm_route_policy_paid",
    description:
      "Compile a full deterministic 3-tier LLM failover policy, config audit, budget caps, and SHA-256 receipt ($0.005 Base USDC via x402).",
    annotations: {
      title: "Paid Full LLM Route Policy Compiler (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        preset: { type: "string", maxLength: 60 },
        currentModel: { type: "string", maxLength: 60 },
        monthlyCalls: { type: "integer", minimum: 1, maximum: 1000000000 },
        qualityTier: { type: "string", enum: ["cost-first", "balanced", "reasoning"] },
        configText: { type: "string", maxLength: 30000 },
      },
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message, data = undefined) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: "2.0", id: id ?? null, error };
}

export async function handleMcpRequest({ body, headers = {}, baseUrl }) {
  if (!body || typeof body !== "object") {
    return { status: 400, body: jsonRpcError(null, -32600, "Invalid JSON-RPC request") };
  }

  const { id, method, params = {} } = body;

  if (method === "initialize") {
    return {
      status: 200,
      body: jsonRpcResult(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      }),
    };
  }

  if (method === "notifications/initialized" || method === "ping") {
    return { status: 200, body: jsonRpcResult(id, {}) };
  }

  if (method === "tools/list") {
    return { status: 200, body: jsonRpcResult(id, { tools: TOOL_LIST }) };
  }

  if (method === "tools/call") {
    const toolName = params.name;
    const args = params.arguments || {};

    if (toolName === "list_llm_model_rates") {
      const tier = args.tier || "all";
      const models = Object.values(MODEL_CATALOG).filter((m) => tier === "all" || m.tier === tier);
      const out = { ok: true, tier, count: models.length, models };
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
          structuredContent: out,
        }),
      };
    }

    if (toolName === "simulate_llm_price_hike_routing") {
      try {
        const result = compileRoutingPolicy(args);
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            structuredContent: result,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: err.message }],
          }),
        };
      }
    }

    if (toolName === "audit_llm_router_config") {
      try {
        const audit = auditConfigText(args.configText || "");
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(audit, null, 2) }],
            structuredContent: audit,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: err.message }],
          }),
        };
      }
    }

    if (toolName === "compile_llm_route_policy_paid") {
      const resourceUrl = `${baseUrl}/api/route-policy`;
      const description =
        "Compile deterministic 3-tier LLM failover policy, config audit & SHA-256 receipt ($0.005 Base USDC)";
      let paymentPayload = null;
      try {
        paymentPayload = extractPaymentHeader(headers, params._meta);
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: `Malformed payment payload: ${err.message}` }],
          }),
        };
      }

      if (!paymentPayload) {
        const x402Body = buildPaymentRequiredBody({
          amountAtomic: PRICING.routePolicyAtomic,
          resourceUrl,
          description,
        });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: JSON.stringify(x402Body, null, 2) }],
            structuredContent: x402Body,
          }),
        };
      }

      const settled = await verifyAndSettleX402({
        paymentPayload,
        amountAtomic: PRICING.routePolicyAtomic,
        resourceUrl,
        description,
        preVerifyFn: () => compileRoutingPolicy(args),
      });

      if (!settled.ok) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: settled.reason }],
          }),
        };
      }

      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify(settled.preResult, null, 2) }],
          structuredContent: settled.preResult,
        }),
      };
    }

    return { status: 404, body: jsonRpcError(id, -32601, `Unknown tool: ${toolName}`) };
  }

  return { status: 404, body: jsonRpcError(id, -32601, `Unsupported MCP method: ${method}`) };
}
