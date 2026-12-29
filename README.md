<!-- mcp-name: com.pubbias/mcp -->
<div align="center">
  <a href="https://pubbias.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/pubbias/pubbias-agent-starter/main/assets/banner-dark-1280x360.png" />
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/pubbias/pubbias-agent-starter/main/assets/banner-light-1280x360.png" />
      <img alt="PubBias (pubbias.com) — Python SDK, 8-Host MCP &amp; Agent Skills Starter Kit" src="https://raw.githubusercontent.com/pubbias/pubbias-agent-starter/main/assets/banner-dark-1280x360.png" width="100%" />
    </picture>
  </a>

  <br />

  <h1>PubBias Python SDK &amp; 8-Host Agent Starter (<code>com.pubbias/mcp</code>)</h1>
  <p>
    <strong>"PubMed indexes the published numerator. PubBias audits the unpublished denominator."</strong><br />
    <sub>Zero-Dependency Python SDK &amp; CLI (<code>pip install pubbias</code> · <code>uvx pubbias</code>) · Keyless Streamable HTTP MCP · Agent Skill · Claude Code Plugin · Gemini CLI Extension</sub>
  </p>

  <p>
    <a href="https://pubbias.com/intervention/creatine"><img src="https://pubbias.com/badge/intervention/creatine.svg" alt="Creatine Monohydrate Live Denominator Badge" /></a>
    <a href="https://pubbias.com/intervention/urolithin-a"><img src="https://pubbias.com/badge/intervention/urolithin-a.svg" alt="Urolithin A Live Denominator Badge" /></a>
    <a href="https://pubbias.com/intervention/nmn"><img src="https://pubbias.com/badge/intervention/nmn.svg" alt="NMN Live Denominator Badge" /></a>
    <a href="https://pubbias.com/intervention/resveratrol"><img src="https://pubbias.com/badge/intervention/resveratrol.svg" alt="Resveratrol Live Denominator Badge" /></a>
    <a href="https://pubbias.com/trial/NCT04664361"><img src="https://pubbias.com/badge/nct/NCT04664361.svg" alt="NCT04664361 5-Tier Primary Gate Verdict Badge" /></a>
    <a href="https://glama.ai/mcp/servers/pubbias/pubbias-agent-starter"><img src="https://glama.ai/mcp/servers/pubbias/pubbias-agent-starter/badges/score.svg" alt="pubbias/pubbias-agent-starter MCP server" /></a>
    <a href="https://glama.ai/mcp/connectors/com.pubbias/mcp"><img src="https://glama.ai/mcp/connectors/com.pubbias/mcp/badges/score.svg" alt="PubBias MCP connector" /></a>
    <a href="https://colab.research.google.com/github/pubbias/pubbias-agent-starter/blob/main/notebooks/pubbias_doi_audit_and_dehype_demo.ipynb"><img src="https://colab.research.google.com/assets/colab-badge.svg" alt="Open PubBias DOI Audit &amp; Bayesian De-Hype Demo in Google Colab" /></a>
    <a href="https://www.tensorblock.co/mcp/servers/github-pubbias-pubbias-agent-starter-73b1b33e"><img src="https://mcp-index.tensorblock.co/v1/servers/github-pubbias-pubbias-agent-starter-73b1b33e/badge.svg" alt="Indexed on TensorBlock MCP Index" /></a>
  </p>

  <p>
    <sub>
      <a href="https://pubbias.github.io/pubbias-agent-starter/"><strong>Protocol &amp; SDK Docs (GitHub Pages)</strong></a> ·
      <a href="https://pubbias.readthedocs.io/en/latest/"><strong>Read the Docs</strong></a> ·
      <a href="https://huggingface.co/spaces/pubbias/clinical-denominator-verifier"><strong>Hugging Face Static Space</strong></a> ·
      <a href="https://www.postman.com/pubbias-protocol/pubbias-clinical-denominator-and-doi-audit/overview"><strong>Postman Public API Workspace</strong></a> ·
      <a href="https://app.swaggerhub.com/apis-docs/pubbiasresearch/pubbias-clinical-denominator-audit/1.2.0"><strong>SwaggerHub OpenAPI 3.1</strong></a>
    </sub>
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
| **4** | **Official MCP Registry, Python `uvx` &amp; Node `stdio`** | `server.json`<br />`pyproject.toml` (`pubbias`)<br />`package.json` (`pubbias-mcp`) | Streamable HTTP: `https://pubbias.com/mcp`<br />Python stdio: `uvx pubbias` *(or `pip install pubbias && pubbias-mcp`)*<br />Node stdio: `npx -y pubbias-mcp` |
| **5** | **Cursor IDE** | `.cursor/mcp.json`<br />`.cursor/rules/pubbias.mdc` | Clone or copy `.cursor/mcp.json` (`"url": "https://pubbias.com/mcp"`) |
| **6** | **Cline / Roo Code** | `llms-install.md`<br />`assets/logo-400.png` | Point Cline at `llms-install.md` or add `"type": "streamableHttp", "url": "https://pubbias.com/mcp"` |
| **7** | **Glama.ai &amp; VS Code Copilot / Windsurf** | `glama.json`<br />`/.well-known/mcp/server-card.json` | Add `"pubbias": { "type": "http", "url": "https://pubbias.com/mcp" }` in `mcp.json` ([Glama Server](https://glama.ai/mcp/servers/pubbias/pubbias-agent-starter) · [Glama Connector](https://glama.ai/mcp/connectors/com.pubbias/mcp)) |
| **8** | **Docker / Multi-Arch OCI Container** (`linux/amd64` + `linux/arm64`, `USER node`) | `Dockerfile`<br />`DOCKERHUB_OVERVIEW.md`<br />`SECURITY.md` | `docker run -i --rm docker.io/pubbias/mcp:1.2.0`<br />*(or GHCR: `docker run -i --rm ghcr.io/pubbias/pubbias-mcp:1.2.0`)* |

> **Inspect &amp; Test Online Before Installing**: Browse all 6 read-only tool schemas, verify container &amp; quality scores on [Glama MCP Servers (`pubbias/pubbias-agent-starter`)](https://glama.ai/mcp/servers/pubbias/pubbias-agent-starter) and [Glama Remote Connectors (`com.pubbias/mcp`)](https://glama.ai/mcp/connectors/com.pubbias/mcp), or run live keyless requests in your browser via [Glama MCP Inspector](https://glama.ai/mcp/inspector).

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

## Official Python SDK &amp; CLI (`pip install pubbias` · Zero Dependencies)

`pubbias` uses **100% Python `3.9+` standard library** (`dependencies = []`) — zero transitive supply-chain bloat and zero API keys:

```bash
pip install pubbias

# Terminal CLI audit commands
pubbias intervention Mitopure
pubbias nct NCT04664361
pubbias doi 10.1007/s11357-022-00705-1 10.1017/s0007114526107302 10.3390/ijms25105503
pubbias stack urolithin-a:115,nmn:68,creatine:18

# Run directly as a stdio MCP server via uvx (zero persistent install)
uvx pubbias
# or explicit bridge binary:
uvx --from pubbias pubbias-mcp
```

```python
from pubbias import (
    audit_intervention,
    audit_nct,
    bayesian_shrinkage,
    build_stack_sandbox_url,
    verify_doi_batch,
)

# 1. Resolve commercial brand ("Mitopure" -> "urolithin-a") & audit NIH denominator
ua = audit_intervention("Mitopure", rho_sel=0.70)
print(ua["statutory_registry_facts"], ua["bayesian_selection_model"], ua["verify_url"])

# 2. O(log N) bucket audit of an 8-digit NIH ClinicalTrials.gov trial
trial = audit_nct("NCT04664361")
print(trial["trial"]["lag_tier"], trial["trial"]["publication_outcome"], trial["verify_url"])

# 3. Batch-screen systematic review / meta-analysis candidate DOIs & PMIDs
screen = verify_doi_batch([
    "10.1007/s11357-022-00705-1",  # -> INCLUDE_PRIMARY_RCT
    "10.1017/s0007114526107302",   # -> EXCLUDE_PROTOCOL_MIRAGE
    "10.3390/ijms25105503",        # -> EXCLUDE_REVIEW_OR_EDITORIAL
])
print(screen["included_primary_count"], screen["excluded_mirage_or_secondary_count"])

# 4. Offline explicit-denominator Bayesian file-drawer shrinkage (zero network required)
posterior = bayesian_shrinkage(
    pub_trials=[{"n": 30, "d_hat": 0.62}, {"n": 66, "d_hat": 0.58}],
    silent_trials=[{"n": 131, "lag_months": 48.0}, {"n": 80, "lag_months": 30.0}],
    rho_sel=0.70,
)
print(posterior["pubbias_survival_score"], posterior["hype_inflation_pct"])

# 5. Generate browser-local zero-tracking Monthly Hype Tax sandbox deep link (#stack=...&src=pypi)
print(build_stack_sandbox_url([("Mitopure", 115), ("Uthever", 68), ("creatine", 18)]))
```

---

## Official TypeScript / JavaScript Math Kernel ([`jsr:@pubbias/math`](https://jsr.io/@pubbias/math) · Zero Dependencies)

[`@pubbias/math`](https://jsr.io/@pubbias/math) ([source in `packages/math/`](https://github.com/pubbias/pubbias-agent-starter/tree/main/packages/math)) ships the exact `<0.2ms` TypeScript math kernel running inside `pubbias.com`'s browser sandbox and Cloudflare Workers edge—compiled with `isolatedDeclarations: true` across **Deno, Node.js, Cloudflare Workers, Bun, and Web Browsers**:

```bash
deno add jsr:@pubbias/math
# or via Node / Bun / pnpm:
npx jsr add @pubbias/math
npm install @pubbias/math
```

```ts
import {
  classifyMaturityTier,
  computeDehypeMetrics,
  computeStackHypeTax,
  maturityWeight,
  trialSmdSe,
} from "@pubbias/math";

const wLag = maturityWeight(49.48); // 0.9274 -> classifyMaturityTier(49.48) === "CONFIRMED_GHOST"
const audit = computeDehypeMetrics({
  pub_trials: [{ n: 48, d_hat: 0.54, sigma: trialSmdSe(48) }],
  silent_trials: [{ nct_id: "NCT04664361", n: 131, sigma: trialSmdSe(131), w: wLag }],
  disclosed_participants: 48,
  silent_weighted_participants: 131 * wLag,
  independent_disclosed_trials: 1,
  total_disclosed_trials: 1,
  prospective_share: 0.8,
  hard_endpoint_share: 0.5,
  redline_penalty: 5.0,
});
const stack = computeStackHypeTax([
  { slug: "urolithin-a", monthly_usd: 115, survival_score: audit.pubbias_survival_score },
  { slug: "creatine", monthly_usd: 18, survival_score: 81.5 },
]);
console.log(audit.pubbias_survival_score, stack.monthly_hype_tax_usd, stack.sandbox_url);
```

---

## Zero-Dependency Runnable Examples &amp; 1-Click Google Colab Notebook (`Python 3.9+` &amp; `TypeScript / Node 22+`)

### 0. Interactive Pre-Executed Jupyter Notebook (`Open in Google Colab` &amp; Kaggle Benchmark)

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/pubbias/pubbias-agent-starter/blob/main/notebooks/pubbias_doi_audit_and_dehype_demo.ipynb)

- **Notebook Path**: [`notebooks/pubbias_doi_audit_and_dehype_demo.ipynb`](https://github.com/pubbias/pubbias-agent-starter/blob/main/notebooks/pubbias_doi_audit_and_dehype_demo.ipynb) · **Kaggle Open-Science Benchmark Dataset (`CC BY 4.0` · DR 92)**: [`https://www.kaggle.com/datasets/pubbiasresearch/nih-clinical-trial-publication-bias-benchmark`](https://www.kaggle.com/datasets/pubbiasresearch/nih-clinical-trial-publication-bias-benchmark)
- Ships **pre-executed (`nbformat 4.5`)** with 3 embedded high-DPI figures: (1) statutory completed participant denominator funnels across clinical anchors vs. high-attrition longevity compounds, (2) live 5-Tier Primary Result Gate `NCT04664361` &amp; batch `DOI` mirage screening, (3) empirical lag curve `w(Δt)` + continuous `ρ_sel ∈ [0, 1]` Bayesian shrinkage trajectories, and (4) Top 150 academic vs. commercial sponsor disclosure audit + zero-cookie `#stack=` Monthly Hype Tax sandbox deep-link.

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

## Academic Citation (`CITATION.cff` · CERN Zenodo Permanent DOI)

If you use PubBias, its Five-Tier Primary Result Gate, or its explicit-denominator Bayesian survival scores in academic meta-research, systematic reviews, or AI systems, please cite our open-access CERN Zenodo technical note (or click GitHub's **"Cite this repository"** card in the right sidebar):

- **Technical Note (CERN Zenodo · CC BY 4.0)**: *"Auditing the Unpublished Clinical Trial Denominator: A Five-Tier Primary Result Gate and Explicit-Denominator Bayesian Shrinkage Protocol Across 5,355 NIH Interventional Studies"*
- **Permanent Version DOI (`v1.2.0`)**: [**`10.5281/zenodo.25664438`**](https://doi.org/10.5281/zenodo.25664438) · [Zenodo Record (`25664438`)](https://zenodo.org/records/25664438)
- **Concept DOI (All Versions)**: [**`10.5281/zenodo.25664437`**](https://doi.org/10.5281/zenodo.25664437)
- **Center for Open Science (`OSF.io`) Open-Ended Registration &amp; DataCite DOI**: [**`10.17605/OSF.IO/E3WCB`**](https://doi.org/10.17605/OSF.IO/E3WCB) · [OSF Registry (`e3wcb`)](https://osf.io/e3wcb)

```bibtex
@techreport{pubbias2026denominator,
  author      = {{PubBias Research}},
  title       = {Auditing the Unpublished Clinical Trial Denominator: A Five-Tier Primary Result Gate and Explicit-Denominator Bayesian Shrinkage Protocol Across 5,355 NIH Interventional Studies},
  institution = {PubBias Clinical Denominator Audit Protocol},
  year        = {2026},
  month       = {12},
  version     = {1.2.0},
  doi         = {10.5281/zenodo.25664438},
  url         = {https://doi.org/10.5281/zenodo.25664438}
}
```

## License

Released under the [MIT License](https://github.com/pubbias/pubbias-agent-starter/blob/main/LICENSE).
