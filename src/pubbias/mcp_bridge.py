"""
Zero-Dependency Python MCP `stdio <-> Streamable HTTP` Bridge (`pubbias-mcp` / `uvx pubbias`).

- Instant `<50ms` `--version` / `--help` exit so PyPI, Socket.dev, and registry scanners never hang.
- Clean `SIGTERM` / `SIGINT` traps for container & subprocess lifecycle management.
- Supports both newline-delimited JSON-RPC (`\n`) and LSP `Content-Length:` stdio framing.
"""
from __future__ import annotations

import json
import os
import re
import signal
import sys
import urllib.error
import urllib.request
from typing import Any, Sequence, Tuple, Union

VERSION: str = "1.2.0"
SERVER_ID: str = "com.pubbias/mcp"
DEFAULT_ENDPOINT: str = "https://pubbias.com/mcp"
REQUEST_TIMEOUT_SEC: float = 15.0

_CONTENT_LEN_RE = re.compile(rb"content-length:\s*(\d+)", re.IGNORECASE)


def _resolve_endpoint(argv: Sequence[str]) -> str:
    for idx, arg in enumerate(argv):
        if arg == "--url" and idx + 1 < len(argv):
            return argv[idx + 1].strip()
        if arg.startswith("--url="):
            return arg[len("--url=") :].strip()
    env_url = os.environ.get("PUBBIAS_MCP_URL", "").strip()
    return env_url or DEFAULT_ENDPOINT


def _write_stdout_frame(payload: Any, framing: str) -> None:
    encoded = json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    out = sys.stdout.buffer
    if framing == "lsp":
        header = f"Content-Length: {len(encoded)}\r\n\r\n".encode("ascii")
        out.write(header + encoded)
    else:
        out.write(encoded + b"\n")
    out.flush()


class _BridgeSession:
    def __init__(self, endpoint_url: str) -> None:
        self.endpoint_url = endpoint_url
        self.negotiated_protocol_version = ""
        self.session_id = ""

    def forward_message(self, raw_json: bytes, framing: str) -> None:
        try:
            parsed = json.loads(raw_json.decode("utf-8"))
        except Exception:
            _write_stdout_frame(
                {
                    "jsonrpc": "2.0",
                    "id": None,
                    "error": {"code": -32700, "message": "Parse error on stdio input"},
                },
                framing,
            )
            return

        if isinstance(parsed, list):
            has_id = any(isinstance(item, dict) and "id" in item for item in parsed)
            fallback_id = None
        elif isinstance(parsed, dict):
            has_id = "id" in parsed
            fallback_id = parsed.get("id")
        else:
            has_id = False
            fallback_id = None

        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "User-Agent": f"pubbias-mcp-py-stdio/{VERSION}",
        }
        if self.negotiated_protocol_version:
            headers["MCP-Protocol-Version"] = self.negotiated_protocol_version
        if self.session_id:
            headers["Mcp-Session-Id"] = self.session_id

        req = urllib.request.Request(
            self.endpoint_url,
            data=json.dumps(parsed).encode("utf-8"),
            headers=headers,
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SEC) as resp:
                status = resp.status
                resp_proto = resp.headers.get("MCP-Protocol-Version") or resp.headers.get(
                    "mcp-protocol-version"
                )
                if resp_proto:
                    self.negotiated_protocol_version = resp_proto.strip()
                resp_sess = resp.headers.get("Mcp-Session-Id") or resp.headers.get(
                    "mcp-session-id"
                )
                if resp_sess:
                    self.session_id = resp_sess.strip()

                if status in (202, 204):
                    return
                ctype = (resp.headers.get("Content-Type") or "").lower()
                body_bytes = resp.read()
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", "replace")
            if exc.code in (202, 204):
                return
            try:
                err_json = json.loads(err_body)
                if has_id or (isinstance(err_json, dict) and "error" in err_json):
                    _write_stdout_frame(err_json, framing)
                    return
            except Exception:
                pass
            if has_id:
                _write_stdout_frame(
                    {
                        "jsonrpc": "2.0",
                        "id": fallback_id,
                        "error": {
                            "code": -32603,
                            "message": f"PubBias remote MCP HTTP {exc.code}: {err_body[:200]}",
                        },
                    },
                    framing,
                )
            return
        except Exception as exc:
            if has_id:
                _write_stdout_frame(
                    {
                        "jsonrpc": "2.0",
                        "id": fallback_id,
                        "error": {
                            "code": -32603,
                            "message": f"PubBias remote MCP upstream error ({self.endpoint_url}): {exc}",
                        },
                    },
                    framing,
                )
            return

        body_text = body_bytes.decode("utf-8", "replace").strip()
        if not body_text:
            return

        if "text/event-stream" in ctype:
            for line in body_text.splitlines():
                if line.startswith("data:"):
                    slice_txt = line[5:].strip()
                    if slice_txt:
                        _write_stdout_frame(json.loads(slice_txt), framing)
            return

        json_out = json.loads(body_text)
        if (
            isinstance(parsed, dict)
            and parsed.get("method") == "initialize"
            and isinstance(json_out, dict)
        ):
            proto = (json_out.get("result") or {}).get("protocolVersion")
            if proto:
                self.negotiated_protocol_version = str(proto)

        if has_id or (isinstance(json_out, dict) and "error" in json_out):
            _write_stdout_frame(json_out, framing)


def _extract_next_frame(buf: bytearray, eof: bool) -> Tuple[Union[Tuple[bytes, str], None], bytearray]:
    idx = 0
    n = len(buf)
    while idx < n and buf[idx] in (0x20, 0x09, 0x0D, 0x0A):
        idx += 1
    if idx >= n:
        return None, bytearray()
    if idx > 0:
        buf = buf[idx:]

    head = bytes(buf[:20]).lower()
    if head.startswith(b"content-length:"):
        sep_idx = buf.find(b"\r\n\r\n")
        sep_len = 4
        if sep_idx == -1:
            sep_idx = buf.find(b"\n\n")
            sep_len = 2
        if sep_idx == -1:
            return None, buf
        header_block = bytes(buf[:sep_idx])
        m = _CONTENT_LEN_RE.search(header_block)
        if not m:
            return None, buf[sep_idx + sep_len :]
        content_len = int(m.group(1))
        body_start = sep_idx + sep_len
        if len(buf) < body_start + content_len:
            return None, buf
        payload = bytes(buf[body_start : body_start + content_len])
        return (payload, "lsp"), buf[body_start + content_len :]

    nl_idx = buf.find(b"\n")
    if nl_idx == -1:
        if eof:
            tail = bytes(buf).strip()
            if tail:
                return (tail, "ndjson"), bytearray()
        return None, buf
    line = bytes(buf[:nl_idx]).strip()
    rest = buf[nl_idx + 1 :]
    if not line:
        return None, rest
    return (line, "ndjson"), rest


def run_stdio_bridge(argv: Union[Sequence[str], None] = None) -> int:
    args = list(sys.argv[1:] if argv is None else argv)
    if "--version" in args or "-v" in args or (args and args[0] == "version"):
        sys.stdout.write(f"{VERSION}\n")
        sys.stdout.flush()
        return 0

    if "--help" in args or "-h" in args or (args and args[0] == "help"):
        sys.stdout.write(
            f"pubbias-mcp v{VERSION} ({SERVER_ID})\n"
            f"Zero-dependency Python MCP stdio <-> Streamable HTTP bridge for PubBias (https://pubbias.com).\n\n"
            f"Usage:\n"
            f"  pubbias-mcp [--url <endpoint>] [--version] [--help]\n"
            f"  uvx pubbias [mcp] [--url <endpoint>]\n\n"
            f"Environment:\n"
            f"  PUBBIAS_MCP_URL   Remote Streamable HTTP MCP endpoint (default: {DEFAULT_ENDPOINT})\n"
        )
        sys.stdout.flush()
        return 0

    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
    signal.signal(signal.SIGINT, lambda *_: sys.exit(0))

    session = _BridgeSession(_resolve_endpoint(args))
    stdin_fd = sys.stdin.buffer.fileno()
    buf = bytearray()

    while True:
        chunk = os.read(stdin_fd, 65536)
        eof = len(chunk) == 0
        if chunk:
            buf.extend(chunk)
        while True:
            frame, buf = _extract_next_frame(buf, eof=eof)
            if frame is None:
                break
            payload_bytes, framing = frame
            session.forward_message(payload_bytes, framing)
        if eof:
            break
    return 0


def main() -> None:
    raise SystemExit(run_stdio_bridge())


if __name__ == "__main__":
    main()
