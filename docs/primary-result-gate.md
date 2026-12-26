# Five-Tier Primary Result Gate (`L1–L5`) & Anti-Mirage Verification

## Why Naive Full-Text `NCT` Search Hallucinates Clinical Evidence

A common failure mode in biomedical Retrieval-Augmented Generation (RAG) and automated trial trackers is treating `full_text_hits("NCTxxxxxxxx") > 0` in OpenAlex or EuropePMC as proof that a completed clinical trial has published peer-reviewed primary results.

Across the PubBias benchmark corpus, **732 completed NIH trials** return one or more full-text literature hits despite having **zero disclosed primary clinical outcome papers**. For example, [**NCT04664361**](https://pubbias.com/trial/NCT04664361) completed over four years ago with zero posted NIH results and zero primary outcome articles, yet appears in multiple review background tables and a preclinical Wistar rat toxicology article.

To eliminate false-positive numerator inflation while preventing unfair penalties against unlinked investigator papers, PubBias reconciles every trial across **6,594+** candidate publications through a deterministic **Five-Tier Waterfall (`L1–L5`)** and **Primary Result Gate**.

---

## Five-Tier Reconciliation Waterfall (`L1–L5`)

| Tier | Upstream Statutory / Bibliometric Source | Linkage Signal & Role |
| :--- | :--- | :--- |
| **`L1`** | **NIH ClinicalTrials.gov `resultsSection`** | Statutory structured summary results posted directly to `clinicaltrials.gov/study/NCT...` (`hasResults: true`). |
| **`L2`** | **PubMed Secondary Identifier (`[si]`) & Crossref `clinical-trial-number`** | Formal publisher-deposited trial registration metadata linking a `PMID` or `DOI` to a specific 8-digit `NCT` ID, plus `CT.gov referencesModule` (`RESULT` vs `BACKGROUND` vs `DERIVED`). |
| **`L3`** | **EuropePMC `resultType=core` Abstract & Structured Metadata** | Exact `NCT` mention in title/abstract cross-checked against publication type, MeSH descriptors, retraction notices, and grant metadata. |
| **`L4`** | **Full-Text Body Mining + Attribution-Triangle Gate** | Screens full-text `NCT` mentions using three independent checks: (1) multi-NCT review-table density rejection, (2) Principal Investigator / sponsor / institution overlap, and (3) sample size & intervention arm consistency. |
| **`L5`** | **Orphan Publication Rescue (Unlinked Investigator Paper Search)** | For overdue trials (`>=24 months`) without `L1–L4` primary results, queries normalized intervention + PI surname / ORCID + institution + completion year window. Candidate matches are labeled `PROBABLE_UNLINKED_PUBLICATION` and **exempted from silent attrition penalties**. |

---

## Mandatory Primary Result Hard Gates

Every candidate `PMID` or `DOI` from `L2–L4` must pass four exclusion filters before counting toward a trial's disclosed primary numerator:

1. **Secondary Synthesis Exclusion**: Rejects `Review`, `Systematic Review`, `Meta-Analysis`, `Editorial`, `Comment`, `Letter`, and `Guideline` publication types. Trials cited solely inside secondary reviews are classified as `CITED_IN_REVIEWS_ONLY`.
2. **Recruitment-Stage Protocol Mirage Filter**: Rejects pre-completion `Study Protocol` papers describing trial design prior to outcome readout—classified transparently as `PROTOCOL_ONLY_MIRAGE`.
3. **Temporal & Human Clinical Scope Check**: Rejects purely preclinical animal, toxicology, or *in vitro* articles (`PRECLINICAL_ANIMAL_OR_INVITRO`) and enforces `pub_year >= trial_start_year`.
4. **Retraction Taint Tracking**: Surfaces PubMed / EuropePMC retraction flags (`is_retracted = true` -> `has_retraction_taint`) as an explicit clinical audit redline.

---

## Master Data Management (MDM) & Placebo Stripping

Before aggregating intervention denominators:

- **Physical Placebo & Excipient Stripping**: Control arms (`PLACEBO_COMPARATOR`, `NO_INTERVENTION`) and inert excipients (`Placebo`, `Maltodextrin`, `Microcrystalline cellulose`, `Saline`, ` Dextrose`, `Sham`) are stripped in `entity_registry/` so control arms never contaminate active intervention leaderboards.
- **Commercial Synonym Normalization**: Proprietary trademarks and chemical synonyms resolve deterministically to canonical slugs—for example:
  - `Mitopure` $\rightarrow$ [`urolithin-a`](https://pubbias.com/intervention/urolithin-a)
  - `Tru Niagen` / `Niagen` $\rightarrow$ [`nicotinamide-riboside`](https://pubbias.com/intervention/nicotinamide-riboside)
  - `Uthever` / `MIB-626` $\rightarrow$ [`nmn`](https://pubbias.com/intervention/nmn)
  - `KSM-66` / `Sensoril` $\rightarrow$ [`ashwagandha`](https://pubbias.com/intervention/ashwagandha)

---

## Researcher Missing-DOI Rescue Channel

Open bibliometric metadata is occasionally incomplete when a journal article omits the NIH `NCT` identifier from its abstract and Crossref deposit. Principal Investigators and systematic reviewers can submit missing primary outcome DOIs via any trial card on **[pubbias.com](https://pubbias.com)** or by emailing **`audit@pubbias.com`**. Verified submissions are linked into the open ledger within 48 hours.
