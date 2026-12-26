#!/usr/bin/env node
/**
 * Systematic Review & Meta-Analysis Candidate DOI/PMID Mirage Screener (Zero-Dep TypeScript / Node 22+).
 *
 * Run directly with Node 22.6+ (`node examples/batch_verify_review_dois.ts`), `tsx`, Deno, or Bun.
 */

interface LinkedTrial {
  nct_id: string;
  enrollment: number;
  trial_status: string;
  gate_role: string;
  verdict: string;
  interventions: string[];
}

interface PublicationRecord {
  pmid: string | null;
  doi: string | null;
  title: string;
  pub_year: number | null;
  is_retracted: boolean;
  linked_trials: LinkedTrial[];
}

interface ParentSummary {
  slug: string;
  pubbias_survival_score: number;
  ghost_participant_share_pct: number;
}

interface AuditPublicationStructured {
  citation_note?: string;
  verify_url?: string;
  found?: boolean;
  publication?: PublicationRecord;
  parent_interventions?: ParentSummary[];
}

const MCP_URL: string = process.env.PUBBIAS_MCP_URL || "https://pubbias.com/mcp";

const DEFAULT_CANDIDATES: string[] = [
  "10.1007/s11357-022-00705-1",
  "10.1017/s0007114526107302",
  "10.3390/ijms25105503",
  "10.1016/j.crtox.2024.100171",
];

async function callAuditPublication(
  identifier: string,
  id: number
): Promise<AuditPublicationStructured> {
  const resp = await fetch(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": "pubbias-ts-doi-screener/1.2.0",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: "audit_publication", arguments: { identifier } },
    }),
  });
  const body = (await resp.json()) as {
    error?: { message: string };
    result?: { structuredContent?: AuditPublicationStructured };
  };
  if (body.error) {
    throw new Error(body.error.message);
  }
  return body.result?.structuredContent ?? {};
}

function classifyDecision(pub: PublicationRecord): { decision: string; detail: string } {
  if (pub.is_retracted) {
    return { decision: "EXCLUDE_RETRACTED", detail: "Retracted in PubMed / EuropePMC" };
  }
  const tokens = pub.linked_trials.flatMap((lt) => [lt.gate_role, lt.verdict]);
  const detail = pub.linked_trials.map((lt) => `${lt.nct_id}:${lt.verdict}`).join(", ");
  if (tokens.includes("VERIFIED_PRIMARY_RESULT")) {
    return { decision: "INCLUDE_PRIMARY_RCT", detail };
  }
  if (tokens.some((t) => t.includes("PROTOCOL"))) {
    return { decision: "EXCLUDE_PROTOCOL_MIRAGE", detail };
  }
  if (tokens.some((t) => t.includes("PRECLINICAL") || t.includes("ANIMAL"))) {
    return { decision: "EXCLUDE_PRECLINICAL_ANIMAL", detail };
  }
  if (tokens.some((t) => t.includes("REVIEW"))) {
    return { decision: "EXCLUDE_REVIEW_OR_EDITORIAL", detail };
  }
  return { decision: "EXCLUDE_NON_PRIMARY_MENTION", detail };
}

async function main(): Promise<void> {
  const cliArgs = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  const candidates =
    cliArgs.length > 0
      ? cliArgs.map((s) => s.replace(/^PMID:/i, "").trim())
      : DEFAULT_CANDIDATES;

  console.log(
    `[PubBias 5-Tier Literature Gate] Screening ${candidates.length} candidate reference(s) via ${MCP_URL}\n`
  );

  let kept = 0;
  let intercepted = 0;

  for (let i = 0; i < candidates.length; i++) {
    const ident = candidates[i];
    const data = await callAuditPublication(ident, i + 1);
    const pub = data.publication;
    if (!pub) {
      console.log(`${i + 1}. [UNINDEXED] ${ident} — outside current 36-entity NIH benchmark\n`);
      continue;
    }
    const { decision, detail } = classifyDecision(pub);
    if (decision === "INCLUDE_PRIMARY_RCT") kept++;
    else intercepted++;

    const denom = (data.parent_interventions ?? [])
      .map(
        (p) =>
          `${p.slug} (Survival ${p.pubbias_survival_score}/100, >24m Unreported ${p.ghost_participant_share_pct}%)`
      )
      .join("; ");

    console.log(
      `${i + 1}. [${decision}] DOI=${pub.doi ?? "N/A"} | PMID=${pub.pmid ?? "N/A"} (${pub.pub_year ?? "N/A"})`
    );
    console.log(`   Title       : ${pub.title.slice(0, 108)}`);
    console.log(`   5-Tier Gate : ${detail}`);
    if (denom) console.log(`   Denominator : ${denom}`);
    console.log(`   Verify URL  : ${data.verify_url}\n`);
  }

  console.log(
    `Summary: ${kept} verified primary RCT paper(s) retained | ${intercepted} non-primary mirage/secondary reference(s) intercepted.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
