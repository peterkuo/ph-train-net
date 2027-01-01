'use strict';

// Thin compatibility adapter delegating 100% of Philippines TRAIN Law (RA 10963),
// SSS (2025 Circ. 2024-006, 15%), PhilHealth (RA 11223, 5%), and Pag-IBIG (PHP 200 cap)
// calculations to the compiled, deterministic BigInt CalculatorKit engine (`calc-kit.js` + `calc-descriptor.js`).

(function (root) {
  const isCjs = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const kit = isCjs ? require('./calc-kit.js') : root.CalculatorKit;
  const descriptor = isCjs ? require('./calc-descriptor.js') : root.CalculatorDescriptor;

  if (!kit || !descriptor) {
    throw new Error('CalculatorKit runtime or descriptor is not loaded.');
  }

  const engine = kit.createCalculatorEngine(descriptor);
  const p = descriptor.params.ph2025;

  const LAW_META = Object.freeze({
    region: descriptor.LAW_META.region,
    taxYear: descriptor.LAW_META.taxYear,
    effectiveFrom: descriptor.LAW_META.effectiveFrom,
    reviewDue: descriptor.LAW_META.reviewDue,
    authority: descriptor.LAW_META.authority,
    officialUrl: descriptor.LAW_META.officialUrl
  });

  const THIRTEENTH_EXEMPT_CAP_CENTS = Number(p.thirteenthExemptCapCents);

  const MONTHLY_LABELS = Object.freeze([
    '0% (<= PHP 20,833/mo)',
    '15% (> PHP 20,833)',
    '20% (> PHP 33,333)',
    '25% (> PHP 66,667)',
    '30% (> PHP 166,667)',
    '35% (> PHP 666,667)'
  ]);

  const MONTHLY_IDS = Object.freeze(['b0', 'b15', 'b20', 'b25', 'b30', 'b35']);

  function buildBrackets(tiers, withLabels) {
    let prev = 0;
    let cumBaseTaxCents = 0;
    return Object.freeze(tiers.map((t, i) => {
      const maxCents = t.upTo === null ? Infinity : Number(t.upTo);
      const ratePct = Number(t.rateNum);
      const entry = {
        minCents: prev,
        maxCents,
        baseTaxCents: cumBaseTaxCents,
        ratePct
      };
      if (withLabels) {
        entry.id = MONTHLY_IDS[i] || `b${ratePct}`;
        entry.label = MONTHLY_LABELS[i] || `${ratePct}%`;
      }
      if (Number.isFinite(maxCents)) {
        cumBaseTaxCents += Math.round(((maxCents - prev) * ratePct) / 100);
        prev = maxCents;
      }
      return Object.freeze(entry);
    }));
  }

  const BIR_MONTHLY_BRACKETS = buildBrackets(p.birMonthlyTiers, true);
  const BIR_ANNUAL_BRACKETS = buildBrackets(p.birAnnualTiers, false);

  function findMonthlyBracket(ratePct, isMwe) {
    if (isMwe || ratePct === 0) return BIR_MONTHLY_BRACKETS[0];
    return BIR_MONTHLY_BRACKETS.find(b => b.ratePct === ratePct) || BIR_MONTHLY_BRACKETS[0];
  }

  function centsToDecimalStr(cents) {
    const safe = Number.isFinite(cents) && cents > 0 ? Math.round(cents) : 0;
    const str = String(safe).padStart(3, '0');
    return `${str.slice(0, -2)}.${str.slice(-2)}`;
  }

  function toNum(bigVal) {
    return kit.toSafeIntegerOrThrow(bigVal);
  }

  function parseIsoUtcMs(isoDate) {
    const res = kit.parseStrictIsoDate(isoDate);
    return res.status === 'ok' ? res.value.dayIndex * 86_400_000 : NaN;
  }

  function isLawReviewDue(nowDate = new Date()) {
    return Boolean(kit.checkLawReviewDue(descriptor.LAW_META, nowDate).due);
  }

  function parsePhpToCentsStrict(raw, maxPhp = 120_000_000) {
    const strVal = typeof raw === 'number'
      ? (Number.isFinite(raw) ? String(raw) : '__invalid__')
      : raw;
    const parsed = kit.parseStrictInputNumber(strVal, {
      digits: 2,
      decimal: '.',
      group: ',',
      allowGrouping: true,
      signed: false,
      min: 0n,
      max: BigInt(Math.round(maxPhp * 100))
    });
    if (parsed.status !== 'ok') {
      return { status: parsed.status, cents: null, reason: parsed.reason };
    }
    return { status: 'ok', cents: toNum(parsed.value), reason: null };
  }

  function parsePhpToCents(raw, maxPhp = 10_000_000) {
    const res = parsePhpToCentsStrict(raw, maxPhp);
    return res.status === 'ok' ? res.cents : 0;
  }

  function formatPhp(cents) {
    const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
    return kit.formatMinorCurrencyBigInt(BigInt(safe), {
      digits: 2,
      decimal: '.',
      group: ',',
      symbol: '\u20b1',
      symbolPosition: 'prefix',
      space: ''
    }).replace('\u2212', '-');
  }

  function formatInputPhp(cents) {
    if (!Number.isFinite(cents) || cents <= 0) return '0';
    const rounded = Math.round(cents);
    return rounded % 100 === 0 ? String(rounded / 100) : (rounded / 100).toFixed(2);
  }

  function adaptSnapshot(res, rawCfg) {
    const o = res.snapshot.outputs;
    const isMwe = Boolean(rawCfg.isMwe);
    const monthlyGrossCents = toNum(o.monthlyGrossCents);
    const monthlyDeductionsCents = toNum(o.monthlyTotalDeductionsCents);
    const bracket = findMonthlyBracket(toNum(o.monthlyMarginalRatePct), isMwe);

    return {
      config: {
        payPeriod: rawCfg.payPeriod,
        basicInputCents: toNum(parsePhpToCentsStrict(rawCfg.basicSalary, 120_000_000).cents ?? 0),
        taxableAllowCents: toNum(parsePhpToCentsStrict(rawCfg.taxableAllow, 10_000_000).cents ?? 0),
        deMinimisCents: toNum(parsePhpToCentsStrict(rawCfg.deMinimis, 10_000_000).cents ?? 0),
        isMwe,
        auto13th: Boolean(rawCfg.auto13th),
        bonusAnnualInputCents: toNum(parsePhpToCentsStrict(rawCfg.bonusAnnualInput, 120_000_000).cents ?? 0)
      },
      monthly: {
        basicCents: toNum(o.monthlyBasicCents),
        taxableAllowCents: toNum(o.monthlyTaxableAllowCents),
        deMinimisCents: toNum(o.monthlyDeMinimisCents),
        grossTaxableCents: toNum(o.monthlyGrossTaxableCents),
        grossCents: monthlyGrossCents,
        sss: {
          mscCents: toNum(o.sssMscCents),
          eeRegCents: toNum(o.sssEeRegCents),
          eeMpfCents: toNum(o.sssEeMpfCents),
          eeCents: toNum(o.sssEeCents),
          erRegCents: toNum(o.sssErRegCents),
          erMpfCents: toNum(o.sssErMpfCents),
          ecCents: toNum(o.sssEcCents),
          erCents: toNum(o.sssErCents),
          totalCents: toNum(o.sssTotalCents)
        },
        philhealth: {
          salaryBaseCents: toNum(o.philhealthSalaryBaseCents),
          totalCents: toNum(o.philhealthTotalCents),
          eeCents: toNum(o.philhealthEeCents),
          erCents: toNum(o.philhealthErCents)
        },
        pagibig: {
          mfsBaseCents: toNum(o.pagibigMfsBaseCents),
          eeRatePct: toNum(o.pagibigEeRatePct),
          eeCents: toNum(o.pagibigEeCents),
          erCents: toNum(o.pagibigErCents),
          totalCents: toNum(o.pagibigTotalCents)
        },
        statutoryEeCents: toNum(o.statutoryEeCents),
        statutoryErCents: toNum(o.statutoryErCents),
        taxableCents: toNum(o.monthlyTaxableCents),
        taxCents: toNum(o.monthlyTaxCents),
        bracket,
        totalDeductionsCents: monthlyDeductionsCents,
        netCents: toNum(o.monthlyNetCents),
        effectiveDeductionPct: monthlyGrossCents > 0 ? (monthlyDeductionsCents / monthlyGrossCents) * 100 : 0,
        employerTotalCostCents: toNum(o.employerTotalCostCents)
      },
      semiMonthly: {
        basicCents: toNum(o.semiBasicCents),
        taxAllowCents: toNum(o.semiTaxAllowCents),
        deMinimisCents: toNum(o.semiDeMinimisCents),
        grossCents: toNum(o.semiGrossCents),
        sssEeCents: toNum(o.semiSssEeCents),
        philhealthEeCents: toNum(o.semiPhilhealthEeCents),
        pagibigEeCents: toNum(o.semiPagibigEeCents),
        statutoryEeCents: toNum(o.semiStatEeCents),
        taxableCents: toNum(o.semiTaxableCents),
        taxCents: toNum(o.semiTaxCents),
        netCents: toNum(o.semiNetCents)
      },
      annual: {
        bonusCents: toNum(o.annualBonusCents),
        exemptBonusCents: toNum(o.annualExemptBonusCents),
        taxableBonusCents: toNum(o.annualTaxableBonusCents),
        grossCents: toNum(o.annualGrossCents),
        statutoryEeCents: toNum(o.annualStatutoryEeCents),
        taxableCents: toNum(o.annualTaxableCents),
        taxCents: toNum(o.annualIncomeTaxCents),
        netCents: toNum(o.annualNetCents)
      }
    };
  }

  function evaluatePayrollStrict(rawInput = {}, options = {}) {
    const normalizedRaw = {
      payPeriod: ['monthly', 'semi-monthly', 'annual'].includes(rawInput.payPeriod) ? rawInput.payPeriod : 'monthly',
      basicSalary: rawInput.basicSalary === undefined ? '0' : String(rawInput.basicSalary),
      taxableAllow: rawInput.taxableAllow === undefined ? '0' : String(rawInput.taxableAllow),
      deMinimis: rawInput.deMinimis === undefined ? '0' : String(rawInput.deMinimis),
      isMwe: Boolean(rawInput.isMwe),
      auto13th: rawInput.auto13th !== undefined ? Boolean(rawInput.auto13th) : true,
      bonusAnnualInput: rawInput.bonusAnnualInput === undefined ? '0' : String(rawInput.bonusAnnualInput)
    };
    const res = engine.evaluate(normalizedRaw, options);
    if (!res.actionsAllowed) {
      return {
        status: res.status,
        actionsAllowed: false,
        errorField: res.errorField,
        reason: res.reason,
        reviewNotice: res.reviewNotice,
        result: null,
        snapshot: null
      };
    }
    return {
      status: 'ok',
      actionsAllowed: true,
      errorField: null,
      reason: null,
      reviewNotice: res.reviewNotice,
      result: adaptSnapshot(res, normalizedRaw),
      snapshot: res.snapshot
    };
  }

  function evaluatePayroll(input = {}) {
    const raw = {
      payPeriod: ['monthly', 'semi-monthly', 'annual'].includes(input.payPeriod) ? input.payPeriod : 'monthly',
      basicSalary: centsToDecimalStr(input.basicInputCents),
      taxableAllow: centsToDecimalStr(input.taxableAllowCents),
      deMinimis: centsToDecimalStr(input.deMinimisCents),
      isMwe: Boolean(input.isMwe),
      auto13th: input.auto13th !== undefined ? Boolean(input.auto13th) : true,
      bonusAnnualInput: centsToDecimalStr(input.bonusAnnualInputCents)
    };
    const strict = evaluatePayrollStrict(raw);
    if (!strict.actionsAllowed) {
      return evaluatePayrollStrict({
        payPeriod: 'monthly',
        basicSalary: '0',
        taxableAllow: '0',
        deMinimis: '0',
        isMwe: false,
        auto13th: true,
        bonusAnnualInput: '0'
      }).result;
    }
    return strict.result;
  }

  function calculateSss(monthlyBaseCents) {
    return evaluatePayroll({ payPeriod: 'monthly', basicInputCents: monthlyBaseCents }).monthly.sss;
  }

  function calculatePhilHealth(monthlyBaseCents) {
    return evaluatePayroll({ payPeriod: 'monthly', basicInputCents: monthlyBaseCents }).monthly.philhealth;
  }

  function calculatePagIbig(monthlyBaseCents) {
    return evaluatePayroll({ payPeriod: 'monthly', basicInputCents: monthlyBaseCents }).monthly.pagibig;
  }

  function calculateMonthlyWithholdingTax(taxableMonthlyCents, isMwe = false) {
    const targetTaxable = Number.isFinite(taxableMonthlyCents) && taxableMonthlyCents > 0
      ? Math.round(taxableMonthlyCents)
      : 0;
    const base = calculateSss(targetTaxable).eeCents;
    const ph = calculatePhilHealth(targetTaxable).eeCents;
    const pag = calculatePagIbig(targetTaxable).eeCents;
    // Derive exact contribution base via taxableAllow so statutoryEe is offset cleanly by engine
    const totalStatEe = targetTaxable === 0 ? 0 : base + ph + pag;
    const res = engine.evaluate({
      payPeriod: 'monthly',
      basicSalary: centsToDecimalStr(targetTaxable),
      taxableAllow: centsToDecimalStr(totalStatEe),
      deMinimis: '0',
      isMwe: Boolean(isMwe),
      auto13th: false,
      bonusAnnualInput: '0'
    });
    if (!res.actionsAllowed) {
      return { taxableCents: 0, taxCents: 0, bracket: BIR_MONTHLY_BRACKETS[0], isMwe: Boolean(isMwe) };
    }
    const o = res.snapshot.outputs;
    return {
      taxableCents: toNum(o.monthlyTaxableCents),
      taxCents: toNum(o.monthlyTaxCents),
      bracket: findMonthlyBracket(toNum(o.monthlyMarginalRatePct), Boolean(isMwe)),
      isMwe: Boolean(isMwe)
    };
  }

  function calculateAnnualIncomeTax(taxableAnnualCents, isMwe = false) {
    const targetAnnual = Number.isFinite(taxableAnnualCents) && taxableAnnualCents > 0
      ? Math.round(taxableAnnualCents)
      : 0;
    const bonusCents = targetAnnual + THIRTEENTH_EXEMPT_CAP_CENTS;
    const res = engine.evaluate({
      payPeriod: 'monthly',
      basicSalary: '0',
      taxableAllow: '0',
      deMinimis: '0',
      isMwe: Boolean(isMwe),
      auto13th: false,
      bonusAnnualInput: centsToDecimalStr(bonusCents)
    });
    if (!res.actionsAllowed) return 0;
    return toNum(res.snapshot.outputs.annualIncomeTaxCents);
  }

  function sanitizeCsvCell(val) {
    return kit.formatCsvCell(val);
  }

  function serializePayslipCsv(rows) {
    return kit.serializeCsvWithBom(rows);
  }

  const exportsObj = {
    LAW_META,
    BIR_MONTHLY_BRACKETS,
    BIR_ANNUAL_BRACKETS,
    THIRTEENTH_EXEMPT_CAP_CENTS,
    isLawReviewDue,
    parseIsoUtcMs,
    parsePhpToCentsStrict,
    parsePhpToCents,
    formatPhp,
    formatInputPhp,
    calculateSss,
    calculatePhilHealth,
    calculatePagIbig,
    calculateMonthlyWithholdingTax,
    calculateAnnualIncomeTax,
    evaluatePayroll,
    evaluatePayrollStrict,
    sanitizeCsvCell,
    serializePayslipCsv
  };

  if (isCjs) {
    module.exports = exportsObj;
  } else {
    Object.assign(root, exportsObj);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
