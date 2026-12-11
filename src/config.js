/**
 * Core configuration for RouterPulse x402.
 */

export const SERVICE_ID = "routerpulse-x402";
export const SERVICE_NAME = "RouterPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://router.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/routerpulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/routerpulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/routerpulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL =
  process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/29";

export const LICENSE_SIGNING_SECRET =
  process.env.ROUTERPULSE_LICENSE_SECRET || "routerpulse-x402-failover-secret-2026";

export const PRICING = {
  routePolicyAtomic: "5000", // $0.005 USDC on Base
  proKitUsd: 29,
  proKitAtomic: 29_000_000,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const ROUTER_GUIDES = [
  {
    slug: "deepseek-price-hike-llm-alternatives",
    title: "Surviving the DeepSeek 10x Price Hike: Zero-Downtime LLM Routing",
    description:
      "Calculate your exact post-hike monthly LLM bill and generate an OpenAI-compatible failover cascade to Qwen3, Gemini 2.5 Flash, and GPT-4.1 Mini.",
    keyword: "deepseek price hike alternative",
    faqQ: "How do I migrate off a single LLM provider after a sudden 10x API price hike?",
    faqA: "Route OpenAI-compatible /v1/chat/completions traffic through a local or Edge proxy that sends routine tasks to low-cost models ($0.10-$0.25/1M) and only escalates complex reasoning, with strict daily USD caps.",
    bodyParagraphs: [
      "Hardcoding a single model slug like deepseek-chat across your SaaS backend turns any upstream pricing change or 429 outage into an overnight margin crisis.",
      "RouterPulse x402 computes your token exposure across 10 models, detects prompt-cache opportunities, and compiles drop-in LiteLLM, OpenRouter, and zero-dependency Node failover configurations in one step.",
    ],
  },
  {
    slug: "openai-compatible-failover-proxy",
    title: "Build a Zero-Dependency OpenAI-Compatible LLM Failover Proxy",
    description:
      "Deploy a 180-line Node or Cloudflare Worker proxy that catches 429/5xx timeouts, caches repeated prompts, and enforces hard daily USD spend caps.",
    keyword: "openai compatible failover proxy",
    faqQ: "Why use an OpenAI-compatible failover proxy instead of SDK retries?",
    faqA: "SDK retries hit the same expensive or rate-limited upstream provider. A failover proxy shifts the request to a healthy fallback provider and enforces per-key daily spend limits before bills spiral.",
    bodyParagraphs: [
      "Changing baseURL in your OpenAI SDK to point at a local failover gateway lets you switch models, inject response caching, and swap providers without touching product code.",
      "Our $29 Self-Hosted Failover Proxy Pro Kit includes both a Node HTTP server and a Cloudflare Worker router with circuit-breaker cooldowns and SHA-256 prompt caching.",
    ],
  },
  {
    slug: "litellm-cooldown-budget-config",
    title: "Production LiteLLM Router Config: Cooldowns, Fallbacks & Hard Budget Caps",
    description:
      "Stop single-model loops from burning $500 overnight. Configure weighted model_list, 45s cooldowns, and max_budget guards properly.",
    keyword: "litellm failover router config",
    faqQ: "What settings prevent agent loops from draining an LLM API balance?",
    faqA: "Combine request_timeout (8-12s), allowed_fails=2 with cooldown_time=45s, tiered model fallbacks, and an explicit max_budget cap at the proxy layer.",
    bodyParagraphs: [
      "Many starter configs list a single deployment with no timeout and no max_budget, allowing a runaway agent retry loop to drain hundreds of dollars while returning 429 errors.",
      "Use RouterPulse's static config auditor to catch missing timeouts, leaked sk- keys, and missing fallback tiers before shipping to production.",
    ],
  },
  {
    slug: "tiered-model-routing-savings",
    title: "3-Tier LLM Routing: Cut API Spend 65–88% Without Breaking Reasoning",
    description:
      "Split classification, RAG summarization, and multi-step reasoning across Fast, Balanced, and Frontier tiers with prompt-prefix caching.",
    keyword: "tiered llm model routing",
    faqQ: "How much can 3-tier routing save compared to sending every call to one flagship model?",
    faqA: "Most production workloads send 60-75% of calls for extraction, formatting, or simple Q&A that run cleanly on $0.10-$0.30/1M models, cutting monthly spend by 65-88%.",
    bodyParagraphs: [
      "Sending simple classification or JSON cleanup calls to a $3-$15/1M model burns margin with zero accuracy upside.",
      "RouterPulse models a deterministic 65/25/10 tier split calibrated to your average input/output token counts and prefix cache hit rate.",
    ],
  },
  {
    slug: "mcp-agent-llm-cost-router-x402",
    title: "Autonomous LLM Spend Guard & Policy Compiler via MCP & x402",
    description:
      "Let coding agents audit YAML/JSON router configs and generate failover policies via Streamable HTTP MCP or $0.005 Base USDC x402.",
    keyword: "mcp llm cost router x402",
    faqQ: "How can AI agents check LLM pricing and generate failover configs automatically?",
    faqA: "Connect Claude Code or Cursor to https://router.psyverse.fun/mcp or call GET/POST /api/route-policy ($0.005 Base USDC via x402) for machine-readable tier plans and SHA-256 receipts.",
    bodyParagraphs: [
      "When an autonomous agent builds or deploys an AI microservice, it needs verified rate cards and pre-hardened fallback configs rather than stale memorized pricing.",
      "RouterPulse exposes 4 read-only annotated MCP tools and a Base USDC x402 endpoint so workflows stay protected against upstream price shocks.",
    ],
  },
];
