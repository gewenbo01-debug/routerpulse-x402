/**
 * Machine-readable discovery documents for RouterPulse x402.
 */

import { PAY_TO_ADDRESS, PRICING, ROUTER_GUIDES, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";

export function buildX402Discovery(baseUrl) {
  return {
    version: 2,
    service: SERVICE_ID,
    name: SERVICE_NAME,
    network: "eip155:8453",
    payTo: PAY_TO_ADDRESS,
    resources: [`${baseUrl}/api/route-policy`],
    endpoints: [
      {
        path: "/api/route-policy",
        method: "GET",
        priceUsd: "0.005",
        amountAtomic: PRICING.routePolicyAtomic,
        description:
          "Deterministic LLM price-hike shock simulation, 3-tier failover policy compiler (LiteLLM/OpenRouter/Node), config audit & SHA-256 receipt.",
      },
    ],
    freeEndpoints: [
      "/api/health",
      "/api/models",
      "/api/sample",
      "/api/sample-kit",
      "/api/simulate",
      "/api/kit-manifest",
      "/mcp",
    ],
  };
}

export function buildOpenApiSpec(baseUrl) {
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "LLM Price-Hike Auto-Router & OpenAI-Compatible Failover Guard (DeepSeek 10x Shock Calculator, LiteLLM/OpenRouter Config Compiler, Self-Hosted Proxy Kit).",
      "x-guidance":
        "Use FREE GET /api/models, GET /api/sample, or POST /api/simulate for instant LLM cost modeling and failover artifacts. Use PAID GET/POST /api/route-policy ($0.005 Base USDC via x402) for machine-verifiable policy compilation with SHA-256 audit receipts.",
      contact: {
        name: "GeWenbo (gewenbo.eth)",
        url: "https://psyverse.fun/payment",
      },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { operationId: "healthCheck", summary: "Service health", security: [], responses: { 200: { description: "OK" } } },
      },
      "/api/models": {
        get: { operationId: "listModelRates", summary: "List reference per-1M token model rates", security: [], responses: { 200: { description: "Model pricing catalog" } } },
      },
      "/api/sample": {
        get: {
          operationId: "sampleRoutingPolicy",
          summary: "Free deterministic DeepSeek 10x price-hike failover policy simulation",
          security: [],
          responses: { 200: { description: "Sample routing policy & compiled configs" } },
        },
      },
      "/api/simulate": {
        get: {
          operationId: "simulateRoutingGet",
          summary: "Free deterministic routing cost simulation & failover config compiler",
          security: [],
          parameters: [{ name: "preset", in: "query", required: false, schema: { type: "string" } }],
          responses: { 200: { description: "Routing simulation result" } },
        },
        post: {
          operationId: "simulateRoutingPost",
          summary: "Free deterministic simulation & YAML/JSON router config security audit",
          security: [],
          responses: { 200: { description: "Routing simulation & config audit result" } },
        },
      },
      "/api/route-policy": {
        get: {
          operationId: "compileRoutePolicyPaid",
          summary: "Compile deterministic 3-tier LLM failover policy, budget cap & config audit with SHA-256 receipt ($0.005 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.005", currency: "USD" },
          },
          parameters: [
            { name: "preset", in: "query", required: false, schema: { type: "string" } },
            { name: "currentModel", in: "query", required: false, schema: { type: "string" } },
            { name: "monthlyCalls", in: "query", required: false, schema: { type: "integer" } },
            { name: "qualityTier", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            200: { description: "Compiled LiteLLM/OpenRouter/Node failover artifacts & SHA-256 receipt" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/verify-tx": {
        post: {
          operationId: "verifyProKitOrder",
          summary: "Verify 5-chain USDC/USDT txHash ($29+) and issue Self-Hosted Failover Proxy Kit ZIP download token",
          security: [],
          responses: { 200: { description: "Kit token issued" } },
        },
      },
    },
  };
}

export function buildMcpDiscovery(baseUrl) {
  return {
    mcpVersion: "2024-11-05",
    name: SERVICE_NAME,
    serverId: SERVICE_ID,
    version: SERVICE_VERSION,
    transport: "streamable-http",
    endpoint: `${baseUrl}/mcp`,
    openapi: `${baseUrl}/openapi.json`,
    x402: `${baseUrl}/.well-known/x402.json`,
    tools: [
      "list_llm_model_rates",
      "simulate_llm_price_hike_routing",
      "audit_llm_router_config",
      "compile_llm_route_policy_paid",
    ],
  };
}

export function buildLlmsTxt(baseUrl) {
  return `# ${SERVICE_NAME}
> LLM Price-Hike Auto-Router & OpenAI-Compatible Failover Guard (DeepSeek 10x Shock Calculator, LiteLLM/OpenRouter Config Compiler, Self-Hosted Proxy Kit, Remote MCP & x402).

## Live URLs
- Studio UI: ${baseUrl}/
- Remote MCP (Streamable HTTP): ${baseUrl}/mcp
- x402 Discovery: ${baseUrl}/.well-known/x402.json
- OpenAPI 3.1: ${baseUrl}/openapi.json
- Model Rate Card: ${baseUrl}/api/models
- Free Sample Simulation: ${baseUrl}/api/sample?preset=deepseek-10x-hike-app
- Paid x402 Route Policy ($0.005 Base USDC): ${baseUrl}/api/route-policy?preset=deepseek-10x-hike-app
- $29 Self-Hosted Failover Proxy Kit Manifest: ${baseUrl}/api/kit-manifest
- CLI / stdio MCP: npx -y github:gewenbo01-debug/routerpulse-x402 --stdio
- Payment Portal: https://psyverse.fun/payment

## Guides
${ROUTER_GUIDES.map((g) => `- ${g.title}: ${baseUrl}/guides/${g.slug}`).join("\n")}
`;
}

export function buildSitemapXml(baseUrl) {
  const urls = [
    `${baseUrl}/`,
    `${baseUrl}/report?preset=deepseek-10x-hike-app`,
    ...ROUTER_GUIDES.map((g) => `${baseUrl}/guides/${g.slug}`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}
</urlset>`;
}

export function buildRobotsTxt(baseUrl) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`;
}
