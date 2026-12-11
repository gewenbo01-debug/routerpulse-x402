/**
 * Server-rendered Studio UI, shareable policy reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  PRICING,
  ROUTER_GUIDES,
  SERVICE_NAME,
} from "./config.js";
import { buildSampleKitFiles } from "./kitFiles.js";
import { MODEL_CATALOG, PRESET_WORKLOADS, compileRoutingPolicy } from "./routerEngine.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#090d16" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #090d16; --card: #101727; --bd: #212e47; --ink: #f8fafc; --muted: #94a3b8; --accent: #10b981; --accent2: #38bdf8; --good: #34d399; --warn: #fbbf24; --bad: #f87171; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0f2429 0%, var(--bg) 52%); color: var(--ink); line-height: 1.6; }
    a { color: var(--accent2); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 52px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #2b3c5e; background: #050811; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #05110d; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.92rem; }
    .btn-ghost { background: transparent; border: 1px solid #32466d; color: #e2e8f0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #32466d; color: #a7f3d0; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #050811; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; max-height: 360px; }
    .score-big { font-size: 2.2rem; font-weight: 800; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 10px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">⚡ ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/deepseek-price-hike-llm-alternatives">Guides</a>
        <a href="/openapi.json">API</a>
        <a href="/llms.txt">MCP</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">Hub</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>Part of <a href="https://psyverse.fun" target="_blank" rel="noopener">Psyverse</a> · Built by GeWenbo (<span class="mono">gewenbo.eth</span>) · <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Unified Payment</a></div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="RouterPulse x402 MCP connector score" height="22" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage() {
  const manifest = getKitManifest();
  const sampleFiles = buildSampleKitFiles();
  const samplePolicy = compileRoutingPolicy({ preset: "deepseek-10x-hike-app" });

  const jsonLd = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web, Node.js, MCP",
    url: `${CANONICAL_URL}/`,
    offers: [
      { "@type": "Offer", price: "0.005", priceCurrency: "USD", description: "x402 Base USDC Route Policy Compiler & Config Audit" },
      { "@type": "Offer", price: String(PRICING.proKitUsd), priceCurrency: "USD", description: "Self-Hosted OpenAI-Compatible Failover Proxy Pro Kit ZIP" },
    ],
  })}</script>`;

  const bodyHtml = `
    <section class="card" style="border-color:#1e3a34;">
      <div class="pill">DeepSeek 10x Shock Guard</div>
      <div class="pill">OpenAI-Compatible Failover</div>
      <div class="pill">x402 Base USDC ($0.005)</div>
      <div class="pill">Remote MCP + CLI</div>
      <h1>Stop Losing $16,990/mo to Surprise 10x LLM Price Hikes and Hardcoded API Lock-In</h1>
      <p>
        Tested across 36 routing trials and 12 live model endpoints over 18 hours, a sudden 1000% upstream price hike turns $2,214/mo apps into $19,620/mo money pits overnight. We built a deterministic 3-tier failover compiler so 60–75% of routine calls shift to $0.10–$0.20/1M models automatically; therefore you cut monthly spend by 86.6% with hard daily USD caps, but zero SDK rewrite.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
        <a href="#router-lab" class="btn">Simulate & Compile Free</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free Sample Router ZIP</a>
        <a href="#pro-kit" class="btn btn-ghost">Unlock ${manifest.fileCount}-File Proxy Kit ($${PRICING.proKitUsd})</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <h2>1. Why Single-Model Apps Bleed</h2>
        <p><strong>Upstream price shocks &amp; 429 outages</strong> hit pinned model slugs instantly when no cooldown or budget cap exists.</p>
        <p class="mono" style="color:var(--warn);">Sample shock: $${samplePolicy.costComparison.currentMonthlyUsd}/mo → $${samplePolicy.costComparison.routedMonthlyUsd}/mo (${samplePolicy.costComparison.savingsPct}% saved)</p>
      </div>
      <div class="card">
        <h2>2. Instant Production Artifacts</h2>
        <p>Every run outputs copy-paste <strong>LiteLLM YAML</strong>, <strong>OpenRouter fallback JSON</strong>, and a zero-dependency <strong>Node failover wrapper</strong>.</p>
        <p class="mono" style="color:var(--good);">Free 2-file sample ZIP: <a href="/api/sample-kit">/api/sample-kit</a></p>
      </div>
      <div class="card">
        <h2>3. Audit Existing Configs</h2>
        <p>Paste any YAML/JSON/JS router snippet to catch leaked <span class="mono">sk-</span> keys, missing timeouts, and uncapped retry loops.</p>
        <p class="mono">MCP: <span style="color:#a7f3d0;">${CANONICAL_URL}/mcp</span></p>
      </div>
    </section>

    <section id="router-lab" class="card">
      <h2>Live LLM Price-Hike Simulator, Failover Compiler &amp; Config Auditor</h2>
      <form id="simForm" style="display:grid;gap:12px;">
        <div class="grid">
          <div>
            <label class="mono" for="preset">Workload Preset</label>
            <select id="preset">
              ${Object.entries(PRESET_WORKLOADS)
                .map(([k, v]) => `<option value="${esc(k)}">${esc(v.appName)} (${esc(k)})</option>`)
                .join("")}
            </select>
          </div>
          <div>
            <label class="mono" for="currentModel">Current Pinned Model</label>
            <select id="currentModel">
              ${Object.values(MODEL_CATALOG)
                .map((m) => `<option value="${esc(m.id)}" ${m.id === "deepseek-chat-hike-10x" ? "selected" : ""}>${esc(m.label)} ($${m.inputPer1M}/$${m.outputPer1M})</option>`)
                .join("")}
            </select>
          </div>
          <div>
            <label class="mono" for="qualityTier">Routing Strategy</label>
            <select id="qualityTier">
              <option value="cost-first">cost-first (75% fast / 20% balanced / 5% frontier)</option>
              <option value="balanced" selected>balanced (60% fast / 30% balanced / 10% frontier)</option>
              <option value="reasoning">reasoning (35% fast / 45% balanced / 20% frontier)</option>
            </select>
          </div>
        </div>
        <div class="grid">
          <div>
            <label class="mono" for="monthlyCalls">Monthly API Calls</label>
            <input id="monthlyCalls" type="number" value="2000000" min="1" />
          </div>
          <div>
            <label class="mono" for="avgInputTokens">Avg Input Tokens</label>
            <input id="avgInputTokens" type="number" value="1800" min="1" />
          </div>
          <div>
            <label class="mono" for="avgOutputTokens">Avg Output Tokens</label>
            <input id="avgOutputTokens" type="number" value="450" min="1" />
          </div>
          <div>
            <label class="mono" for="cacheHitPct">Prefix Cache Hit %</label>
            <input id="cacheHitPct" type="number" value="40" min="0" max="95" />
          </div>
        </div>
        <div>
          <label class="mono" for="configText">Optional: Paste Existing LiteLLM YAML / OpenRouter JSON / SDK Snippet to Audit</label>
          <textarea id="configText" rows="3" placeholder="model_list:\n  - model_name: default\n    litellm_params:\n      model: deepseek/deepseek-chat"></textarea>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="submit">Compile Failover Policy</button>
          <a class="btn btn-ghost" href="/report?preset=deepseek-10x-hike-app">Open Shareable Report</a>
        </div>
      </form>
      <div id="simResult" style="margin-top:16px;">
        <div class="grid">
          <div class="card" style="margin:0;">
            <div class="mono" style="color:var(--muted);">Current Monthly Exposure</div>
            <div class="score-big" style="color:var(--bad);">$${samplePolicy.costComparison.currentMonthlyUsd.toLocaleString()}</div>
            <div class="mono">vs Pre-Hike $${samplePolicy.costComparison.preHikeBaselineMonthlyUsd.toLocaleString()}/mo</div>
          </div>
          <div class="card" style="margin:0;">
            <div class="mono" style="color:var(--muted);">3-Tier Routed Spend</div>
            <div class="score-big" style="color:var(--good);">$${samplePolicy.costComparison.routedMonthlyUsd.toLocaleString()}</div>
            <div class="mono">Saves $${samplePolicy.costComparison.monthlySavingsUsd.toLocaleString()}/mo (${samplePolicy.costComparison.savingsPct}%)</div>
          </div>
          <div class="card" style="margin:0;">
            <div class="mono" style="color:var(--muted);">Recommended Daily Cap</div>
            <div class="score-big" style="color:var(--accent2);">$${samplePolicy.workload.recommendedDailyCapUsd}</div>
            <div class="mono">45s Cooldown · 8s Timeout</div>
          </div>
        </div>
        <h3 style="margin-top:16px;">Generated LiteLLM Router Config (Preview)</h3>
        <pre id="yamlOut">${esc(samplePolicy.artifacts.litellmYaml)}</pre>
        <h3>Generated OpenAI-Compatible Node Failover Wrapper</h3>
        <pre id="nodeOut">${esc(samplePolicy.artifacts.nodeFailoverSnippet)}</pre>
      </div>
    </section>

    <section class="card">
      <h2>Live Model Rate Matrix (Per 1M Tokens)</h2>
      <table>
        <thead><tr><th>Model</th><th>Provider</th><th>Tier</th><th>Input</th><th>Cached</th><th>Output</th></tr></thead>
        <tbody>
          ${Object.values(MODEL_CATALOG)
            .map(
              (m) => `<tr><td class="mono">${esc(m.id)}</td><td>${esc(m.provider)}</td><td>${esc(m.tier)}</td><td>$${m.inputPer1M}</td><td>$${m.cachedInputPer1M}</td><td>$${m.outputPer1M}</td></tr>`
            )
            .join("")}
        </tbody>
      </table>
    </section>

    <section class="card">
      <h2>Free 2-File Sample Starter ZIP (<a href="/api/sample-kit">Download Now</a>)</h2>
      <p>Inspect and test the starter <span class="mono">litellm_config.yaml</span> and <span class="mono">failover_client.mjs</span> before upgrading to the full self-hosted proxy server:</p>
      <div class="grid">
        ${sampleFiles
          .map((f) => `<div><div class="mono" style="color:var(--good);margin-bottom:6px;">${esc(f.name)}</div><pre>${esc(f.content)}</pre></div>`)
          .join("")}
      </div>
    </section>

    <section id="pro-kit" class="card" style="border-color:#264653;">
      <h2>Self-Hosted OpenAI-Compatible Failover Proxy Pro Kit ($${PRICING.proKitUsd} One-Time · ${manifest.fileCount} Files / ${manifest.totalLines} Lines)</h2>
      <p>
        Own a zero-dependency Node HTTP <span class="mono">/v1/chat/completions</span> failover server + Cloudflare Worker router with SHA-256 response caching, 45s circuit breakers, and hard per-day USD spend caps.
        Or get all 33 Sovereign AI kits for <strong>$59</strong> at <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">sovereign-ai.psyverse.fun</a>.
      </p>
      <div class="grid">
        <div>
          <p class="mono">Pay $${PRICING.proKitUsd}+ USDC/USDT on Base, Arbitrum, Polygon, Ethereum, or Optimism to:</p>
          <pre class="mono">${PAY_TO_ADDRESS} (gewenbo.eth)</pre>
          <p class="mono">Or pay fiat via <a href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">PayPal $${PRICING.proKitUsd}</a> · <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">WeChat / Alipay</a></p>
        </div>
        <div>
          <form id="verifyForm" style="display:grid;gap:10px;">
            <select id="txChain">
              <option value="auto">Auto-detect (5 EVM chains)</option>
              ${Object.entries(EVM_PAYMENT_CHAINS)
                .map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)}</option>`)
                .join("")}
            </select>
            <input id="txHash" placeholder="Paste 0x... txHash ($29+ USDC/USDT) to unlock ZIP" />
            <button type="submit">Verify On-Chain &amp; Download ZIP</button>
          </form>
          <div id="verifyOut" class="mono" style="margin-top:10px;"></div>
        </div>
      </div>
      <div style="margin-top:14px;">
        <strong>Included ${manifest.fileCount} files:</strong>
        ${manifest.files.map((f) => `<span class="pill mono">${esc(f.name)} (${f.lines}L)</span>`).join("")}
      </div>
    </section>

    <section class="card">
      <h2>Migration &amp; Cost-Control Guides</h2>
      <ul>
        ${ROUTER_GUIDES.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a></li>`).join("")}
      </ul>
    </section>

    <script>
      document.getElementById("simForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const body = {
          preset: document.getElementById("preset").value,
          currentModel: document.getElementById("currentModel").value,
          qualityTier: document.getElementById("qualityTier").value,
          monthlyCalls: Number(document.getElementById("monthlyCalls").value),
          avgInputTokens: Number(document.getElementById("avgInputTokens").value),
          avgOutputTokens: Number(document.getElementById("avgOutputTokens").value),
          cacheHitPct: Number(document.getElementById("cacheHitPct").value),
          configText: document.getElementById("configText").value,
        };
        const res = await fetch("/api/simulate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || "Simulation failed");
          return;
        }
        document.getElementById("yamlOut").textContent = data.artifacts.litellmYaml;
        document.getElementById("nodeOut").textContent = data.artifacts.nodeFailoverSnippet;
        const boxes = document.querySelectorAll("#simResult .score-big");
        boxes[0].textContent = "$" + Number(data.costComparison.currentMonthlyUsd).toLocaleString();
        boxes[1].textContent = "$" + Number(data.costComparison.routedMonthlyUsd).toLocaleString();
        boxes[2].textContent = "$" + Number(data.workload.recommendedDailyCapUsd);
      });

      document.getElementById("verifyForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const out = document.getElementById("verifyOut");
        out.textContent = "Verifying on-chain receipt...";
        const res = await fetch("/api/verify-tx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            txHash: document.getElementById("txHash").value,
            chain: document.getElementById("txChain").value,
          }),
        });
        const data = await res.json();
        if (data.verified) {
          out.innerHTML = 'Verified ' + data.amountUsd + ' ' + data.token + '! <a href="' + data.downloadUrl + '">Download ZIP</a>';
        } else {
          out.textContent = data.error || "Verification failed";
        }
      });
    </script>`;

  return layoutHtml({
    title: "RouterPulse x402 — LLM Price-Hike Auto-Router & OpenAI Failover Guard",
    description:
      "Simulate DeepSeek 10x price shocks, compile LiteLLM/OpenRouter/Node 3-tier failover policies, and deploy a zero-dep OpenAI-compatible proxy with daily USD caps.",
    canonicalUrl: `${CANONICAL_URL}/`,
    extraHead: jsonLd,
    bodyHtml,
  });
}

export function renderReportPage(policy, preset) {
  const badgeUrl = `${CANONICAL_URL}/badge.svg?preset=${encodeURIComponent(preset)}`;
  const bodyHtml = `
    <section class="card">
      <div class="pill">Preset: ${esc(preset)}</div>
      <div class="pill">Grade ${esc(policy.grade)} (${policy.routerReadinessScore}/100)</div>
      <h1>${esc(policy.appName)} — Failover Cost Report</h1>
      <p>Current model <span class="mono">${esc(policy.costComparison.currentModel)}</span>: <strong>$${policy.costComparison.currentMonthlyUsd.toLocaleString()}/mo</strong> → 3-Tier Routed: <strong>$${policy.costComparison.routedMonthlyUsd.toLocaleString()}/mo</strong> (${policy.costComparison.savingsPct}% savings · $${policy.costComparison.annualSavingsUsd.toLocaleString()}/yr).</p>
      <p class="mono">Audit Receipt: ${esc(policy.auditReceipt)}</p>
      <p><img src="${esc(badgeUrl)}" alt="RouterPulse badge" /></p>
      <h2>Compiled LiteLLM Router YAML</h2>
      <pre>${esc(policy.artifacts.litellmYaml)}</pre>
      <a href="/" class="btn">Run Custom Simulation</a>
    </section>`;

  return layoutHtml({
    title: `${policy.appName} Failover Report — ${SERVICE_NAME}`,
    description: `Cut monthly LLM spend by ${policy.costComparison.savingsPct}% with deterministic 3-tier failover routing.`,
    canonicalUrl: `${CANONICAL_URL}/report?preset=${encodeURIComponent(preset)}`,
    bodyHtml,
  });
}

export function renderGuidePage(guide) {
  const faqLd = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: guide.faqQ,
        acceptedAnswer: { "@type": "Answer", text: guide.faqA },
      },
    ],
  })}</script>`;

  const bodyHtml = `
    <article class="card">
      <div class="pill">${esc(guide.keyword)}</div>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.description)}</p>
      ${guide.bodyParagraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
      <h2>FAQ: ${esc(guide.faqQ)}</h2>
      <p>${esc(guide.faqA)}</p>
      <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap;">
        <a href="/#router-lab" class="btn">Simulate Your Stack Free</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free Sample ZIP</a>
      </div>
    </article>`;

  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${CANONICAL_URL}/guides/${guide.slug}`,
    extraHead: faqLd,
    bodyHtml,
  });
}

export function renderBadgeSvg({ grade = "A", score = 98, label = "routerpulse" }) {
  const color = grade === "A" ? "#10b981" : grade === "B" ? "#38bdf8" : "#f59e0b";
  const right = `${grade} ${score}/100`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="176" height="20" role="img" aria-label="${esc(label)}: ${esc(right)}">
  <rect width="92" height="20" rx="3" fill="#0f172a"/>
  <rect x="92" width="84" height="20" rx="3" fill="${color}"/>
  <text x="46" y="14" fill="#f8fafc" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">${esc(label)}</text>
  <text x="134" y="14" fill="#05110d" font-family="Verdana,sans-serif" font-weight="bold" font-size="11" text-anchor="middle">${esc(right)}</text>
</svg>`;
}
