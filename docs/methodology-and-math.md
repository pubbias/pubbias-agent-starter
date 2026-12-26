# Publication-Lag Calibration & Explicit-Denominator Bayesian Shrinkage

Full interactive methodology notes, live parameter sensitivity sliders (`ρ_sel ∈ [0, 1]`), and the independence charter are published at **[https://pubbias.com/methodology](https://pubbias.com/methodology)** and archived under CERN Zenodo DOI **[`10.5281/zenodo.25664438`](https://doi.org/10.5281/zenodo.25664438)**.

---

## 1. Empirical Publication-Lag Maturity Weight `w(Δt)`

Peer review and journal production require substantial elapsed time after a clinical trial's `primaryCompletionDate`. Across disclosed trials in the PubBias corpus, observed completion-to-publication lag exhibits:

- **25th Percentile (`P25`)**: `18.0` months
- **Median (`P50`)**: `30.0` months
- **75th Percentile (`P75`)**: `42.0` months

To avoid misclassifying recently completed trials currently undergoing peer review, PubBias maps each unreported completed trial's elapsed post-completion lag $\Delta t$ (in months) onto a continuous piecewise empirical maturity weight $w(\Delta t) \in [0, 1]$ and three transparent status tiers:

| Post-Completion Elapsed Months `Δt` | Lag Status Tier | Attrition Handling |
| :--- | :--- | :--- |
| **`Δt < 24 months`** | `IN_PUBLICATION_WINDOW` | Protected peer-review grace window; excluded from overdue ghost counts and weighted conservatively along the empirical onset curve. |
| **`24 <= Δt <= 36 months`** | `OVERDUE_UNREPORTED` | Past statutory FDAAA / WHO 12–24 month disclosure benchmarks; weighted proportionally by empirical cumulative publication probability $w(\Delta t)$. |
| **`Δt > 36 months`** | `CONFIRMED_GHOST` | Long-term unreported denominator ($w(\Delta t) \to 1.0$ beyond `60` months). |

*Withdrawn trials with zero enrolled participants (`enrollment == 0`, `WITHDRAWN_ZERO_ENROLLMENT`) are excluded from the auditable participant denominator.*

---

## 2. Explicit-Denominator Truncated-Selection Bayesian Model

Standard publication-bias estimators (such as Funnel Plot Egger regression or Trim-and-Fill) attempt to *guess* how many unpublished studies exist from the asymmetry of published papers alone—failing when an intervention has only 2–5 small positive trials and 10+ silent registered trials.

Because NIH `ClinicalTrials.gov` reveals the **exact sample size $n_j$ and completion lag $\Delta t_j$ of every registered silent trial**, PubBias evaluates the joint posterior over the true standardized mean effect $\mu$ directly on a deterministic `401`-point quadrature grid $\mu \in [-1.5, 2.5]$:

1. **Disclosed Trial Likelihood**: Each verified primary outcome study $i \in \mathcal{D}$ contributes normal observation density $\hat{d}_i \sim \mathcal{N}(\mu, \sigma_i^2 + \tau^2)$ with effective standard error $\sigma_i = \sqrt{4 / n_i}$.
2. **Explicit Unreported Denominator Selection Factor**: Each silent completed trial $j \in \mathcal{S}$ (with maturity weight $w_j = w(\Delta t_j)$ and selection pressure $\rho_{\text{sel}} \in [0, 1]$, default benchmark $\rho_{\text{sel}} = 0.70$) contributes an explicit non-publication survival term modeling the probability that trial $j$ failed to cross the two-sided $\alpha = 0.05$ significance threshold ($z_{\text{crit}} = 1.96$):
   `L_silent(j | μ, ρ_sel) = 1 - ρ_sel * w_j * P(|Z_j| >= 1.96 | μ, σ_j)`
3. **Dual-End Numerical Parity (`<= 1e-6`)**: The exact same quadrature kernel runs offline in Python (`core_engine/bayesian_dehype.py` & [`pypi:pubbias`](https://pypi.org/project/pubbias/)) and at 60fps in TypeScript ([`jsr:@pubbias/math`](https://jsr.io/@pubbias/math)) inside the [pubbias.com](https://pubbias.com) browser sandbox.

---

## 3. Denominator Survival Score (`0–100`) & Hype Inflation `%`

- **Denominator Survival Score (`0–100`)**: Combines lag-weighted participant disclosure completeness, Bayesian posterior survival ratio under $\rho_{\text{sel}} = 0.70$, independent (non-industry-monoculture) replication share, prospective registration share, hard clinical endpoint ratio, and bounded Seven-Redline deductions. Mapped to deterministic grades (`A`, `B`, `C`, `D`, `F`).
- **Publication Bias Inflation (`Hype Inflation %`)**: Quantifies the relative percentage overestimation of the naive published-only posterior mean $\hat{\mu}_{\text{naive}}$ compared to the denominator-adjusted posterior mean $\hat{\mu}_{\text{dehyped}}$ (reported as `N/A (0 Primary)` when an entity has zero verified human primary outcome publications, e.g., [BPC-157](https://pubbias.com/intervention/bpc-157)).

---

## 4. Seven Clinical Audit Redlines & `PB-SEAL-V1`

Every intervention dossier on **[pubbias.com](https://pubbias.com)** evaluates seven deterministic forensic redlines directly from statutory registry fields:

1. **`HEAVYWEIGHT_GHOST`** — Large completed trials ($N \ge 100$) overdue `>24 months` with zero primary results.
2. **`RETROSPECTIVE_REGISTRATION`** — Trial registered on NIH `ClinicalTrials.gov` *after* participant enrollment began.
3. **`ENDPOINT_SWITCHING_RISK`** — Post-initiation primary outcome modifications or protocol drift captured by the `PB-SEAL-V1` SHA-256 pre-registration fingerprint.
4. **`SURROGATE_BIOMARKER_ONLY`** — Evidence base relies exclusively on short-term surrogate biochemical markers without validated functional clinical endpoints.
5. **`VENDOR_MONOCULTURE`** — Disclosed positive trials concentrated within a single commercial manufacturer or sponsor without independent academic replication.
6. **`PROTOCOL_OR_REVIEW_MIRAGE`** — Completed trials cited in third-party reviews or protocol previews (`PROTOCOL_ONLY_MIRAGE` / `CITED_IN_REVIEWS_ONLY`) without primary outcome disclosure.
7. **`RETRACTION_OR_EARLY_TERMINATION_CLUSTER`** — Presence of retracted publications (`is_retracted`) or unexplained post-enrollment terminations.
