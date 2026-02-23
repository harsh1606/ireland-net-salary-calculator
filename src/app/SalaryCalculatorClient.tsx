"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { IE_TAX_2026 } from "@/config/ie_tax_2026";
import type { Inputs, PayFrequency, PensionInput } from "@/lib/tax/types";
import { computeNet } from "@/lib/tax/engine";
import { eur, pct, toNumberSafe } from "@/lib/format/money";
import { inputsToQuery, queryToInputs } from "@/lib/url/share";

function defaultInputs(): Inputs {
  return {
    grossAnnual: 50_000,
    frequency: "annual",
    pension: { type: "none" },
    extraCreditsAnnual: 0
  };
}

export default function SalaryCalculatorClient() {
  const router = useRouter();
  const sp = useSearchParams();

  const [inputs, setInputs] = useState<Inputs>(defaultInputs());
  const [warnings, setWarnings] = useState<string[]>([]);

  // Load from query params
  useEffect(() => {
    const q = new URLSearchParams(sp.toString());
    if (q.size === 0) return;
    setInputs(queryToInputs(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const breakdown = useMemo(() => computeNet(inputs, IE_TAX_2026), [inputs]);

  useEffect(() => {
    const w: string[] = [];
    if (inputs.grossAnnual <= 0) w.push("Gross salary must be greater than 0.");
    if (inputs.pension.type === "percent" && (inputs.pension.percent < 0 || inputs.pension.percent > 100)) {
      w.push("Pension % must be between 0 and 100.");
    }
    if (inputs.grossAnnual > 0 && inputs.grossAnnual < 20_000) {
      w.push("Low gross salary: make sure you entered annual gross (not monthly/weekly).");
    }
    setWarnings(w);
  }, [inputs]);

  function updateQuery(next: Inputs) {
    const qs = inputsToQuery(next);
    router.replace(`/?${qs}`);
  }

  function onGrossChange(raw: string) {
    const n = toNumberSafe(raw);
    const next = { ...inputs, grossAnnual: n };
    setInputs(next);
    updateQuery(next);
  }

  function onFrequencyChange(freq: PayFrequency) {
    const next = { ...inputs, frequency: freq };
    setInputs(next);
    updateQuery(next);
  }

  function onExtraCreditsChange(raw: string) {
    const n = Math.max(0, toNumberSafe(raw));
    const next = { ...inputs, extraCreditsAnnual: n };
    setInputs(next);
    updateQuery(next);
  }

  function onPensionTypeChange(t: PensionInput["type"]) {
    let pension: PensionInput = { type: "none" };
    if (t === "percent") pension = { type: "percent", percent: 5 };
    if (t === "fixed") pension = { type: "fixed", amountAnnual: 1000 };

    const next = { ...inputs, pension };
    setInputs(next);
    updateQuery(next);
  }

  function onPensionValueChange(raw: string) {
    const n = toNumberSafe(raw);
    let pension = inputs.pension;

    if (pension.type === "percent") pension = { type: "percent", percent: n };
    if (pension.type === "fixed") pension = { type: "fixed", amountAnnual: Math.max(0, n) };

    const next = { ...inputs, pension };
    setInputs(next);
    updateQuery(next);
  }

  function copyShareLink() {
    const qs = inputsToQuery(inputs);
    const url = `${window.location.origin}/?${qs}`;
    navigator.clipboard.writeText(url);
    alert("Shareable link copied to clipboard.");
  }

  function downloadCSV() {
    const rows: Array<[string, string | number]> = [
      ["Tax Year", breakdown.year],
      ["Gross Annual", breakdown.grossAnnual],
      ["Pension Annual", breakdown.pensionAnnual],
      ["Income Tax (PAYE) Annual", breakdown.incomeTaxAnnual],
      ["USC Annual", breakdown.uscAnnual],
      ["PRSI Annual", breakdown.prsiAnnual],
      ["Total Deductions Annual", breakdown.totalDeductionsAnnual],
      ["Net Annual", breakdown.netAnnual],
      ["Effective Tax Rate", breakdown.effectiveTaxRate]
    ];

    const csv = ["key,value", ...rows.map(([k, v]) => `${escapeCSV(k)},${escapeCSV(String(v))}`)].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ireland-net-salary-2026-${Math.round(breakdown.grossAnnual)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const freq = inputs.frequency;

  return (
    <main className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Ireland Net Salary Calculator (PAYE) — 2026</h1>
        <p className="text-sm text-zinc-600">
          Estimate only. Not official advice. Single PAYE employee (v1). No BIK/RSUs/multiple jobs/reliefs.
        </p>
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        {/* Inputs */}
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-zinc-200">
          <h2 className="mb-4 text-lg font-medium">Inputs</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium">Annual gross salary (€)</label>
              <input
                inputMode="decimal"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                value={String(inputs.grossAnnual)}
                onChange={(e) => onGrossChange(e.target.value)}
              />
              <p className="mt-1 text-xs text-zinc-500">Enter your annual gross (before tax).</p>
            </div>

            <div>
              <label className="block text-sm font-medium">Pay frequency</label>
              <div className="mt-1 flex gap-2">
                {(["annual", "monthly", "weekly"] as PayFrequency[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => onFrequencyChange(f)}
                    className={[
                      "rounded-lg px-3 py-2 text-sm ring-1",
                      inputs.frequency === f
                        ? "bg-zinc-900 text-white ring-zinc-900"
                        : "bg-white text-zinc-800 ring-zinc-300 hover:bg-zinc-50"
                    ].join(" ")}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-zinc-200 p-3">
              <label className="block text-sm font-medium">Pension (optional)</label>

              <div className="mt-2 flex flex-wrap gap-2">
                {(["none", "percent", "fixed"] as PensionInput["type"][]).map((t) => (
                  <button
                    key={t}
                    onClick={() => onPensionTypeChange(t)}
                    className={[
                      "rounded-lg px-3 py-2 text-sm ring-1",
                      inputs.pension.type === t
                        ? "bg-zinc-900 text-white ring-zinc-900"
                        : "bg-white text-zinc-800 ring-zinc-300 hover:bg-zinc-50"
                    ].join(" ")}
                  >
                    {t === "none" ? "No pension" : t === "percent" ? "% of gross" : "Fixed annual"}
                  </button>
                ))}
              </div>

              {inputs.pension.type !== "none" && (
                <div className="mt-3">
                  <label className="block text-xs text-zinc-600">
                    {inputs.pension.type === "percent" ? "Pension % (0–100)" : "Pension annual amount (€)"}
                  </label>
                  <input
                    inputMode="decimal"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    value={String(inputs.pension.type === "percent" ? inputs.pension.percent : inputs.pension.amountAnnual)}
                    onChange={(e) => onPensionValueChange(e.target.value)}
                  />
                </div>
              )}

              <p className="mt-2 text-xs text-zinc-500">
                Assumption (MVP): pension reduces <b>Income Tax</b> taxable pay only, not USC/PRSI (configurable).
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium">Extra tax credits (€/year)</label>
              <input
                inputMode="decimal"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                value={String(inputs.extraCreditsAnnual)}
                onChange={(e) => onExtraCreditsChange(e.target.value)}
              />
              <p className="mt-1 text-xs text-zinc-500">
                Default credits already include Single Person (€2,000) + PAYE (€2,000).
              </p>
            </div>

            {warnings.length > 0 && (
              <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
                <ul className="list-disc pl-5">
                  {warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                onClick={copyShareLink}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Copy shareable link
              </button>
              <button
                onClick={downloadCSV}
                className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-zinc-900 ring-1 ring-zinc-300 hover:bg-zinc-50"
              >
                Download CSV
              </button>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-zinc-200">
          <h2 className="mb-4 text-lg font-medium">Results</h2>

          <div className="space-y-3">
            <div className="rounded-lg bg-zinc-50 p-3 ring-1 ring-zinc-200">
              <div className="text-sm text-zinc-600">Net pay ({freq})</div>
              <div className="text-2xl font-semibold">{eur.format(breakdown.netByFrequency[freq])}</div>
              <div className="mt-1 text-sm text-zinc-600">Annual net: {eur.format(breakdown.netAnnual)}</div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Info label="Effective tax rate" value={pct.format(breakdown.effectiveTaxRate)} />
              <Info label="Marginal band" value={breakdown.marginalBand} />
            </div>

            <div className="rounded-lg border border-zinc-200">
              <div className="border-b border-zinc-200 px-3 py-2 text-sm font-medium">Breakdown (annual)</div>
              <table className="w-full text-sm">
                <tbody>
                  <Row k="Gross" v={eur.format(breakdown.grossAnnual)} />
                  <Row k="Pension" v={eur.format(breakdown.pensionAnnual)} />
                  <Row k="Income Tax (PAYE)" v={eur.format(breakdown.incomeTaxAnnual)} />
                  <Row k="USC" v={eur.format(breakdown.uscAnnual)} />
                  <Row k="PRSI (employee)" v={eur.format(breakdown.prsiAnnual)} />
                  <Row k="Total deductions" v={eur.format(breakdown.totalDeductionsAnnual)} strong />
                  <Row k="Net annual" v={eur.format(breakdown.netAnnual)} strong />
                </tbody>
              </table>
            </div>

            <div className="rounded-lg bg-zinc-50 p-3 text-xs text-zinc-700 ring-1 ring-zinc-200">
              <div className="font-medium mb-1">PRSI note</div>
              <ul className="list-disc pl-5 space-y-1">
                <li>PRSI is estimated using Class A weekly bands (annual ÷ 52).</li>
                <li>
                  Default uses 4.2% for weekly income &gt; €352.01. Optional switch exists for the 1 Oct 2026 4.35% change.
                </li>
                <li>Real payroll can vary by pay pattern, credits, pension treatment, and special cases.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-zinc-200">
        <h2 className="text-lg font-medium">Assumptions & Sources (2026)</h2>
        <div className="mt-3 space-y-2 text-sm text-zinc-700">
          <p>This calculator implements the 2026 rules for <b>single PAYE employees</b> only.</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Income Tax: 20% up to €44,000, balance at 40% (single).</li>
            <li>Credits default: €2,000 Single Person + €2,000 PAYE (Employee) = €4,000.</li>
            <li>USC: bands as per Revenue; USC exemption if total income ≤ €13,000.</li>
            <li>PRSI: Class A weekly bands; annual/52 conversion; optional post-Oct 2026 rate switch exists in config.</li>
            <li>Pension: default reduces Income Tax taxable pay only (configurable).</li>
          </ul>
          <p className="text-xs text-zinc-500">Disclaimer: estimate only; not official tax or financial advice.</p>
        </div>
      </section>

      <footer className="text-xs text-zinc-500">Built with Next.js + TypeScript. No tracking, no logins, no database.</footer>
    </main>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-zinc-50 p-3 ring-1 ring-zinc-200">
      <div className="text-xs text-zinc-600">{label}</div>
      <div className="text-sm font-medium">{value}</div>
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <tr className="border-b border-zinc-100 last:border-b-0">
      <td className={["px-3 py-2 text-zinc-600", strong ? "font-medium" : ""].join(" ")}>{k}</td>
      <td className={["px-3 py-2 text-right", strong ? "font-semibold" : ""].join(" ")}>{v}</td>
    </tr>
  );
}

function escapeCSV(s: string): string {
  if (s.includes(",") || s.includes('"') || s.includes("\n")) return `"${s.replaceAll('"', '""')}"`;
  return s;
}