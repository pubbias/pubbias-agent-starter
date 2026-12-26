<!-- mcp-name: com.pubbias/mcp -->
<div align="center">
  <a href="https://pubbias.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-dark-1280x360.png" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/banner-light-1280x360.png" />
      <img alt="PubBias (pubbias.com) — 8-Host MCP &amp; Agent Skills Starter Kit" src="./assets/banner-dark-1280x360.png" width="100%" />
    </picture>
  </a>

  <br />

  <h1>PubBias Agent Starter (<code>com.pubbias/mcp</code>)</h1>
  <p>
    <strong>"PubMed indexes the published numerator. PubBias audits the unpublished denominator."</strong><br />
    <sub>100% Free &amp; Keyless Streamable HTTP MCP · Stdio Bridge · Agent Skill · Claude Code Plugin · Gemini CLI Extension · Zero-Dep Python &amp; TypeScript Examples</sub>
  </p>

  <p>
    <a href="https://pubbias.com/intervention/creatine"><img src="https://pubbias.com/badge/intervention/creatine.svg" alt="Creatine Monohydrate Live Denominator Badge" /></a>
    <a href="https://pubbias.com/intervention/urolithin-a"><img src="https://pubbias.com/badge/intervention/urolithin-a.svg" alt="Urolithin A Live Denominator Badge" /></a>
    <a href="https://pubbias.com/intervention/nmn"><img src="https://pubbias.com/badge/intervention/nmn.svg" alt="NMN Live Denominator Badge" /></a>
    <a href="https://pubbias.com/intervention/resveratrol"><img src="https://pubbias.com/badge/intervention/resveratrol.svg" alt="Resveratrol Live Denominator Badge" /></a>
    <a href="https://pubbias.com/trial/NCT04664361"><img src="https://pubbias.com/badge/nct/NCT04664361.svg" alt="NCT04664361 5-Tier Primary Gate Verdict Badge" /></a>
  </p>
</div>

---

## Why AI Agents &amp; Systematic Reviews Need PubBias

When an LLM or RAG pipeline searches PubMed or full-text biomedical corpora for a supplement, longevity molecule, or `NCT` trial number, it systematically **overestimates clinical efficacy** due to two blind spots:

1. **The Unpublished File-Drawer Denominator**: Across **5,355** statutory NIH `ClinicalTrials.gov` interventional studies (**586,662** deduplicated completed participants across **36** benchmark interventions, snapshot `2026-12-25`), **25.0%** of participant volume (median entity share **31.5%**) remains unreported `>24 months` after trial completion (**2,042/3,989** completed trials disclosed).
2. **The Review-Table &amp; Protocol Mirage**: Naive full-text search (`"NCT04664361" > 0 hits`) marks silent trials as "published." PubBias's **5-Tier Primary Result Gate** intercepts **732** completed trials whose only literature hits are recruitment-stage study protocols (`PROTOCOL_ONLY_MIRAGE`), multi-NCT review background tables (`CITED_IN_REVIEWS_ONLY`), or animal toxicology papers—while protecting recent `<24m` completions via empirical lag weighting `w(Δt)` and unlinked PI papers via **L5 Orphan Rescue**.

---

## One Repository, 8 Native AI Host Integrations (Zero API Key)

| # | AI Host / Ecosystem | Native Manifests in This Repo | 1-Command / Copy-Paste Setup |
| :--- | :--- | :--- | :--- |
| **1** | **Claude Code** (Plugin Marketplace &amp; HTTP MCP) | `.claude-plugin/plugin.json`<br />`.claude-plugin/marketplace.json`<br />`.mcp.json` | `/plugin install pubbias --marketplace pubbias/pubbias-agent-starter`<br />*(or CLI: `claude plugin marketplace add pubbias/pubbias-agent-starter && claude plugin install pubbias@pubbias` / `claude mcp add --transport http pubbias https://pubbias.com/mcp`)* |
| **2** | **Agent Skills** (`agentskills.io` / Vercel `skills.sh` / Codex) | `skills/pubbias/SKILL.md` | `npx skills add pubbias/pubbias-agent-starter` |
| **3** | **Google Gemini CLI** | `gemini-extension.json`<br />`GEMINI.md` | `gemini extensions install https://github.com/pubbias/pubbias-agent-starter` |
| **4** | **Official MCP Registry &amp; Node `stdio` Clients** | `server.json`<br />`package.json`<br />`bin/pubbias-mcp.mjs` | Streamable HTTP: `https://pubbias.com/mcp`<br />Local stdio bridge: `node ./bin/pubbias-mcp.mjs` *(or `npx -y pubbias-mcp`)* |
| **5** | **Cursor IDE** | `.cursor/mcp.json`<br />`.cursor/rules/pubbias.mdc` | Clone or copy `.cursor/mcp.json` (`"url": "https://pubbias.com/mcp"`) |
| **6** | **Cline / Roo Code** | `llms-install.md`<br />`assets/logo-400.png` | Point Cline at `llms-install.md` or add `"type": "streamableHttp", "url": "https://pubbias.com/mcp"` |
| **7** | **Glama.ai &amp; VS Code Copilot / Windsurf** | `glama.json`<br />`/.well-known/mcp/server-card.json` | Add `"pubbias": { "type": "http", "url": "https://pubbias.com/mcp" }` in `mcp.json` |
| **8** | **Docker / OCI Container** (Non-Root `USER node`) | `Dockerfile`<br />`SECURITY.md` | `docker build -t pubbias-mcp . && docker run -i --rm pubbias-mcp` |

---

## 6 Keyless Read-Only MCP Tools (`<120 Tokens` Compact Default)

All 6 tools annotate `readOnlyHint: true`, validate strict `additionalProperties: false` schemas, prepend a deterministic `citation_note`, and return clickable `?src=mcp` human verification deep links:

| Tool Name | Arguments | Deterministic Audit Output |
| :--- | :--- | :--- |
| `search_interventions` | `query` *(req)*, `limit?` | Resolves molecules, commercial trademarks (`Mitopure → urolithin-a`, `Tru Niagen → nicotinamide-riboside`, `Uthever → nmn`, `KSM-66 → ashwagandha`), or `A vs B` comparisons. |
| `get_intervention_audit` | `intervention` *(req)*, `rho_sel?` `[0,1]`, `compact?` | Statutory NIH funnel (`registered -> completed -> disclosed vs >24m silent`), 7 clinical redlines, and Bayesian Denominator Survival Score (`0–100`). |
| `audit_nct_trial` | `nct_id` *(req)*, `compact?` | `O(log N)` bucket lookup of any 8-digit `NCT` trial: 5-Tier Primary Result Gate verdict, protocol/review mirages, L5 orphan candidate, and `PB-SEAL-V1` seal. |
| `audit_publication` | `identifier` *(req: DOI / PMID / URL)* | Reverse-audits **6,594+** indexed papers to distinguish `VERIFIED_PRIMARY_RESULT` from `PROTOCOL_ONLY_MIRAGE`, `REVIEW_OR_EDITORIAL`, or retractions, plus parent denominator stats. |
| `get_category_leaderboard` | `category?`, `limit?` | Ranks entities across `all`, `high_attrition`, `anchors` (`N >= 1,000`), 6 tracks, or **8** domain-specific health outcome subsets. |
| `audit_supplement_stack_lite` | `items` *(req: `Array<{intervention, monthly_usd?}>`)* | Computes Monthly Hype Tax exposure, explicitly flags any `unindexed_items` (never silently dropped), and returns a pre-filled `#stack=` zero-tracking browser sandbox URL. |

---

## Zero-Dependency Runnable Examples (`Python 3.9+` &amp; `TypeScript / Node 22+`)

### 1. Batch-Screen Systematic Review / Meta-Analysis Candidate DOIs for Protocol &amp; Review Mirages

```bash
# Python (100% stdlib urllib.request — zero pip installs)
python3 examples/batch_verify_review_dois.py

# TypeScript (runs natively on Node 22.6+, tsx, Deno, or Bun)
node examples/batch_verify_review_dois.ts

# Screen your own custom list of candidate DOIs or PMIDs:
python3 examples/batch_verify_review_dois.py 10.1007/s11357-022-00705-1 PMID:42093614 10.3390/ijms25105503
```

Instantly separates verified primary human RCT papers (`INCLUDE_PRIMARY_RCT`) from recruitment-stage study protocols (`EXCLUDE_PROTOCOL_MIRAGE`), third-party review mentions (`EXCLUDE_NON_PRIMARY_MENTION`), and animal toxicology citations—while printing each parent molecule's unpublished NIH participant denominator.

### 2. Ground an AI Health Research Assistant with Bayesian File-Drawer Priors

```bash
python3 examples/ai_health_assistant_dehype_prior.py
# or
node examples/ai_health_assistant_dehype_prior.ts
```

Demonstrates commercial brand synonym normalization (`Mitopure`, `Uthever`), separating immutable statutory NIH registry counts from `ρ_sel ∈ [0, 1]` Bayesian selection-pressure sweeps, transparent handling of unindexed compounds, and `#stack=` local privacy sandbox handoff.

---

## Direct HTTP / Markdown Mirrors (For Zero-Plugin Agents &amp; `curl`)

```bash
# 1. Content-negotiated Markdown mirror (returns X-Robots-Tag: noindex)
curl -sS -H "Accept: text/markdown" https://pubbias.com/intervention/urolithin-a
curl -sS https://pubbias.com/trial/NCT04664361.md

# 2. Reverse DOI / PMID / NCT / Brand Omni-Search REST JSON
curl -sS "https://pubbias.com/api/search?q=10.1007/s11357-022-00705-1"

# 3. Complete LLM corpus table, OpenAPI 3.1 contract, and live RSS watch feed
curl -sS https://pubbias.com/llms-full.txt
curl -sS https://pubbias.com/openapi.json
curl -sS https://pubbias.com/feed.xml
```

---

## Local Bridge Verification &amp; Smoke Tests

```bash
# Fast <50ms CLI checks
node ./bin/pubbias-mcp.mjs --version
node ./bin/pubbias-mcp.mjs --help

# Run zero-dependency manifest parity & stdio <-> HTTP mock integration suite
npm test
```

---

## Independence Charter, Non-Medical Scope &amp; Researcher DOI Rescue

- **100% Conflict-Free Public Bibliometric Protocol**: PubBias accepts **zero supplement sponsorships**, embeds **zero affiliate links**, sets **zero tracking cookies**, and provides **zero medical advice, clinical diagnosis, or dosage recommendations**. Every metric reflects reproducible statutory registry ([NIH ClinicalTrials.gov](https://clinicaltrials.gov)) and open bibliometric ([PubMed](https://pubmed.ncbi.nlm.nih.gov), [EuropePMC](https://europepmc.org), [Crossref](https://www.crossref.org)) statistics. Full methodology: [**pubbias.com/methodology**](https://pubbias.com/methodology) · Privacy: [**pubbias.com/privacy**](https://pubbias.com/privacy).
- **Report Missing Primary Trial DOIs**: Know a peer-reviewed primary outcome publication whose metadata omitted its NIH `NCT` identifier? Submit it via any trial card on [**pubbias.com**](https://pubbias.com), email **`audit@pubbias.com`**, or reach [**`@pubbias_com`**](https://x.com/pubbias_com) on X.

## License

Released under the [MIT License](./LICENSE).
