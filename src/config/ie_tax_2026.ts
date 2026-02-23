import type { TaxConfig } from "@/lib/tax/types";

export const IE_TAX_2026: TaxConfig = {
  year: 2026,

  incomeTax: {
    standardRate: 0.2,
    higherRate: 0.4,
    standardRateCutoffSingle: 44_000,
    defaultCreditsSinglePAYE: 4_000 // 2,000 Single Person + 2,000 PAYE(Employee)
  },

  usc: {
    exemptionIncomeMax: 13_000,
    bands: [
      { upTo: 12_012, rate: 0.005 },
      { upTo: 12_012 + 16_688, rate: 0.02 },
      { upTo: 12_012 + 16_688 + 41_344, rate: 0.03 },
      { upTo: Infinity, rate: 0.08 }
    ]
  },

  prsi: {
    weeklyBands: [
      { min: 0, max: 38, employeeRate: 0.0 },
      { min: 38, max: 352, employeeRate: 0.0 },
      { min: 352.01, max: 424, employeeRate: 0.042 },
      { min: 424.01, max: 552, employeeRate: 0.042 },
      { min: 552.01, max: Infinity, employeeRate: 0.042 }
    ],

    applyPostOct2026Rate: false,
    postOct2026EmployeeRate: 0.0435
  },

  pension: {
    reduceIncomeTaxablePay: true,
    reduceUSCTaxablePay: false,
    reducePRSITaxablePay: false
  }
};