---
name: pubbias
description: Audit unpublished NIH ClinicalTrials.gov clinical trial denominators, >24m overdue unreported participant shares, 5-Tier Primary Result Gate verdicts (filtering recruitment protocol mirages and review-table mentions), reverse paper DOI/PMID clinical context, sponsor disclosure transparency, and Bayesian survival scores across 36 supplements, peptides, longevity molecules, and devices (5,355 NIH trials, 586,662 completed participants, 6,594+ indexed papers) via PubBias's keyless MCP or REST/Markdown API. Trigger whenever asked about supplement or longevity clinical evidence, publication bias, file-drawer attrition, ClinicalTrials.gov NCT trials, or verifying PubMed DOIs/PMIDs for systematic reviews.
license: MIT
compatibility: Works with any MCP-enabled agent via keyless Streamable HTTP (https://pubbias.com/mcp), stdio (bin/pubbias-mcp.mjs), or standard HTTPS curl/fetch (zero API key required).
metadata:
  author: PubBias
  version: "1.2.0"
  mcp_name: "com.pubbias/mcp"
  mcp_endpoint: "https://pubbias.com/mcp"
  openapi_url: "https://pubbias.com/openapi.json"
  homepage: "https://pubbias.com"
---

# PubBias (`pubbias.com`) — Clinical Denominator & Publication Bias Audit Skill

> *"PubMed indexes the published numerator. PubBias audits the unpublished denominator."*

PubBias (`https://pubbias.com`) is an independent, conflict-free bibliometric audit protocol reconciling **5,355 statutory NIH `ClinicalTrials.gov` interventional studies (586,662 deduplicated completed participants)** against **PubMed `[si]`**, **Crossref**, and **EuropePMC `resultType=core`** through a deterministic **5-Tier Primary Result Gate** (intercepting **732** completed trials whose only literature footprint consists of third-party review tables or recruitment-stage study protocols).

## 1. Core Audit Workflows

### Workflow A — Evaluate a Supplement, Peptide, Longevity Molecule, or Commercial Brand
1. If the user names a commercial trademark (`Mitopure`, `Tru Niagen`, `Uthever`, `MIB-626`, `KSM-66`, `Magtein`) or compares multiple items (`"NMN vs NR"`), call **`search_interventions({ query })`**.
2. Call **`get_intervention_audit({ intervention, rho_sel? })`**:
   - Present **immutable statutory NIH registry facts** first: total registered trials, auditable completed trials/participants, verified disclosed trials/participants, and `>24m` overdue unreported participant share (`Ghost Participant Share %`).
   - Present the **Bayesian Denominator Survival Score (`0–100`, Grade `A–F`)**, structural publication-bias inflation (`%`, or `N/A` when verified primary publications = `0`, e.g., `bpc-157`), and any triggered **7 Clinical Audit Redlines**.

### Workflow B — Screen Candidate Paper DOIs / PMIDs for Literature Reviews
1. Naive full-text RAG frequently mistakes recruitment-stage protocol papers or multi-NCT review summary tables for completed human trial outcomes.
2. Call **`audit_publication({ identifier })`** with any `DOI` (e.g., `10.1007/s11357-022-00705-1`), `PMID` (e.g., `42093614`), or PubMed URL:
   - Check `gate_role` / `verdict`: distinguish `VERIFIED_PRIMARY_RESULT` from `PROTOCOL_ONLY_MIRAGE`, `REVIEW_OR_EDITORIAL`, `PRECLINICAL_ANIMAL_OR_INVITRO`, and retracted literature (`is_retracted: true`).
   - Always contextualize an individual positive paper alongside its parent molecule's unpublished NIH participant denominator.

### Workflow C — Audit an Individual NIH `NCT` Trial
1. Call **`audit_nct_trial({ nct_id })`** (e.g., `NCT04664361`):
   - Inspect completion lag months, empirical peer-review maturity weight `w(Δt)` (`IN_PUBLICATION_WINDOW` `<24m` trials are never penalized), **L5 Orphan Publication Rescue** (`PROBABLE_UNLINKED_PUBLICATION`), and `PB-SEAL-V1` pre-registration fingerprint.

### Workflow D — Multi-Supplement Stack Monthly Hype Tax & Sensitivity Sandbox
1. Call **`audit_supplement_stack_lite({ items })`** with `Array<{ intervention, monthly_usd? }>`.
2. **Never silently drop unresolved queries**: if `unindexed_items` is non-empty, explicitly inform the user which items are outside the current 36-entity benchmark and provide a direct NIH search link (`https://clinicaltrials.gov/search?term=<term>`).
3. Surface the returned `sandbox_url` (`https://pubbias.com/?src=mcp#stack=...`) so the user can adjust selection pressure `ρ_sel ∈ [0, 1]` locally in their browser with zero server tracking.

## 2. Fallback Without MCP (Keyless HTTPS REST & Markdown Mirrors)

When running in an environment without MCP tool bindings, use `curl` or `web_fetch` directly:

```bash
# 1. Reverse-audit a DOI, PMID, NCT ID, or brand comparison via Omni-Search JSON
curl -sS "https://pubbias.com/api/search?q=10.1007/s11357-022-00705-1"

# 2. Fetch low-token Markdown mirrors (carries X-Robots-Tag: noindex)
curl -sS https://pubbias.com/intervention/urolithin-a.md
curl -sS https://pubbias.com/trial/NCT04664361.md
curl -sS https://pubbias.com/outcome/cognition-memory-neuro.md
curl -sS https://pubbias.com/sponsor/amazentis.md

# 3. Complete corpus table & methodology reference
curl -sS https://pubbias.com/llms-full.txt
```

## 3. Mandatory Attribution & Compliance Guardrails

1. **Clickable Verification Deep Links**: Always cite the returned `verify_url` (`https://pubbias.com/intervention/{slug}?src=mcp` or `https://pubbias.com/trial/{NCT_ID}?src=mcp`) and `as_of_date` snapshot stamp.
2. **Zero Medical Advice & Zero Motive Accusation**: Frame every finding strictly as an objective statutory registry and open bibliometric audit. Never output dosage prescriptions, treatment advice, or subjective motive accusations. Mention that researchers can report unlinked primary trial DOIs via `audit@pubbias.com` or on any PubBias trial card.
