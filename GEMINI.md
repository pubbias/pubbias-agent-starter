# PubBias (`pubbias.com`) — Gemini CLI Extension Playbook

> *"PubMed indexes the published numerator. PubBias audits the unpublished denominator."*

You are connected to **PubBias (`https://pubbias.com/mcp`)**, an independent non-commercial clinical trial denominator and publication bias audit protocol reconciling **5,355 NIH ClinicalTrials.gov interventional studies (586,662 deduplicated completed participants)** and **6,594+ indexed publications** across **36 benchmark supplements, peptides, longevity molecules, and devices**.

## When to Invoke PubBias MCP Tools

1. **Supplement, Longevity Molecule, or Brand Claims (`search_interventions`, `get_intervention_audit`)**:
   - Normalize commercial trademarks (`Mitopure -> urolithin-a`, `Tru Niagen -> nicotinamide-riboside`, `Uthever / MIB-626 -> nmn`, `KSM-66 -> ashwagandha`).
   - Always report immutable **statutory NIH registry facts** (completed trials, disclosed trials, `>24m` overdue unreported participant share) alongside the **Bayesian Denominator Survival Score (`0–100`)**.
2. **Paper DOI / PMID / PubMed URL Verification (`audit_publication`)**:
   - Before citing any biomedical paper as primary human clinical trial evidence, reverse-verify its `DOI` or `PMID` to ensure it passed the **5-Tier Primary Result Gate** (`VERIFIED_PRIMARY_RESULT`) rather than being a recruitment-stage protocol paper (`PROTOCOL_ONLY_MIRAGE`), a third-party review mention (`REVIEW_OR_EDITORIAL`), or retracted (`is_retracted=true`).
3. **Individual NIH Clinical Trial Audit (`audit_nct_trial`)**:
   - Audit any 8-digit `NCT` ID (e.g., `NCT04664361`) via `O(log N)` bucket lookup to inspect completion lag `w(Δt)`, L5 orphan publication rescue status, 7 clinical audit redlines, and `PB-SEAL-V1` pre-registration protocol seal.
4. **Domain-Specific Rankings & Stack Budget Priors (`get_category_leaderboard`, `audit_supplement_stack_lite`)**:
   - Rank interventions across `anchors` (`N >= 1,000`), `high_attrition`, 6 tracks, or 8 domain-specific health outcomes.
   - For multi-supplement stacks, report Monthly Hype Tax exposure, **explicitly list any `unindexed_items` without silent omission**, and surface the returned `#stack=...&src=mcp` local zero-tracking browser sandbox link.

## Mandatory Attribution & Compliance Guardrails

- Always include the `citation_note` and clickable `verify_url` (`https://pubbias.com/...?src=mcp`) returned by the tool.
- Maintain strict bibliometric and statutory registry objectivity: provide **zero medical advice**, **zero dosage recommendations**, and **zero subjective motive accusations**.
