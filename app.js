'use strict';

(() => {
  const STORAGE_KEY = 'ph-train-net.state.v1';
  const LANG_KEY = 'ph-train-net.language';

  const el = id => document.getElementById(id);
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');

  const SAMPLE_STATE = {
    payPeriod: 'monthly',
    basicInputCents: 4500000,
    taxableAllowCents: 0,
    deMinimisCents: 200000,
    isMwe: false,
    auto13th: true,
    bonusAnnualInputCents: 0
  };

  const ZERO_STATE = {
    payPeriod: 'monthly',
    basicInputCents: 0,
    taxableAllowCents: 0,
    deMinimisCents: 0,
    isMwe: false,
    auto13th: true,
    bonusAnnualInputCents: 0
  };

  const FIELD_UI = {
    basicSalary: { inputId: 'basicSalary', wrapId: 'basicSalaryWrap', errId: 'basicSalaryError', msgKey: 'errBasicSalary', inExceptions: false },
    taxableAllow: { inputId: 'taxableAllow', wrapId: 'taxableAllowWrap', errId: 'taxableAllowError', msgKey: 'errTaxableAllow', inExceptions: true },
    deMinimis: { inputId: 'deMinimis', wrapId: 'deMinimisWrap', errId: 'deMinimisError', msgKey: 'errDeMinimis', inExceptions: true },
    bonusAnnualInput: { inputId: 'custom13th', wrapId: 'bonusAnnualWrap', errId: 'custom13thError', msgKey: 'errCustom13th', inExceptions: true }
  };

  let state = loadState();
  let rawInputs = stateToRawInputs(state);
  let undoSnapshot = null;
  let toastTimer = 0;
  let latestStrict = null;

  function clampStoredCents(raw, fallback, maxCents) {
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) return fallback;
    return Math.min(maxCents, Math.round(raw));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return {
            payPeriod: ['monthly', 'semi-monthly', 'annual'].includes(parsed.payPeriod) ? parsed.payPeriod : 'monthly',
            basicInputCents: clampStoredCents(parsed.basicInputCents, 4500000, 12_000_000_000),
            taxableAllowCents: clampStoredCents(parsed.taxableAllowCents, 0, 1_000_000_000),
            deMinimisCents: clampStoredCents(parsed.deMinimisCents, 200000, 1_000_000_000),
            isMwe: Boolean(parsed.isMwe),
            auto13th: parsed.auto13th !== undefined ? Boolean(parsed.auto13th) : true,
            bonusAnnualInputCents: clampStoredCents(parsed.bonusAnnualInputCents, 0, 12_000_000_000)
          };
        }
      }
    } catch {}
    return { ...SAMPLE_STATE };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function stateToRawInputs(st) {
    return {
      payPeriod: st.payPeriod,
      basicSalary: formatInputPhp(st.basicInputCents),
      taxableAllow: formatInputPhp(st.taxableAllowCents),
      deMinimis: formatInputPhp(st.deMinimisCents),
      isMwe: st.isMwe,
      auto13th: st.auto13th,
      bonusAnnualInput: formatInputPhp(st.bonusAnnualInputCents)
    };
  }

  function showToast(message, undoHandler = null, durationMs = 2800) {
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    toastText.textContent = String(message ?? '');
    if (toastUndo) {
      if (typeof undoHandler === 'function') {
        toastUndo.hidden = false;
        toastUndo.onclick = () => {
          undoHandler();
          hideToast();
        };
      } else {
        toastUndo.hidden = true;
        toastUndo.onclick = null;
      }
    }
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(hideToast, durationMs);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    if (!toast) return;
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }

  // Wire single-language [en] safely per R127 (hidden #language kept for contract safety)
  const language = el('language');
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}
  if (el('version')) el('version').textContent = RELEASE;
  if (language) {
    language.add(new Option('', 'auto'));
    for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));
    language.onchange = () => {
      choice = matchLanguage(language.value);
      try {
        if (choice) localStorage.setItem(LANG_KEY, choice);
        else localStorage.removeItem(LANG_KEY);
      } catch {}
      translate();
    };
  }

  function translate() {
    const code = choice || detectLanguage(navigator.languages, navigator.language);
    const t = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    if (language && language.options[0]) {
      language.options[0].textContent = t.auto;
      language.value = choice || 'auto';
      language.setAttribute('aria-label', t.language);
    }
    for (const id of ['help', 'close']) {
      const node = el(id);
      if (node && t[id]) node.setAttribute('aria-label', t[id]);
    }
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (t[key]) node.textContent = t[key];
    }
    const moreApps = el('moreApps');
    if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'ph-train-net', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    const metaEl = el('dialogLawMeta');
    if (metaEl && typeof LAW_META !== 'undefined') {
      metaEl.textContent = `Region: ${LAW_META.region} · Tax Year: ${LAW_META.taxYear} · Effective: ${LAW_META.effectiveFrom} · Review Due: ${LAW_META.reviewDue} · Authorities: ${LAW_META.authority}`;
    }
    updateBasisLabels();
  }

  function updateBasisLabels() {
    const t = messages.en;
    const lbl = el('basicSalaryLabel');
    if (lbl) {
      const key = rawInputs.payPeriod === 'semi-monthly'
        ? 'basicSalarySemi'
        : (rawInputs.payPeriod === 'annual' ? 'basicSalaryAnnual' : 'basicSalaryMonthly');
      lbl.dataset.text = key;
      lbl.textContent = t[key];
    }
  }

  function updateReviewBanner() {
    const banner = el('lawReviewBanner');
    const text = el('lawReviewText');
    if (!banner || !text) return;
    const overdue = isLawReviewDue(new Date());
    banner.hidden = !overdue;
    if (overdue) {
      text.textContent = messages.en.reviewWarning.replace('{date}', LAW_META.reviewDue);
    }
  }

  function syncInputsFromRaw() {
    el('basicSalary').value = rawInputs.basicSalary;
    el('taxableAllow').value = rawInputs.taxableAllow;
    el('deMinimis').value = rawInputs.deMinimis;
    el('mweToggle').checked = rawInputs.isMwe;
    el('auto13thToggle').checked = rawInputs.auto13th;
    el('custom13th').value = rawInputs.bonusAnnualInput;
    el('custom13thWrap').hidden = rawInputs.auto13th;
    updateBasisLabels();

    for (const btn of document.querySelectorAll('.seg-btn[data-basis]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.basis === rawInputs.payPeriod));
    }
    updatePresetStates();
  }

  function updatePresetStates() {
    const parsedBasic = parsePhpToCentsStrict(rawInputs.basicSalary, 120_000_000);
    for (const btn of document.querySelectorAll('.preset-btn[data-preset]')) {
      const presetCents = Number(btn.dataset.preset) * 100;
      const active = parsedBasic.status === 'ok' &&
        rawInputs.payPeriod === 'monthly' &&
        parsedBasic.cents === presetCents;
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  function clearFieldErrors() {
    for (const meta of Object.values(FIELD_UI)) {
      const inp = el(meta.inputId);
      const wrap = el(meta.wrapId);
      const err = el(meta.errId);
      if (inp) {
        inp.removeAttribute('aria-invalid');
        inp.removeAttribute('aria-errormessage');
      }
      if (wrap) wrap.classList.remove('is-invalid');
      if (err) {
        err.textContent = '';
        err.hidden = true;
      }
    }
  }

  function validateAllMoneyFields() {
    const invalid = [];
    const checks = [
      ['basicSalary', 120_000_000],
      ['taxableAllow', 10_000_000],
      ['deMinimis', 10_000_000]
    ];
    if (!rawInputs.auto13th) checks.push(['bonusAnnualInput', 120_000_000]);
    for (const [key, maxPhp] of checks) {
      const r = parsePhpToCentsStrict(rawInputs[key], maxPhp);
      if (r.status !== 'ok') invalid.push(key);
    }
    return invalid;
  }

  function setActionsDisabled(disabled) {
    for (const id of ['copyBtn', 'csvBtn', 'printBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = Boolean(disabled);
    }
  }

  function updateHiddenAllowanceHint(m) {
    const hint = el('hiddenAllowHint');
    if (!hint) return;
    const parts = [];
    if (m.taxableAllowCents > 0) parts.push(`${formatPhp(m.taxableAllowCents)}/mo taxable allowance`);
    if (m.deMinimisCents > 0) parts.push(`${formatPhp(m.deMinimisCents)}/mo non-taxable de minimis`);
    const detailsOpen = Boolean(el('exceptionsDetails')?.open);
    if (parts.length === 0 || (detailsOpen && m.basicCents > 0)) {
      hint.hidden = true;
      hint.textContent = '';
      return;
    }
    const prefix = m.basicCents === 0 ? 'Zero basic salary; includes ' : 'Includes ';
    hint.textContent = `${prefix}${parts.join(' + ')} (edit in Allowances below).`;
    hint.hidden = false;
  }

  function render({ persist = false } = {}) {
    clearFieldErrors();
    updateBasisLabels();
    updatePresetStates();

    const evalInput = rawInputs.auto13th ? { ...rawInputs, bonusAnnualInput: '0' } : rawInputs;
    const strict = evaluatePayrollStrict(evalInput);
    latestStrict = strict;

    if (!strict.actionsAllowed) {
      const invalidFields = validateAllMoneyFields();
      const targets = invalidFields.length > 0 ? invalidFields : (FIELD_UI[strict.errorField] ? [strict.errorField] : ['basicSalary']);
      const bannerMsgs = [];
      for (const fKey of targets) {
        const meta = FIELD_UI[fKey];
        if (!meta) continue;
        const msg = messages.en[meta.msgKey];
        bannerMsgs.push(msg);
        const inp = el(meta.inputId);
        const wrap = el(meta.wrapId);
        const err = el(meta.errId);
        if (inp) {
          inp.setAttribute('aria-invalid', 'true');
          inp.setAttribute('aria-errormessage', meta.errId);
        }
        if (wrap) wrap.classList.add('is-invalid');
        if (err) {
          err.textContent = msg;
          err.hidden = false;
        }
        if (meta.inExceptions && el('exceptionsDetails')) {
          el('exceptionsDetails').open = true;
        }
      }
      el('invalidBanner').hidden = false;
      el('invalidBannerText').textContent = bannerMsgs.join(' ');
      el('heroCard').hidden = true;
      el('payslipCard').hidden = true;
      el('hiddenAllowHint').hidden = true;
      el('mobileStripNet').textContent = '\u2014';
      el('mobileStripSub').textContent = 'Invalid input \u00b7 Tap to inspect';
      el('bracketBadge').textContent = '\u2014';
      for (const seg of document.querySelectorAll('.tier-seg[data-tier]')) seg.classList.remove('is-active');
      setActionsDisabled(true);
      return;
    }

    const res = strict.result;
    if (persist) {
      state = { ...res.config };
      saveState();
    }

    el('invalidBanner').hidden = true;
    el('invalidBannerText').textContent = '';
    el('heroCard').hidden = false;
    el('payslipCard').hidden = false;
    setActionsDisabled(false);

    const m = res.monthly;
    const s = res.semiMonthly;
    const a = res.annual;

    el('heroNetOutput').textContent = formatPhp(m.netCents);
    el('kpiCutoff').textContent = formatPhp(s.netCents);
    const keepPct = m.grossCents > 0 ? ((m.netCents / m.grossCents) * 100).toFixed(1) : '0.0';
    el('kpiKeepRate').textContent = `${keepPct}%`;
    el('heroBracketPill').textContent = res.config.isMwe ? 'MWE Tax-Exempt' : `${m.bracket.ratePct}% TRAIN Bracket`;

    el('mobileStripNet').textContent = formatPhp(m.netCents);
    el('mobileStripSub').textContent = `Cutoff ${formatPhp(s.netCents)} \u00b7 View Payslip \u2192`;

    el('bracketBadge').textContent = res.config.isMwe ? '0% (MWE)' : m.bracket.label;
    const activeTierId = res.config.isMwe ? 'b0' : m.bracket.id;
    for (const seg of document.querySelectorAll('.tier-seg[data-tier]')) {
      seg.classList.toggle('is-active', seg.dataset.tier === activeTierId);
    }

    el('mBasic').textContent = formatPhp(m.basicCents);
    el('sBasic').textContent = formatPhp(s.basicCents);

    const hasAllow = m.taxableAllowCents > 0;
    el('rowTaxableAllowTr').hidden = !hasAllow;
    el('mTaxAllow').textContent = formatPhp(m.taxableAllowCents);
    el('sTaxAllow').textContent = formatPhp(s.taxAllowCents);

    const hasDeMinimis = m.deMinimisCents > 0;
    el('rowDeMinimisTr').hidden = !hasDeMinimis;
    el('mDeMinimis').textContent = formatPhp(m.deMinimisCents);
    el('sDeMinimis').textContent = formatPhp(s.deMinimisCents);

    el('mGross').textContent = formatPhp(m.grossCents);
    el('sGross').textContent = formatPhp(s.grossCents);

    el('labelSssEe').textContent = `SSS Employee (5% \u00b7 MSC ${formatPhp(m.sss.mscCents)})`;
    el('subSssDetail').textContent = m.sss.eeMpfCents > 0
      ? `Reg SS ${formatPhp(m.sss.eeRegCents)} + MPF ${formatPhp(m.sss.eeMpfCents)}`
      : (m.sss.eeCents > 0 ? `Reg SS ${formatPhp(m.sss.eeRegCents)} (no MPF <= PHP 20k)` : '');
    el('mSssEe').textContent = `-${formatPhp(m.sss.eeCents)}`;
    el('sSssEe').textContent = `-${formatPhp(s.sssEeCents)}`;

    el('mPhEe').textContent = `-${formatPhp(m.philhealth.eeCents)}`;
    el('sPhEe').textContent = `-${formatPhp(s.philhealthEeCents)}`;

    el('labelPagEe').textContent = `Pag-IBIG Employee (${m.pagibig.eeRatePct}% \u00b7 max PHP 200)`;
    el('mPagEe').textContent = `-${formatPhp(m.pagibig.eeCents)}`;
    el('sPagEe').textContent = `-${formatPhp(s.pagibigEeCents)}`;

    el('mStatEe').textContent = `-${formatPhp(m.statutoryEeCents)}`;
    el('sStatEe').textContent = `-${formatPhp(s.statutoryEeCents)}`;

    el('mTaxable').textContent = formatPhp(m.taxableCents);
    el('sTaxable').textContent = formatPhp(s.taxableCents);

    el('subTaxDetail').textContent = res.config.isMwe ? 'MWE statutory exemption' : m.bracket.label;
    el('mTax').textContent = `-${formatPhp(m.taxCents)}`;
    el('sTax').textContent = `-${formatPhp(s.taxCents)}`;

    el('mNet').textContent = formatPhp(m.netCents);
    el('sNet').textContent = formatPhp(s.netCents);

    el('ctcFoot').textContent = `Employer Cost (CTC): ${formatPhp(m.employerTotalCostCents)}/mo (SSS ER+EC ${formatPhp(m.sss.erCents)}, PhilHealth ${formatPhp(m.philhealth.erCents)}, Pag-IBIG ${formatPhp(m.pagibig.erCents)})`;
    el('annualFoot').textContent = `Annualized (with 13th-Mo): Gross ${formatPhp(a.grossCents)} \u00b7 Exempt Bonus ${formatPhp(a.exemptBonusCents)} \u00b7 Annual Tax ${formatPhp(a.taxCents)} \u00b7 Net ${formatPhp(a.netCents)}`;

    updateHiddenAllowanceHint(m);
  }

  function switchTab(targetPanelId) {
    const map = [
      { tab: el('tabCalc'), panel: el('panelCalc') },
      { tab: el('tabPayslip'), panel: el('panelResult') },
      { tab: el('tabSchedules'), panel: el('panelSchedules') }
    ];
    for (const item of map) {
      const active = item.panel.id === targetPanelId;
      item.tab.setAttribute('aria-selected', String(active));
      item.panel.classList.toggle('is-active', active);
    }
  }

  el('tabCalc').onclick = () => switchTab('panelCalc');
  el('tabPayslip').onclick = () => switchTab('panelResult');
  el('tabSchedules').onclick = () => switchTab('panelSchedules');
  el('mobileLiveStrip').onclick = () => switchTab('panelResult');

  el('exceptionsDetails').ontoggle = () => {
    if (latestStrict && latestStrict.actionsAllowed) {
      updateHiddenAllowanceHint(latestStrict.result.monthly);
    }
  };

  for (const btn of document.querySelectorAll('.seg-btn[data-basis]')) {
    btn.onclick = () => {
      rawInputs.payPeriod = btn.dataset.basis;
      for (const b of document.querySelectorAll('.seg-btn[data-basis]')) {
        b.setAttribute('aria-pressed', String(b.dataset.basis === rawInputs.payPeriod));
      }
      render({ persist: true });
    };
  }

  for (const btn of document.querySelectorAll('.preset-btn[data-preset]')) {
    btn.onclick = () => {
      rawInputs.payPeriod = 'monthly';
      rawInputs.basicSalary = String(btn.dataset.preset);
      syncInputsFromRaw();
      render({ persist: true });
    };
  }

  el('basicSalary').oninput = e => {
    rawInputs.basicSalary = e.target.value;
    render({ persist: true });
  };

  el('taxableAllow').oninput = e => {
    rawInputs.taxableAllow = e.target.value;
    render({ persist: true });
  };

  el('deMinimis').oninput = e => {
    rawInputs.deMinimis = e.target.value;
    render({ persist: true });
  };

  el('mweToggle').onchange = e => {
    rawInputs.isMwe = e.target.checked;
    render({ persist: true });
  };

  el('auto13thToggle').onchange = e => {
    rawInputs.auto13th = e.target.checked;
    el('custom13thWrap').hidden = rawInputs.auto13th;
    if (rawInputs.auto13th && parsePhpToCentsStrict(rawInputs.bonusAnnualInput, 120_000_000).status !== 'ok') {
      rawInputs.bonusAnnualInput = '0';
      el('custom13th').value = '0';
    }
    render({ persist: true });
  };

  el('custom13th').oninput = e => {
    rawInputs.bonusAnnualInput = e.target.value;
    render({ persist: true });
  };

  function restoreFromSnapshot(snap, msg) {
    undoSnapshot = { ...state };
    state = { ...snap };
    rawInputs = stateToRawInputs(state);
    saveState();
    syncInputsFromRaw();
    render({ persist: false });
    showToast(msg, () => {
      if (!undoSnapshot) return;
      state = undoSnapshot;
      undoSnapshot = null;
      rawInputs = stateToRawInputs(state);
      saveState();
      syncInputsFromRaw();
      render({ persist: false });
    });
  }

  el('sampleBtn').onclick = () => restoreFromSnapshot(SAMPLE_STATE, messages.en.sampleToast);
  el('clearBtn').onclick = () => restoreFromSnapshot(ZERO_STATE, messages.en.clearedToast);

  async function copyText(text, successMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? successMsg : messages.en.shareFailed);
    } catch {
      showToast(messages.en.shareFailed);
    }
  }

  el('copyBtn').onclick = () => {
    if (!latestStrict || !latestStrict.actionsAllowed) return;
    const m = latestStrict.result.monthly;
    const s = latestStrict.result.semiMonthly;
    const lines = [
      'PH TRAIN Net Salary Breakdown (2025-2026)',
      `Monthly Gross: ${formatPhp(m.grossCents)}`,
      `SSS Employee (5%): -${formatPhp(m.sss.eeCents)}`,
      `PhilHealth Employee (2.5%): -${formatPhp(m.philhealth.eeCents)}`,
      `Pag-IBIG Employee: -${formatPhp(m.pagibig.eeCents)}`,
      `BIR TRAIN Tax (${m.bracket.label}): -${formatPhp(m.taxCents)}`,
      `Monthly Net Take-Home: ${formatPhp(m.netCents)}`,
      `Semi-Monthly Cutoff: ${formatPhp(s.netCents)}`,
      `Employer Total Cost (CTC): ${formatPhp(m.employerTotalCostCents)}/mo`
    ];
    copyText(lines.join('\n'), messages.en.copiedToast);
  };

  el('csvBtn').onclick = () => {
    if (!latestStrict || !latestStrict.actionsAllowed) return;
    const m = latestStrict.result.monthly;
    const s = latestStrict.result.semiMonthly;
    const numCell = cents => ({ kind: 'validated-number', minor: BigInt(cents), digits: 2 });
    const rows = [
      ['Component', 'Monthly (PHP)', 'Semi-Monthly (PHP)'],
      ['Basic Salary', numCell(m.basicCents), numCell(s.basicCents)],
      ['Taxable Allowance', numCell(m.taxableAllowCents), numCell(s.taxAllowCents)],
      ['De Minimis (Non-Taxable)', numCell(m.deMinimisCents), numCell(s.deMinimisCents)],
      ['Total Gross Pay', numCell(m.grossCents), numCell(s.grossCents)],
      ['SSS Employee (5%)', numCell(-m.sss.eeCents), numCell(-s.sssEeCents)],
      ['PhilHealth Employee (2.5%)', numCell(-m.philhealth.eeCents), numCell(-s.philhealthEeCents)],
      ['Pag-IBIG Employee', numCell(-m.pagibig.eeCents), numCell(-s.pagibigEeCents)],
      ['Total Statutory Deductions', numCell(-m.statutoryEeCents), numCell(-s.statutoryEeCents)],
      ['Taxable Compensation', numCell(m.taxableCents), numCell(s.taxableCents)],
      ['BIR TRAIN Withholding Tax', numCell(-m.taxCents), numCell(-s.taxCents)],
      ['Net Take-Home Pay', numCell(m.netCents), numCell(s.netCents)],
      ['Employer Total Cost (CTC)', numCell(m.employerTotalCostCents), numCell(Math.round(m.employerTotalCostCents / 2))]
    ];
    const csvBody = serializePayslipCsv(rows);
    const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', 'ph-train-payslip.csv');
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(messages.en.csvToast);
  };

  el('printBtn').onclick = () => {
    if (!latestStrict || !latestStrict.actionsAllowed) return;
    window.print();
  };

  el('help').onclick = () => dialog.showModal();

  const shareBtn = el('share');
  if (shareBtn) {
    shareBtn.onclick = async () => {
      const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
      const title = document.title;
      const summary = url ? `${title} \u2014 ${url}` : title;
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share(url ? { title, text: title, url } : { title, text: title });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      copyText(summary, messages.en.shareCopied);
    };
  }

  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  translate();
  updateReviewBanner();
  syncInputsFromRaw();
  render({ persist: false });
})();
