import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PAY_TO_ADDRESS } from "../src/config.js";
import { routeRequest } from "../src/router.js";
import { auditConfigText, compileRoutingPolicy } from "../src/routerEngine.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  parseMatchedStablecoinTransfer,
  signKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(__dirname, "../bin/cli.mjs");

async function runTests() {
  // 1. Engine math & 3-tier routing
  const policy = compileRoutingPolicy({ preset: "deepseek-10x-hike-app" });
  assert.equal(policy.ok, true);
  assert.ok(policy.costComparison.monthlySavingsUsd > 10000);
  assert.ok(policy.costComparison.savingsPct > 70);
  assert.equal(policy.routingPolicy.tiers.length, 3);
  assert.ok(policy.artifacts.litellmYaml.includes("router-fast"));
  assert.ok(policy.artifacts.openrouterFallbackJson.includes("allow_fallbacks"));
  assert.ok(policy.artifacts.nodeFailoverSnippet.includes("AbortSignal.timeout"));
  assert.ok(policy.auditReceipt.startsWith("sha256:"));

  // 2. Config security & resilience audit
  const leaky = auditConfigText('const key = "sk-1234567890abcdefghij"; fetch("https://api.deepseek.com");');
  assert.equal(leaky.provided, true);
  assert.ok(leaky.score < 50);
  assert.ok(leaky.findings.some((f) => f.code === "HARDCODED_API_KEY"));
  assert.ok(leaky.findings.some((f) => f.code === "NO_FAILOVER_CHAIN"));

  // 3. ZIP builders & HMAC kit token
  const manifest = getKitManifest();
  assert.equal(manifest.fileCount, 8);
  const proZip = buildZipBuffer();
  assert.equal(proZip.readUInt32LE(0), 0x04034b50);
  const sampleZip = buildSampleZipBuffer();
  assert.equal(sampleZip.readUInt32LE(0), 0x04034b50);

  const tok = signKitToken({ txHash: "0x" + "a".repeat(64), chain: "base", token: "USDC", amountUsd: 29 });
  assert.equal(verifyKitToken(tok).sku, "ROUTERPULSE-PRO");
  assert.equal(verifyKitToken(`${tok}x`), null);

  // 4. 5-chain USDC/USDT log matching
  const paddedTo = "0x" + "0".repeat(24) + PAY_TO_ADDRESS.slice(2).toLowerCase();
  const matched = parseMatchedStablecoinTransfer({
    chainKey: "arbitrum",
    receipt: {
      status: "0x1",
      transactionHash: "0x" + "b".repeat(64),
      logs: [
        {
          address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
          topics: [
            "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
            "0x" + "0".repeat(64),
            paddedTo,
          ],
          data: "0x" + (29_000_000n).toString(16).padStart(64, "0"),
        },
      ],
    },
  });
  assert.equal(matched.token, "USDT");
  assert.equal(matched.amountUsd, 29);

  // 5. HTTP integration server checks
  const server = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.ok(html.includes("https://dashboard.psyverse.fun/tracker.js"));

    const headHome = await fetch(`${base}/`, { method: "HEAD" });
    assert.equal(headHome.status, 200);

    const headSitemap = await fetch(`${base}/sitemap.xml`, { method: "HEAD" });
    assert.equal(headSitemap.status, 200);

    const modelsRes = await fetch(`${base}/api/models`);
    assert.equal(modelsRes.status, 200);
    const modelsJson = await modelsRes.json();
    assert.equal(modelsJson.count, 12);

    const paid402 = await fetch(`${base}/api/route-policy`);
    assert.equal(paid402.status, 402);
    assert.ok(paid402.headers.get("payment-required"));
    const body402 = await paid402.json();
    assert.equal(body402.accepts[0].amount, "5000");

    const badSim = await fetch(`${base}/api/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentModel: "nonexistent-model" }),
    });
    assert.equal(badSim.status, 400);

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    const mcpJson = await mcpList.json();
    assert.equal(mcpJson.result.tools.length, 4);
    for (const tool of mcpJson.result.tools) {
      assert.equal(tool.annotations.readOnlyHint, true);
    }

    const dlBlocked = await fetch(`${base}/api/download-kit?token=invalid`);
    assert.equal(dlBlocked.status, 403);
    const dlOk = await fetch(`${base}/api/download-kit?token=${encodeURIComponent(tok)}`);
    assert.equal(dlOk.status, 200);
    assert.equal(dlOk.headers.get("content-type"), "application/zip");
  } finally {
    server.close();
  }

  // 6. CLI --stdio MCP roundtrip
  const stdioOut = await new Promise((resolve, reject) => {
    const child = spawn("node", [CLI_PATH, "--stdio"], { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    child.stdout.on("data", (d) => {
      stdout += d.toString();
      if (stdout.includes("\n")) child.kill();
    });
    child.on("close", () => resolve(stdout));
    child.on("error", reject);
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" })}\n`);
  });
  const parsedStdio = JSON.parse(stdioOut.trim());
  assert.equal(parsedStdio.id, 9);
  assert.equal(parsedStdio.result.tools.length, 4);

  console.log("ALL ROUTERPULSE TESTS PASSED (6/6)");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
