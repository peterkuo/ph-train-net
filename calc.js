'use strict';

// Philippines TRAIN Law (RA 10963) + SSS (2025 Circular 2024-006, 15%) +
// PhilHealth (RA 11223, 5%) + Pag-IBIG (PHP 200 EE/ER cap) payroll engine.
// All monetary amounts are handled in integer centavos (1 PHP = 100 centavos)
// to guarantee zero floating-point rounding drift.

const LAW_META = Object.freeze({
  region: 'PH',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'BIR (RA 10963 TRAIN), SSS (Circ. 2024-006), PhilHealth (RA 11223), Pag-IBIG Fund',
  officialUrl: 'https://www.bir.gov.ph/WithholdingTax'
});

const MAX_MONTHLY_CENTS = 1_000_000_000; // PHP 10,000,000.00 / mo ceiling
const SSS_MSC_MIN_CENTS = 500_000;       // PHP 5,000.00
const SSS_MSC_MAX_CENTS = 3_500_000;     // PHP 35,000.00
const SSS_REG_CAP_CENTS = 2_000_000;     // PHP 20,000.00 Regular SS cap; excess -> MPF/WISP
const SSS_STEP_CENTS = 50_000;           // PHP 500.00 bracket step
const SSS_HALF_STEP_CENTS = 25_000;      // PHP 250.00 bracket boundary offset
const SSS_EC_HIGH_MSC_CENTS = 1_500_000; // PHP 15,000.00 threshold for EC PHP 30 vs PHP 10

const PHILHEALTH_FLOOR_CENTS = 1_000_000;   // PHP 10,000.00
const PHILHEALTH_CEILING_CENTS = 10_000_000; // PHP 100,000.00
const PAGIBIG_MFS_CAP_CENTS = 1_000_000;     // PHP 10,000.00 Maximum Fund Salary
const PAGIBIG_LOW_SALARY_CENTS = 150_000;    // PHP 1,500.00 (1% EE if <= 1,500, else 2%)
const THIRTEENTH_EXEMPT_CAP_CENTS = 9_000_000; // PHP 90,000.00 annual tax-exempt cap

const BIR_MONTHLY_BRACKETS = Object.freeze([
  { id: 'b0', minCents: 0, maxCents: 2_083_300, baseTaxCents: 0, ratePct: 0, label: '0% (<= PHP 20,833/mo)' },
  { id: 'b15', minCents: 2_083_300, maxCents: 3_333_300, baseTaxCents: 0, ratePct: 15, label: '15% (> PHP 20,833)' },
  { id: 'b20', minCents: 3_333_300, maxCents: 6_666_700, baseTaxCents: 187_500, ratePct: 20, label: '20% (> PHP 33,333)' },
  { id: 'b25', minCents: 6_666_700, maxCents: 16_666_700, baseTaxCents: 854_180, ratePct: 25, label: '25% (> PHP 66,667)' },
  { id: 'b30', minCents: 16_666_700, maxCents: 66_666_700, baseTaxCents: 3_354_180, ratePct: 30, label: '30% (> PHP 166,667)' },
  { id: 'b35', minCents: 66_666_700, maxCents: Infinity, baseTaxCents: 18_354_180, ratePct: 35, label: '35% (> PHP 666,667)' }
]);

const BIR_ANNUAL_BRACKETS = Object.freeze([
  { minCents: 0, maxCents: 25_000_000, baseTaxCents: 0, ratePct: 0 },
  { minCents: 25_000_000, maxCents: 40_000_000, baseTaxCents: 0, ratePct: 15 },
  { minCents: 40_000_000, maxCents: 80_000_000, baseTaxCents: 2_250_000, ratePct: 20 },
  { minCents: 80_000_000, maxCents: 200_000_000, baseTaxCents: 10_250_000, ratePct: 25 },
  { minCents: 200_000_000, maxCents: 800_000_000, baseTaxCents: 40_250_000, ratePct: 30 },
  { minCents: 800_000_000, maxCents: Infinity, baseTaxCents: 220_250_000, ratePct: 35 }
]);

function parseIsoUtcMs(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function isLawReviewDue(nowDate = new Date()) {
  const dueMs = parseIsoUtcMs(LAW_META.reviewDue);
  if (!Number.isFinite(dueMs)) return false;
  const todayUtcMs = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate());
  return todayUtcMs > dueMs;
}

function clampCents(val, max = MAX_MONTHLY_CENTS) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(max, Math.round(n));
}

function parsePhpToCents(raw, maxPhp = MAX_MONTHLY_CENTS / 100) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    return Math.min(Math.round(maxPhp * 100), Math.round(raw * 100));
  }
  const cleaned = String(raw ?? '').replace(/[₱,\s]/g, '').trim();
  if (!cleaned) return 0;
  const val = Number.parseFloat(cleaned);
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.min(Math.round(maxPhp * 100), Math.round(val * 100));
}

function formatPhp(cents) {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const pesos = Math.floor(abs / 100);
  const centavos = String(abs % 100).padStart(2, '0');
  const grouped = String(pesos).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}\u20b1${grouped}.${centavos}`;
}

function calculateSss(monthlyBaseCents) {
  const base = clampCents(monthlyBaseCents);
  if (base <= 0) {
    return { mscCents: 0, eeRegCents: 0, eeMpfCents: 0, eeCents: 0, erRegCents: 0, erMpfCents: 0, ecCents: 0, erCents: 0, totalCents: 0 };
  }
  const stepped = Math.floor((base + SSS_HALF_STEP_CENTS) / SSS_STEP_CENTS) * SSS_STEP_CENTS;
  const mscCents = Math.min(SSS_MSC_MAX_CENTS, Math.max(SSS_MSC_MIN_CENTS, stepped));
  const regMsc = Math.min(mscCents, SSS_REG_CAP_CENTS);
  const mpfMsc = Math.max(0, mscCents - SSS_REG_CAP_CENTS);

  const eeRegCents = Math.round(regMsc * 0.05);
  const eeMpfCents = Math.round(mpfMsc * 0.05);
  const eeCents = eeRegCents + eeMpfCents;

  const erRegCents = Math.round(regMsc * 0.10);
  const erMpfCents = Math.round(mpfMsc * 0.10);
  const ecCents = mscCents >= SSS_EC_HIGH_MSC_CENTS ? 3_000 : 1_000;
  const erCents = erRegCents + erMpfCents + ecCents;

  return {
    mscCents,
    eeRegCents,
    eeMpfCents,
    eeCents,
    erRegCents,
    erMpfCents,
    ecCents,
    erCents,
    totalCents: eeCents + erCents
  };
}

function calculatePhilHealth(monthlyBaseCents) {
  const base = clampCents(monthlyBaseCents);
  if (base <= 0) {
    return { salaryBaseCents: 0, totalCents: 0, eeCents: 0, erCents: 0 };
  }
  const salaryBaseCents = Math.min(PHILHEALTH_CEILING_CENTS, Math.max(PHILHEALTH_FLOOR_CENTS, base));
  const totalCents = Math.round(salaryBaseCents * 0.05);
  const eeCents = Math.floor(totalCents / 2);
  const erCents = totalCents - eeCents;
  return { salaryBaseCents, totalCents, eeCents, erCents };
}

function calculatePagIbig(monthlyBaseCents) {
  const base = clampCents(monthlyBaseCents);
  if (base <= 0) {
    return { mfsBaseCents: 0, eeRatePct: 0, eeCents: 0, erCents: 0, totalCents: 0 };
  }
  const mfsBaseCents = Math.min(PAGIBIG_MFS_CAP_CENTS, base);
  const eeRatePct = base <= PAGIBIG_LOW_SALARY_CENTS ? 1 : 2;
  const eeCents = Math.round((mfsBaseCents * eeRatePct) / 100);
  const erCents = Math.round((mfsBaseCents * 2) / 100);
  return { mfsBaseCents, eeRatePct, eeCents, erCents, totalCents: eeCents + erCents };
}

function calculateMonthlyWithholdingTax(taxableMonthlyCents, isMwe = false) {
  const taxable = clampCents(taxableMonthlyCents);
  if (isMwe || taxable <= 2_083_300) {
    return {
      taxableCents: taxable,
      taxCents: 0,
      bracket: BIR_MONTHLY_BRACKETS[0],
      isMwe: Boolean(isMwe)
    };
  }
  let matched = BIR_MONTHLY_BRACKETS[0];
  for (let i = 1; i < BIR_MONTHLY_BRACKETS.length; i++) {
    const b = BIR_MONTHLY_BRACKETS[i];
    if (taxable > b.minCents && taxable <= b.maxCents) {
      matched = b;
      break;
    }
    if (b.maxCents === Infinity && taxable > b.minCents) {
      matched = b;
    }
  }
  const excess = taxable - matched.minCents;
  const taxCents = matched.baseTaxCents + Math.round((excess * matched.ratePct) / 100);
  return {
    taxableCents: taxable,
    taxCents,
    bracket: matched,
    isMwe: false
  };
}

function calculateAnnualIncomeTax(taxableAnnualCents, isMwe = false) {
  const taxable = clampCents(taxableAnnualCents, MAX_MONTHLY_CENTS * 13);
  if (isMwe || taxable <= 25_000_000) return 0;
  for (let i = 1; i < BIR_ANNUAL_BRACKETS.length; i++) {
    const b = BIR_ANNUAL_BRACKETS[i];
    if (taxable <= b.maxCents || b.maxCents === Infinity) {
      return b.baseTaxCents + Math.round(((taxable - b.minCents) * b.ratePct) / 100);
    }
  }
  return 0;
}

function normalizeInput(input = {}) {
  const payPeriod = ['monthly', 'semi-monthly', 'annual'].includes(input.payPeriod) ? input.payPeriod : 'monthly';
  const basicInputCents = clampCents(input.basicInputCents, MAX_MONTHLY_CENTS * 12);
  const taxableAllowCents = clampCents(input.taxableAllowCents);
  const deMinimisCents = clampCents(input.deMinimisCents);
  const isMwe = Boolean(input.isMwe);
  const auto13th = input.auto13th !== undefined ? Boolean(input.auto13th) : true;
  const bonusAnnualInputCents = clampCents(input.bonusAnnualInputCents, MAX_MONTHLY_CENTS * 12);
  return { payPeriod, basicInputCents, taxableAllowCents, deMinimisCents, isMwe, auto13th, bonusAnnualInputCents };
}

function evaluatePayroll(input = {}) {
  const cfg = normalizeInput(input);
  let monthlyBasicCents = cfg.basicInputCents;
  if (cfg.payPeriod === 'semi-monthly') {
    monthlyBasicCents = cfg.basicInputCents * 2;
  } else if (cfg.payPeriod === 'annual') {
    monthlyBasicCents = Math.round(cfg.basicInputCents / 12);
  }
  monthlyBasicCents = clampCents(monthlyBasicCents);

  const monthlyTaxableAllowCents = cfg.taxableAllowCents;
  const monthlyDeMinimisCents = cfg.deMinimisCents;
  const monthlyGrossTaxableCents = monthlyBasicCents + monthlyTaxableAllowCents;
  const monthlyGrossCents = monthlyGrossTaxableCents + monthlyDeMinimisCents;

  const contribBaseCents = monthlyBasicCents > 0 ? monthlyBasicCents : monthlyGrossTaxableCents;
  const sss = calculateSss(contribBaseCents);
  const philhealth = calculatePhilHealth(contribBaseCents);
  const pagibig = calculatePagIbig(contribBaseCents);

  const statutoryEeCents = sss.eeCents + philhealth.eeCents + pagibig.eeCents;
  const statutoryErCents = sss.erCents + philhealth.erCents + pagibig.erCents;

  const rawTaxableCents = Math.max(0, monthlyGrossTaxableCents - statutoryEeCents);
  const withholding = calculateMonthlyWithholdingTax(rawTaxableCents, cfg.isMwe);

  const monthlyDeductionsCents = statutoryEeCents + withholding.taxCents;
  const monthlyNetCents = Math.max(0, monthlyGrossCents - monthlyDeductionsCents);
  const effectiveDeductionPct = monthlyGrossCents > 0 ? (monthlyDeductionsCents / monthlyGrossCents) * 100 : 0;
  const employerTotalCostCents = monthlyGrossCents + statutoryErCents;

  // Semi-monthly exact cutoff conservation (sub-items sum strictly to cutoff gross)
  const cutoffBasicCents = Math.round(monthlyBasicCents / 2);
  const cutoffTaxAllowCents = Math.round(monthlyTaxableAllowCents / 2);
  const cutoffDeMinimisCents = Math.round(monthlyDeMinimisCents / 2);
  const cutoffGrossCents = cutoffBasicCents + cutoffTaxAllowCents + cutoffDeMinimisCents;
  const cutoffSssEeCents = Math.round(sss.eeCents / 2);
  const cutoffPhEeCents = Math.round(philhealth.eeCents / 2);
  const cutoffPagEeCents = Math.round(pagibig.eeCents / 2);
  const cutoffStatEeCents = cutoffSssEeCents + cutoffPhEeCents + cutoffPagEeCents;
  const cutoffTaxableCents = Math.max(0, (cutoffBasicCents + cutoffTaxAllowCents) - cutoffStatEeCents);
  const cutoffTaxCents = Math.round(withholding.taxCents / 2);
  const cutoffNetCents = Math.max(0, cutoffGrossCents - cutoffStatEeCents - cutoffTaxCents);

  // Annual summary including 13th month / bonuses & PHP 90k exemption (RA 10963)
  const annualBonusCents = cfg.auto13th ? monthlyBasicCents : cfg.bonusAnnualInputCents;
  const exemptBonusCents = Math.min(THIRTEENTH_EXEMPT_CAP_CENTS, annualBonusCents);
  const taxableBonusCents = Math.max(0, annualBonusCents - THIRTEENTH_EXEMPT_CAP_CENTS);
  const annualGrossCents = (monthlyGrossCents * 12) + annualBonusCents;
  const annualStatutoryEeCents = statutoryEeCents * 12;
  const annualTaxableCents = (rawTaxableCents * 12) + taxableBonusCents;
  const annualIncomeTaxCents = calculateAnnualIncomeTax(annualTaxableCents, cfg.isMwe);
  const annualNetCents = Math.max(0, annualGrossCents - annualStatutoryEeCents - annualIncomeTaxCents);

  return {
    config: cfg,
    monthly: {
      basicCents: monthlyBasicCents,
      taxableAllowCents: monthlyTaxableAllowCents,
      deMinimisCents: monthlyDeMinimisCents,
      grossTaxableCents: monthlyGrossTaxableCents,
      grossCents: monthlyGrossCents,
      sss,
      philhealth,
      pagibig,
      statutoryEeCents,
      statutoryErCents,
      taxableCents: withholding.taxableCents,
      taxCents: withholding.taxCents,
      bracket: withholding.bracket,
      totalDeductionsCents: monthlyDeductionsCents,
      netCents: monthlyNetCents,
      effectiveDeductionPct,
      employerTotalCostCents
    },
    semiMonthly: {
      basicCents: cutoffBasicCents,
      taxAllowCents: cutoffTaxAllowCents,
      deMinimisCents: cutoffDeMinimisCents,
      grossCents: cutoffGrossCents,
      sssEeCents: cutoffSssEeCents,
      philhealthEeCents: cutoffPhEeCents,
      pagibigEeCents: cutoffPagEeCents,
      statutoryEeCents: cutoffStatEeCents,
      taxableCents: cutoffTaxableCents,
      taxCents: cutoffTaxCents,
      netCents: cutoffNetCents
    },
    annual: {
      bonusCents: annualBonusCents,
      exemptBonusCents,
      taxableBonusCents,
      grossCents: annualGrossCents,
      statutoryEeCents: annualStatutoryEeCents,
      taxableCents: annualTaxableCents,
      taxCents: annualIncomeTaxCents,
      netCents: annualNetCents
    }
  };
}

function sanitizeCsvCell(val) {
  const str = String(val ?? '');
  const escaped = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
  if (/[",\n\r]/.test(escaped)) {
    return '"' + escaped.replaceAll('"', '""') + '"';
  }
  return escaped;
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    BIR_MONTHLY_BRACKETS,
    BIR_ANNUAL_BRACKETS,
    THIRTEENTH_EXEMPT_CAP_CENTS,
    isLawReviewDue,
    parseIsoUtcMs,
    parsePhpToCents,
    formatPhp,
    calculateSss,
    calculatePhilHealth,
    calculatePagIbig,
    calculateMonthlyWithholdingTax,
    calculateAnnualIncomeTax,
    evaluatePayroll,
    sanitizeCsvCell
  };
}
