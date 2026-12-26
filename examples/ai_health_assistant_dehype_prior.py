#!/usr/bin/env python3
"""
AI Health Research Assistant — Publication-Bias Prior & Stack Sandbox Integration (Zero-Dep Python).

Demonstrates how an LLM or research agent grounds consumer longevity / supplement claims against
PubBias's statutory NIH ClinicalTrials.gov denominator before generating an answer:
  1. Resolves commercial brand synonyms (`Mitopure`, `Uthever`, `Tru Niagen`) to canonical molecules;
  2. Separates immutable NIH registry facts from Bayesian selection-bias sensitivity (`rho_sel` sweep);
  3. Audits a multi-supplement stack while explicitly surfacing any `unindexed_items` (zero silent drops)
     and returning a zero-tracking `#stack=` browser sandbox verification link.
"""
from __future__ import annotations

import json
import os
import urllib.request
from typing import Any

MCP_URL = os.environ.get("PUBBIAS_MCP_URL", "https://pubbias.com/mcp")


def mcp_call(name: str, arguments: dict[str, Any], req_id: int = 1) -> dict[str, Any]:
    req = urllib.request.Request(
        MCP_URL,
        data=json.dumps(
            {
                "jsonrpc": "2.0",
                "id": req_id,
                "method": "tools/call",
                "params": {"name": name, "arguments": arguments},
            }
        ).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "pubbias-example-assistant-prior/1.2.0",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    if "error" in payload:
        raise RuntimeError(f"MCP error: {payload['error']}")
    return payload["result"]


def main() -> int:
    # 1. Brand synonym & multi-entity comparison resolution
    cmp_res = mcp_call("search_interventions", {"query": "Mitopure vs Uthever vs Creatine"}, req_id=1)
    print("=== 1. Brand Synonym & Comparison Resolution (<120-token MCP text) ===")
    print(cmp_res["content"][0]["text"])
    print()

    # 2. Selection-pressure sensitivity sweep (rho_sel = 0.0 -> 0.70 -> 1.00) on NMN
    print("=== 2. Statutory Denominator vs. Bayesian File-Drawer Sensitivity (nmn) ===")
    for idx, rho in enumerate((0.0, 0.70, 1.0), start=2):
        audit = mcp_call(
            "get_intervention_audit",
            {"intervention": "nmn", "rho_sel": rho, "compact": True},
            req_id=idx,
        )["structuredContent"]
        facts = audit["statutory_registry_facts"]
        model = audit["bayesian_selection_model"]
        if idx == 2:
            print(
                f"Immutable NIH Registry Facts (as of {audit['snapshot_as_of']}): "
                f"{facts['disclosed_trials']}/{facts['auditable_completed_trials']} completed trials disclosed | "
                f"{facts['ghost_participants_count']}/{facts['auditable_participants_count']} participants "
                f"({facts['ghost_participant_share_pct']}%) >24m unreported"
            )
        print(
            f"  rho_sel={rho:.2f} -> Survival Score={model['pubbias_survival_score']}/100 "
            f"(Grade {model['evidence_grade']}) | Bias Inflation=+{model['hype_inflation_pct']}% "
            f"| Verify: {audit['verify_url']}"
        )
    print()

    # 3. Multi-supplement stack prior + explicit unresolved-entity transparency
    stack_res = mcp_call(
        "audit_supplement_stack_lite",
        {
            "items": [
                {"intervention": "Mitopure", "monthly_usd": 115},
                {"intervention": "Uthever", "monthly_usd": 68},
                {"intervention": "creatine", "monthly_usd": 18},
                {"intervention": "experimental-unindexed-herb", "monthly_usd": 40},
            ]
        },
        req_id=10,
    )["structuredContent"]

    print("=== 3. Multi-Supplement Stack Prior & Zero-Tracking Sandbox Handoff ===")
    print(
        f"Audited Spend: ${stack_res['monthly_total_usd']}/mo | "
        f"Monthly Hype Tax Exposure: ${stack_res['monthly_hype_tax_usd']}/mo "
        f"({stack_res['hype_tax_share_pct']}%)"
    )
    if stack_res.get("unindexed_items"):
        unindexed = ", ".join(stack_res["unindexed_items"])
        print(
            f"Explicit Unindexed Notice: [{unindexed}] is outside the current 36-entity benchmark "
            f"(inspect https://clinicaltrials.gov/search?term={stack_res['unindexed_items'][0]})"
        )
    print(f"Interactive Local Sandbox: {stack_res['sandbox_url']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
