'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "ph-train-net",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "PH",
    "jurisdiction": "PH-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-01-01",
    "reviewDue": "2027-01-01",
    "authority": "BIR (RA 10963 TRAIN), SSS (Circ. 2024-006), PhilHealth (RA 11223), Pag-IBIG Fund",
    "officialUrl": "https://www.bir.gov.ph/WithholdingTax",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Manila",
    "sources": [
      "Bureau of Internal Revenue (BIR) — Revised Withholding Tax Table & TRAIN Law (RA 10963 Sec. 24(A)(2)(a))",
      "Official Gazette of the Philippines — Republic Act No. 10963",
      "SSS Circular No. 2024-006 — 2025 15% Contribution Schedule (MSC PHP 5,000–35,000 incl. MPF/WISP & EC)",
      "PhilHealth (RA 11223) — 5.0% Premium Schedule (PHP 10,000–100,000 salary bounds)",
      "Pag-IBIG Fund (HDMF) — 2024–2026 Maximum Fund Salary PHP 10,000 (PHP 200 EE/ER cap)"
    ],
    "exclusions": [
      "Does not handle multi-employee payroll batches, BIR 2316 XML export, or prior-year adjustments"
    ],
    "assumptions": [
      "All monetary values are calculated in integer centavos (1 PHP = 100 centavos) with HALF_UP rounding",
      "Monthly withholding uses BIR revised monthly table; annualized summary uses RA 10963 graduated annual table including PHP 90,000 13th-month exemption"
    ]
  },
  "ruleSets": [
    {
      "id": "ph-train-2025-2026",
      "from": "2025-01-01",
      "paramsRef": "ph2025"
    }
  ],
  "format": {
    "currency": "PHP",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "payPeriod",
      "type": "enum",
      "options": [
        "monthly",
        "semi-monthly",
        "annual"
      ],
      "default": "monthly",
      "privacy": "private",
      "required": true
    },
    {
      "id": "basicSalary",
      "type": "money",
      "min": "0",
      "max": "12000000000",
      "default": "45000",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "taxableAllow",
      "type": "money",
      "min": "0",
      "max": "1000000000",
      "default": "0",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "deMinimis",
      "type": "money",
      "min": "0",
      "max": "1000000000",
      "default": "2000",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "isMwe",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "auto13th",
      "type": "boolean",
      "default": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "bonusAnnualInput",
      "type": "money",
      "min": "0",
      "max": "12000000000",
      "default": "0",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "sample-45k-de-minimis-2k",
      "kind": "synthetic",
      "values": {
        "payPeriod": "monthly",
        "basicSalary": "45000",
        "taxableAllow": "0",
        "deMinimis": "2000",
        "isMwe": false,
        "auto13th": true,
        "bonusAnnualInput": "0"
      }
    }
  ],
  "params": {
    "ph2025": {
      "maxMonthlyCents": "1000000000",
      "maxAnnualTaxableCents": "13000000000",
      "sssMscMinCents": "500000",
      "sssMscMaxCents": "3500000",
      "sssRegCapCents": "2000000",
      "sssStepCents": "50000",
      "sssHalfStepCents": "25000",
      "sssEcHighMscCents": "1500000",
      "sssEcHighCents": "3000",
      "sssEcLowCents": "1000",
      "philhealthFloorCents": "1000000",
      "philhealthCeilingCents": "10000000",
      "pagibigMfsCapCents": "1000000",
      "pagibigLowSalaryCents": "150000",
      "thirteenthExemptCapCents": "9000000",
      "birMonthlyTiers": [
        {
          "upTo": "2083300",
          "rateNum": "0"
        },
        {
          "upTo": "3333300",
          "rateNum": "15"
        },
        {
          "upTo": "6666700",
          "rateNum": "20"
        },
        {
          "upTo": "16666700",
          "rateNum": "25"
        },
        {
          "upTo": "66666700",
          "rateNum": "30"
        },
        {
          "upTo": null,
          "rateNum": "35"
        }
      ],
      "birAnnualTiers": [
        {
          "upTo": "25000000",
          "rateNum": "0"
        },
        {
          "upTo": "40000000",
          "rateNum": "15"
        },
        {
          "upTo": "80000000",
          "rateNum": "20"
        },
        {
          "upTo": "200000000",
          "rateNum": "25"
        },
        {
          "upTo": "800000000",
          "rateNum": "30"
        },
        {
          "upTo": null,
          "rateNum": "35"
        }
      ]
    }
  },
  "nodes": [
    {
      "id": "isSemi",
      "op": "logic.eq",
      "args": [
        "$in.payPeriod",
        {
          "literal": "semi-monthly"
        }
      ]
    },
    {
      "id": "isAnnual",
      "op": "logic.eq",
      "args": [
        "$in.payPeriod",
        {
          "literal": "annual"
        }
      ]
    },
    {
      "id": "semiMonthlyBasic",
      "op": "math.mul",
      "args": [
        "$in.basicSalary",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "annualMonthlyBasic",
      "op": "math.divRound",
      "args": [
        "$in.basicSalary",
        {
          "int": "12"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "annualOrMonthlyBasic",
      "op": "logic.if",
      "args": [
        "$n.isAnnual",
        "$n.annualMonthlyBasic",
        "$in.basicSalary"
      ]
    },
    {
      "id": "rawMonthlyBasic",
      "op": "logic.if",
      "args": [
        "$n.isSemi",
        "$n.semiMonthlyBasic",
        "$n.annualOrMonthlyBasic"
      ]
    },
    {
      "id": "monthlyBasicCents",
      "op": "round.clamp",
      "args": [
        "$n.rawMonthlyBasic"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxMonthlyCents"
    },
    {
      "id": "monthlyTaxableAllowCents",
      "op": "round.clamp",
      "args": [
        "$in.taxableAllow"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxMonthlyCents"
    },
    {
      "id": "monthlyDeMinimisCents",
      "op": "round.clamp",
      "args": [
        "$in.deMinimis"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxMonthlyCents"
    },
    {
      "id": "monthlyGrossTaxableCents",
      "op": "math.add",
      "args": [
        "$n.monthlyBasicCents",
        "$n.monthlyTaxableAllowCents"
      ]
    },
    {
      "id": "monthlyGrossCents",
      "op": "math.add",
      "args": [
        "$n.monthlyGrossTaxableCents",
        "$n.monthlyDeMinimisCents"
      ]
    },
    {
      "id": "hasBasic",
      "op": "logic.gt",
      "args": [
        "$n.monthlyBasicCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "contribBaseCents",
      "op": "logic.if",
      "args": [
        "$n.hasBasic",
        "$n.monthlyBasicCents",
        "$n.monthlyGrossTaxableCents"
      ]
    },
    {
      "id": "hasContribBase",
      "op": "logic.gt",
      "args": [
        "$n.contribBaseCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "sssSteppedAdd",
      "op": "math.add",
      "args": [
        "$n.contribBaseCents",
        "$p.sssHalfStepCents"
      ]
    },
    {
      "id": "sssSteppedDiv",
      "op": "math.divRound",
      "args": [
        "$n.sssSteppedAdd",
        "$p.sssStepCents"
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "sssStepped",
      "op": "math.mul",
      "args": [
        "$n.sssSteppedDiv",
        "$p.sssStepCents"
      ]
    },
    {
      "id": "sssMscClamped",
      "op": "round.clamp",
      "args": [
        "$n.sssStepped"
      ],
      "clampMin": "$p.sssMscMinCents",
      "clampMax": "$p.sssMscMaxCents"
    },
    {
      "id": "sssMscCents",
      "op": "logic.if",
      "args": [
        "$n.hasContribBase",
        "$n.sssMscClamped",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "sssRegMsc",
      "op": "math.min",
      "args": [
        "$n.sssMscCents",
        "$p.sssRegCapCents"
      ]
    },
    {
      "id": "sssMpfDiff",
      "op": "math.sub",
      "args": [
        "$n.sssMscCents",
        "$p.sssRegCapCents"
      ]
    },
    {
      "id": "sssMpfMsc",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.sssMpfDiff"
      ]
    },
    {
      "id": "sssEeRegCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.sssRegMsc",
        {
          "int": "5"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "sssEeMpfCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.sssMpfMsc",
        {
          "int": "5"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "sssEeCents",
      "op": "math.add",
      "args": [
        "$n.sssEeRegCents",
        "$n.sssEeMpfCents"
      ]
    },
    {
      "id": "sssErRegCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.sssRegMsc",
        {
          "int": "10"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "sssErMpfCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.sssMpfMsc",
        {
          "int": "10"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "sssIsHighEc",
      "op": "logic.gte",
      "args": [
        "$n.sssMscCents",
        "$p.sssEcHighMscCents"
      ]
    },
    {
      "id": "sssEcNonZero",
      "op": "logic.if",
      "args": [
        "$n.sssIsHighEc",
        "$p.sssEcHighCents",
        "$p.sssEcLowCents"
      ]
    },
    {
      "id": "sssEcRaw",
      "op": "logic.if",
      "args": [
        "$n.hasContribBase",
        "$n.sssEcNonZero",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "sssEcCents",
      "op": "math.add",
      "args": [
        "$n.sssEcRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "sssErSub",
      "op": "math.add",
      "args": [
        "$n.sssErRegCents",
        "$n.sssErMpfCents"
      ]
    },
    {
      "id": "sssErCents",
      "op": "math.add",
      "args": [
        "$n.sssErSub",
        "$n.sssEcCents"
      ]
    },
    {
      "id": "sssTotalCents",
      "op": "math.add",
      "args": [
        "$n.sssEeCents",
        "$n.sssErCents"
      ]
    },
    {
      "id": "phBaseClamped",
      "op": "round.clamp",
      "args": [
        "$n.contribBaseCents"
      ],
      "clampMin": "$p.philhealthFloorCents",
      "clampMax": "$p.philhealthCeilingCents"
    },
    {
      "id": "philhealthSalaryBaseCents",
      "op": "logic.if",
      "args": [
        "$n.hasContribBase",
        "$n.phBaseClamped",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "philhealthTotalCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.philhealthSalaryBaseCents",
        {
          "int": "5"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "philhealthEeCents",
      "op": "math.divRound",
      "args": [
        "$n.philhealthTotalCents",
        {
          "int": "2"
        }
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "philhealthErCents",
      "op": "math.sub",
      "args": [
        "$n.philhealthTotalCents",
        "$n.philhealthEeCents"
      ]
    },
    {
      "id": "pagMfsBaseCents",
      "op": "math.min",
      "args": [
        "$p.pagibigMfsCapCents",
        "$n.contribBaseCents"
      ]
    },
    {
      "id": "pagIsLow",
      "op": "logic.lte",
      "args": [
        "$n.contribBaseCents",
        "$p.pagibigLowSalaryCents"
      ]
    },
    {
      "id": "pagRateNonZero",
      "op": "logic.if",
      "args": [
        "$n.pagIsLow",
        {
          "int": "1"
        },
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "pagibigEeRatePct",
      "op": "logic.if",
      "args": [
        "$n.hasContribBase",
        "$n.pagRateNonZero",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "pagibigEeCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.pagMfsBaseCents",
        "$n.pagibigEeRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "pagibigErCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.pagMfsBaseCents",
        {
          "int": "2"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "pagibigTotalCents",
      "op": "math.add",
      "args": [
        "$n.pagibigEeCents",
        "$n.pagibigErCents"
      ]
    },
    {
      "id": "statEeSub",
      "op": "math.add",
      "args": [
        "$n.sssEeCents",
        "$n.philhealthEeCents"
      ]
    },
    {
      "id": "statutoryEeCents",
      "op": "math.add",
      "args": [
        "$n.statEeSub",
        "$n.pagibigEeCents"
      ]
    },
    {
      "id": "statErSub",
      "op": "math.add",
      "args": [
        "$n.sssErCents",
        "$n.philhealthErCents"
      ]
    },
    {
      "id": "statutoryErCents",
      "op": "math.add",
      "args": [
        "$n.statErSub",
        "$n.pagibigErCents"
      ]
    },
    {
      "id": "rawTaxableDiff",
      "op": "math.sub",
      "args": [
        "$n.monthlyGrossTaxableCents",
        "$n.statutoryEeCents"
      ]
    },
    {
      "id": "monthlyTaxableCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawTaxableDiff"
      ]
    },
    {
      "id": "monthlyWithholding",
      "op": "tier.progressive",
      "args": [
        "$n.monthlyTaxableCents",
        "$p.birMonthlyTiers"
      ],
      "rateDenominator": 100,
      "roundAt": "total",
      "rounding": "HALF_UP"
    },
    {
      "id": "monthlyTaxCents",
      "op": "logic.if",
      "args": [
        "$in.isMwe",
        {
          "int": "0"
        },
        "$n.monthlyWithholding"
      ]
    },
    {
      "id": "monthlyMarginalRatePct",
      "op": "logic.if",
      "args": [
        "$in.isMwe",
        {
          "int": "0"
        },
        "$n.monthlyWithholding.marginalRateNum"
      ]
    },
    {
      "id": "monthlyTotalDeductionsCents",
      "op": "math.add",
      "args": [
        "$n.statutoryEeCents",
        "$n.monthlyTaxCents"
      ]
    },
    {
      "id": "monthlyNetDiff",
      "op": "math.sub",
      "args": [
        "$n.monthlyGrossCents",
        "$n.monthlyTotalDeductionsCents"
      ]
    },
    {
      "id": "monthlyNetCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.monthlyNetDiff"
      ]
    },
    {
      "id": "employerTotalCostCents",
      "op": "math.add",
      "args": [
        "$n.monthlyGrossCents",
        "$n.statutoryErCents"
      ]
    },
    {
      "id": "semiBasicCents",
      "op": "math.divRound",
      "args": [
        "$n.monthlyBasicCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "semiTaxAllowCents",
      "op": "math.divRound",
      "args": [
        "$n.monthlyTaxableAllowCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "semiDeMinimisCents",
      "op": "math.divRound",
      "args": [
        "$n.monthlyDeMinimisCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "semiGrossSub",
      "op": "math.add",
      "args": [
        "$n.semiBasicCents",
        "$n.semiTaxAllowCents"
      ]
    },
    {
      "id": "semiGrossCents",
      "op": "math.add",
      "args": [
        "$n.semiGrossSub",
        "$n.semiDeMinimisCents"
      ]
    },
    {
      "id": "semiSssEeCents",
      "op": "math.divRound",
      "args": [
        "$n.sssEeCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "semiPhilhealthEeCents",
      "op": "math.divRound",
      "args": [
        "$n.philhealthEeCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "semiPagibigEeCents",
      "op": "math.divRound",
      "args": [
        "$n.pagibigEeCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "semiStatSub",
      "op": "math.add",
      "args": [
        "$n.semiSssEeCents",
        "$n.semiPhilhealthEeCents"
      ]
    },
    {
      "id": "semiStatEeCents",
      "op": "math.add",
      "args": [
        "$n.semiStatSub",
        "$n.semiPagibigEeCents"
      ]
    },
    {
      "id": "semiTaxableDiff",
      "op": "math.sub",
      "args": [
        "$n.semiGrossSub",
        "$n.semiStatEeCents"
      ]
    },
    {
      "id": "semiTaxableCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.semiTaxableDiff"
      ]
    },
    {
      "id": "semiTaxCents",
      "op": "math.divRound",
      "args": [
        "$n.monthlyTaxCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "semiNetSub",
      "op": "math.sub",
      "args": [
        "$n.semiGrossCents",
        "$n.semiStatEeCents"
      ]
    },
    {
      "id": "semiNetDiff",
      "op": "math.sub",
      "args": [
        "$n.semiNetSub",
        "$n.semiTaxCents"
      ]
    },
    {
      "id": "semiNetCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.semiNetDiff"
      ]
    },
    {
      "id": "annualBonusCents",
      "op": "logic.if",
      "args": [
        "$in.auto13th",
        "$n.monthlyBasicCents",
        "$in.bonusAnnualInput"
      ]
    },
    {
      "id": "annualExemptBonusCents",
      "op": "math.min",
      "args": [
        "$p.thirteenthExemptCapCents",
        "$n.annualBonusCents"
      ]
    },
    {
      "id": "annualTaxableBonusDiff",
      "op": "math.sub",
      "args": [
        "$n.annualBonusCents",
        "$p.thirteenthExemptCapCents"
      ]
    },
    {
      "id": "annualTaxableBonusCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.annualTaxableBonusDiff"
      ]
    },
    {
      "id": "annualGrossBase",
      "op": "math.mul",
      "args": [
        "$n.monthlyGrossCents",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "annualGrossCents",
      "op": "math.add",
      "args": [
        "$n.annualGrossBase",
        "$n.annualBonusCents"
      ]
    },
    {
      "id": "annualStatutoryEeCents",
      "op": "math.mul",
      "args": [
        "$n.statutoryEeCents",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "annualTaxableBase",
      "op": "math.mul",
      "args": [
        "$n.monthlyTaxableCents",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "annualTaxableRaw",
      "op": "math.add",
      "args": [
        "$n.annualTaxableBase",
        "$n.annualTaxableBonusCents"
      ]
    },
    {
      "id": "annualTaxableCents",
      "op": "round.clamp",
      "args": [
        "$n.annualTaxableRaw"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxAnnualTaxableCents"
    },
    {
      "id": "annualTaxCalc",
      "op": "tier.progressive",
      "args": [
        "$n.annualTaxableCents",
        "$p.birAnnualTiers"
      ],
      "rateDenominator": 100,
      "roundAt": "total",
      "rounding": "HALF_UP"
    },
    {
      "id": "annualIncomeTaxCents",
      "op": "logic.if",
      "args": [
        "$in.isMwe",
        {
          "int": "0"
        },
        "$n.annualTaxCalc"
      ]
    },
    {
      "id": "annualMarginalRatePct",
      "op": "logic.if",
      "args": [
        "$in.isMwe",
        {
          "int": "0"
        },
        "$n.annualTaxCalc.marginalRateNum"
      ]
    },
    {
      "id": "annualNetSub",
      "op": "math.sub",
      "args": [
        "$n.annualGrossCents",
        "$n.annualStatutoryEeCents"
      ]
    },
    {
      "id": "annualNetDiff",
      "op": "math.sub",
      "args": [
        "$n.annualNetSub",
        "$n.annualIncomeTaxCents"
      ]
    },
    {
      "id": "annualNetCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.annualNetDiff"
      ]
    }
  ],
  "outputs": [
    {
      "id": "monthlyBasicCents",
      "ref": "$n.monthlyBasicCents",
      "type": "money"
    },
    {
      "id": "monthlyTaxableAllowCents",
      "ref": "$n.monthlyTaxableAllowCents",
      "type": "money"
    },
    {
      "id": "monthlyDeMinimisCents",
      "ref": "$n.monthlyDeMinimisCents",
      "type": "money"
    },
    {
      "id": "monthlyGrossTaxableCents",
      "ref": "$n.monthlyGrossTaxableCents",
      "type": "money"
    },
    {
      "id": "monthlyGrossCents",
      "ref": "$n.monthlyGrossCents",
      "type": "money"
    },
    {
      "id": "sssMscCents",
      "ref": "$n.sssMscCents",
      "type": "money"
    },
    {
      "id": "sssEeRegCents",
      "ref": "$n.sssEeRegCents",
      "type": "money"
    },
    {
      "id": "sssEeMpfCents",
      "ref": "$n.sssEeMpfCents",
      "type": "money"
    },
    {
      "id": "sssEeCents",
      "ref": "$n.sssEeCents",
      "type": "money"
    },
    {
      "id": "sssErRegCents",
      "ref": "$n.sssErRegCents",
      "type": "money"
    },
    {
      "id": "sssErMpfCents",
      "ref": "$n.sssErMpfCents",
      "type": "money"
    },
    {
      "id": "sssEcCents",
      "ref": "$n.sssEcCents",
      "type": "money"
    },
    {
      "id": "sssErCents",
      "ref": "$n.sssErCents",
      "type": "money"
    },
    {
      "id": "sssTotalCents",
      "ref": "$n.sssTotalCents",
      "type": "money"
    },
    {
      "id": "philhealthSalaryBaseCents",
      "ref": "$n.philhealthSalaryBaseCents",
      "type": "money"
    },
    {
      "id": "philhealthTotalCents",
      "ref": "$n.philhealthTotalCents",
      "type": "money"
    },
    {
      "id": "philhealthEeCents",
      "ref": "$n.philhealthEeCents",
      "type": "money"
    },
    {
      "id": "philhealthErCents",
      "ref": "$n.philhealthErCents",
      "type": "money"
    },
    {
      "id": "pagibigMfsBaseCents",
      "ref": "$n.pagMfsBaseCents",
      "type": "money"
    },
    {
      "id": "pagibigEeRatePct",
      "ref": "$n.pagibigEeRatePct",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "pagibigEeCents",
      "ref": "$n.pagibigEeCents",
      "type": "money"
    },
    {
      "id": "pagibigErCents",
      "ref": "$n.pagibigErCents",
      "type": "money"
    },
    {
      "id": "pagibigTotalCents",
      "ref": "$n.pagibigTotalCents",
      "type": "money"
    },
    {
      "id": "statutoryEeCents",
      "ref": "$n.statutoryEeCents",
      "type": "money"
    },
    {
      "id": "statutoryErCents",
      "ref": "$n.statutoryErCents",
      "type": "money"
    },
    {
      "id": "monthlyTaxableCents",
      "ref": "$n.monthlyTaxableCents",
      "type": "money"
    },
    {
      "id": "monthlyTaxCents",
      "ref": "$n.monthlyTaxCents",
      "type": "money"
    },
    {
      "id": "monthlyMarginalRatePct",
      "ref": "$n.monthlyMarginalRatePct",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "monthlyTotalDeductionsCents",
      "ref": "$n.monthlyTotalDeductionsCents",
      "type": "money"
    },
    {
      "id": "monthlyNetCents",
      "ref": "$n.monthlyNetCents",
      "type": "money"
    },
    {
      "id": "employerTotalCostCents",
      "ref": "$n.employerTotalCostCents",
      "type": "money"
    },
    {
      "id": "semiBasicCents",
      "ref": "$n.semiBasicCents",
      "type": "money"
    },
    {
      "id": "semiTaxAllowCents",
      "ref": "$n.semiTaxAllowCents",
      "type": "money"
    },
    {
      "id": "semiDeMinimisCents",
      "ref": "$n.semiDeMinimisCents",
      "type": "money"
    },
    {
      "id": "semiGrossCents",
      "ref": "$n.semiGrossCents",
      "type": "money"
    },
    {
      "id": "semiSssEeCents",
      "ref": "$n.semiSssEeCents",
      "type": "money"
    },
    {
      "id": "semiPhilhealthEeCents",
      "ref": "$n.semiPhilhealthEeCents",
      "type": "money"
    },
    {
      "id": "semiPagibigEeCents",
      "ref": "$n.semiPagibigEeCents",
      "type": "money"
    },
    {
      "id": "semiStatEeCents",
      "ref": "$n.semiStatEeCents",
      "type": "money"
    },
    {
      "id": "semiTaxableCents",
      "ref": "$n.semiTaxableCents",
      "type": "money"
    },
    {
      "id": "semiTaxCents",
      "ref": "$n.semiTaxCents",
      "type": "money"
    },
    {
      "id": "semiNetCents",
      "ref": "$n.semiNetCents",
      "type": "money"
    },
    {
      "id": "annualBonusCents",
      "ref": "$n.annualBonusCents",
      "type": "money"
    },
    {
      "id": "annualExemptBonusCents",
      "ref": "$n.annualExemptBonusCents",
      "type": "money"
    },
    {
      "id": "annualTaxableBonusCents",
      "ref": "$n.annualTaxableBonusCents",
      "type": "money"
    },
    {
      "id": "annualGrossCents",
      "ref": "$n.annualGrossCents",
      "type": "money"
    },
    {
      "id": "annualStatutoryEeCents",
      "ref": "$n.annualStatutoryEeCents",
      "type": "money"
    },
    {
      "id": "annualTaxableCents",
      "ref": "$n.annualTaxableCents",
      "type": "money"
    },
    {
      "id": "annualIncomeTaxCents",
      "ref": "$n.annualIncomeTaxCents",
      "type": "money"
    },
    {
      "id": "annualMarginalRatePct",
      "ref": "$n.annualMarginalRatePct",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "annualNetCents",
      "ref": "$n.annualNetCents",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "monthlyNetCents",
          "semiNetCents",
          "monthlyMarginalRatePct",
          "annualNetCents"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "input",
      "result",
      "rates"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "PH-LAW-SPEC-01-250K-ZERO",
      "PH-LAW-SPEC-02-400K",
      "PH-LAW-SPEC-03-600K",
      "PH-LAW-SPEC-04-1000K",
      "PH-LAW-SPEC-05-2500K",
      "PH-LAW-SPEC-06-9000K-35PCT",
      "PH-PAYROLL-SAMPLE-45K-DE-MINIMIS-2K",
      "PH-SSS-FLOOR-5000-PAGIBIG-1PCT-1500",
      "PH-SSS-STEP-BOUNDARY-5250",
      "PH-PHILHEALTH-CEILING-150K-13TH-CAP",
      "PH-MWE-EXEMPT-25K",
      "PH-ANNUAL-BASIS-540K",
      "PH-SEMI-MONTHLY-22500",
      "PH-ZERO-BASIC-WITH-DEMINIMIS",
      "PH-ZERO-ALL"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
