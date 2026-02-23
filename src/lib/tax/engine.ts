import type { Breakdown, Inputs, PensionInput, TaxConfig } from "./types";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function computePension(grossAnnual: number, pension: PensionInput): number {
  if (pension.type === "none") return 0;

  if (pension.type === "percent") {
    const pct = clamp(pension.percent, 0, 100);
    return (grossAnnual * pct) / 100;
  }

  return Math.max(0, pension.amountAnnual);
}

export function computeIncomeTax(grossAnnualTaxable: number, creditsAnnual: number, config: TaxConfig): number {
  const cutoff = config.incomeTax.standardRateCutoffSingle;
  const std = config.incomeTax.standardRate;
  const high = config.incomeTax.higherRate;

  const at20 = Math.min(grossAnnualTaxable, cutoff);
  const at40 = Math.max(0, grossAnnualTaxable - cutoff);

  const grossTax = at20 * std + at40 * high;
  const netTax = Math.max(0, grossTax - Math.max(0, creditsAnnual));

  return round2(netTax);
}

export function computeUSC(grossAnnualTaxable: number, config: TaxConfig): number {
  if (grossAnnualTaxable <= config.usc.exemptionIncomeMax) return 0;

  let remaining = grossAnnualTaxable;
  let prevLimit = 0;
  let usc = 0;

  for (const band of config.usc.bands) {
    const bandLimit = band.upTo;
    const slice = Math.max(0, Math.min(remaining, bandLimit - prevLimit));
    usc += slice * band.rate;

    remaining -= slice;
    prevLimit = bandLimit;
    if (remaining <= 0) break;
  }

  return round2(usc);
}

export function computePRSI(grossAnnualTaxable: number, config: TaxConfig): number {
  const weekly = grossAnnualTaxable / 52;

  const bands = config.prsi.weeklyBands.map((b) => ({ ...b }));

  if (config.prsi.applyPostOct2026Rate) {
    for (const b of bands) {
      if (b.employeeRate > 0) b.employeeRate = config.prsi.postOct2026EmployeeRate;
    }
  }

  const band = bands.find((b) => weekly >= b.min && weekly <= b.max) ?? bands[bands.length - 1];
  const weeklyPRSI = weekly * band.employeeRate;

  return round2(weeklyPRSI * 52);
}

export function computeNet(inputs: Inputs, config: TaxConfig): Breakdown {
  const gross = Math.max(0, inputs.grossAnnual);
  const pensionAnnual = computePension(gross, inputs.pension);

  const taxableIncomeTaxAnnual = config.pension.reduceIncomeTaxablePay ? Math.max(0, gross - pensionAnnual) : gross;
  const taxableUSCAnnual = config.pension.reduceUSCTaxablePay ? Math.max(0, gross - pensionAnnual) : gross;
  const taxablePRSIAannual = config.pension.reducePRSITaxablePay ? Math.max(0, gross - pensionAnnual) : gross;

  const creditsAnnual = config.incomeTax.defaultCreditsSinglePAYE + Math.max(0, inputs.extraCreditsAnnual);

  const incomeTaxAnnual = computeIncomeTax(taxableIncomeTaxAnnual, creditsAnnual, config);
  const uscAnnual = computeUSC(taxableUSCAnnual, config);
  const prsiAnnual = computePRSI(taxablePRSIAannual, config);

  const totalDeductionsAnnual = round2(incomeTaxAnnual + uscAnnual + prsiAnnual + pensionAnnual);
  const netAnnual = round2(gross - totalDeductionsAnnual);

  const grossByFrequency = {
    annual: gross,
    monthly: gross / 12,
    weekly: gross / 52
  };

  const netByFrequency = {
    annual: netAnnual,
    monthly: netAnnual / 12,
    weekly: netAnnual / 52
  };

  const deductionsByFrequency = {
    annual: totalDeductionsAnnual,
    monthly: totalDeductionsAnnual / 12,
    weekly: totalDeductionsAnnual / 52
  };

  const effectiveTaxRate = gross > 0 ? totalDeductionsAnnual / gross : 0;

  const marginalBand = gross > config.incomeTax.standardRateCutoffSingle ? "40% reached" : "20% band only";

  return {
    year: config.year,
    grossAnnual: gross,
    pensionAnnual,
    taxableIncomeTaxAnnual,
    taxableUSCAnnual,
    taxablePRSIAannual,
    creditsAnnual,
    incomeTaxAnnual,
    uscAnnual,
    prsiAnnual,
    totalDeductionsAnnual,
    netAnnual,
    grossByFrequency,
    netByFrequency,
    deductionsByFrequency,
    effectiveTaxRate,
    marginalBand
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}