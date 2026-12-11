/**
 * Deterministic LLM Price-Hike Shock Simulator, 3-Tier Failover Compiler & Config Auditor.
 */

import crypto from "node:crypto";

export const MODEL_CATALOG = {
  "deepseek-chat-pre-hike": {
    id: "deepseek-chat-pre-hike",
    provider: "deepseek",
    label: "DeepSeek V3 (Pre-Hike Baseline)",
    inputPer1M: 0.27,
    cachedInputPer1M: 0.07,
    outputPer1M: 1.1,
    tier: "baseline",
    contextWindow: 64000,
    notes: "Pre-shock baseline before up to 1000% upstream price adjustment.",
  },
  "deepseek-chat-hike-10x": {
    id: "deepseek-chat-hike-10x",
    provider: "deepseek",
    label: "DeepSeek V3 (10x Shock Scenario)",
    inputPer1M: 2.7,
    cachedInputPer1M: 0.7,
    outputPer1M: 11.0,
    tier: "shock",
    contextWindow: 64000,
    notes: "Models 1000% price shock exposure if traffic stays pinned to one endpoint.",
  },
  "deepseek-reasoner-hike": {
    id: "deepseek-reasoner-hike",
    provider: "deepseek",
    label: "DeepSeek R1 (Hike Scenario)",
    inputPer1M: 5.5,
    cachedInputPer1M: 1.35,
    outputPer1M: 21.9,
    tier: "shock",
    contextWindow: 64000,
    notes: "Reasoning workloads pinned without escalation gating.",
  },
  "gpt-4.1-nano": {
    id: "gpt-4.1-nano",
    provider: "openai",
    label: "GPT-4.1 Nano (Fast Tier)",
    inputPer1M: 0.1,
    cachedInputPer1M: 0.025,
    outputPer1M: 0.4,
    tier: "fast",
    contextWindow: 1000000,
    notes: "Lowest-cost classification, routing, JSON extraction & guardrails.",
  },
  "glm-4.5-air": {
    id: "glm-4.5-air",
    provider: "zhipu",
    label: "GLM-4.5 Air (Fast Alt)",
    inputPer1M: 0.14,
    cachedInputPer1M: 0.035,
    outputPer1M: 0.56,
    tier: "fast",
    contextWindow: 128000,
    notes: "Bilingual low-cost fast fallback model.",
  },
  "llama-4-maverick": {
    id: "llama-4-maverick",
    provider: "openrouter",
    label: "Llama 4 Maverick (Open-Weight Fast)",
    inputPer1M: 0.18,
    cachedInputPer1M: 0.09,
    outputPer1M: 0.6,
    tier: "fast",
    contextWindow: 1000000,
    notes: "Multi-provider open-weight fallback avoiding single-vendor lock-in.",
  },
  "qwen3-235b-a22b": {
    id: "qwen3-235b-a22b",
    provider: "alibaba",
    label: "Qwen3 235B A22B (Balanced MoE)",
    inputPer1M: 0.2,
    cachedInputPer1M: 0.05,
    outputPer1M: 0.6,
    tier: "balanced",
    contextWindow: 128000,
    notes: "High code/reasoning quality per dollar as direct DeepSeek replacement.",
  },
  "gemini-2.5-flash": {
    id: "gemini-2.5-flash",
    provider: "google",
    label: "Gemini 2.5 Flash (Balanced + Cache)",
    inputPer1M: 0.3,
    cachedInputPer1M: 0.075,
    outputPer1M: 2.5,
    tier: "balanced",
    contextWindow: 1000000,
    notes: "1M context with 75% prefix cache discount and fast TTFB.",
  },
  "gpt-4.1-mini": {
    id: "gpt-4.1-mini",
    provider: "openai",
    label: "GPT-4.1 Mini (Balanced Fallback)",
    inputPer1M: 0.4,
    cachedInputPer1M: 0.1,
    outputPer1M: 1.6,
    tier: "balanced",
    contextWindow: 1000000,
    notes: "Reliable structured-output and tool-calling fallback.",
  },
  "grok-3-mini": {
    id: "grok-3-mini",
    provider: "xai",
    label: "Grok 3 Mini (Fast Reasoning)",
    inputPer1M: 0.3,
    cachedInputPer1M: 0.15,
    outputPer1M: 0.5,
    tier: "balanced",
    contextWindow: 131072,
    notes: "Low output-token cost for concise reasoning.",
  },
  "gpt-4.1": {
    id: "gpt-4.1",
    provider: "openai",
    label: "GPT-4.1 (Frontier Escalation)",
    inputPer1M: 2.0,
    cachedInputPer1M: 0.5,
    outputPer1M: 8.0,
    tier: "frontier",
    contextWindow: 1000000,
    notes: "Escalation tier for hard coding/tool calls only.",
  },
  "claude-sonnet-4": {
    id: "claude-sonnet-4",
    provider: "anthropic",
    label: "Claude Sonnet 4 (Frontier Escalation)",
    inputPer1M: 3.0,
    cachedInputPer1M: 0.3,
    outputPer1M: 15.0,
    tier: "frontier",
    contextWindow: 200000,
    notes: "Complex multi-file code patches & high-stakes synthesis (90% cache discount).",
  },
};

export const PRESET_WORKLOADS = {
  "deepseek-10x-hike-app": {
    appName: "IndieSaaS DeepSeek App",
    currentModel: "deepseek-chat-hike-10x",
    baselineModel: "deepseek-chat-pre-hike",
    monthlyCalls: 2_000_000,
    avgInputTokens: 1800,
    avgOutputTokens: 450,
    cacheHitPct: 40,
    qualityTier: "balanced",
    dailyBudgetCapUsd: 35,
  },
  "coding-agent-swarm": {
    appName: "Coding Agent IDE Loop",
    currentModel: "claude-sonnet-4",
    baselineModel: "deepseek-chat-pre-hike",
    monthlyCalls: 450_000,
    avgInputTokens: 6000,
    avgOutputTokens: 1100,
    cacheHitPct: 65,
    qualityTier: "reasoning",
    dailyBudgetCapUsd: 60,
  },
  "high-volume-rag-support": {
    appName: "Customer Support RAG Bot",
    currentModel: "deepseek-chat-hike-10x",
    baselineModel: "deepseek-chat-pre-hike",
    monthlyCalls: 3_500_000,
    avgInputTokens: 2400,
    avgOutputTokens: 300,
    cacheHitPct: 55,
    qualityTier: "cost-first",
    dailyBudgetCapUsd: 25,
  },
  "batch-extraction-pipeline": {
    appName: "Nightly ETL JSON Classifier",
    currentModel: "deepseek-reasoner-hike",
    baselineModel: "deepseek-chat-pre-hike",
    monthlyCalls: 1_200_000,
    avgInputTokens: 1200,
    avgOutputTokens: 200,
    cacheHitPct: 25,
    qualityTier: "cost-first",
    dailyBudgetCapUsd: 15,
  },
};

const TIER_SPLIT_BY_QUALITY = {
  "cost-first": { fast: 0.75, balanced: 0.2, frontier: 0.05 },
  balanced: { fast: 0.6, balanced: 0.3, frontier: 0.1 },
  reasoning: { fast: 0.35, balanced: 0.45, frontier: 0.2 },
};

const TIER_MODELS_BY_QUALITY = {
  "cost-first": {
    fast: "gpt-4.1-nano",
    balanced: "qwen3-235b-a22b",
    frontier: "gpt-4.1-mini",
  },
  balanced: {
    fast: "gpt-4.1-nano",
    balanced: "qwen3-235b-a22b",
    frontier: "gpt-4.1",
  },
  reasoning: {
    fast: "qwen3-235b-a22b",
    balanced: "gemini-2.5-flash",
    frontier: "claude-sonnet-4",
  },
};

function roundUsd(n) {
  return Math.round(n * 100) / 100;
}

export function computeMonthlyModelCost({
  modelId,
  monthlyCalls,
  avgInputTokens,
  avgOutputTokens,
  cacheHitPct = 0,
}) {
  const model = MODEL_CATALOG[modelId];
  if (!model) {
    throw new Error(`Unsupported modelId: ${modelId}`);
  }
  const calls = Number(monthlyCalls);
  const inTok = Number(avgInputTokens);
  const outTok = Number(avgOutputTokens);
  const cacheFrac = Math.min(0.95, Math.max(0, Number(cacheHitPct) / 100));

  const totalInputM = (calls * inTok) / 1_000_000;
  const cachedM = totalInputM * cacheFrac;
  const uncachedM = totalInputM - cachedM;
  const totalOutputM = (calls * outTok) / 1_000_000;

  const cost =
    uncachedM * model.inputPer1M +
    cachedM * model.cachedInputPer1M +
    totalOutputM * model.outputPer1M;

  return {
    modelId: model.id,
    label: model.label,
    monthlyUsd: roundUsd(cost),
    dailyUsd: roundUsd(cost / 30),
    costPer1kCallsUsd: calls > 0 ? Math.round((cost / (calls / 1000)) * 10000) / 10000 : 0,
  };
}

export function auditConfigText(configText = "") {
  const raw = String(configText || "");
  if (!raw.trim()) {
    return {
      provided: false,
      score: 100,
      grade: "A",
      findings: [],
    };
  }

  const findings = [];
  let score = 100;

  if (/(sk-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|xai-[A-Za-z0-9_-]{16,})/.test(raw)) {
    score -= 35;
    findings.push({
      severity: "CRITICAL",
      code: "HARDCODED_API_KEY",
      message: "Hardcoded LLM API key literal detected; replace with os.environ / process.env secret reference.",
    });
  }

  if (!/(fallback|fallbacks|models\s*:|backup|secondary)/i.test(raw)) {
    score -= 20;
    findings.push({
      severity: "HIGH",
      code: "NO_FAILOVER_CHAIN",
      message: "Single-provider lock-in detected with no fallback model chain for 429/price-shock failover.",
    });
  }

  if (!/(timeout|request_timeout|AbortSignal)/i.test(raw)) {
    score -= 15;
    findings.push({
      severity: "HIGH",
      code: "MISSING_TIMEOUT",
      message: "No request timeout configured; slow upstream endpoints can exhaust worker concurrency.",
    });
  }

  if (!/(max_budget|budget|dailyCap|maxDailyUsd|spend_limit)/i.test(raw)) {
    score -= 15;
    findings.push({
      severity: "HIGH",
      code: "NO_BUDGET_CAP",
      message: "No daily/monthly hard USD budget cap detected; runaway loops can burn uncapped API credit.",
    });
  }

  if (!/(cooldown|allowed_fails|circuit|retry|num_retries)/i.test(raw)) {
    score -= 10;
    findings.push({
      severity: "MEDIUM",
      code: "NO_CIRCUIT_BREAKER",
      message: "Missing cooldown_time / circuit breaker rule for flaky 429/503 providers.",
    });
  }

  if (!/(cache|prompt_cache|cache_control|ttl)/i.test(raw)) {
    score -= 5;
    findings.push({
      severity: "LOW",
      code: "NO_PREFIX_CACHE",
      message: "No prompt or response cache configured; repeating system prompts pay full input rates.",
    });
  }

  const clamped = Math.max(0, score);
  const grade = clamped >= 90 ? "A" : clamped >= 75 ? "B" : clamped >= 60 ? "C" : clamped >= 40 ? "D" : "F";
  return {
    provided: true,
    score: clamped,
    grade,
    findings,
  };
}

function buildLiteLlmYaml({ appName, models, dailyBudgetCapUsd }) {
  return `# Generated by RouterPulse x402 for ${appName}
model_list:
  - model_name: router-fast
    litellm_params:
      model: openai/${models.fast}
      api_key: os.environ/OPENAI_API_KEY
      timeout: 8
  - model_name: router-fast
    litellm_params:
      model: openrouter/qwen/qwen3-235b-a22b
      api_key: os.environ/OPENROUTER_API_KEY
      timeout: 10
  - model_name: router-balanced
    litellm_params:
      model: openrouter/qwen/qwen3-235b-a22b
      api_key: os.environ/OPENROUTER_API_KEY
      timeout: 12
  - model_name: router-balanced
    litellm_params:
      model: gemini/${models.balanced === "gemini-2.5-flash" ? "gemini-2.5-flash" : "gemini-2.5-flash"}
      api_key: os.environ/GEMINI_API_KEY
      timeout: 12
  - model_name: router-frontier
    litellm_params:
      model: ${models.frontier.startsWith("claude") ? `anthropic/${models.frontier}` : `openai/${models.frontier}`}
      api_key: os.environ/${models.frontier.startsWith("claude") ? "ANTHROPIC_API_KEY" : "OPENAI_API_KEY"}
      timeout: 20

router_settings:
  routing_strategy: cost-based-routing
  num_retries: 2
  allowed_fails: 2
  cooldown_time: 45
  fallbacks:
    - router-fast: ["router-balanced"]
    - router-balanced: ["router-frontier", "router-fast"]

general_settings:
  max_budget: ${Number(dailyBudgetCapUsd) * 30}
  budget_duration: 30d
`;
}

function buildOpenRouterFallbackJson({ models }) {
  return JSON.stringify(
    {
      model: `openai/${models.fast}`,
      models: [
        `openai/${models.fast}`,
        "qwen/qwen3-235b-a22b",
        "google/gemini-2.5-flash",
        `openai/${models.frontier === "claude-sonnet-4" ? "gpt-4.1" : models.frontier}`,
      ],
      provider: {
        sort: "price",
        allow_fallbacks: true,
        require_parameters: true,
      },
      route: "fallback",
      max_tokens: 1024,
    },
    null,
    2
  );
}

function buildNodeFailoverSnippet({ models, dailyBudgetCapUsd }) {
  return `// Drop-in zero-dep OpenAI-compatible failover wrapper (Node 20+)
const TIERS = [
  { url: "https://api.openai.com/v1/chat/completions", keyEnv: "OPENAI_API_KEY", model: "${models.fast}" },
  { url: "https://openrouter.ai/api/v1/chat/completions", keyEnv: "OPENROUTER_API_KEY", model: "qwen/qwen3-235b-a22b" },
  { url: "https://api.openai.com/v1/chat/completions", keyEnv: "OPENAI_API_KEY", model: "${models.frontier}" },
];
const cooldownUntil = new Map();
let dailySpendUsd = 0;

export async function routeChatCompletion(payload, { maxDailyUsd = ${Number(dailyBudgetCapUsd)}, timeoutMs = 8000 } = {}) {
  if (dailySpendUsd >= maxDailyUsd) throw new Error(\`Daily cap $\${maxDailyUsd} reached\`);
  const now = Date.now();
  for (const tier of TIERS) {
    if ((cooldownUntil.get(tier.model) || 0) > now) continue;
    try {
      const res = await fetch(tier.url, {
        method: "POST",
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "Content-Type": "application/json",
          Authorization: \`Bearer \${process.env[tier.keyEnv]}\`,
        },
        body: JSON.stringify({ ...payload, model: tier.model }),
      });
      if (res.ok) return { providerModel: tier.model, data: await res.json() };
      if (res.status === 429 || res.status >= 500) cooldownUntil.set(tier.model, now + 45_000);
    } catch {
      cooldownUntil.set(tier.model, now + 45_000);
    }
  }
  throw new Error("All upstream LLM tiers tripped circuit breaker");
}`;
}

export function compileRoutingPolicy(input = {}) {
  const presetKey = input.preset && PRESET_WORKLOADS[input.preset] ? input.preset : null;
  if (input.preset && !presetKey) {
    throw new Error(
      `Unknown preset "${input.preset}". Valid presets: ${Object.keys(PRESET_WORKLOADS).join(", ")}`
    );
  }
  const base = PRESET_WORKLOADS[presetKey || "deepseek-10x-hike-app"];

  const appName = String(input.appName || base.appName).slice(0, 80);
  const currentModel = String(input.currentModel || base.currentModel);
  if (!MODEL_CATALOG[currentModel]) {
    throw new Error(
      `Unknown currentModel "${currentModel}". Valid models: ${Object.keys(MODEL_CATALOG).join(", ")}`
    );
  }

  const qualityTier = String(input.qualityTier || base.qualityTier);
  if (!TIER_SPLIT_BY_QUALITY[qualityTier]) {
    throw new Error(
      `Unknown qualityTier "${qualityTier}". Valid tiers: ${Object.keys(TIER_SPLIT_BY_QUALITY).join(", ")}`
    );
  }

  const monthlyCalls = Number(input.monthlyCalls ?? base.monthlyCalls);
  const avgInputTokens = Number(input.avgInputTokens ?? base.avgInputTokens);
  const avgOutputTokens = Number(input.avgOutputTokens ?? base.avgOutputTokens);
  const cacheHitPct = Number(input.cacheHitPct ?? base.cacheHitPct);
  const dailyBudgetCapUsd = Number(input.dailyBudgetCapUsd ?? base.dailyBudgetCapUsd);

  if (!Number.isFinite(monthlyCalls) || monthlyCalls <= 0 || monthlyCalls > 1_000_000_000) {
    throw new Error("monthlyCalls must be between 1 and 1,000,000,000");
  }
  if (!Number.isFinite(avgInputTokens) || avgInputTokens <= 0 || avgInputTokens > 1_000_000) {
    throw new Error("avgInputTokens must be between 1 and 1,000,000");
  }
  if (!Number.isFinite(avgOutputTokens) || avgOutputTokens <= 0 || avgOutputTokens > 200_000) {
    throw new Error("avgOutputTokens must be between 1 and 200,000");
  }
  if (!Number.isFinite(cacheHitPct) || cacheHitPct < 0 || cacheHitPct > 95) {
    throw new Error("cacheHitPct must be between 0 and 95");
  }
  if (!Number.isFinite(dailyBudgetCapUsd) || dailyBudgetCapUsd <= 0 || dailyBudgetCapUsd > 1_000_000) {
    throw new Error("dailyBudgetCapUsd must be between 1 and 1,000,000");
  }

  const currentCost = computeMonthlyModelCost({
    modelId: currentModel,
    monthlyCalls,
    avgInputTokens,
    avgOutputTokens,
    cacheHitPct: Math.min(cacheHitPct, 20),
  });
  const preHikeBaselineCost = computeMonthlyModelCost({
    modelId: "deepseek-chat-pre-hike",
    monthlyCalls,
    avgInputTokens,
    avgOutputTokens,
    cacheHitPct: Math.min(cacheHitPct, 20),
  });

  const split = TIER_SPLIT_BY_QUALITY[qualityTier];
  const models = TIER_MODELS_BY_QUALITY[qualityTier];

  const fastCost = computeMonthlyModelCost({
    modelId: models.fast,
    monthlyCalls: monthlyCalls * split.fast,
    avgInputTokens,
    avgOutputTokens,
    cacheHitPct,
  });
  const balancedCost = computeMonthlyModelCost({
    modelId: models.balanced,
    monthlyCalls: monthlyCalls * split.balanced,
    avgInputTokens,
    avgOutputTokens,
    cacheHitPct,
  });
  const frontierCost = computeMonthlyModelCost({
    modelId: models.frontier,
    monthlyCalls: monthlyCalls * split.frontier,
    avgInputTokens,
    avgOutputTokens,
    cacheHitPct,
  });

  const routedMonthlyUsd = roundUsd(fastCost.monthlyUsd + balancedCost.monthlyUsd + frontierCost.monthlyUsd);
  const monthlySavingsUsd = roundUsd(Math.max(0, currentCost.monthlyUsd - routedMonthlyUsd));
  const savingsPct =
    currentCost.monthlyUsd > 0
      ? Math.round((monthlySavingsUsd / currentCost.monthlyUsd) * 1000) / 10
      : 0;
  const recommendedDailyCapUsd = roundUsd(Math.max(5, (routedMonthlyUsd / 30) * 1.35));

  const configAudit = auditConfigText(input.configText || "");
  const readinessScore = configAudit.provided
    ? configAudit.score
    : Math.min(100, Math.round(70 + Math.min(30, savingsPct / 3)));
  const grade =
    readinessScore >= 90
      ? "A"
      : readinessScore >= 75
        ? "B"
        : readinessScore >= 60
          ? "C"
          : readinessScore >= 40
            ? "D"
            : "F";

  const artifacts = {
    litellmYaml: buildLiteLlmYaml({ appName, models, dailyBudgetCapUsd: recommendedDailyCapUsd }),
    openrouterFallbackJson: buildOpenRouterFallbackJson({ models }),
    nodeFailoverSnippet: buildNodeFailoverSnippet({ models, dailyBudgetCapUsd: recommendedDailyCapUsd }),
  };

  const receiptInput = JSON.stringify({
    appName,
    currentModel,
    monthlyCalls,
    avgInputTokens,
    avgOutputTokens,
    cacheHitPct,
    qualityTier,
    routedMonthlyUsd,
  });
  const auditReceipt = `sha256:${crypto.createHash("sha256").update(receiptInput).digest("hex")}`;

  return {
    ok: true,
    preset: presetKey || "custom",
    appName,
    qualityTier,
    grade,
    routerReadinessScore: readinessScore,
    workload: {
      monthlyCalls,
      avgInputTokens,
      avgOutputTokens,
      cacheHitPct,
      dailyBudgetCapUsd,
      recommendedDailyCapUsd,
    },
    costComparison: {
      currentModel,
      currentMonthlyUsd: currentCost.monthlyUsd,
      preHikeBaselineMonthlyUsd: preHikeBaselineCost.monthlyUsd,
      routedMonthlyUsd,
      monthlySavingsUsd,
      annualSavingsUsd: roundUsd(monthlySavingsUsd * 12),
      savingsPct,
    },
    routingPolicy: {
      tiers: [
        {
          tier: "fast",
          trafficSharePct: Math.round(split.fast * 100),
          primaryModel: models.fast,
          monthlyUsd: fastCost.monthlyUsd,
          triggers: ["classification", "json_cleanup", "short_qa"],
        },
        {
          tier: "balanced",
          trafficSharePct: Math.round(split.balanced * 100),
          primaryModel: models.balanced,
          monthlyUsd: balancedCost.monthlyUsd,
          triggers: ["rag_synthesis", "medium_codegen", "tool_calling"],
        },
        {
          tier: "frontier",
          trafficSharePct: Math.round(split.frontier * 100),
          primaryModel: models.frontier,
          monthlyUsd: frontierCost.monthlyUsd,
          triggers: ["multi_file_patch", "complex_math", "escalation_fallback"],
        },
      ],
      circuitBreaker: {
        retryOnStatuses: [429, 500, 502, 503, 504],
        requestTimeoutMs: 8000,
        allowedFailsBeforeTrip: 2,
        cooldownSeconds: 45,
        hardDailyBudgetCapUsd: recommendedDailyCapUsd,
      },
    },
    configAudit,
    artifacts,
    auditReceipt,
  };
}
