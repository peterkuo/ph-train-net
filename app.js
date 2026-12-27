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

  let state = loadState();
  let undoSnapshot = null;
  let toastTimer = 0;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            payPeriod: ['monthly', 'semi-monthly', 'annual'].includes(parsed.payPeriod) ? parsed.payPeriod : 'monthly',
            basicInputCents: Number.isFinite(parsed.basicInputCents) ? Math.max(0, Math.round(parsed.basicInputCents)) : 4500000,
            taxableAllowCents: Number.isFinite(parsed.taxableAllowCents) ? Math.max(0, Math.round(parsed.taxableAllowCents)) : 0,
            deMinimisCents: Number.isFinite(parsed.deMinimisCents) ? Math.max(0, Math.round(parsed.deMinimisCents)) : 200000,
            isMwe: Boolean(parsed.isMwe),
            auto13th: parsed.auto13th !== undefined ? Boolean(parsed.auto13th) : true,
            bonusAnnualInputCents: Number.isFinite(parsed.bonusAnnualInputCents) ? Math.max(0, Math.round(parsed.bonusAnnualInputCents)) : 0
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

  function formatInputPhp(cents) {
    if (!cents) return '';
    return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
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

  function syncInputsFromState() {
    el('basicSalary').value = formatInputPhp(state.basicInputCents);
    el('taxableAllow').value = formatInputPhp(state.taxableAllowCents);
    el('deMinimis').value = formatInputPhp(state.deMinimisCents);
    el('mweToggle').checked = state.isMwe;
    el('auto13thToggle').checked = state.auto13th;
    el('custom13th').value = formatInputPhp(state.bonusAnnualInputCents);
    el('custom13thWrap').hidden = state.auto13th;

    for (const btn of document.querySelectorAll('.seg-btn[data-basis]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.basis === state.payPeriod));
    }
    for (const btn of document.querySelectorAll('.preset-btn[data-preset]')) {
      const presetCents = Number(btn.dataset.preset) * 100;
      const active = state.payPeriod === 'monthly' && state.basicInputCents === presetCents;
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  let latestResult = null;

  function render() {
    const res = evaluatePayroll(state);
    latestResult = res;
    const m = res.monthly;
    const s = res.semiMonthly;
    const a = res.annual;

    el('heroNetOutput').textContent = formatPhp(m.netCents);
    el('kpiCutoff').textContent = formatPhp(s.netCents);
    const keepPct = m.grossCents > 0 ? ((m.netCents / m.grossCents) * 100).toFixed(1) : '0.0';
    el('kpiKeepRate').textContent = `${keepPct}%`;
    el('heroBracketPill').textContent = state.isMwe ? 'MWE Tax-Exempt' : `${m.bracket.ratePct}% TRAIN Bracket`;

    el('mobileStripNet').textContent = formatPhp(m.netCents);
    el('mobileStripSub').textContent = `Cutoff ${formatPhp(s.netCents)} · View Payslip →`;

    el('bracketBadge').textContent = state.isMwe ? '0% (MWE)' : m.bracket.label;
    const activeTierId = state.isMwe ? 'b0' : m.bracket.id;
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

    el('labelSssEe').textContent = `SSS Employee (5% · MSC ${formatPhp(m.sss.mscCents)})`;
    el('subSssDetail').textContent = m.sss.eeMpfCents > 0
      ? `Reg SS ${formatPhp(m.sss.eeRegCents)} + MPF ${formatPhp(m.sss.eeMpfCents)}`
      : (m.sss.eeCents > 0 ? `Reg SS ${formatPhp(m.sss.eeRegCents)} (no MPF <= PHP 20k)` : '');
    el('mSssEe').textContent = `-${formatPhp(m.sss.eeCents)}`;
    el('sSssEe').textContent = `-${formatPhp(s.sssEeCents)}`;

    el('mPhEe').textContent = `-${formatPhp(m.philhealth.eeCents)}`;
    el('sPhEe').textContent = `-${formatPhp(s.philhealthEeCents)}`;

    el('labelPagEe').textContent = `Pag-IBIG Employee (${m.pagibig.eeRatePct}% · max PHP 200)`;
    el('mPagEe').textContent = `-${formatPhp(m.pagibig.eeCents)}`;
    el('sPagEe').textContent = `-${formatPhp(s.pagibigEeCents)}`;

    el('mStatEe').textContent = `-${formatPhp(m.statutoryEeCents)}`;
    el('sStatEe').textContent = `-${formatPhp(s.statutoryEeCents)}`;

    el('mTaxable').textContent = formatPhp(m.taxableCents);
    el('sTaxable').textContent = formatPhp(s.taxableCents);

    el('subTaxDetail').textContent = state.isMwe ? 'MWE statutory exemption' : m.bracket.label;
    el('mTax').textContent = `-${formatPhp(m.taxCents)}`;
    el('sTax').textContent = `-${formatPhp(s.taxCents)}`;

    el('mNet').textContent = formatPhp(m.netCents);
    el('sNet').textContent = formatPhp(s.netCents);

    el('ctcFoot').textContent = `Employer Cost (CTC): ${formatPhp(m.employerTotalCostCents)}/mo (SSS ER+EC ${formatPhp(m.sss.erCents)}, PhilHealth ${formatPhp(m.philhealth.erCents)}, Pag-IBIG ${formatPhp(m.pagibig.erCents)})`;
    el('annualFoot').textContent = `Annualized (with 13th-Mo): Gross ${formatPhp(a.grossCents)} · Exempt Bonus ${formatPhp(a.exemptBonusCents)} · Annual Tax ${formatPhp(a.taxCents)} · Net ${formatPhp(a.netCents)}`;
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

  for (const btn of document.querySelectorAll('.seg-btn[data-basis]')) {
    btn.onclick = () => {
      state.payPeriod = btn.dataset.basis;
      saveState();
      syncInputsFromState();
      render();
    };
  }

  for (const btn of document.querySelectorAll('.preset-btn[data-preset]')) {
    btn.onclick = () => {
      state.payPeriod = 'monthly';
      state.basicInputCents = Number(btn.dataset.preset) * 100;
      saveState();
      syncInputsFromState();
      render();
    };
  }

  el('basicSalary').oninput = e => {
    state.basicInputCents = parsePhpToCents(e.target.value, 120_000_000);
    for (const btn of document.querySelectorAll('.preset-btn[data-preset]')) {
      const presetCents = Number(btn.dataset.preset) * 100;
      btn.setAttribute('aria-pressed', String(state.payPeriod === 'monthly' && state.basicInputCents === presetCents));
    }
    saveState();
    render();
  };

  el('taxableAllow').oninput = e => {
    state.taxableAllowCents = parsePhpToCents(e.target.value);
    saveState();
    render();
  };

  el('deMinimis').oninput = e => {
    state.deMinimisCents = parsePhpToCents(e.target.value);
    saveState();
    render();
  };

  el('mweToggle').onchange = e => {
    state.isMwe = e.target.checked;
    saveState();
    render();
  };

  el('auto13thToggle').onchange = e => {
    state.auto13th = e.target.checked;
    el('custom13thWrap').hidden = state.auto13th;
    saveState();
    render();
  };

  el('custom13th').oninput = e => {
    state.bonusAnnualInputCents = parsePhpToCents(e.target.value, 120_000_000);
    saveState();
    render();
  };

  el('sampleBtn').onclick = () => {
    undoSnapshot = { ...state };
    state = { ...SAMPLE_STATE };
    saveState();
    syncInputsFromState();
    render();
    showToast(messages.en.sampleToast, () => {
      if (!undoSnapshot) return;
      state = undoSnapshot;
      undoSnapshot = null;
      saveState();
      syncInputsFromState();
      render();
    });
  };

  el('clearBtn').onclick = () => {
    undoSnapshot = { ...state };
    state = {
      payPeriod: 'monthly',
      basicInputCents: 0,
      taxableAllowCents: 0,
      deMinimisCents: 0,
      isMwe: false,
      auto13th: true,
      bonusAnnualInputCents: 0
    };
    saveState();
    syncInputsFromState();
    render();
    showToast(messages.en.clearedToast, () => {
      if (!undoSnapshot) return;
      state = undoSnapshot;
      undoSnapshot = null;
      saveState();
      syncInputsFromState();
      render();
    });
  };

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
    if (!latestResult) return;
    const m = latestResult.monthly;
    const s = latestResult.semiMonthly;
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
    if (!latestResult) return;
    const m = latestResult.monthly;
    const s = latestResult.semiMonthly;
    const rows = [
      ['Component', 'Monthly (PHP)', 'Semi-Monthly (PHP)'],
      ['Basic Salary', (m.basicCents / 100).toFixed(2), (s.basicCents / 100).toFixed(2)],
      ['Taxable Allowance', (m.taxableAllowCents / 100).toFixed(2), (s.taxAllowCents / 100).toFixed(2)],
      ['De Minimis (Non-Taxable)', (m.deMinimisCents / 100).toFixed(2), (s.deMinimisCents / 100).toFixed(2)],
      ['Total Gross Pay', (m.grossCents / 100).toFixed(2), (s.grossCents / 100).toFixed(2)],
      ['SSS Employee (5%)', (-m.sss.eeCents / 100).toFixed(2), (-s.sssEeCents / 100).toFixed(2)],
      ['PhilHealth Employee (2.5%)', (-m.philhealth.eeCents / 100).toFixed(2), (-s.philhealthEeCents / 100).toFixed(2)],
      ['Pag-IBIG Employee', (-m.pagibig.eeCents / 100).toFixed(2), (-s.pagibigEeCents / 100).toFixed(2)],
      ['Total Statutory Deductions', (-m.statutoryEeCents / 100).toFixed(2), (-s.statutoryEeCents / 100).toFixed(2)],
      ['Taxable Compensation', (m.taxableCents / 100).toFixed(2), (s.taxableCents / 100).toFixed(2)],
      ['BIR TRAIN Withholding Tax', (-m.taxCents / 100).toFixed(2), (-s.taxCents / 100).toFixed(2)],
      ['Net Take-Home Pay', (m.netCents / 100).toFixed(2), (s.netCents / 100).toFixed(2)],
      ['Employer Total Cost (CTC)', (m.employerTotalCostCents / 100).toFixed(2), (Math.round(m.employerTotalCostCents / 2) / 100).toFixed(2)]
    ];
    const csvBody = '\uFEFF' + rows.map(r => r.map(sanitizeCsvCell).join(',')).join('\r\n');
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
    window.print();
  };

  el('help').onclick = () => dialog.showModal();

  const shareBtn = el('share');
  if (shareBtn) {
    shareBtn.onclick = async () => {
      const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
      const title = document.title;
      const summary = url ? `${title} — ${url}` : title;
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
  syncInputsFromState();
  render();
})();
