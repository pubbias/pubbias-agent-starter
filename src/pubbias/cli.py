"""
Command-Line Interface for `pubbias` (`pip install pubbias` / `uvx pubbias`).

- When spawned with zero arguments over a non-TTY stdin pipe (e.g., `uvx pubbias` inside an MCP
  client), automatically enters `stdio <-> Streamable HTTP` MCP server bridge mode!
- Interactive terminal subcommands:
    `pubbias intervention <slug_or_brand> [--rho 0.70] [--json]`
    `pubbias nct <NCT_ID> [--json]`
    `pubbias doi <DOI_or_PMID> [<DOI2> ...] [--json]`
    `pubbias search <query> [--limit 8] [--json]`
    `pubbias leaderboard [category] [--limit 12] [--json]`
    `pubbias stack <slug:usd,...> [--json]`
    `pubbias shrinkage --pub 30:0.62,66:0.58 --silent 131:48,80:30 [--rho 0.70] [--json]`
    `pubbias mcp [--url https://pubbias.com/mcp]`
"""
from __future__ import annotations

import argparse
import json
import sys
from typing import Any, Sequence, Tuple, Union

from pubbias.client import (
    PubBiasClient,
    PubBiasError,
    bayesian_shrinkage,
    build_stack_sandbox_url,
)
from pubbias.math import DEFAULT_RHO_SEL
from pubbias.mcp_bridge import run_stdio_bridge

VERSION: str = "1.2.0"


def _parse_pair_list(raw: str) -> list[Tuple[float, float]]:
    out: list[Tuple[float, float]] = []
    for token in raw.split(","):
        t = token.strip()
        if not t:
            continue
        if ":" not in t:
            raise ValueError(f"Expected '<n>:<value>' pair, got {t!r}")
        left, right = t.split(":", 1)
        out.append((float(left.strip()), float(right.strip())))
    return out


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="pubbias",
        description=(
            "PubBias (pubbias.com) — Clinical Trial Unpublished Denominator, "
            "5-Tier DOI/PMID Mirage Gate & Bayesian Publication-Bias Shrinkage CLI."
        ),
    )
    parser.add_argument("-v", "--version", action="store_true", help="Print version and exit")
    parser.add_argument(
        "--url",
        default=None,
        help="Override upstream Streamable HTTP MCP URL (default: https://pubbias.com/mcp)",
    )
    sub = parser.add_subparsers(dest="command")

    p_intr = sub.add_parser("intervention", help="Audit a molecule, supplement, peptide, or brand")
    p_intr.add_argument("name", help="Slug or commercial brand (e.g. urolithin-a, Mitopure, nmn)")
    p_intr.add_argument("--rho", type=float, default=DEFAULT_RHO_SEL, help="Selection intensity [0, 1]")
    p_intr.add_argument("--full", action="store_true", help="Include full funnel and posterior curves")
    p_intr.add_argument("--json", action="store_true", help="Emit machine-readable JSON")

    p_nct = sub.add_parser("nct", help="Audit an 8-digit NIH ClinicalTrials.gov NCT ID")
    p_nct.add_argument("nct_id", help="NCT identifier (e.g. NCT04664361)")
    p_nct.add_argument("--compact", action="store_true", help="Omit full trial record details")
    p_nct.add_argument("--json", action="store_true", help="Emit machine-readable JSON")

    p_doi = sub.add_parser("doi", help="Batch-screen candidate DOIs or PMIDs via 5-Tier Primary Gate")
    p_doi.add_argument("identifiers", nargs="+", help="One or more DOIs, PMIDs, or PubMed URLs")
    p_doi.add_argument("--json", action="store_true", help="Emit machine-readable JSON")

    p_search = sub.add_parser("search", help="Resolve brand synonyms or 'A vs B' comparisons")
    p_search.add_argument("query", help="Search query (e.g. 'Mitopure vs Uthever')")
    p_search.add_argument("--limit", type=int, default=8, help="Maximum matches")
    p_search.add_argument("--json", action="store_true", help="Emit machine-readable JSON")

    p_lb = sub.add_parser("leaderboard", help="Fetch global, track, or outcome-domain leaderboard")
    p_lb.add_argument("category", nargs="?", default="all", help="all, anchors, high_attrition, or slug")
    p_lb.add_argument("--limit", type=int, default=12, help="Maximum rows")
    p_lb.add_argument("--json", action="store_true", help="Emit machine-readable JSON")

    p_stack = sub.add_parser("stack", help="Audit Monthly Hype Tax & generate #stack= sandbox link")
    p_stack.add_argument("spec", help="Comma-separated stack (e.g. urolithin-a:115,nmn:68,creatine:18)")
    p_stack.add_argument("--offline-url-only", action="store_true", help="Print local #stack= URL offline")
    p_stack.add_argument("--json", action="store_true", help="Emit machine-readable JSON")

    p_shrink = sub.add_parser("shrinkage", help="Offline explicit-denominator Bayesian shrinkage")
    p_shrink.add_argument("--pub", default="", help="Published '<n>:<d_hat>,...' pairs (e.g. 30:0.62,66:0.58)")
    p_shrink.add_argument("--silent", default="", help="Silent '<n>:<lag_months_or_w>,...' pairs (e.g. 131:48)")
    p_shrink.add_argument("--rho", type=float, default=DEFAULT_RHO_SEL, help="Selection intensity [0, 1]")
    p_shrink.add_argument("--json", action="store_true", help="Emit machine-readable JSON")

    p_mcp = sub.add_parser("mcp", help="Run stdio <-> Streamable HTTP MCP bridge server")
    p_mcp.add_argument("--url", dest="mcp_url", default=None, help="Override upstream MCP endpoint")

    return parser


def run_cli(argv: Union[Sequence[str], None] = None) -> int:
    args_list = list(sys.argv[1:] if argv is None else argv)

    # Fast <50ms version path
    if args_list in (["--version"], ["-v"], ["version"]):
        sys.stdout.write(f"{VERSION}\n")
        sys.stdout.flush()
        return 0

    # Zero-arg piped stdin auto-enters MCP stdio server mode (`uvx pubbias` in MCP hosts)
    if not args_list:
        if not sys.stdin.isatty():
            return run_stdio_bridge([])
        _build_parser().print_help()
        return 0

    if args_list[0] == "mcp":
        return run_stdio_bridge(args_list[1:])

    parser = _build_parser()
    ns = parser.parse_args(args_list)
    if ns.version:
        sys.stdout.write(f"{VERSION}\n")
        sys.stdout.flush()
        return 0

    if not ns.command:
        parser.print_help()
        return 0

    try:
        if ns.command == "shrinkage":
            pub_obs = _parse_pair_list(ns.pub) if ns.pub.strip() else []
            sil_obs = _parse_pair_list(ns.silent) if ns.silent.strip() else []
            res = bayesian_shrinkage(pub_obs, sil_obs, rho_sel=ns.rho)
            if ns.json:
                print(json.dumps(res, indent=2, ensure_ascii=False))
            else:
                hype = (
                    f"+{res['hype_inflation_pct']}%"
                    if res["hype_inflation_pct"] is not None
                    else "N/A (0 published primary trials)"
                )
                print(
                    f"Survival Score: {res['pubbias_survival_score']}/100 (Grade {res['evidence_grade']}) | "
                    f"rho_sel={res['rho_sel']} | Bias Inflation={hype} | "
                    f"theta_0={res['naive_posterior']['posterior_mean']} -> "
                    f"theta_dehyped={res['dehyped_posterior']['posterior_mean']}"
                )
            return 0

        if ns.command == "stack" and ns.offline_url_only:
            url = build_stack_sandbox_url(ns.spec)
            if ns.json:
                print(json.dumps({"sandbox_url": url}, indent=2))
            else:
                print(url)
            return 0

        client = PubBiasClient(ns.url)

        if ns.command == "intervention":
            out = client.audit_intervention(ns.name, rho_sel=ns.rho, compact=not ns.full)
        elif ns.command == "nct":
            out = client.audit_nct(ns.nct_id, compact=ns.compact)
        elif ns.command == "doi":
            out = client.verify_doi_batch(ns.identifiers)
            if not ns.json:
                for idx, row in enumerate(out["results"], start=1):
                    label = row.get("doi") or row.get("pmid") or row["query"]
                    verdicts = ", ".join(row["gate_verdicts"]) or "NOT_IN_36_BENCHMARK"
                    print(f"{idx}. [{row['decision']}] {label} -> {verdicts} ({row['verify_url']})")
                print(
                    f"Summary: {out['included_primary_count']} primary RCT kept | "
                    f"{out['excluded_mirage_or_secondary_count']} mirage/secondary excluded | "
                    f"{out['unindexed_count']} unindexed"
                )
                return 0
        elif ns.command == "search":
            out = client.search_interventions(ns.query, limit=ns.limit)
        elif ns.command == "leaderboard":
            out = client.get_leaderboard(ns.category, limit=ns.limit)
        elif ns.command == "stack":
            out = client.audit_stack(ns.spec)
        else:
            parser.print_help()
            return 2

        if getattr(ns, "json", False):
            print(json.dumps(out, indent=2, ensure_ascii=False))
        else:
            print(out.get("summary_text") or json.dumps(out, indent=2, ensure_ascii=False))
        return 0
    except PubBiasError as exc:
        print(f"[pubbias] ERROR: {exc}", file=sys.stderr)
        return 1


def main() -> None:
    raise SystemExit(run_cli())


if __name__ == "__main__":
    main()
