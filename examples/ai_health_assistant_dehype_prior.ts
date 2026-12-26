#!/usr/bin/env node
/**
 * AI Health Research Assistant — Publication-Bias Prior & Stack Sandbox Integration (Zero-Dep TypeScript).
 *
 * Run directly with Node 22.6+ (`node examples/ai_health_assistant_dehype_prior.ts`), `tsx`, Deno, or Bun.
 */

interface McpToolResult {
  content: Array<{ type: string; text: string }>;
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

const MCP_URL: string = process.env.PUBBIAS_MCP_URL || "https://pubbias.com/mcp";

async function callTool(
  name: string,
  args: Record<string, unknown>,
  id: number
): Promise<McpToolResult> {
  const resp = await fetch(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": "pubbias-ts-assistant-prior/1.2.0",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
  const body = (await resp.json()) as {
    error?: { message: string };
    result?: McpToolResult;
  };
  if (body.error || !body.result) {
    throw new Error(body.error?.message || "Missing MCP result");
  }
  return body.result;
}

async function main(): Promise<void> {
  const cmp = await callTool(
    "search_interventions",
    { query: "Mitopure vs Uthever vs Creatine" },
    1
  );
  console.log("=== 1. Brand Synonym & Multi-Entity Resolution ===");
  console.log(cmp.content[0].text + "\n");

  console.log("=== 2. Bayesian File-Drawer Sensitivity Sweep (nmn, rho_sel in [0, 1]) ===");
  for (const [idx, rho] of [0.0, 0.7, 1.0].entries()) {
    const res = await callTool(
      "get_intervention_audit",
      { intervention: "nmn", rho_sel: rho, compact: true },
      idx + 2
    );
    const sc = res.structuredContent ?? {};
    const model = (sc.bayesian_selection_model ?? {}) as Record<string, unknown>;
    console.log(
      `  rho_sel=${rho.toFixed(2)} -> Survival=${model.pubbias_survival_score}/100 (Grade ${model.evidence_grade}) | Bias Inflation=+${model.hype_inflation_pct}% | ${sc.verify_url}`
    );
  }

  const stack = await callTool(
    "audit_supplement_stack_lite",
    {
      items: [
        { intervention: "Mitopure", monthly_usd: 115 },
        { intervention: "Uthever", monthly_usd: 68 },
        { intervention: "creatine", monthly_usd: 18 },
        { intervention: "experimental-unindexed-herb", monthly_usd: 40 },
      ],
    },
    9
  );
  const st = stack.structuredContent ?? {};
  const unindexed = (st.unindexed_items as string[] | undefined) ?? [];
  console.log("\n=== 3. Stack Monthly Hype Tax & Explicit Unresolved Handling ===");
  console.log(
    `Audited Spend: $${st.monthly_total_usd}/mo | Monthly Hype Tax: $${st.monthly_hype_tax_usd}/mo (${st.hype_tax_share_pct}%)`
  );
  if (unindexed.length > 0) {
    console.log(
      `Explicit Unindexed Notice: [${unindexed.join(", ")}] not in current 36-entity benchmark -> https://clinicaltrials.gov/search?term=${encodeURIComponent(unindexed[0])}`
    );
  }
  console.log(`Zero-Tracking Local Sandbox: ${st.sandbox_url}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
