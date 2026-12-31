# LAW-SPEC: Philippines TRAIN Law Individual Income Tax (`ph-train-net`)

## 1. Metadata & Effective Window
- **App Slug**: `ph-train-net`
- **Jurisdiction**: Philippines (PH — Bureau of Internal Revenue / BIR)
- **Statute / Scheme**: Republic Act No. 10963 (TRAIN Law) — 2023–2026 Graduated Individual Income Tax Schedule (0% up to PHP 250,000; 15%–35% Progressive Tiers)
- **Active Law Window**: `2023-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: PHP (₱); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Bureau of Internal Revenue (BIR) | Income Tax Rates (TRAIN Law Revised Graduated Table Effective January 1, 2023 Onwards) | https://www.bir.gov.ph/index.php/tax-information/income-tax.html |
| S2 | Official Gazette of the Philippines | Republic Act No. 10963 (TRAIN Law Sec. 24(A)(2)(a) Graduated Schedule) | https://www.officialgazette.gov.ph/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `annualTaxableIncomePhp` | number | `>= 0` | `600000` | Annual net taxable compensation/business income in PHP (after mandatory SSS, PhilHealth, Pag-IBIG employee contributions and exempt 13th-month pay up to PHP 90,000). |

### 3.2 Core Statutory Constants (2023–2026 TRAIN Schedule, S1, S2)
- `0 – 250,000`: `PHP 0` (`0%`)
- `250,001 – 400,000`: `15%` of excess over `250,000`
- `400,001 – 800,000`: `22,500 + 20%` of excess over `400,000`
- `800,001 – 2,000,000`: `102,500 + 25%` of excess over `800,000`
- `2,000,001 – 8,000,000`: `402,500 + 30%` of excess over `2,000,000`
- `> 8,000,000`: `2,202,500 + 35%` of excess over `8,000,000`

### 3.3 Exact Calculation Algorithm
```text
if x <= 250000: tax = 0
elif x <= 400000: tax = (x - 250000) * 0.15
elif x <= 800000: tax = 22500 + (x - 400000) * 0.20
elif x <= 2000000: tax = 102500 + (x - 800000) * 0.25
elif x <= 8000000: tax = 402500 + (x - 2000000) * 0.30
else: tax = 2202500 + (x - 8000000) * 0.35
annualTaxPhp = round2(tax)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Taxable PHP 250,000 exact -> PHP 0.00)**: `annualTaxableIncomePhp=250000, annualTaxPhp=0` (S1).
2. **Case 2 (Taxable PHP 400,000 -> 150k × 15% = PHP 22,500)**: `annualTaxableIncomePhp=400000, annualTaxPhp=22500` (S1).
3. **Case 3 (Taxable PHP 600,000 -> 22,500 + 200k × 20% = PHP 62,500)**: `annualTaxableIncomePhp=600000, annualTaxPhp=62500` (S1).
4. **Case 4 (Taxable PHP 1,000,000 -> 102,500 + 200k × 25% = PHP 152,500)**: `annualTaxableIncomePhp=1000000, annualTaxPhp=152500` (S1).
5. **Case 5 (Taxable PHP 2,500,000 -> 402,500 + 500k × 30% = PHP 552,500)**: `annualTaxableIncomePhp=2500000, annualTaxPhp=552500` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Philippines TRAIN Law 2023-2026 graduated individual income tax brackets (0%/15%/20%/25%/30%/35%) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T1-B10 | `verified-enacted-in-force` | Blind runtime audit of `calc.js` matched 2023-2026 TRAIN graduated brackets (0%-35%) and all 5 spot checks; upgraded to R0-VERIFIED. | S1, S2 |
