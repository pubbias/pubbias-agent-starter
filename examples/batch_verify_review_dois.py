#!/usr/bin/env python3
"""
Systematic Review & Meta-Analysis Candidate DOI/PMID Mirage Screener (Zero-Dependency Python).

Screens candidate paper DOIs / PMIDs against PubBias's keyless Streamable HTTP `/mcp`
(`audit_publication`) to prevent recruitment-stage study protocols (`PROTOCOL_ONLY_MIRAGE`),
third-party review mentions (`REVIEW_OR_EDITORIAL`), or animal toxicology studies
(`PRECLINICAL_ANIMAL_OR_INVITRO`) from contaminating human clinical evidence syntheses.

Usage:
  python3 examples/batch_verify_review_dois.py
  python3 examples/batch_verify_review_dois.py 10.1007/s11357-022-00705-1 PMID:42093614 10.3390/ijms25105503
"""
from __future__ import annotations

import json
import os
import sys
import urllib.request
from typing import Any

MCP_URL = os.environ.get("PUBBIAS_MCP_URL", "https://pubbias.com/mcp")

# Real candidate references illustrating 4 distinct 5-Tier Primary Result Gate outcomes:
DEFAULT_CANDIDATES: list[str] = [
    "10.1007/s11357-022-00705-1",     # Verified primary human NMN clinical trial paper
    "10.1017/s0007114526107302",      # Recruitment-stage study protocol mirage (NCT06677359)
    "10.3390/ijms25105503",           # Review article mentioning overdue silent NCT04664361
    "10.1016/j.crtox.2024.100171",    # Preclinical Wistar rat toxicology study mentioning NCT04664361
]


def call_mcp_tool(tool_name: str, arguments: dict[str, Any], req_id: int = 1) -> dict[str, Any]:
    payload = json.dumps(
        {
            "jsonrpc": "2.0",
            "id": req_id,
            "method": "tools/call",
            "params": {"name": tool_name, "arguments": arguments},
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        MCP_URL,
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "pubbias-example-doi-screener/1.2.0",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        body = json.loads(resp.read().decode("utf-8"))
    if "error" in body:
        raise RuntimeError(f"MCP error: {body['error']}")
    return body["result"]


def classify_screening_action(pub: dict[str, Any]) -> tuple[str, str]:
    if pub.get("is_retracted"):
        return ("EXCLUDE_RETRACTED", "Flagged as retracted in PubMed / EuropePMC")
    linked = pub.get("linked_trials") or []
    roles = {str(lt.get("gate_role") or "") for lt in linked}
    verdict_codes = {str(lt.get("verdict") or "") for lt in linked}
    verdicts = [f"{lt.get('nct_id')}:{lt.get('verdict')}" for lt in linked]
    summary = ", ".join(verdicts)
    if "VERIFIED_PRIMARY_RESULT" in roles or "VERIFIED_PRIMARY_RESULT" in verdict_codes:
        return ("INCLUDE_PRIMARY_RCT", summary)
    if any("PROTOCOL" in c for c in roles | verdict_codes):
        return ("EXCLUDE_PROTOCOL_MIRAGE", summary)
    if any("PRECLINICAL" in c or "ANIMAL" in c for c in verdict_codes):
        return ("EXCLUDE_PRECLINICAL_ANIMAL", summary)
    if any("REVIEW" in c for c in verdict_codes):
        return ("EXCLUDE_REVIEW_OR_EDITORIAL", summary)
    return ("EXCLUDE_NON_PRIMARY_MENTION", summary)


def main(argv: list[str]) -> int:
    raw_args = [a for a in argv if not a.startswith("-")]
    candidates = [a.removeprefix("PMID:").strip() for a in raw_args] or DEFAULT_CANDIDATES

    print(f"[PubBias 5-Tier Literature Gate] Screening {len(candidates)} candidate reference(s) via {MCP_URL}\n")
    kept = 0
    filtered = 0

    for idx, ident in enumerate(candidates, start=1):
        res = call_mcp_tool("audit_publication", {"identifier": ident}, req_id=idx)
        structured = res.get("structuredContent") or {}
        pub = structured.get("publication")
        if not pub:
            print(f"{idx}. [UNINDEXED] {ident}")
            print("   -> Not linked to current 36-entity NIH benchmark; inspect manual CT.gov registration.\n")
            continue

        decision, detail = classify_screening_action(pub)
        if decision == "INCLUDE_PRIMARY_RCT":
            kept += 1
        else:
            filtered += 1

        parents = structured.get("parent_interventions") or []
        denom_notes = [
            f"{p['slug']} (Survival {p['pubbias_survival_score']}/100, >24m Unreported {p['ghost_participant_share_pct']}%)"
            for p in parents
        ]
        print(f"{idx}. [{decision}] DOI={pub.get('doi') or 'N/A'} | PMID={pub.get('pmid') or 'N/A'} ({pub.get('pub_year')})")
        print(f"   Title       : {pub.get('title', '')[:108]}")
        print(f"   5-Tier Gate : {detail}")
        if denom_notes:
            print(f"   Denominator : {'; '.join(denom_notes)}")
        print(f"   Verify URL  : {structured.get('verify_url')}\n")

    print(
        f"Summary: {kept} verified primary RCT outcome paper(s) retained | "
        f"{filtered} non-primary mirage/secondary reference(s) intercepted."
    )
    print("Note: Objective statutory registry & bibliometric audit only (zero medical advice).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
