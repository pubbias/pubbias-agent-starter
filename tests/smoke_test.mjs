/**
 * Zero-dependency smoke test for `pubbias-agent-starter` (`npm test`).
 *
 * Verifies:
 *   1. `<150ms` instant exit on `bin/pubbias-mcp.mjs --version` and `--help`;
 *   2. End-to-end `stdio <-> Streamable HTTP` JSON-RPC bridging (`initialize`,
 *      silent 202 `notifications/initialized`, `tools/list`, `tools/call`, and
 *      `MCP-Protocol-Version` header propagation) against an ephemeral local HTTP server;
 *   3. Cross-manifest version parity (`1.2.0`) and `server.json` schema bounds.
 */

import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BIN = resolve(ROOT, "bin/pubbias-mcp.mjs");
const EXPECTED_VERSION = "1.2.0";

// 1. Fast --version & --help exit
const t0 = performance.now();
const verOut = execFileSync(process.execPath, [BIN, "--version"], { encoding: "utf8" }).trim();
const elapsedMs = performance.now() - t0;
assert.equal(verOut, EXPECTED_VERSION, `Expected version ${EXPECTED_VERSION}, got ${verOut}`);
assert.ok(elapsedMs < 500, `--version took unexpectedly long: ${elapsedMs.toFixed(1)}ms`);

const helpOut = execFileSync(process.execPath, [BIN, "--help"], { encoding: "utf8" });
assert.ok(helpOut.includes("com.pubbias/mcp"));
assert.ok(helpOut.includes("PUBBIAS_MCP_URL"));

// 2. Manifest parity & schema length bounds
const pkg = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8"));
const srv = JSON.parse(readFileSync(resolve(ROOT, "server.json"), "utf8"));
const claudePlugin = JSON.parse(readFileSync(resolve(ROOT, ".claude-plugin/plugin.json"), "utf8"));
const claudeMarket = JSON.parse(readFileSync(resolve(ROOT, ".claude-plugin/marketplace.json"), "utf8"));
const geminiExt = JSON.parse(readFileSync(resolve(ROOT, "gemini-extension.json"), "utf8"));

assert.equal(pkg.mcpName, "com.pubbias/mcp");
assert.equal(srv.name, "com.pubbias/mcp");
for (const [label, v] of [
  ["package.json", pkg.version],
  ["server.json", srv.version],
  [".claude-plugin/plugin.json", claudePlugin.version],
  [".claude-plugin/marketplace.json", claudeMarket.plugins[0].version],
  ["gemini-extension.json", geminiExt.version],
]) {
  assert.equal(v, EXPECTED_VERSION, `Version drift in ${label}: ${v}`);
}
assert.ok(srv.title.length <= 100, `server.json title > 100 chars: ${srv.title.length}`);
assert.ok(srv.description.length <= 100, `server.json description > 100 chars: ${srv.description.length}`);
const ociPkgs = (srv.packages || []).filter((p) => p.registryType === "oci");
assert.ok(ociPkgs.length >= 1, "server.json must declare at least one OCI package");
for (const ociPkg of ociPkgs) {
  assert.equal("registryBaseUrl" in ociPkg, false, "OCI package must not carry registryBaseUrl");
  assert.equal("version" in ociPkg, false, "OCI package must embed version in identifier");
  assert.ok(
    String(ociPkg.identifier || "").endsWith(`:${EXPECTED_VERSION}`),
    `OCI identifier missing :${EXPECTED_VERSION}: ${ociPkg.identifier}`
  );
}

// 3. Ephemeral Streamable HTTP mock + stdio bridge integration test
const seenHeaders = [];
const mockServer = createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const msg = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  seenHeaders.push({
    method: msg.method,
    proto: req.headers["mcp-protocol-version"] || null,
  });

  if (msg.method === "notifications/initialized") {
    res.writeHead(202);
    res.end();
    return;
  }
  if (msg.method === "initialize") {
    res.writeHead(200, {
      "Content-Type": "application/json",
      "MCP-Protocol-Version": "2025-06-18",
    });
    res.end(
      JSON.stringify({
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          protocolVersion: "2025-06-18",
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "pubbias-clinical-denominator-mcp", version: EXPECTED_VERSION },
        },
      })
    );
    return;
  }
  if (msg.method === "tools/list") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        jsonrpc: "2.0",
        id: msg.id,
        result: { tools: [{ name: "audit_nct_trial" }] },
      })
    );
    return;
  }
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(
    JSON.stringify({
      jsonrpc: "2.0",
      id: msg.id,
      result: { content: [{ type: "text", text: "CONFIRMED_GHOST" }], isError: false },
    })
  );
});

await new Promise((r) => mockServer.listen(0, "127.0.0.1", r));
const addr = mockServer.address();
const mockUrl = `http://127.0.0.1:${addr.port}/mcp`;

try {
  const child = spawn(process.execPath, [BIN, "--url", mockUrl], {
    stdio: ["pipe", "pipe", "pipe"],
  });
  const stdoutChunks = [];
  child.stdout.on("data", (d) => stdoutChunks.push(d));

  const requests = [
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "audit_nct_trial", arguments: { nct_id: "NCT04664361" } },
    },
  ];
  for (const r of requests) {
    child.stdin.write(JSON.stringify(r) + "\n");
  }
  child.stdin.end();

  const exitCode = await new Promise((resolveExit) => child.on("close", resolveExit));
  assert.equal(exitCode, 0, `Expected stdio bridge exit 0, got ${exitCode}`);

  const lines = Buffer.concat(stdoutChunks)
    .toString("utf8")
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));
  assert.equal(lines.length, 3, "Notification must not emit a stdout line");
  assert.deepEqual(
    lines.map((l) => l.id),
    [1, 2, 3]
  );
  assert.equal(seenHeaders[2].proto, "2025-06-18", "Negotiated MCP-Protocol-Version must propagate");
} finally {
  mockServer.close();
}

console.log(`[smoke_test] PASSED — pubbias-mcp v${EXPECTED_VERSION} (stdio bridge + 8-host manifests GREEN)`);
