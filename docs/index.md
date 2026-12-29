# PubBias (`pubbias.com`) — Protocol & SDK Technical Documentation

> *"PubMed indexes the published numerator. PubBias audits the unpublished denominator."*

**PubBias** ([https://pubbias.com](https://pubbias.com)) is an independent, conflict-free statutory clinical trial registry and open bibliometric audit protocol (`v1.2.0`, snapshot `2026-12-25`). It reconciles **5,355** interventional studies (**586,662** deduplicated completed participants across **36** benchmark dietary supplements, longevity molecules, peptides, and consumer devices) registered on **NIH ClinicalTrials.gov API v2** against **6,594+** indexed publications in **PubMed `[si]`**, **Crossref `clinical-trial-number`**, and **EuropePMC `resultType=core`**.

!!! note "Scope & Non-Medical Charter"
    This documentation covers algorithmic rules, API / MCP schemas, and SDK integration for the PubBias protocol. Live entity dossiers, sponsor transparency ledgers, and interactive `#stack=` stress calculators reside exclusively at their canonical web endpoints on **[pubbias.com](https://pubbias.com)**. PubBias is a 100% non-commercial bibliometric audit—providing **zero medical advice**, **zero dosage prescriptions**, and **zero commercial affiliate links**.

---

## Core Empirical Snapshot (`as_of_date = 2026-12-25`)

| Statutory Corpus Dimension | Audited Value | Canonical Verification Surface |
| :--- | :--- | :--- |
| **Unique NIH Interventional Trials** | **5,355** (`3,989` completed auditable) | [pubbias.com](https://pubbias.com) |
| **Completed Participant Denominator** | **586,662** (`2,042/3,989` trials disclosed) | [pubbias.com/methodology](https://pubbias.com/methodology) |
| **Overdue `>24m` Unreported Volume** | **25.0%** participant-weighted (`31.5%` entity median) | [Longevity & Aging Outcome Leaderboard](https://pubbias.com/outcome/cellular-aging-nad-biomarkers) |
| **Intercepted Literature Mirages** | **732** trials with review/protocol-only hits | [NCT04664361 Benchmark Case](https://pubbias.com/trial/NCT04664361) |
| **Permanent Academic Whitepaper DOI** | [`10.5281/zenodo.25664438`](https://doi.org/10.5281/zenodo.25664438) (CC BY 4.0) | [CERN Zenodo Record 25664438](https://zenodo.org/records/25664438) |

---

## Documentation Map

1. **[Five-Tier Primary Result Gate (`L1–L5`)](primary-result-gate.md)** — How PubBias prevents full-text RAG hallucinations by distinguishing verified primary clinical trial outcome publications from recruitment-stage study protocols (`PROTOCOL_ONLY_MIRAGE`), multi-NCT review background tables (`CITED_IN_REVIEWS_ONLY`), preclinical animal studies, and unlinked investigator papers (`PROBABLE_UNLINKED_PUBLICATION`).
2. **[Lag Calibration & Bayesian Shrinkage Math](methodology-and-math.md)** — Empirical piecewise Kaplan-Meier publication-lag weighting $w(\Delta t)$, explicit-denominator truncated-selection Bayesian shrinkage (`401`-point quadrature), the `0–100` Denominator Survival Score, and the Seven Clinical Audit Redlines (`PB-SEAL-V1`).
3. **[Keyless Streamable HTTP `/mcp` & OpenAPI 3.1](mcp-and-openapi.md)** — Zero-key connection guide for Claude Code, Gemini CLI, Cursor, Cline, VS Code Copilot, Antigravity, OCI Docker containers, and direct REST / Markdown mirror queries (`https://pubbias.com/mcp` & [pubbias.com/openapi.json](https://pubbias.com/openapi.json)).
4. **[Python, TypeScript & R SDK Workflows](sdk-python-ts-r.md)** — Zero-dependency Python SDK & CLI ([`pip install pubbias`](https://pypi.org/project/pubbias/)), TypeScript/Deno/Workers math kernel ([`jsr:@pubbias/math`](https://jsr.io/@pubbias/math)), and R biostatistical scripts for `metafor` / systematic review screening.

---

## Representative Canonical Verification Entrypoints

To avoid duplicate indexing across documentation mirrors, inspect full live trial ledgers and interactive Bayesian sliders directly on **[pubbias.com](https://pubbias.com)**:

- **Global 36-Entity Leaderboard & Omni-Search**: [https://pubbias.com](https://pubbias.com)
- **Methodology & Independence Charter**: [https://pubbias.com/methodology](https://pubbias.com/methodology)
- **Zero-Cookie & Zero-PII Privacy Policy**: [https://pubbias.com/privacy](https://pubbias.com/privacy)
- **High-Transparency Anchor Example (`Creatine Monohydrate`)**: [https://pubbias.com/intervention/creatine](https://pubbias.com/intervention/creatine)
- **Commercial Synonym Normalization (`Mitopure -> Urolithin A`)**: [https://pubbias.com/intervention/urolithin-a](https://pubbias.com/intervention/urolithin-a)
- **NAD+ Precursor Denominator Comparison (`NMN` & `Nicotinamide Riboside`)**: [https://pubbias.com/intervention/nmn](https://pubbias.com/intervention/nmn) · [https://pubbias.com/intervention/nicotinamide-riboside](https://pubbias.com/intervention/nicotinamide-riboside)
- **Canonical Review-Table Mirage Regression Case (`NCT04664361`)**: [https://pubbias.com/trial/NCT04664361](https://pubbias.com/trial/NCT04664361)
- **8 Domain-Specific Outcome Leaderboards**: e.g., [Longevity & Aging](https://pubbias.com/outcome/cellular-aging-nad-biomarkers), [Cognition & Neuro](https://pubbias.com/outcome/cognition-memory-neuro), [Muscle & Physical Performance](https://pubbias.com/outcome/muscle-physical-performance)
- **Client-Side `#stack=` Monthly Hype Tax Sandbox**: [https://pubbias.com/#stack=urolithin-a:115,nmn:68,creatine:18](https://pubbias.com/#stack=urolithin-a:115,nmn:68,creatine:18)

---

## Academic Citation (`CITATION.cff`)

- **Technical Note**: *"Auditing the Unpublished Clinical Trial Denominator: A Five-Tier Primary Result Gate and Explicit-Denominator Bayesian Shrinkage Protocol Across 5,355 NIH Interventional Studies"*
- **Version DOI (`v1.2.0`)**: [`10.5281/zenodo.25664438`](https://doi.org/10.5281/zenodo.25664438) · **Concept DOI**: [`10.5281/zenodo.25664437`](https://doi.org/10.5281/zenodo.25664437)
- **Open-Source Starter Repository (MIT)**: [https://github.com/pubbias/pubbias-agent-starter](https://github.com/pubbias/pubbias-agent-starter)
