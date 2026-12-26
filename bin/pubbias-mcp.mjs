#!/usr/bin/env node
/**
 * PubBias Keyless MCP Bridge (`stdio <-> Streamable HTTP`).
 *
 * - Zero runtime dependencies (Node.js >= 18 native `fetch` & `Buffer`).
 * - Instant `<50ms` `--version` / `--help` exit so registry & security scanners never hang.
 * - Explicit PID 1 `SIGTERM` / `SIGINT` signal handlers for fast container shutdown.
 * - Supports both standard MCP newline-delimited JSON-RPC (`\n`) and `Content-Length:` framing.
 */

const VERSION = "1.2.0";
const SERVER_ID = "com.pubbias/mcp";
const DEFAULT_ENDPOINT = "https://pubbias.com/mcp";
const REQUEST_TIMEOUT_MS = 15_000;

const argv = process.argv.slice(2);
if (argv.includes("--version") || argv.includes("-v") || argv[0] === "version") {
  process.stdout.write(`${VERSION}\n`);
  process.exit(0);
}

if (argv.includes("--help") || argv.includes("-h") || argv[0] === "help") {
  process.stdout.write(
    `pubbias-mcp v${VERSION} (${SERVER_ID})\n` +
      `Zero-dependency MCP stdio <-> Streamable HTTP bridge for PubBias (https://pubbias.com).\n\n` +
      `Usage:\n` +
      `  pubbias-mcp [--url <endpoint>] [--version] [--help]\n\n` +
      `Options:\n` +
      `  --url <endpoint>  Override remote Streamable HTTP MCP URL (default: ${DEFAULT_ENDPOINT})\n` +
      `  -v, --version     Print version and exit immediately\n` +
      `  -h, --help        Print usage information and exit immediately\n\n` +
      `Environment:\n` +
      `  PUBBIAS_MCP_URL   Remote Streamable HTTP MCP endpoint override\n`
  );
  process.exit(0);
}

process.on("SIGTERM", () => process.exit(0));
process.on("SIGINT", () => process.exit(0));

function resolveEndpointUrl(args) {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--url" && args[i + 1]) {
      return args[i + 1].trim();
    }
    if (arg.startsWith("--url=")) {
      return arg.slice("--url=".length).trim();
    }
  }
  const envUrl = (process.env.PUBBIAS_MCP_URL || "").trim();
  return envUrl || DEFAULT_ENDPOINT;
}

const endpointUrl = resolveEndpointUrl(argv);
let negotiatedProtocolVersion = "";
let sessionId = "";

function writeStdoutMessage(payloadObj, framing) {
  const serialized = JSON.stringify(payloadObj);
  if (framing === "lsp") {
    const byteLen = Buffer.byteLength(serialized, "utf8");
    process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${serialized}`);
  } else {
    process.stdout.write(`${serialized}\n`);
  }
}

async function forwardRpcMessage(rawJsonText, framing) {
  let parsed;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    writeStdoutMessage(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error on stdio input" },
      },
      framing
    );
    return;
  }

  const hasId =
    Array.isArray(parsed)
      ? parsed.some((item) => item && typeof item === "object" && "id" in item)
      : Boolean(parsed && typeof parsed === "object" && "id" in parsed);
  const fallbackId =
    !Array.isArray(parsed) && parsed && typeof parsed === "object" && "id" in parsed
      ? parsed.id
      : null;

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "User-Agent": `pubbias-mcp-stdio/${VERSION}`,
  };
  if (negotiatedProtocolVersion) {
    headers["MCP-Protocol-Version"] = negotiatedProtocolVersion;
  }
  if (sessionId) {
    headers["Mcp-Session-Id"] = sessionId;
  }

  try {
    const resp = await fetch(endpointUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(parsed),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const respProto = resp.headers.get("mcp-protocol-version");
    if (respProto) {
      negotiatedProtocolVersion = respProto.trim();
    }
    const respSession = resp.headers.get("mcp-session-id");
    if (respSession) {
      sessionId = respSession.trim();
    }

    if (resp.status === 202 || resp.status === 204) {
      return;
    }

    const contentType = (resp.headers.get("content-type") || "").toLowerCase();
    const bodyText = await resp.text();
    if (!bodyText.trim()) {
      return;
    }

    if (contentType.includes("text/event-stream")) {
      for (const line of bodyText.split(/\r?\n/)) {
        if (line.startsWith("data:")) {
          const dataSlice = line.slice(5).trim();
          if (dataSlice) {
            writeStdoutMessage(JSON.parse(dataSlice), framing);
          }
        }
      }
      return;
    }

    const jsonOut = JSON.parse(bodyText);
    if (
      !Array.isArray(parsed) &&
      parsed?.method === "initialize" &&
      jsonOut?.result?.protocolVersion
    ) {
      negotiatedProtocolVersion = String(jsonOut.result.protocolVersion);
    }
    if (hasId || jsonOut?.error) {
      writeStdoutMessage(jsonOut, framing);
    }
  } catch (err) {
    if (hasId) {
      const msg = err instanceof Error ? err.message : String(err);
      writeStdoutMessage(
        {
          jsonrpc: "2.0",
          id: fallbackId,
          error: {
            code: -32603,
            message: `PubBias remote MCP upstream error (${endpointUrl}): ${msg}`,
          },
        },
        framing
      );
    }
  }
}

let buffer = Buffer.alloc(0);
let dispatchChain = Promise.resolve();
let stdinClosed = false;

function drainInputBuffer() {
  while (buffer.length > 0) {
    let startIdx = 0;
    while (
      startIdx < buffer.length &&
      (buffer[startIdx] === 0x20 ||
        buffer[startIdx] === 0x09 ||
        buffer[startIdx] === 0x0d ||
        buffer[startIdx] === 0x0a)
    ) {
      startIdx++;
    }
    if (startIdx >= buffer.length) {
      buffer = Buffer.alloc(0);
      return;
    }
    if (startIdx > 0) {
      buffer = buffer.subarray(startIdx);
    }

    const headAscii = buffer.subarray(0, Math.min(buffer.length, 20)).toString("ascii");
    if (/^content-length:/i.test(headAscii)) {
      let sepIdx = buffer.indexOf("\r\n\r\n");
      let sepLen = 4;
      if (sepIdx === -1) {
        sepIdx = buffer.indexOf("\n\n");
        sepLen = 2;
      }
      if (sepIdx === -1) {
        return;
      }
      const headerBlock = buffer.subarray(0, sepIdx).toString("ascii");
      const m = /content-length:\s*(\d+)/i.exec(headerBlock);
      if (!m) {
        buffer = buffer.subarray(sepIdx + sepLen);
        continue;
      }
      const contentLen = Number(m[1]);
      const bodyStart = sepIdx + sepLen;
      if (buffer.length < bodyStart + contentLen) {
        return;
      }
      const jsonPayload = buffer.subarray(bodyStart, bodyStart + contentLen).toString("utf8");
      buffer = buffer.subarray(bodyStart + contentLen);
      dispatchChain = dispatchChain.then(() => forwardRpcMessage(jsonPayload, "lsp"));
      continue;
    }

    const nlIdx = buffer.indexOf(0x0a);
    if (nlIdx === -1) {
      if (stdinClosed) {
        const tail = buffer.toString("utf8").trim();
        buffer = Buffer.alloc(0);
        if (tail) {
          dispatchChain = dispatchChain.then(() => forwardRpcMessage(tail, "ndjson"));
        }
      }
      return;
    }
    const lineText = buffer.subarray(0, nlIdx).toString("utf8").trim();
    buffer = buffer.subarray(nlIdx + 1);
    if (lineText) {
      dispatchChain = dispatchChain.then(() => forwardRpcMessage(lineText, "ndjson"));
    }
  }
}

process.stdin.on("data", (chunk) => {
  buffer = Buffer.concat([buffer, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)]);
  drainInputBuffer();
});

process.stdin.on("end", () => {
  stdinClosed = true;
  drainInputBuffer();
  dispatchChain.finally(() => process.exit(0));
});
