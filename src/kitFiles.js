/**
 * Free Sample Kit + $29 Self-Hosted OpenAI-Compatible Failover Proxy Pro Kit contents.
 */

export function buildSampleKitFiles() {
  return [
    {
      name: "litellm_config.yaml",
      content: `# RouterPulse Free Sample LiteLLM Failover Config
model_list:
  - model_name: router-fast
    litellm_params:
      model: openai/gpt-4.1-nano
      api_key: os.environ/OPENAI_API_KEY
      timeout: 8
  - model_name: router-fast
    litellm_params:
      model: openrouter/qwen/qwen3-235b-a22b
      api_key: os.environ/OPENROUTER_API_KEY
      timeout: 10
  - model_name: router-frontier
    litellm_params:
      model: openai/gpt-4.1
      api_key: os.environ/OPENAI_API_KEY
      timeout: 20

router_settings:
  routing_strategy: cost-based-routing
  num_retries: 2
  allowed_fails: 2
  cooldown_time: 45
  fallbacks:
    - router-fast: ["router-frontier"]

general_settings:
  max_budget: 500
  budget_duration: 30d
`,
    },
    {
      name: "failover_client.mjs",
      content: `// RouterPulse Free Sample: Zero-dep OpenAI-compatible failover fetch wrapper
const FALLBACK_CHAIN = [
  { name: "gpt-4.1-nano", url: "https://api.openai.com/v1/chat/completions", env: "OPENAI_API_KEY", model: "gpt-4.1-nano" },
  { name: "qwen3-235b", url: "https://openrouter.ai/api/v1/chat/completions", env: "OPENROUTER_API_KEY", model: "qwen/qwen3-235b-a22b" },
];

export async function callWithFailover(messages, timeoutMs = 8000) {
  for (const upstream of FALLBACK_CHAIN) {
    const key = process.env[upstream.env];
    if (!key) continue;
    try {
      const res = await fetch(upstream.url, {
        method: "POST",
        signal: AbortSignal.timeout(timeoutMs),
        headers: { "Content-Type": "application/json", Authorization: \`Bearer \${key}\` },
        body: JSON.stringify({ model: upstream.model, messages }),
      });
      if (res.ok) return { model: upstream.model, body: await res.json() };
    } catch {
      // Fall through to next provider
    }
  }
  throw new Error("All LLM fallback targets failed");
}
`,
    },
  ];
}

export function buildProKitFiles() {
  return [
    {
      name: "README.md",
      content: `# RouterPulse Self-Hosted OpenAI-Compatible Failover Proxy Kit v1.0

Drop-in replacement for hardcoded single-provider LLM calls. Protects SaaS apps and AI agents against sudden 10x price hikes, 429 rate limits, and runaway retry loops.

## Quick Start (Node 20+)
1. Copy \`.env.example\` to \`.env\` and add your upstream provider keys.
2. Run \`node server/openai-failover-proxy.mjs\` (listens on port 8787).
3. Point any OpenAI SDK client to \`baseURL: "http://localhost:8787/v1"\`.
4. Optional: deploy \`cloudflare/worker-router.js\` to Cloudflare Workers or run \`ops/docker-compose.yml\`.
`,
    },
    {
      name: "server/openai-failover-proxy.mjs",
      content: `import crypto from "node:crypto";
import http from "node:http";

const PORT = Number(process.env.PORT || 8787);
const DAILY_BUDGET_USD = Number(process.env.DAILY_BUDGET_USD || 35);
const CACHE_TTL_MS = Number(process.env.CACHE_TTL_MS || 300_000);
const COOLDOWN_MS = Number(process.env.COOLDOWN_MS || 45_000);

const PROVIDERS = [
  {
    name: "fast-openai-nano",
    url: "https://api.openai.com/v1/chat/completions",
    keyEnv: "OPENAI_API_KEY",
    model: "gpt-4.1-nano",
    inPer1M: 0.1,
    outPer1M: 0.4,
    tier: "fast",
  },
  {
    name: "balanced-openrouter-qwen3",
    url: "https://openrouter.ai/api/v1/chat/completions",
    keyEnv: "OPENROUTER_API_KEY",
    model: "qwen/qwen3-235b-a22b",
    inPer1M: 0.2,
    outPer1M: 0.6,
    tier: "balanced",
  },
  {
    name: "frontier-openai-41",
    url: "https://api.openai.com/v1/chat/completions",
    keyEnv: "OPENAI_API_KEY",
    model: "gpt-4.1",
    inPer1M: 2.0,
    outPer1M: 8.0,
    tier: "frontier",
  },
];

const cooldowns = new Map();
const responseCache = new Map();
let currentDay = new Date().toISOString().slice(0, 10);
let dailySpendUsd = 0;

function resetDayIfNeeded() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== currentDay) {
    currentDay = today;
    dailySpendUsd = 0;
  }
}

function cacheKey(body) {
  return crypto.createHash("sha256").update(JSON.stringify(body)).digest("hex");
}

function estimateCostUsd(provider, usage) {
  const pTok = Number(usage?.prompt_tokens || 500);
  const cTok = Number(usage?.completion_tokens || 150);
  return (pTok * provider.inPer1M + cTok * provider.outPer1M) / 1_000_000;
}

const server = http.createServer(async (req, res) => {
  resetDayIfNeeded();
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true, dailySpendUsd, dailyBudgetUsd: DAILY_BUDGET_USD }));
  }
  if (req.method !== "POST" || !req.url?.startsWith("/v1/chat/completions")) {
    res.writeHead(404, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ error: "Not found" }));
  }
  if (dailySpendUsd >= DAILY_BUDGET_USD) {
    res.writeHead(429, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ error: "Daily hard budget cap reached", dailySpendUsd }));
  }

  const chunks = [];
  for await (const c of req) chunks.push(c);
  const payload = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  const key = cacheKey(payload);
  const cached = responseCache.get(key);
  if (cached && cached.exp > Date.now()) {
    res.writeHead(200, { "Content-Type": "application/json", "X-Router-Cache": "HIT" });
    return res.end(cached.body);
  }

  const now = Date.now();
  for (const p of PROVIDERS) {
    const apiKey = process.env[p.keyEnv];
    if (!apiKey || (cooldowns.get(p.name) || 0) > now) continue;
    try {
      const upstream = await fetch(p.url, {
        method: "POST",
        signal: AbortSignal.timeout(10_000),
        headers: { "Content-Type": "application/json", Authorization: \`Bearer \${apiKey}\` },
        body: JSON.stringify({ ...payload, model: p.model }),
      });
      if (!upstream.ok) {
        if (upstream.status === 429 || upstream.status >= 500) cooldowns.set(p.name, now + COOLDOWN_MS);
        continue;
      }
      const data = await upstream.json();
      dailySpendUsd += estimateCostUsd(p, data.usage);
      const raw = JSON.stringify(data);
      responseCache.set(key, { exp: now + CACHE_TTL_MS, body: raw });
      res.writeHead(200, {
        "Content-Type": "application/json",
        "X-Router-Provider": p.name,
        "X-Router-Cache": "MISS",
      });
      return res.end(raw);
    } catch {
      cooldowns.set(p.name, now + COOLDOWN_MS);
    }
  }
  res.writeHead(502, { "Content-Type": "application/json" });
  return res.end(JSON.stringify({ error: "All upstream providers failed or in cooldown" }));
});

server.listen(PORT, () => console.log(\`RouterPulse proxy listening on :\${PORT}\`));
`,
    },
    {
      name: "cloudflare/worker-router.js",
      content: `// Cloudflare Worker OpenAI-Compatible Failover Router
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/v1/chat/completions" || request.method !== "POST") {
      return new Response(JSON.stringify({ ok: true, service: "routerpulse-worker" }), {
        headers: { "Content-Type": "application/json" },
      });
    }
    const body = await request.json();
    const candidates = [
      { url: "https://api.openai.com/v1/chat/completions", key: env.OPENAI_API_KEY, model: "gpt-4.1-nano" },
      { url: "https://openrouter.ai/api/v1/chat/completions", key: env.OPENROUTER_API_KEY, model: "qwen/qwen3-235b-a22b" },
    ];
    for (const c of candidates) {
      if (!c.key) continue;
      const resp = await fetch(c.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: \`Bearer \${c.key}\` },
        body: JSON.stringify({ ...body, model: c.model }),
      });
      if (resp.ok) {
        const out = new Response(resp.body, resp);
        out.headers.set("X-Router-Model", c.model);
        return out;
      }
    }
    return new Response(JSON.stringify({ error: "Upstream cascade exhausted" }), { status: 502 });
  },
};
`,
    },
    {
      name: "configs/litellm_config.yaml",
      content: `model_list:
  - model_name: router-fast
    litellm_params:
      model: openai/gpt-4.1-nano
      api_key: os.environ/OPENAI_API_KEY
      timeout: 8
  - model_name: router-balanced
    litellm_params:
      model: openrouter/qwen/qwen3-235b-a22b
      api_key: os.environ/OPENROUTER_API_KEY
      timeout: 12
  - model_name: router-frontier
    litellm_params:
      model: anthropic/claude-sonnet-4
      api_key: os.environ/ANTHROPIC_API_KEY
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
  max_budget: 1000
  budget_duration: 30d
`,
    },
    {
      name: "configs/openrouter_fallback.json",
      content: JSON.stringify(
        {
          model: "openai/gpt-4.1-nano",
          models: [
            "openai/gpt-4.1-nano",
            "qwen/qwen3-235b-a22b",
            "google/gemini-2.5-flash",
            "openai/gpt-4.1",
          ],
          provider: { sort: "price", allow_fallbacks: true },
          route: "fallback",
        },
        null,
        2
      ),
    },
    {
      name: "sdk/withFailoverRouting.mjs",
      content: `export async function withFailoverRouting(callFn, fallbackModels = ["gpt-4.1-nano", "qwen/qwen3-235b-a22b", "gpt-4.1"]) {
  let lastError = null;
  for (const model of fallbackModels) {
    try {
      return await callFn(model);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("All fallback models failed");
}
`,
    },
    {
      name: "ops/docker-compose.yml",
      content: `services:
  routerpulse-proxy:
    image: node:20-alpine
    working_dir: /app
    volumes:
      - ../:/app
    command: node server/openai-failover-proxy.mjs
    ports:
      - "8787:8787"
    env_file:
      - .env
    restart: unless-stopped
`,
    },
    {
      name: "ops/.env.example",
      content: `PORT=8787
DAILY_BUDGET_USD=35
CACHE_TTL_MS=300000
COOLDOWN_MS=45000
OPENAI_API_KEY=
OPENROUTER_API_KEY=
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
`,
    },
  ];
}
