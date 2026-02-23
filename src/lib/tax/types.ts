export type PayFrequency = "annual" | "monthly" | "weekly";

export type PensionInput =
  | { type: "none" }
  | { type: "percent"; percent: number } // 0..100
  | { type: "fixed"; amountAnnual: number }; // >=0

export type TaxConfig = {
  year: number;
  incomeTax: {
    standardRate: number;
    higherRate: number;
    standardRateCutoffSingle: number;
    defaultCreditsSinglePAYE: number;
  };
  usc: {
    exemptionIncomeMax: number;
    bands: Array<{ upTo: number; rate: number }>;
  };
  prsi: {
    weeklyBands: Array<{ min: number; max: number; employeeRate: number }>;
    applyPostOct2026Rate: boolean;
    postOct2026EmployeeRate: number;
  };
  pension: {
    reduceIncomeTaxablePay: boolean;
    reduceUSCTaxablePay: boolean;
    reducePRSITaxablePay: boolean;
  };
};

export type Inputs = {
  grossAnnual: number;
  frequency: PayFrequency;
  pension: PensionInput;
  extraCreditsAnnual: number; // >=0
};

export type Breakdown = {
  year: number;
  grossAnnual: number;
  pensionAnnual: number;

  taxableIncomeTaxAnnual: number;
  taxableUSCAnnual: number;
  taxablePRSIAannual: number;

  creditsAnnual: number;
  incomeTaxAnnual: number;
  uscAnnual: number;
  prsiAnnual: number;

  totalDeductionsAnnual: number;
  netAnnual: number;

  netByFrequency: Record<PayFrequency, number>;
  grossByFrequency: Record<PayFrequency, number>;
  deductionsByFrequency: Record<PayFrequency, number>;

  effectiveTaxRate: number; // total deductions / gross
  marginalBand: "20% band only" | "40% reached";
};