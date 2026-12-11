#!/usr/bin/env node
/**
 * RouterPulse x402 CLI & local stdio MCP server.
 * Usage:
 *   npx -y github:gewenbo01-debug/routerpulse-x402 --stdio
 *   npx -y github:gewenbo01-debug/routerpulse-x402 --preset deepseek-10x-hike-app
 *   npx -y github:gewenbo01-debug/routerpulse-x402 --model deepseek-chat-hike-10x --calls 2000000
 *   npx -y github:gewenbo01-debug/routerpulse-x402 --audit "model: deepseek-chat"
 */

import readline from "node:readline";
import { handleMcpRequest } from "../src/mcp.js";
import { auditConfigText, compileRoutingPolicy } from "../src/routerEngine.js";

const args = process.argv.slice(2);

function getFlag(name) {
  const idx = args.indexOf(name);
  if (idx === -1) return null;
  return args[idx + 1] || "";
}

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed);
      const out = await handleMcpRequest({
        body: req,
        headers: {},
        baseUrl: "https://router.psyverse.fun",
      });
      if (req.id !== undefined) {
        process.stdout.write(`${JSON.stringify(out.body)}\n`);
      }
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (getFlag("--audit") !== null) {
  console.log(JSON.stringify(auditConfigText(getFlag("--audit")), null, 2));
} else {
  const res = compileRoutingPolicy({
    preset: getFlag("--preset") || "deepseek-10x-hike-app",
    currentModel: getFlag("--model") || undefined,
    monthlyCalls: getFlag("--calls") ? Number(getFlag("--calls")) : undefined,
    qualityTier: getFlag("--tier") || undefined,
  });
  console.log(JSON.stringify(res, null, 2));
}
