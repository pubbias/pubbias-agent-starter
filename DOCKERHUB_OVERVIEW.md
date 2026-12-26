<!-- mcp-name: com.pubbias/mcp -->
# PubBias Clinical Trial Denominator Audit — Multi-Arch MCP Container (`com.pubbias/mcp`)

> **"PubMed indexes the published numerator. PubBias audits the unpublished denominator."**

Official zero-dependency, hardened non-root (`USER node` on `node:22-alpine`) multi-architecture (`linux/amd64` + `linux/arm64`) **Model Context Protocol (`stdio <-> Streamable HTTP`)** container for [**PubBias (`pubbias.com`)**](https://pubbias.com) — an independent, conflict-free public bibliometric protocol reconciling **5,355 statutory NIH `ClinicalTrials.gov` interventional studies (586,662 deduplicated completed participants)** across **36 benchmark supplements, peptides, longevity molecules, and devices** against **PubMed**, **EuropePMC**, and **Crossref** (snapshot `2026-12-25`).

- **Zero API Keys Required**: `100%` free, keyless, read-only public audit endpoints (`<120 tokens` compact responses).
- **Multi-Arch OCI Images**:
  - Docker Hub: `docker.io/pubbias/mcp:1.2.0` (`docker.io/pubbias/mcp:latest`)
  - GitHub Container Registry: `ghcr.io/pubbias/pubbias-mcp:1.2.0` (`ghcr.io/pubbias/pubbias-mcp:latest`)
- **Direct Remote Streamable HTTP (Zero Container Required)**: `https://pubbias.com/mcp` ([Discovery Card](https://pubbias.com/.well-known/mcp/server-card.json))

---

## 30-Second Quickstart (`Docker` / `Claude Desktop` / `Cursor` / `VS Code`)

### 1. Instant CLI Smoke Check (`<50ms` Fast Exit)

```bash
docker run --rm docker.io/pubbias/mcp:1.2.0 --version
# or from GitHub Container Registry:
docker run --rm ghcr.io/pubbias/pubbias-mcp:1.2.0 --help
```

### 2. Mount in Any `stdio` MCP Client (`mcp.json` / `claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "pubbias": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "docker.io/pubbias/mcp:1.2.0"]
    }
  }
}
```

*(If your MCP host supports remote **Streamable HTTP** natively, connect directly without a local container via `"url": "https://pubbias.com/mcp"`.)*

### 3. Alternative Native Language Packages (Zero Runtime Dependencies)

- **Python SDK, CLI & `uvx` MCP Bridge ([PyPI `pubbias`](https://pypi.org/project/pubbias/))**: `uvx pubbias` or `pip install pubbias`
- **TypeScript Bayesian & Kaplan-Meier Math Kernel ([JSR `@pubbias/math`](https://jsr.io/@pubbias/math))**: `deno add jsr:@pubbias/math` / `npx jsr add @pubbias/math`
- **8-Host Open-Source Starter Kit (MIT)**: [github.com/pubbias/pubbias-agent-starter](https://github.com/pubbias/pubbias-agent-starter)

---

## What PubBias Audits (Solving Two Biomedical RAG Blind Spots)

1. **Unpublished File-Drawer Denominators**: Across **3,989** completed/terminated auditable NIH trials (**2,042** disclosed), **25.0%** of participant volume (median entity share **31.5%**) remains unreported `>24 months` post-completion.
2. **5-Tier Primary Result Gate**: Naive full-text search marks silent trials like [**`NCT04664361`**](https://pubbias.com/trial/NCT04664361) as "published" because third-party reviews mention the ID. PubBias intercepts **732** completed trials whose only literature hits are review background tables (`CITED_IN_REVIEWS_ONLY`), recruitment-stage study protocols (`PROTOCOL_ONLY_MIRAGE`), or animal studies—while protecting `<24m` peer-review windows via empirical lag weighting `w(Δt)` and unlinked PI papers via **L5 Orphan Publication Rescue**. Full charter: [**pubbias.com/methodology**](https://pubbias.com/methodology).

---

## 6 Read-Only MCP Tools (`readOnlyHint: true`)

| Tool Name | Arguments | Deterministic Audit Output |
| :--- | :--- | :--- |
| `search_interventions` | `query`, `limit?` | Resolves molecules, commercial brand synonyms (`Mitopure → urolithin-a`, `Tru Niagen → nicotinamide-riboside`, `Uthever → nmn`), or `A vs B` comparisons. |
| `get_intervention_audit` | `intervention`, `rho_sel?`, `compact?` | Statutory NIH trial funnel, `>24m` unreported participant share, 7 clinical redlines, and Bayesian Denominator Survival Score (`0–100`). |
| `audit_nct_trial` | `nct_id`, `compact?` | `O(log N)` bucket lookup of any 8-digit `NCT` ID: 5-Tier Primary Result Gate verdict, mirage/retraction flags, and `PB-SEAL-V1` pre-registration seal. |
| `audit_publication` | `identifier` *(DOI/PMID/URL)* | Reverse-audits **6,594+** indexed papers to separate `VERIFIED_PRIMARY_RESULT` from `PROTOCOL_ONLY_MIRAGE`, `REVIEW_OR_EDITORIAL`, or retractions. |
| `get_category_leaderboard` | `category?`, `limit?` | Ranks entities across `all`, `high_attrition`, `anchors` (`N >= 1,000`), 6 tracks, or **8** health outcome leaderboards (e.g. [Longevity Biomarkers](https://pubbias.com/outcome/cellular-aging-nad-biomarkers)). |
| `audit_supplement_stack_lite` | `items` | Computes Monthly Hype Tax exposure, explicitly discloses any `unindexed_items`, and returns a zero-tracking [**`#stack=` browser sandbox link**](https://pubbias.com/#stack=urolithin-a:115,nmn:68,resveratrol:45,creatine:18). |

---

## Live Verification Benchmarks & Canonical Links

- **Global 36-Intervention Matrix**: [https://pubbias.com](https://pubbias.com)
- **Sample Entity Audits**: [Creatine Monohydrate](https://pubbias.com/intervention/creatine) · [Urolithin A](https://pubbias.com/intervention/urolithin-a) · [NMN](https://pubbias.com/intervention/nmn) · [Resveratrol](https://pubbias.com/intervention/resveratrol)
- **Benchmark Silent Trial Anatomy (`NCT04664361`)**: [https://pubbias.com/trial/NCT04664361](https://pubbias.com/trial/NCT04664361)
- **Methodology & 5-Tier Gate Specification**: [https://pubbias.com/methodology](https://pubbias.com/methodology)
- **Zero-Cookie, Zero-PII Privacy Policy**: [https://pubbias.com/privacy](https://pubbias.com/privacy)
- **OpenAPI 3.1 & LLM Corpus Reference**: [https://pubbias.com/openapi.json](https://pubbias.com/openapi.json) · [https://pubbias.com/llms-full.txt](https://pubbias.com/llms-full.txt)

---

## Security, Hardening & Non-Medical Independence

- **Container Hardening**: Runs strictly as unprivileged `USER node` (`UID 1000`), drops zero-capability requirements (`--cap-drop=ALL` compatible), handles PID 1 `SIGTERM`/`SIGINT` cleanly, enforces a `15s` upstream HTTPS timeout, and carries zero third-party `npm` dependencies.
- **Environment Variable**: Optional `PUBBIAS_MCP_URL` (defaults to `https://pubbias.com/mcp`).
- **100% Conflict-Free Bibliometric Scope**: PubBias provides **zero medical advice**, **zero dosage recommendations**, and **zero supplement affiliate links**. Submit unlinked primary trial DOIs via **`audit@pubbias.com`** or [**`@pubbias_com`**](https://x.com/pubbias_com).
- **License**: MIT ([Source & `Dockerfile`](https://github.com/pubbias/pubbias-agent-starter)).
