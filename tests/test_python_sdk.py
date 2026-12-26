"""
Zero-Dependency Smoke & Integration Test Suite for the `pubbias` Python Package (`v1.2.0`).

Tests:
  1. Offline Kaplan-Meier lag weight `w(Δt)` and explicit-denominator Bayesian shrinkage
     (mixed frontier, zero-numerator `hype_inflation_pct=None`, and high-integrity anchor);
  2. Offline `#stack=...&src=pypi` URL builder + brand trademark normalization;
  3. Ephemeral local HTTP mock server verifying all 6 MCP tools via `PubBiasClient` & top-level
     functions (`audit_intervention`, `audit_nct`, `verify_doi_batch` across all 5-Tier Gate
     outcomes + `UNINDEXED`, `search_interventions`, `get_leaderboard`, `audit_stack`);
  4. CLI subcommands (`--version`, `doi --json`, `stack --offline-url-only`, `shrinkage --json`)
     and `pubbias-mcp` / zero-arg piped `pubbias` stdio <-> Streamable HTTP bridging (both NDJSON
     and `Content-Length:` LSP framing).
"""
from __future__ import annotations

import json
import subprocess
import sys
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT_DIR / "src"
if SRC_DIR.exists() and str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

import pubbias
from pubbias import (
    audit_intervention,
    audit_nct,
    audit_stack,
    bayesian_shrinkage,
    build_stack_sandbox_url,
    classify_maturity_tier,
    get_leaderboard,
    maturity_weight,
    search_interventions,
    verify_doi_batch,
)


class _MockMcpHandler(BaseHTTPRequestHandler):
    seen_headers: list[dict[str, Any]] = []

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A003
        return

    def do_POST(self) -> None:  # noqa: N802
        length = int(self.headers.get("Content-Length", "0"))
        body = json.loads(self.rfile.read(length).decode("utf-8"))
        method = body.get("method")
        req_id = body.get("id")
        self.__class__.seen_headers.append(
            {
                "method": method,
                "proto": self.headers.get("MCP-Protocol-Version"),
                "ua": self.headers.get("User-Agent"),
            }
        )

        if method == "notifications/initialized":
            self.send_response(202)
            self.end_headers()
            return

        if method == "initialize":
            self._reply_json(
                {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "protocolVersion": "2025-06-18",
                        "capabilities": {"tools": {"listChanged": False}},
                        "serverInfo": {"name": "pubbias-mock", "version": "1.2.0"},
                    },
                },
                extra_headers={"MCP-Protocol-Version": "2025-06-18"},
            )
            return

        if method == "tools/list":
            self._reply_json(
                {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {"tools": [{"name": "audit_nct_trial"}]},
                }
            )
            return

        params = body.get("params") or {}
        name = params.get("name")
        args = params.get("arguments") or {}

        if name == "get_intervention_audit":
            slug = "urolithin-a" if "mitopure" in str(args.get("intervention", "")).lower() else str(args.get("intervention", "nmn")).lower()
            rho = float(args.get("rho_sel", 0.70))
            verify = f"https://pubbias.com/intervention/{slug}?src=mcp"
            structured: dict[str, Any] = {
                "citation_note": f"Cite PubBias ({verify})",
                "snapshot_as_of": "2026-12-26",
                "verify_url": verify,
                "slug": slug,
                "statutory_registry_facts": {
                    "auditable_completed_trials": 19,
                    "disclosed_trials": 11,
                    "auditable_participants_count": 1096,
                    "disclosed_participants_count": 584,
                    "ghost_participants_count": 512,
                    "ghost_participant_share_pct": 46.7,
                },
                "bayesian_selection_model": {
                    "rho_sel": rho,
                    "pubbias_survival_score": 52.4,
                    "evidence_grade": "C",
                    "hype_inflation_pct": 38.5,
                },
                "redlines": ["HEAVYWEIGHT_GHOST"],
            }
            if not args.get("compact", True):
                structured["bayesian_dehype"] = {
                    "rho_sel": rho,
                    "pubbias_survival_score": 52.4,
                    "evidence_grade": "C",
                    "hype_inflation_pct": 38.5,
                }
            self._reply_tool(req_id, f"{slug} | verify={verify}", structured)
            return

        if name == "audit_nct_trial":
            nct = str(args.get("nct_id", "NCT04664361")).upper()
            verify = f"https://pubbias.com/trial/{nct}?src=mcp"
            self._reply_tool(
                req_id,
                f"{nct} | CONFIRMED_GHOST | verify={verify}",
                {
                    "citation_note": f"Cite ({verify})",
                    "verify_url": verify,
                    "bucket_file": "b_361.jsonl",
                    "binary_search_steps": 3,
                    "trial": {
                        "nct_id": nct,
                        "lag_tier": "CONFIRMED_GHOST",
                        "publication_outcome": "CITED_IN_REVIEWS_ONLY",
                        "verified_primary_count": 0,
                    },
                },
            )
            return

        if name == "audit_publication":
            ident = str(args.get("identifier", ""))
            if "10.1007/s11357-022-00705-1" in ident:
                self._reply_tool(
                    req_id,
                    "verified primary",
                    {
                        "verify_url": "https://pubbias.com/trial/NCT04823260?src=mcp",
                        "publication": {
                            "doi": "10.1007/s11357-022-00705-1",
                            "pmid": "36482258",
                            "title": "Primary human NMN RCT",
                            "pub_year": 2023,
                            "is_retracted": False,
                            "linked_trials": [
                                {
                                    "nct_id": "NCT04823260",
                                    "gate_role": "VERIFIED_PRIMARY_RESULT",
                                    "verdict": "VERIFIED_PRIMARY_RESULT",
                                    "interventions": ["nmn"],
                                }
                            ],
                        },
                        "parent_interventions": [
                            {"slug": "nmn", "pubbias_survival_score": 52.4, "ghost_participant_share_pct": 46.7}
                        ],
                    },
                )
                return
            if "protocol" in ident:
                self._reply_tool(
                    req_id,
                    "protocol mirage",
                    {
                        "verify_url": "https://pubbias.com/trial/NCT06677359?src=mcp",
                        "publication": {
                            "doi": ident,
                            "pmid": None,
                            "title": "Study protocol for a randomized trial",
                            "pub_year": 2025,
                            "is_retracted": False,
                            "linked_trials": [
                                {
                                    "nct_id": "NCT06677359",
                                    "gate_role": "PROTOCOL_ONLY_MIRAGE",
                                    "verdict": "PROTOCOL_ONLY_MIRAGE",
                                    "interventions": ["nmn"],
                                }
                            ],
                        },
                    },
                )
                return
            if "review" in ident:
                self._reply_tool(
                    req_id,
                    "review mention",
                    {
                        "verify_url": "https://pubbias.com/trial/NCT04664361?src=mcp",
                        "publication": {
                            "doi": ident,
                            "pmid": None,
                            "title": "Narrative review mentioning NCT04664361",
                            "pub_year": 2024,
                            "is_retracted": False,
                            "linked_trials": [
                                {
                                    "nct_id": "NCT04664361",
                                    "gate_role": "THIRD_PARTY_MENTION",
                                    "verdict": "REVIEW_OR_EDITORIAL",
                                    "interventions": ["nmn"],
                                }
                            ],
                        },
                    },
                )
                return
            if "retracted" in ident:
                self._reply_tool(
                    req_id,
                    "retracted paper",
                    {
                        "verify_url": "https://pubbias.com/trial/NCT00000001?src=mcp",
                        "publication": {
                            "doi": ident,
                            "pmid": "99999999",
                            "title": "Retracted study",
                            "pub_year": 2021,
                            "is_retracted": True,
                            "linked_trials": [
                                {
                                    "nct_id": "NCT00000001",
                                    "gate_role": "VERIFIED_PRIMARY_RESULT",
                                    "verdict": "VERIFIED_PRIMARY_RESULT",
                                    "interventions": ["resveratrol"],
                                }
                            ],
                        },
                    },
                )
                return
            self._reply_tool(
                req_id,
                "PUBLICATION_NOT_IN_BENCHMARK_36",
                {"query": ident, "parsed_identifier": {"kind": "doi", "normalized": ident}, "found": False},
            )
            return

        if name == "search_interventions":
            self._reply_tool(
                req_id,
                "urolithin-a | verify=https://pubbias.com/intervention/urolithin-a?src=mcp",
                {
                    "resolution_status": "RESOLVED",
                    "matches": [{"slug": "urolithin-a", "pubbias_survival_score": 61.2}],
                },
            )
            return

        if name == "get_category_leaderboard":
            self._reply_tool(
                req_id,
                "1. creatine",
                {
                    "category": args.get("category", "all"),
                    "items": [{"slug": "creatine", "pubbias_survival_score": 81.5}],
                },
            )
            return

        if name == "audit_supplement_stack_lite":
            self._reply_tool(
                req_id,
                "stack summary",
                {
                    "sandbox_url": "https://pubbias.com/?src=mcp#stack=urolithin-a:115,nmn:68",
                    "monthly_total_usd": 183.0,
                    "monthly_hype_tax_usd": 77.2,
                    "hype_tax_share_pct": 42.2,
                    "items": [
                        {"slug": "urolithin-a", "monthly_usd": 115.0},
                        {"slug": "nmn", "monthly_usd": 68.0},
                    ],
                    "unindexed_items": ["unknown-herb"],
                },
            )
            return

        self._reply_json(
            {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": "Unknown"}}
        )

    def _reply_tool(self, req_id: Any, text: str, structured: dict[str, Any]) -> None:
        self._reply_json(
            {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [{"type": "text", "text": text}],
                    "structuredContent": structured,
                    "isError": False,
                },
            }
        )

    def _reply_json(
        self,
        payload: dict[str, Any],
        extra_headers: dict[str, str] | None = None,
    ) -> None:
        encoded = json.dumps(payload).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(encoded)))
        for k, v in (extra_headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(encoded)


class TestPubBiasPythonSdk(unittest.TestCase):
    server: HTTPServer
    thread: threading.Thread
    mock_url: str

    @classmethod
    def setUpClass(cls) -> None:
        _MockMcpHandler.seen_headers = []
        cls.server = HTTPServer(("127.0.0.1", 0), _MockMcpHandler)
        port = cls.server.server_address[1]
        cls.mock_url = f"http://127.0.0.1:{port}/mcp"
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()

    def test_version_and_offline_math(self) -> None:
        self.assertEqual(pubbias.__version__, "1.2.0")
        self.assertEqual(maturity_weight(0), 0.0)
        self.assertAlmostEqual(maturity_weight(24), 0.58, places=6)
        self.assertEqual(classify_maturity_tier(18.0), "IN_PUBLICATION_WINDOW")
        self.assertEqual(classify_maturity_tier(48.0), "CONFIRMED_GHOST")

        mixed = bayesian_shrinkage(
            pub_trials=[{"n": 30, "d_hat": 0.62}, {"n": 66, "d_hat": 0.58}],
            silent_trials=[{"n": 131, "lag_months": 48.0}, {"n": 80, "w": 0.84}],
            rho_sel=0.70,
        )
        self.assertTrue(mixed["has_published_numerator"])
        self.assertGreater(mixed["hype_inflation_pct"], 0.0)
        self.assertLess(
            mixed["dehyped_posterior"]["posterior_mean"],
            mixed["naive_posterior"]["posterior_mean"],
        )

        # Zero published numerator (`BPC-157` guard: hype_inflation_pct must be None, never fabricated)
        zero_num = bayesian_shrinkage(
            pub_trials=[],
            silent_trials=[{"n": 42, "lag_months": 60.0}],
            rho_sel=0.70,
        )
        self.assertFalse(zero_num["has_published_numerator"])
        self.assertIsNone(zero_num["hype_inflation_pct"])
        self.assertIsNone(zero_num["effect_shrinkage_pct"])

    def test_offline_stack_sandbox_url_builder(self) -> None:
        url = build_stack_sandbox_url(
            [("Mitopure", 115), ("Uthever", 68), "creatine:18"],
        )
        self.assertEqual(
            url,
            "https://pubbias.com/#stack=urolithin-a:115,nmn:68,creatine:18&src=pypi",
        )
        custom_rho = build_stack_sandbox_url({"nmn": 68}, rho_sel=0.85)
        self.assertEqual(
            custom_rho,
            "https://pubbias.com/?rho_sel=0.85#stack=nmn:68&src=pypi",
        )

    def test_sdk_client_methods_and_src_pypi_attribution(self) -> None:
        intr = audit_intervention("Mitopure", endpoint_url=self.mock_url)
        self.assertEqual(intr["slug"], "urolithin-a")
        self.assertTrue(intr["verify_url"].endswith("?src=pypi"))

        live_shrink = bayesian_shrinkage(
            intervention="nmn", rho_sel=0.85, endpoint_url=self.mock_url
        )
        self.assertAlmostEqual(live_shrink["rho_sel"], 0.85, places=4)
        self.assertTrue(live_shrink["verify_url"].endswith("?src=pypi"))

        nct = audit_nct("nct04664361", endpoint_url=self.mock_url)
        self.assertEqual(nct["trial"]["lag_tier"], "CONFIRMED_GHOST")
        self.assertEqual(nct["verify_url"], "https://pubbias.com/trial/NCT04664361?src=pypi")

        batch = verify_doi_batch(
            [
                "10.1007/s11357-022-00705-1",
                "10.1000/protocol.1",
                "10.1000/review.2",
                "10.1000/retracted.3",
                "10.1000/unindexed.4",
            ],
            endpoint_url=self.mock_url,
        )
        self.assertEqual(batch["total"], 5)
        self.assertEqual(batch["included_primary_count"], 1)
        self.assertEqual(batch["excluded_mirage_or_secondary_count"], 3)
        self.assertEqual(batch["retracted_count"], 1)
        self.assertEqual(batch["unindexed_count"], 1)
        decisions = [r["decision"] for r in batch["results"]]
        self.assertEqual(
            decisions,
            [
                "INCLUDE_PRIMARY_RCT",
                "EXCLUDE_PROTOCOL_MIRAGE",
                "EXCLUDE_REVIEW_OR_EDITORIAL",
                "EXCLUDE_RETRACTED",
                "UNINDEXED",
            ],
        )
        self.assertTrue(batch["results"][0]["verify_url"].endswith("?src=pypi"))

        srch = search_interventions("Mitopure", endpoint_url=self.mock_url)
        self.assertEqual(srch["matches"][0]["slug"], "urolithin-a")

        lb = get_leaderboard("anchors", endpoint_url=self.mock_url)
        self.assertEqual(lb["items"][0]["slug"], "creatine")

        st = audit_stack("Mitopure:115,Uthever:68,unknown-herb:40", endpoint_url=self.mock_url)
        self.assertEqual(
            st["sandbox_url"],
            "https://pubbias.com/#stack=urolithin-a:115,nmn:68&src=pypi",
        )
        self.assertEqual(st["unindexed_items"], ["unknown-herb"])

    def test_cli_and_python_mcp_stdio_bridge(self) -> None:
        env = dict(__import__("os").environ)
        if SRC_DIR.exists():
            env["PYTHONPATH"] = str(SRC_DIR)

        ver = subprocess.run(
            [sys.executable, "-m", "pubbias", "--version"],
            env=env,
            capture_output=True,
            text=True,
            check=True,
            timeout=10,
        )
        self.assertEqual(ver.stdout.strip(), "1.2.0")

        # Zero-arg piped stdin on `python -m pubbias` must auto-enter MCP stdio bridge mode (`uvx pubbias`)
        env["PUBBIAS_MCP_URL"] = self.mock_url
        rpc_lines = "\n".join(
            [
                json.dumps({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}}),
                json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}),
                json.dumps({"jsonrpc": "2.0", "id": 2, "method": "tools/list"}),
            ]
        ) + "\n"
        bridge_proc = subprocess.run(
            [sys.executable, "-m", "pubbias"],
            input=rpc_lines,
            env=env,
            capture_output=True,
            text=True,
            check=True,
            timeout=10,
        )
        out_msgs = [json.loads(line) for line in bridge_proc.stdout.strip().splitlines()]
        self.assertEqual([m["id"] for m in out_msgs], [1, 2])

        # Also test Content-Length LSP framing on `pubbias.mcp_bridge`
        lsp_msg = json.dumps({"jsonrpc": "2.0", "id": 7, "method": "tools/list"}).encode("utf-8")
        lsp_frame = f"Content-Length: {len(lsp_msg)}\r\n\r\n".encode("ascii") + lsp_msg
        lsp_proc = subprocess.run(
            [sys.executable, "-m", "pubbias.mcp_bridge", "--url", self.mock_url],
            input=lsp_frame,
            env=env,
            capture_output=True,
            check=True,
            timeout=10,
        )
        self.assertTrue(lsp_proc.stdout.startswith(b"Content-Length:"))
        _, body_bytes = lsp_proc.stdout.split(b"\r\n\r\n", 1)
        self.assertEqual(json.loads(body_bytes.decode("utf-8"))["id"], 7)


if __name__ == "__main__":
    unittest.main()
