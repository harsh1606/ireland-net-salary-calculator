import { describe, expect, it } from "vitest";
import { IE_TAX_2026 } from "@/config/ie_tax_2026";
import { computeIncomeTax, computeNet, computePRSI, computeUSC } from "@/lib/tax/engine";
import type { Inputs } from "@/lib/tax/types";

describe("Ireland tax engine (2026)", () => {
  it("USC exemption edge: 12,500 => USC 0", () => {
    expect(computeUSC(12_500, IE_TAX_2026)).toBe(0);
  });

  it("USC just above exemption: 13,001 => USC > 0", () => {
    expect(computeUSC(13_001, IE_TAX_2026)).toBeGreaterThan(0);
  });

  it("Income tax at 20k with default credits (4k) => 0 tax", () => {
    const tax = computeIncomeTax(20_000, 4_000, IE_TAX_2026);
    expect(tax).toBe(0);
  });

  it("Income tax at 44k cutoff with 4k credits => 44k*20%=8800-4000=4800", () => {
    const tax = computeIncomeTax(44_000, 4_000, IE_TAX_2026);
    expect(tax).toBe(4_800);
  });

  it("Income tax at 50k with 4k credits => 7200", () => {
    const tax = computeIncomeTax(50_000, 4_000, IE_TAX_2026);
    expect(tax).toBe(7_200);
  });

  it("PRSI: annual 18k => weekly <=352 => 0 PRSI", () => {
    const prsi = computePRSI(18_000, IE_TAX_2026);
    expect(prsi).toBe(0);
  });

  it("PRSI: annual 20k => weekly >352 => PRSI > 0", () => {
    const prsi = computePRSI(20_000, IE_TAX_2026);
    expect(prsi).toBeGreaterThan(0);
  });

  it("computeNet sanity: 35k net < gross and positive", () => {
    const inputs: Inputs = {
      grossAnnual: 35_000,
      frequency: "annual",
      pension: { type: "none" },
      extraCreditsAnnual: 0
    };
    const b = computeNet(inputs, IE_TAX_2026);
    expect(b.netAnnual).toBeGreaterThan(0);
    expect(b.netAnnual).toBeLessThan(b.grossAnnual);
  });

  it("pension percent reduces Income Tax taxable pay (default config)", () => {
    const noPension = computeNet(
      { grossAnnual: 50_000, frequency: "annual", pension: { type: "none" }, extraCreditsAnnual: 0 },
      IE_TAX_2026
    );

    const withPension = computeNet(
      { grossAnnual: 50_000, frequency: "annual", pension: { type: "percent", percent: 10 }, extraCreditsAnnual: 0 },
      IE_TAX_2026
    );

    expect(withPension.incomeTaxAnnual).toBeLessThan(noPension.incomeTaxAnnual);
    expect(withPension.netAnnual).toBeLessThan(noPension.netAnnual);
  });

  it("marginal band: 44k => 20% only; 44,001 => 40% reached", () => {
    const a = computeNet(
      { grossAnnual: 44_000, frequency: "annual", pension: { type: "none" }, extraCreditsAnnual: 0 },
      IE_TAX_2026
    );
    const b = computeNet(
      { grossAnnual: 44_001, frequency: "annual", pension: { type: "none" }, extraCreditsAnnual: 0 },
      IE_TAX_2026
    );

    expect(a.marginalBand).toBe("20% band only");
    expect(b.marginalBand).toBe("40% reached");
  });
});