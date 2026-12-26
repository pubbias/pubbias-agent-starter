"""
Zero-Dependency Python Client for PubBias (`pubbias.com/mcp`).

Uses 100% Python standard library (`urllib.request`, `json`) — zero third-party packages,
zero API keys, and zero cookies. Tags returned verification deep links with `?src=pypi`
and `#stack=...&src=pypi`.
"""
from __future__ import annotations

import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Iterable, Mapping, Sequence, Tuple, Union

from pubbias.math import DEFAULT_RHO_SEL, offline_bayesian_shrinkage

DEFAULT_ORIGIN: str = "https://pubbias.com"
DEFAULT_MCP_URL: str = "https://pubbias.com/mcp"
MCP_SERVER_NAME: str = "com.pubbias/mcp"
_SDK_VERSION: str = "1.2.0"

# Offline trademark & synonym fast-map for local `#stack=` deep-link generation
_OFFLINE_ALIAS_MAP: dict[str, str] = {
    "mitopure": "urolithin-a",
    "urolithin a": "urolithin-a",
    "tru niagen": "nicotinamide-riboside",
    "niagen": "nicotinamide-riboside",
    "nr": "nicotinamide-riboside",
    "nicotinamide riboside": "nicotinamide-riboside",
    "uthever": "nmn",
    "mib-626": "nmn",
    "mib626": "nmn",
    "beta-nmn": "nmn",
    "nicotinamide mononucleotide": "nmn",
    "ksm-66": "ashwagandha",
    "ksm66": "ashwagandha",
    "sensoril": "ashwagandha",
    "withania somnifera": "ashwagandha",
    "magtein": "magnesium-l-threonate",
    "mmfs-01": "magnesium-l-threonate",
    "meriva": "curcumin",
    "longvida": "curcumin",
    "theracurmin": "curcumin",
    "ubiquinol": "coq10",
    "coenzyme q10": "coq10",
    "bepecin": "bpc-157",
    "bpc157": "bpc-157",
    "pl 14736": "bpc-157",
    "hbot": "hyperbaric-oxygen",
    "red light therapy": "photobiomodulation",
    "pbm": "photobiomodulation",
    "fish oil": "omega-3",
    "epa": "omega-3",
    "dha": "omega-3",
    "vitamin d": "vitamin-d3",
    "cholecalciferol": "vitamin-d3",
    "creatine monohydrate": "creatine",
    "ca-akg": "alpha-ketoglutarate",
    "akg": "alpha-ketoglutarate",
    "sirolimus": "rapamycin",
    "n-acetylcysteine": "nac",
    "glynac": "nac",
    "time-restricted eating": "intermittent-fasting",
    "tre": "intermittent-fasting",
}


class PubBiasError(RuntimeError):
    """Raised when an upstream PubBias MCP or HTTP call fails or returns an error payload."""


def _normalize_slug_token(raw: str) -> str:
    cleaned = re.sub(r"\s+", " ", raw.strip().lower())
    if cleaned in _OFFLINE_ALIAS_MAP:
        return _OFFLINE_ALIAS_MAP[cleaned]
    slugged = re.sub(r"[^a-z0-9]+", "-", cleaned).strip("-")
    return _OFFLINE_ALIAS_MAP.get(slugged, slugged)


def _rewrite_src_attribution(value: Any, src_tag: str = "pypi") -> Any:
    if not src_tag:
        return value
    if isinstance(value, str):
        # Convert `/?src=mcp#stack=...` -> `/#stack=...&src=pypi`
        m_stack = re.match(
            r"^(https?://[^/?#]+)/?\?src=mcp#stack=([^&#\s]*)$",
            value.strip(),
        )
        if m_stack:
            base, stack_body = m_stack.group(1), m_stack.group(2)
            return f"{base}/#stack={stack_body}&src={src_tag}"
        out = value.replace("?src=mcp", f"?src={src_tag}").replace("&src=mcp", f"&src={src_tag}")
        return out
    if isinstance(value, list):
        return [_rewrite_src_attribution(v, src_tag) for v in value]
    if isinstance(value, dict):
        return {k: _rewrite_src_attribution(v, src_tag) for k, v in value.items()}
    return value


def _clean_publication_identifier(raw: str) -> str:
    s = raw.strip()
    s = re.sub(r"^(?:doi|pmid)\s*:\s*", "", s, flags=re.IGNORECASE)
    return s.strip()


def _classify_5tier_publication_action(pub: Mapping[str, Any]) -> Tuple[str, list[str]]:
    linked = pub.get("linked_trials") or []
    verdicts = [f"{lt.get('nct_id')}:{lt.get('verdict')}" for lt in linked]
    if pub.get("is_retracted"):
        return ("EXCLUDE_RETRACTED", verdicts)

    roles = {str(lt.get("gate_role") or "") for lt in linked}
    codes = {str(lt.get("verdict") or "") for lt in linked}
    combined = roles | codes

    if "VERIFIED_PRIMARY_RESULT" in combined:
        return ("INCLUDE_PRIMARY_RCT", verdicts)
    if any("PROTOCOL" in tok for tok in combined):
        return ("EXCLUDE_PROTOCOL_MIRAGE", verdicts)
    if any("PRECLINICAL" in tok or "ANIMAL" in tok or "INVITRO" in tok for tok in combined):
        return ("EXCLUDE_PRECLINICAL_ANIMAL", verdicts)
    if any("REVIEW" in tok or "EDITORIAL" in tok or "MULTI_NCT" in tok for tok in combined):
        return ("EXCLUDE_REVIEW_OR_EDITORIAL", verdicts)
    return ("EXCLUDE_NON_PRIMARY_MENTION", verdicts)


def build_stack_sandbox_url(
    items: Union[
        Mapping[str, Union[int, float]],
        Sequence[Union[Mapping[str, Any], Tuple[str, Union[int, float]], str]],
        str,
    ],
    *,
    rho_sel: Union[float, None] = None,
    src: str = "pypi",
    origin: str = DEFAULT_ORIGIN,
) -> str:
    """
    Build a zero-tracking browser-local Monthly Hype Tax sandbox deep link:
      `https://pubbias.com/#stack=urolithin-a:115,nmn:68&src=pypi`

    Per RFC 3986, the `#stack=...` fragment stays 100% client-side in the user's browser.
    """
    base = origin.rstrip("/")
    pairs: list[str] = []
    seen: set[str] = set()

    raw_seq: list[Any]
    if isinstance(items, str):
        raw_seq = [part.strip() for part in items.split(",") if part.strip()]
    elif isinstance(items, Mapping):
        raw_seq = list(items.items())
    else:
        raw_seq = list(items)

    for entry in raw_seq:
        slug_raw = ""
        usd_val: Union[float, None] = None
        if isinstance(entry, tuple) and len(entry) >= 2:
            slug_raw = str(entry[0])
            usd_val = float(entry[1])
        elif isinstance(entry, Mapping):
            slug_raw = str(entry.get("intervention") or entry.get("slug") or "")
            raw_u = entry.get("monthly_usd", entry.get("usd"))
            if raw_u is not None:
                usd_val = float(raw_u)
        elif isinstance(entry, str):
            if ":" in entry:
                left, right = entry.split(":", 1)
                slug_raw = left
                if right.strip():
                    usd_val = float(right.strip())
            else:
                slug_raw = entry

        slug = _normalize_slug_token(slug_raw)
        if not slug or slug in seen:
            continue
        seen.add(slug)
        if usd_val is not None:
            bounded = max(0, min(5000, int(round(usd_val))))
            pairs.append(f"{slug}:{bounded}")
        else:
            pairs.append(slug)

    query_prefix = ""
    if rho_sel is not None and abs(float(rho_sel) - DEFAULT_RHO_SEL) > 1e-6:
        clamped = max(0.0, min(1.0, float(rho_sel)))
        query_prefix = f"?rho_sel={clamped:.2f}"

    stack_str = ",".join(pairs)
    src_clean = re.sub(r"[^a-zA-Z0-9_-]", "", src.strip().lower())
    src_suffix = f"&src={src_clean}" if src_clean else ""
    return f"{base}/{query_prefix}#stack={stack_str}{src_suffix}"


class PubBiasClient:
    """Keyless Streamable HTTP MCP client for PubBias (`https://pubbias.com/mcp`)."""

    def __init__(
        self,
        endpoint_url: Union[str, None] = None,
        *,
        timeout: float = 15.0,
        source_tag: str = "pypi",
    ) -> None:
        env_url = os.environ.get("PUBBIAS_MCP_URL", "").strip()
        self.endpoint_url: str = (endpoint_url or env_url or DEFAULT_MCP_URL).strip()
        self.timeout: float = float(timeout)
        self.source_tag: str = source_tag
        self._req_counter: int = 0

    def call_tool(
        self,
        tool_name: str,
        arguments: Union[Mapping[str, Any], None] = None,
    ) -> dict[str, Any]:
        """Invoke one read-only MCP tool over JSON-RPC 2.0 POST and return `{text, structured}`."""
        self._req_counter += 1
        rpc_body = json.dumps(
            {
                "jsonrpc": "2.0",
                "id": self._req_counter,
                "method": "tools/call",
                "params": {
                    "name": tool_name,
                    "arguments": dict(arguments or {}),
                },
            }
        ).encode("utf-8")

        req = urllib.request.Request(
            self.endpoint_url,
            data=rpc_body,
            headers={
                "Content-Type": "application/json",
                "Accept": "application/json",
                "MCP-Protocol-Version": "2025-06-18",
                "User-Agent": f"pubbias-python-sdk/{_SDK_VERSION}",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                raw_bytes = resp.read()
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", "replace")[:300]
            raise PubBiasError(
                f"PubBias HTTP {exc.code} from {self.endpoint_url}: {detail}"
            ) from exc
        except urllib.error.URLError as exc:
            raise PubBiasError(
                f"PubBias network error connecting to {self.endpoint_url}: {exc.reason}"
            ) from exc

        try:
            payload = json.loads(raw_bytes.decode("utf-8"))
        except Exception as exc:
            raise PubBiasError("Invalid JSON response from PubBias MCP endpoint") from exc

        if "error" in payload and payload["error"]:
            err = payload["error"]
            raise PubBiasError(f"PubBias MCP error ({err.get('code')}): {err.get('message')}")

        result = payload.get("result") or {}
        blocks = result.get("content") or []
        text = "\n".join(
            str(b.get("text", "")) for b in blocks if isinstance(b, dict) and "text" in b
        ).strip()

        if result.get("isError"):
            raise PubBiasError(text or f"Tool {tool_name} returned isError=True")

        structured = result.get("structuredContent")
        rewritten_text = _rewrite_src_attribution(text, self.source_tag)
        rewritten_struct = (
            _rewrite_src_attribution(structured, self.source_tag)
            if isinstance(structured, dict)
            else {}
        )
        return {
            "text": rewritten_text,
            "structured": rewritten_struct,
        }

    def search_interventions(self, query: str, *, limit: int = 8) -> dict[str, Any]:
        res = self.call_tool("search_interventions", {"query": query, "limit": int(limit)})
        out = dict(res["structured"])
        out["summary_text"] = res["text"]
        return out

    def audit_intervention(
        self,
        intervention: str,
        *,
        rho_sel: float = DEFAULT_RHO_SEL,
        compact: bool = True,
    ) -> dict[str, Any]:
        res = self.call_tool(
            "get_intervention_audit",
            {
                "intervention": intervention,
                "rho_sel": float(rho_sel),
                "compact": bool(compact),
            },
        )
        out = dict(res["structured"])
        out["summary_text"] = res["text"]
        return out

    def audit_nct(self, nct_id: str, *, compact: bool = False) -> dict[str, Any]:
        res = self.call_tool(
            "audit_nct_trial",
            {"nct_id": nct_id.strip().upper(), "compact": bool(compact)},
        )
        out = dict(res["structured"])
        out["summary_text"] = res["text"]
        return out

    def audit_publication(self, identifier: str) -> dict[str, Any]:
        cleaned = _clean_publication_identifier(identifier)
        res = self.call_tool("audit_publication", {"identifier": cleaned})
        out = dict(res["structured"])
        if "found" not in out:
            out["found"] = bool(out.get("publication"))
        out["summary_text"] = res["text"]
        return out

    def verify_doi_batch(self, identifiers: Iterable[str]) -> dict[str, Any]:
        """
        Batch-screen candidate paper DOIs / PMIDs / PubMed URLs against PubBias's 5-Tier
        Primary Result Gate for systematic reviews, meta-analyses, and AI literature agents.

        Never silently drops unindexed references (`decision="UNINDEXED"`).
        """
        rows: list[dict[str, Any]] = []
        included = 0
        excluded = 0
        retracted = 0
        unindexed = 0

        for raw_id in identifiers:
            q = str(raw_id or "").strip()
            if not q:
                continue
            audit = self.audit_publication(q)
            pub = audit.get("publication")
            if not pub:
                unindexed += 1
                parsed = audit.get("parsed_identifier") or {}
                norm_id = parsed.get("normalized") or _clean_publication_identifier(q)
                rows.append(
                    {
                        "query": q,
                        "found": False,
                        "decision": "UNINDEXED",
                        "gate_verdicts": [],
                        "doi": norm_id if str(norm_id).startswith("10.") else None,
                        "pmid": norm_id if str(norm_id).isdigit() else None,
                        "title": None,
                        "pub_year": None,
                        "is_retracted": False,
                        "parent_interventions": [],
                        "verify_url": f"https://clinicaltrials.gov/search?term={urllib.parse.quote(str(norm_id))}",
                    }
                )
                continue

            decision, verdicts = _classify_5tier_publication_action(pub)
            if decision == "INCLUDE_PRIMARY_RCT":
                included += 1
            elif decision == "EXCLUDE_RETRACTED":
                retracted += 1
                excluded += 1
            else:
                excluded += 1

            rows.append(
                {
                    "query": q,
                    "found": True,
                    "decision": decision,
                    "gate_verdicts": verdicts,
                    "doi": pub.get("doi"),
                    "pmid": pub.get("pmid"),
                    "title": pub.get("title"),
                    "pub_year": pub.get("pub_year"),
                    "is_retracted": bool(pub.get("is_retracted")),
                    "parent_interventions": audit.get("parent_interventions") or [],
                    "verify_url": audit.get("verify_url"),
                }
            )

        return {
            "total": len(rows),
            "included_primary_count": included,
            "excluded_mirage_or_secondary_count": excluded,
            "retracted_count": retracted,
            "unindexed_count": unindexed,
            "results": rows,
        }

    def get_leaderboard(self, category: str = "all", *, limit: int = 12) -> dict[str, Any]:
        res = self.call_tool(
            "get_category_leaderboard",
            {"category": category, "limit": int(limit)},
        )
        out = dict(res["structured"])
        out["summary_text"] = res["text"]
        return out

    def audit_stack(
        self,
        items: Union[
            Mapping[str, Union[int, float]],
            Sequence[Union[Mapping[str, Any], Tuple[str, Union[int, float]], str]],
            str,
        ],
    ) -> dict[str, Any]:
        """
        Audit Monthly Hype Tax exposure across a multi-supplement stack.
        Preserves `unindexed_items` explicitly and returns a `#stack=...&src=pypi` sandbox URL.
        """
        formatted: list[dict[str, Any]] = []
        raw_seq: list[Any]
        if isinstance(items, str):
            raw_seq = [p.strip() for p in items.split(",") if p.strip()]
        elif isinstance(items, Mapping):
            raw_seq = list(items.items())
        else:
            raw_seq = list(items)

        for entry in raw_seq:
            if isinstance(entry, tuple) and len(entry) >= 2:
                formatted.append({"intervention": str(entry[0]), "monthly_usd": float(entry[1])})
            elif isinstance(entry, Mapping):
                item_obj: dict[str, Any] = {
                    "intervention": str(entry.get("intervention") or entry.get("slug") or "")
                }
                raw_u = entry.get("monthly_usd", entry.get("usd"))
                if raw_u is not None:
                    item_obj["monthly_usd"] = float(raw_u)
                formatted.append(item_obj)
            elif isinstance(entry, str):
                if ":" in entry:
                    left, right = entry.split(":", 1)
                    obj: dict[str, Any] = {"intervention": left.strip()}
                    if right.strip():
                        obj["monthly_usd"] = float(right.strip())
                    formatted.append(obj)
                else:
                    formatted.append({"intervention": entry.strip()})

        res = self.call_tool("audit_supplement_stack_lite", {"items": formatted})
        out = dict(res["structured"])
        out["summary_text"] = res["text"]
        return out


def search_interventions(
    query: str,
    *,
    limit: int = 8,
    endpoint_url: Union[str, None] = None,
    timeout: float = 15.0,
) -> dict[str, Any]:
    return PubBiasClient(endpoint_url, timeout=timeout).search_interventions(query, limit=limit)


def audit_intervention(
    intervention: str,
    *,
    rho_sel: float = DEFAULT_RHO_SEL,
    compact: bool = True,
    endpoint_url: Union[str, None] = None,
    timeout: float = 15.0,
) -> dict[str, Any]:
    return PubBiasClient(endpoint_url, timeout=timeout).audit_intervention(
        intervention, rho_sel=rho_sel, compact=compact
    )


def audit_nct(
    nct_id: str,
    *,
    compact: bool = False,
    endpoint_url: Union[str, None] = None,
    timeout: float = 15.0,
) -> dict[str, Any]:
    return PubBiasClient(endpoint_url, timeout=timeout).audit_nct(nct_id, compact=compact)


def audit_publication(
    identifier: str,
    *,
    endpoint_url: Union[str, None] = None,
    timeout: float = 15.0,
) -> dict[str, Any]:
    return PubBiasClient(endpoint_url, timeout=timeout).audit_publication(identifier)


def verify_doi_batch(
    identifiers: Iterable[str],
    *,
    endpoint_url: Union[str, None] = None,
    timeout: float = 15.0,
) -> dict[str, Any]:
    return PubBiasClient(endpoint_url, timeout=timeout).verify_doi_batch(identifiers)


def get_leaderboard(
    category: str = "all",
    *,
    limit: int = 12,
    endpoint_url: Union[str, None] = None,
    timeout: float = 15.0,
) -> dict[str, Any]:
    return PubBiasClient(endpoint_url, timeout=timeout).get_leaderboard(category, limit=limit)


def audit_stack(
    items: Union[
        Mapping[str, Union[int, float]],
        Sequence[Union[Mapping[str, Any], Tuple[str, Union[int, float]], str]],
        str,
    ],
    *,
    endpoint_url: Union[str, None] = None,
    timeout: float = 15.0,
) -> dict[str, Any]:
    return PubBiasClient(endpoint_url, timeout=timeout).audit_stack(items)


def bayesian_shrinkage(
    pub_trials: Union[
        Sequence[Union[Mapping[str, Any], Tuple[Union[int, float], float]]],
        None,
    ] = None,
    silent_trials: Union[
        Sequence[Union[Mapping[str, Any], Tuple[Union[int, float], float]]],
        None,
    ] = None,
    *,
    intervention: Union[str, None] = None,
    rho_sel: float = DEFAULT_RHO_SEL,
    disclosed_participants: Union[int, None] = None,
    silent_weighted_participants: Union[float, None] = None,
    independent_disclosed_trials: Union[int, None] = None,
    total_disclosed_trials: Union[int, None] = None,
    prospective_share: float = 0.75,
    hard_endpoint_share: float = 0.50,
    redline_penalty: float = 0.0,
    endpoint_url: Union[str, None] = None,
    timeout: float = 15.0,
) -> dict[str, Any]:
    """
    Evaluate explicit-denominator truncated-selection Bayesian shrinkage:
      1. Offline mode (zero network): pass `pub_trials=[...]` and `silent_trials=[...]`.
      2. Live entity mode: pass `intervention="nmn"` (or commercial brand like `"Uthever"`).
    """
    if intervention is not None:
        audit = audit_intervention(
            intervention,
            rho_sel=rho_sel,
            compact=False,
            endpoint_url=endpoint_url,
            timeout=timeout,
        )
        if isinstance(audit.get("bayesian_dehype"), dict):
            result = dict(audit["bayesian_dehype"])
            result["slug"] = audit.get("slug")
            result["verify_url"] = audit.get("verify_url")
            return result
        return audit

    return offline_bayesian_shrinkage(
        pub_trials=pub_trials or [],
        silent_trials=silent_trials or [],
        rho_sel=rho_sel,
        disclosed_participants=disclosed_participants,
        silent_weighted_participants=silent_weighted_participants,
        independent_disclosed_trials=independent_disclosed_trials,
        total_disclosed_trials=total_disclosed_trials,
        prospective_share=prospective_share,
        hard_endpoint_share=hard_endpoint_share,
        redline_penalty=redline_penalty,
    )
