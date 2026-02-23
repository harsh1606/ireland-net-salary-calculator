import type { Inputs, PayFrequency, PensionInput } from "@/lib/tax/types";

export function inputsToQuery(i: Inputs): string {
  const p = new URLSearchParams();
  p.set("gross", String(i.grossAnnual));
  p.set("freq", i.frequency);

  if (i.pension.type === "percent") {
    p.set("pType", "percent");
    p.set("pVal", String(i.pension.percent));
  } else if (i.pension.type === "fixed") {
    p.set("pType", "fixed");
    p.set("pVal", String(i.pension.amountAnnual));
  } else {
    p.set("pType", "none");
  }

  p.set("extraCredits", String(i.extraCreditsAnnual));
  return p.toString();
}

export function queryToInputs(q: URLSearchParams): Inputs {
  const grossAnnual = num(q.get("gross"), 50_000);
  const frequency = (q.get("freq") as PayFrequency) || "annual";

  const pType = q.get("pType") || "none";
  const pVal = num(q.get("pVal"), 0);

  let pension: PensionInput = { type: "none" };
  if (pType === "percent") pension = { type: "percent", percent: pVal };
  if (pType === "fixed") pension = { type: "fixed", amountAnnual: pVal };

  const extraCreditsAnnual = num(q.get("extraCredits"), 0);

  return { grossAnnual, frequency, pension, extraCreditsAnnual };
}

function num(v: string | null, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}