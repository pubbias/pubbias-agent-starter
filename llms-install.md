# Autonomous AI Agent Installation Guide (`llms-install.md`)

This document enables AI coding agents (**Cline**, **Roo Code**, **Claude Code**, **Cursor**, **Windsurf**, and autonomous MCP installers) to configure and verify the **PubBias Clinical Denominator Audit (`com.pubbias/mcp`)** MCP server with **zero user intervention and zero API keys**.

## Prerequisites

- **API Keys Required**: **None** (`100%` free, keyless, read-only public endpoint).
- **Preferred Mode**: Remote **Streamable HTTP** (`https://pubbias.com/mcp`) — requires zero local packages.
- **Fallback Local Stdio Mode**: Python `3.9+` (`uvx pubbias` / `pip install pubbias && pubbias-mcp`), Node.js `v18+` (`npx -y pubbias-mcp`), or Docker.

---

## Step 1: Add PubBias to MCP Client Settings

### Option A (Recommended): Zero-Install Remote Streamable HTTP

For **Cline / Roo Code** (`cline_mcp_settings.json`):

```json
{
  "mcpServers": {
    "pubbias": {
      "type": "streamableHttp",
      "url": "https://pubbias.com/mcp",
      "disabled": false,
      "autoApprove": [
        "search_interventions",
        "get_intervention_audit",
        "audit_nct_trial",
        "audit_publication",
        "get_category_leaderboard",
        "audit_supplement_stack_lite"
      ]
    }
  }
}
```

For **Claude Desktop / Claude Code / Cursor / Windsurf / VS Code** (`mcp.json`):

```json
{
  "mcpServers": {
    "pubbias": {
      "type": "http",
      "url": "https://pubbias.com/mcp"
    }
  }
}
```

### Option B: Local Python `uvx` or Node.js `npx` `stdio` Bridge (for stdio-only MCP hosts)

Using **Python / `uv`** (`pypi:pubbias`, zero runtime dependencies):

```json
{
  "mcpServers": {
    "pubbias": {
      "command": "uvx",
      "args": ["pubbias"]
    }
  }
}
```

Using **Node.js / `npx`** (`npm:pubbias-mcp`, zero runtime dependencies):

```json
{
  "mcpServers": {
    "pubbias": {
      "command": "npx",
      "args": ["-y", "pubbias-mcp"]
    }
  }
}
```

*(From a local clone of `pubbias-agent-starter`, set `"command": "node"` and `"args": ["/absolute/path/to/pubbias-agent-starter/bin/pubbias-mcp.mjs"]`.)*

### Option C: Non-Root Docker Container (`stdio`)

```bash
git clone https://github.com/pubbias/pubbias-agent-starter.git
cd pubbias-agent-starter
docker build -t pubbias-mcp:local .
```

```json
{
  "mcpServers": {
    "pubbias": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "pubbias-mcp:local"]
    }
  }
}
```

---

## Step 2: Post-Installation Verification

After saving the MCP configuration, verify connectivity by calling `audit_nct_trial` with `nct_id: "NCT04664361"` (or test directly via `curl`):

```bash
curl -sS -X POST https://pubbias.com/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"audit_nct_trial","arguments":{"nct_id":"NCT04664361"}}}'
```

**Expected Verification Result**:
- HTTP `200 OK` JSON-RPC response containing `CONFIRMED_GHOST`, `CITED_IN_REVIEWS_ONLY`, `primary_pubs=0`, and `verify=https://pubbias.com/trial/NCT04664361?src=mcp`.
