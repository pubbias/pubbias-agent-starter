"""
PubBias (`pubbias.com`) — Zero-Dependency Python SDK, CLI & MCP Stdio Bridge.

Audits unpublished NIH ClinicalTrials.gov trial denominators, >24m overdue unreported
participant shares, 5-Tier Primary Result Gate paper DOIs/PMIDs, and explicit-denominator
Bayesian publication-bias shrinkage with zero third-party runtime dependencies.

 Strictly non-commercial statutory registry & bibliometric audit only (zero medical advice).
"""
from __future__ import annotations

from pubbias.client import (
    DEFAULT_MCP_URL,
    DEFAULT_ORIGIN,
    MCP_SERVER_NAME,
    PubBiasClient,
    PubBiasError,
    audit_intervention,
    audit_nct,
    audit_publication,
    audit_stack,
    bayesian_shrinkage,
    build_stack_sandbox_url,
    get_leaderboard,
    search_interventions,
    verify_doi_batch,
)
from pubbias.math import (
    DEFAULT_RHO_SEL,
    GRID_MAX,
    GRID_MIN,
    GRID_POINTS,
    GRID_STEP,
    MATURITY_KNOTS,
    PRIOR_MEAN,
    PRIOR_SD,
    THETA_GRID,
    Z_CRIT,
    classify_maturity_tier,
    compute_dehype_metrics,
    effective_sample_size,
    evaluate_posterior_grid,
    maturity_weight,
    normal_cdf,
    offline_bayesian_shrinkage,
    trial_smd_se,
)

__version__ = "1.2.0"
__mcp_endpoint__ = "https://pubbias.com/mcp"

__all__ = [
    "__version__",
    "__mcp_endpoint__",
    "DEFAULT_MCP_URL",
    "DEFAULT_ORIGIN",
    "DEFAULT_RHO_SEL",
    "MCP_SERVER_NAME",
    "GRID_MIN",
    "GRID_MAX",
    "GRID_POINTS",
    "GRID_STEP",
    "THETA_GRID",
    "PRIOR_MEAN",
    "PRIOR_SD",
    "Z_CRIT",
    "MATURITY_KNOTS",
    "PubBiasClient",
    "PubBiasError",
    "audit_intervention",
    "audit_nct",
    "audit_publication",
    "verify_doi_batch",
    "search_interventions",
    "get_leaderboard",
    "audit_stack",
    "build_stack_sandbox_url",
    "bayesian_shrinkage",
    "offline_bayesian_shrinkage",
    "compute_dehype_metrics",
    "evaluate_posterior_grid",
    "maturity_weight",
    "classify_maturity_tier",
    "normal_cdf",
    "effective_sample_size",
    "trial_smd_se",
]
