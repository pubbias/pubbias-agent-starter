# Keyless Streamable HTTP `/mcp` & OpenAPI 3.1 Integration Guide

PubBias exposes a **100% free, keyless, read-only Machine-First Protocol Layer** engineered for `<120-token` deterministic context efficiency and zero authentication friction.

---

## 1. Protocol Discovery Endpoints (`pubbias.com`)

| Standard / Specification | Live Canonical URL | Purpose |
| :--- | :--- | :--- |
| **Streamable HTTP MCP** | `https://pubbias.com/mcp` | JSON-RPC 2.0 `POST /mcp` (`2025-11-25` / `2025-06-18` / `2025-03-26` / `2024-11-05`) |
| **MCP Discovery & Server Card** | [https://pubbias.com/.well-known/mcp.json](https://pubbias.com/.well-known/mcp.json)<br />[https://pubbias.com/.well-known/mcp/server-card.json](https://pubbias.com/.well-known/mcp/server-card.json) | Official MCP Registry ID `com.pubbias/mcp` (`v1.2.0`) |
| **OpenAPI 3.1 Contract** | [https://pubbias.com/openapi.json](https://pubbias.com/openapi.json) | Full REST + `/mcp` JSON schema (`x-openai-isConsequential: false`) |
| **Agent Skills Discovery RFC 0.2.0** | [https://pubbias.com/.well-known/agent-skills/index.json](https://pubbias.com/.well-known/agent-skills/index.json) | SHA-256 verified `SKILL.md` manifest |
| **A2A v0.3.0 Agent Card** | [https://pubbias.com/.well-known/agent-card.json](https://pubbias.com/.well-known/agent-card.json) | Google / Linux Foundation Agent-to-Agent discovery |
| **LLM Reference Corpus** | [https://pubbias.com/llms.txt](https://pubbias.com/llms.txt) · [https://pubbias.com/llms-full.txt](https://pubbias.com/llms-full.txt) | Single-request Markdown table of all 36 benchmark interventions & formulas |

---

## 2. Quick Setup Across 8 AI Coding & Research Hosts

### Claude Code (Native Plugin Marketplace or Direct HTTP MCP)

```bash
# Option A: Install full plugin + skill from GitHub marketplace
claude plugin marketplace add pubbias/pubbias-agent-starter
claude plugin install pubbias@pubbias

# Option B: Direct keyless Streamable HTTP MCP
claude mcp add --transport http pubbias https://pubbias.com/mcp
```

### Google Gemini CLI, Agent Skills (`skills.sh`), Cursor & VS Code

```bash
# Google Gemini CLI Extension
gemini extensions install https://github.com/pubbias/pubbias-agent-starter

# Universal Agent Skill (Claude Code / Codex / Antigravity / Cursor)
npx skills add pubbias/pubbias-agent-starter
```

For **Cursor** (`.cursor/mcp.json`), **VS Code Copilot**, or **Windsurf**, register the remote Streamable HTTP URL directly:

```json
{
  "mcpServers": {
    "pubbias": {
      "url": "https://pubbias.com/mcp"
    }
  }
}
```

### Local `stdio` Bridge (`uvx`, `pip`, `npx`, or Non-Root OCI Docker)

For desktop MCP hosts that only support `stdio` subprocesses:

```bash
# Python zero-dependency uvx bridge (PyPI: pubbias)
uvx pubbias

# Multi-arch non-root OCI container (Docker Hub DR 93 / GHCR)
docker run -i --rm docker.io/pubbias/mcp:1.2.0
```

---

## 3. The 6 Read-Only MCP Tools (`POST /mcp`)

1. **`search_interventions({ query, limit? })`** — Resolves molecule names, commercial trademarks (`Mitopure`, `Tru Niagen`, `Uthever`, `KSM-66`), or `A vs B` head-to-head queries.
2. **`get_intervention_audit({ intervention, rho_sel?, compact? })`** — Returns immutable statutory NIH denominator counts, `>24m` unreported participant share, 7 clinical audit redlines, Bayesian Survival Score (`0–100`), and canonical verification URL.
3. **`audit_nct_trial({ nct_id, compact? })`** — `O(log N)` raw-text binary bucket slice for any 8-digit `NCT` trial (e.g., `NCT04664361`), returning Five-Tier Primary Result Gate classification and `PB-SEAL-V1` fingerprint.
4. **`audit_publication({ identifier })`** — Reverse-verifies any `DOI`, `PMID`, or PubMed URL against 7,400+ indexed publications and their parent trial denominators.
5. **`get_category_leaderboard({ category?, limit? })`** — Ranks interventions across `all`, `anchors` (`N >= 1,000`), `high_attrition`, 6 tracks, or 8 health outcome domains.
6. **`audit_supplement_stack_lite({ items })`** — Computes baseline Monthly Hype Tax exposure, explicitly surfaces `unindexed_items` without silent omission, and returns a zero-tracking `https://pubbias.com/#stack=...&src=mcp` browser sandbox deep link.

### Direct `curl` JSON-RPC 2.0 Example

```bash
curl -sS -X POST https://pubbias.com/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "audit_nct_trial",
      "arguments": { "nct_id": "NCT04664361", "compact": true }
    }
  }'
```

---

## 4. Keyless REST API & Markdown Mirrors (`CORS: *`)

All `GET /api/*` endpoints return `Access-Control-Allow-Origin: *` for browser sandboxes, notebooks, and Hugging Face Spaces:

- `GET https://pubbias.com/api/manifest` — Global corpus totals, 8 outcome domains, and 36-intervention leaderboard.
- `GET https://pubbias.com/api/interventions/{slug}?view=summary` — `<5 KB` summary dossier (`default`, `head`, `summary`, or `full`).
- `GET https://pubbias.com/api/interventions/{slug}/trials?status=ghosts&limit=25&offset=0` — Paginated trial ledger filtered by `all | ghosts | disclosed | window | ongoing | exempt`.
- `GET https://pubbias.com/api/trials/{nct_id}` — Single-trial `O(log N)` bucket lookup (e.g., `NCT04664361`).
- `GET https://pubbias.com/api/publications?q={DOI_or_PMID}` — Reverse paper gate verification (e.g., `10.1007/s11357-022-00705-1`).
- `GET https://pubbias.com/api/outcomes/{outcome_slug}` — Domain-specific subset rankings (e.g., `cellular-aging-nad-biomarkers`).
- `GET https://pubbias.com/api/sponsors` & `/api/sponsors/{slug}` — Top 150 clinical trial sponsor disclosure cards.
- `GET https://pubbias.com/api/search?q={query}` — Unified omni-search across brands, molecules, `NCT` IDs, `DOI`/`PMID`s, outcomes, and sponsors.
- **Markdown Mirrors (`X-Robots-Tag: noindex`)**: Append `.md` to any canonical entity path (`/intervention/nmn.md`, `/trial/NCT04664361.md`, `/methodology.md`) or send `Accept: text/markdown`.
