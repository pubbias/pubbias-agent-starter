"""
Deterministic Explicit-Denominator Bayesian De-Hype & Publication-Lag Survival Math Engine.

100% pure Python standard library (`math`), numerically isomorphic (`<= 1e-6`) with
PubBias's server & browser math engines (`https://pubbias.com/methodology`).
"""
from __future__ import annotations

import math
from typing import Any, Mapping, Sequence, Tuple, Union

MATURITY_KNOTS: Tuple[Tuple[float, float], ...] = (
    (0.0, 0.00),
    (6.0, 0.08),
    (12.0, 0.25),
    (18.0, 0.42),
    (24.0, 0.58),
    (36.0, 0.80),
    (48.0, 0.92),
    (60.0, 0.98),
    (84.0, 1.00),
)

GRID_MIN: float = -0.50
GRID_MAX: float = 1.50
GRID_POINTS: int = 401
GRID_STEP: float = (GRID_MAX - GRID_MIN) / (GRID_POINTS - 1)  # 0.005
THETA_GRID: Tuple[float, ...] = tuple(
    round(GRID_MIN + idx * GRID_STEP, 6) for idx in range(GRID_POINTS)
)

PRIOR_MEAN: float = 0.05
PRIOR_SD: float = 0.35
Z_CRIT: float = 1.96
DEFAULT_RHO_SEL: float = 0.70
MIN_CDF_FLOOR: float = 1e-15


def maturity_weight(delta_t_months: Union[float, int, None]) -> float:
    """Empirical piecewise-linear publication-lag maturity weight w(Δt) in [0, 1]."""
    if delta_t_months is None or float(delta_t_months) <= 0.0:
        return 0.0
    dt = float(delta_t_months)
    if dt >= MATURITY_KNOTS[-1][0]:
        return 1.0
    for idx in range(len(MATURITY_KNOTS) - 1):
        x0, y0 = MATURITY_KNOTS[idx]
        x1, y1 = MATURITY_KNOTS[idx + 1]
        if x0 <= dt <= x1:
            frac = (dt - x0) / (x1 - x0)
            return round(y0 + frac * (y1 - y0), 6)
    return 1.0


def classify_maturity_tier(delta_t_months: Union[float, int, None]) -> str:
    """Classify unreported completion lag into peer-review window vs overdue tiers."""
    dt = float(delta_t_months or 0.0)
    if dt < 24.0:
        return "IN_PUBLICATION_WINDOW"
    if dt <= 36.0:
        return "OVERDUE_UNREPORTED"
    return "CONFIRMED_GHOST"


def normal_cdf(x: float) -> float:
    """Standard normal cumulative distribution function Φ(x) via `math.erfc`."""
    return 0.5 * math.erfc(-float(x) / math.sqrt(2.0))


def effective_sample_size(enrollment: Union[int, float]) -> float:
    """Bounded effective sample size N_eff in [12, 800] for two-arm SMD standard error."""
    n = float(enrollment or 0.0)
    if n < 12.0:
        return 12.0
    if n > 800.0:
        return 800.0
    return n


def trial_smd_se(enrollment: Union[int, float]) -> float:
    """Two-arm standardized mean difference SE: σ(N) = 2 / sqrt(N_eff)."""
    return round(2.0 / math.sqrt(effective_sample_size(enrollment)), 6)


def _normalize_pub_obs(
    obs: Union[Mapping[str, Any], Tuple[Union[int, float], float]]
) -> dict[str, Any]:
    if isinstance(obs, tuple):
        n_val = float(obs[0])
        d_hat = float(obs[1])
        return {"n": n_val, "d_hat": d_hat, "sigma": trial_smd_se(n_val)}
    n_val = float(obs.get("n", obs.get("enrollment", 30)) or 30)
    d_hat = float(obs["d_hat"])
    sigma = float(obs["sigma"]) if "sigma" in obs and obs["sigma"] is not None else trial_smd_se(n_val)
    out: dict[str, Any] = {"n": n_val, "d_hat": d_hat, "sigma": sigma}
    if "nct_id" in obs:
        out["nct_id"] = str(obs["nct_id"])
    return out


def _normalize_silent_obs(
    obs: Union[Mapping[str, Any], Tuple[Union[int, float], float]]
) -> dict[str, Any]:
    if isinstance(obs, tuple):
        n_val = float(obs[0])
        second = float(obs[1])
        w_val = second if 0.0 <= second <= 1.0 else maturity_weight(second)
        return {"n": n_val, "sigma": trial_smd_se(n_val), "w": round(w_val, 6)}
    n_val = float(obs.get("n", obs.get("enrollment", 30)) or 30)
    sigma = float(obs["sigma"]) if "sigma" in obs and obs["sigma"] is not None else trial_smd_se(n_val)
    if "w" in obs and obs["w"] is not None:
        w_val = max(0.0, min(1.0, float(obs["w"])))
    elif "lag_months" in obs or "effective_lag_months" in obs:
        lag = float(obs.get("lag_months", obs.get("effective_lag_months", 0.0)) or 0.0)
        w_val = maturity_weight(lag)
    else:
        w_val = 1.0
    out: dict[str, Any] = {"n": n_val, "sigma": sigma, "w": round(w_val, 6)}
    if "nct_id" in obs:
        out["nct_id"] = str(obs["nct_id"])
    return out


def evaluate_posterior_grid(
    pub_trials: Sequence[Union[Mapping[str, Any], Tuple[Union[int, float], float]]],
    silent_trials: Sequence[Union[Mapping[str, Any], Tuple[Union[int, float], float]]],
    rho_sel: float = DEFAULT_RHO_SEL,
    prior_mean: float = PRIOR_MEAN,
    prior_sd: float = PRIOR_SD,
) -> dict[str, Any]:
    """
    Evaluate exact normalized posterior density, posterior mean, SD, 95% credible interval,
    and 81-point display curve on the 401-point grid θ in [-0.50, 1.50].
    """
    norm_pub = [_normalize_pub_obs(pt) for pt in pub_trials]
    norm_sil = [_normalize_silent_obs(st) for st in silent_trials]
    rho = max(0.0, min(1.0, float(rho_sel)))
    inv_2tau2 = 1.0 / (2.0 * prior_sd * prior_sd)

    log_unnorm: list[float] = []
    for theta in THETA_GRID:
        lp = -((theta - prior_mean) ** 2) * inv_2tau2
        for pt in norm_pub:
            sigma_m = float(pt["sigma"])
            diff = float(pt["d_hat"]) - theta
            lp -= (diff * diff) / (2.0 * sigma_m * sigma_m)
        if rho > 0.0:
            for st in norm_sil:
                w_i = float(st["w"])
                if w_i <= 0.0:
                    continue
                sigma_i = float(st["sigma"])
                z_gap = Z_CRIT - (theta / sigma_i)
                cdf_val = max(MIN_CDF_FLOOR, normal_cdf(z_gap))
                lp += (w_i * rho) * math.log(cdf_val)
        log_unnorm.append(lp)

    max_lp = max(log_unnorm)
    weights = [math.exp(lp - max_lp) for lp in log_unnorm]
    trap_weights = [
        w * (0.5 if (idx == 0 or idx == GRID_POINTS - 1) else 1.0)
        for idx, w in enumerate(weights)
    ]
    sum_trap = sum(trap_weights)
    norm_const = sum_trap * GRID_STEP
    densities = [w / norm_const for w in weights]
    probs = [tw / sum_trap for tw in trap_weights]

    mean_val = sum(THETA_GRID[i] * probs[i] for i in range(GRID_POINTS))
    var_val = sum(((THETA_GRID[i] - mean_val) ** 2) * probs[i] for i in range(GRID_POINTS))
    sd_val = math.sqrt(max(0.0, var_val))

    cum = 0.0
    ci_low = THETA_GRID[0]
    ci_high = THETA_GRID[-1]
    found_low = False
    found_high = False

    for i, p in enumerate(probs):
        prev_cum = cum
        cum += p
        th = THETA_GRID[i]
        if not found_low and cum >= 0.025:
            if i > 0 and p > 0:
                frac = (0.025 - prev_cum) / p
                ci_low = THETA_GRID[i - 1] + frac * GRID_STEP
            else:
                ci_low = th
            found_low = True
        if not found_high and cum >= 0.975:
            if i > 0 and p > 0:
                frac = (0.975 - prev_cum) / p
                ci_high = THETA_GRID[i - 1] + frac * GRID_STEP
            else:
                ci_high = th
            found_high = True

    curve = [
        {"theta": THETA_GRID[i], "density": round(densities[i], 5)}
        for i in range(0, GRID_POINTS, 5)
    ]
    return {
        "rho_sel": round(rho, 4),
        "posterior_mean": round(mean_val, 6),
        "posterior_sd": round(sd_val, 6),
        "ci_95": [round(ci_low, 6), round(ci_high, 6)],
        "curve": curve,
    }


def compute_dehype_metrics(
    pub_trials: Sequence[Union[Mapping[str, Any], Tuple[Union[int, float], float]]],
    silent_trials: Sequence[Union[Mapping[str, Any], Tuple[Union[int, float], float]]],
    disclosed_participants: int,
    silent_weighted_participants: float,
    independent_disclosed_trials: int,
    total_disclosed_trials: int,
    prospective_share: float,
    hard_endpoint_share: float,
    redline_penalty: float,
    rho_sel: float = DEFAULT_RHO_SEL,
) -> dict[str, Any]:
    """Compute 4-pillar PubBias Denominator Survival Score (0–100) and Bayesian shrinkage."""
    norm_pub = [_normalize_pub_obs(pt) for pt in pub_trials]
    norm_sil = [_normalize_silent_obs(st) for st in silent_trials]
    naive_res = evaluate_posterior_grid(norm_pub, norm_sil, rho_sel=0.0)
    dehyped_res = evaluate_posterior_grid(norm_pub, norm_sil, rho_sel=rho_sel)

    theta_naive = naive_res["posterior_mean"]
    theta_dehyped = dehyped_res["posterior_mean"]
    has_published_numerator = len(norm_pub) > 0

    if has_published_numerator:
        reference_naive = theta_naive
        raw_diff = max(0.0, reference_naive - theta_dehyped)
        effect_shrinkage_pct: Union[float, None] = round(
            min(100.0, (raw_diff / max(reference_naive, 0.05)) * 100.0), 2
        )
        hype_inflation_pct: Union[float, None] = round(
            min(300.0, (raw_diff / max(theta_dehyped, 0.04)) * 100.0), 2
        )
    else:
        reference_naive = max(theta_naive, 0.35)
        effect_shrinkage_pct = None
        hype_inflation_pct = None

    denom_weighted_n = float(disclosed_participants) + float(silent_weighted_participants)
    sbr_n = (float(silent_weighted_participants) / denom_weighted_n) if denom_weighted_n > 0 else 0.0

    rho_scale = 0.40 + 0.60 * (max(0.0, min(1.0, float(rho_sel))) / 0.70)
    effective_sbr = min(1.0, sbr_n * rho_scale)

    p1_disclosure = 40.0 * (1.0 - effective_sbr) if denom_weighted_n > 0 else 8.0
    retention = max(0.0, min(1.0, theta_dehyped / max(reference_naive, 0.08)))
    depth = 1.0 - math.exp(-max(0.0, float(disclosed_participants)) / 250.0)
    p2_bayesian = 30.0 * retention * depth

    ind_target = max(3.0, 0.50 * max(1.0, float(total_disclosed_trials)))
    ind_ratio = max(0.0, min(1.0, float(independent_disclosed_trials) / ind_target))
    design_qual = 0.50 * max(0.0, min(1.0, prospective_share)) + 0.50 * max(
        0.0, min(1.0, hard_endpoint_share)
    )
    p3_replication = 10.0 * ind_ratio + 10.0 * (
        design_qual if total_disclosed_trials > 0 else 0.2 * design_qual
    )
    p4_integrity = max(-10.0, 10.0 - float(redline_penalty))

    survival_score = max(
        0.0, min(100.0, p1_disclosure + p2_bayesian + p3_replication + p4_integrity)
    )

    if survival_score >= 75.0:
        grade = "A"
        tier_code = "HIGH_INTEGRITY_ANCHOR"
    elif survival_score >= 58.0:
        grade = "B"
        tier_code = "MODERATE_TRANSPARENCY"
    elif survival_score >= 40.0:
        grade = "C"
        tier_code = "ELEVATED_ATTRITION"
    elif survival_score >= 22.0:
        grade = "D"
        tier_code = "HIGH_FILE_DRAWER_RISK"
    else:
        grade = "F"
        tier_code = "SEVERE_DENOMINATOR_DEFICIT"

    return {
        "rho_sel": round(float(rho_sel), 4),
        "effect_model_type": "STRUCTURAL_SELECTION_ATTENUATION_PROXY",
        "has_published_numerator": has_published_numerator,
        "pubbias_survival_score": round(survival_score, 2),
        "evidence_grade": grade,
        "audit_tier": tier_code,
        "hype_inflation_pct": hype_inflation_pct,
        "effect_shrinkage_pct": effect_shrinkage_pct,
        "silent_burial_rate_pct": round(sbr_n * 100.0, 2),
        "naive_posterior": naive_res,
        "dehyped_posterior": dehyped_res,
        "score_breakdown": {
            "disclosure_pts": round(p1_disclosure, 2),
            "bayesian_retention_pts": round(p2_bayesian, 2),
            "independent_replication_pts": round(p3_replication, 2),
            "redline_integrity_pts": round(p4_integrity, 2),
        },
    }


def offline_bayesian_shrinkage(
    pub_trials: Sequence[Union[Mapping[str, Any], Tuple[Union[int, float], float]]],
    silent_trials: Sequence[Union[Mapping[str, Any], Tuple[Union[int, float], float]]],
    *,
    rho_sel: float = DEFAULT_RHO_SEL,
    disclosed_participants: Union[int, None] = None,
    silent_weighted_participants: Union[float, None] = None,
    independent_disclosed_trials: Union[int, None] = None,
    total_disclosed_trials: Union[int, None] = None,
    prospective_share: float = 0.75,
    hard_endpoint_share: float = 0.50,
    redline_penalty: float = 0.0,
) -> dict[str, Any]:
    """
    Pure offline explicit-denominator Bayesian shrinkage calculator for arbitrary
    published and unreported clinical trial sets (zero network required).
    """
    norm_pub = [_normalize_pub_obs(pt) for pt in pub_trials]
    norm_sil = [_normalize_silent_obs(st) for st in silent_trials]

    disc_n = (
        int(disclosed_participants)
        if disclosed_participants is not None
        else int(round(sum(float(pt["n"]) for pt in norm_pub)))
    )
    sil_weighted_n = (
        float(silent_weighted_participants)
        if silent_weighted_participants is not None
        else round(sum(float(st["n"]) * float(st["w"]) for st in norm_sil), 4)
    )
    tot_disc = (
        int(total_disclosed_trials)
        if total_disclosed_trials is not None
        else len(norm_pub)
    )
    ind_disc = (
        int(independent_disclosed_trials)
        if independent_disclosed_trials is not None
        else tot_disc
    )
    return compute_dehype_metrics(
        pub_trials=norm_pub,
        silent_trials=norm_sil,
        disclosed_participants=disc_n,
        silent_weighted_participants=sil_weighted_n,
        independent_disclosed_trials=ind_disc,
        total_disclosed_trials=tot_disc,
        prospective_share=prospective_share,
        hard_endpoint_share=hard_endpoint_share,
        redline_penalty=redline_penalty,
        rho_sel=rho_sel,
    )
