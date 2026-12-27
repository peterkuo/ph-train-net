'use strict';

// (A) Region-locked PH payroll tool (Beta v001): single-language [en] per R127.
// All browser preference lookups safely fall back to 'en'.
const messages = {
  "en": {
    "name": "English",
    "appTitle": "PH TRAIN Net Salary",
    "regionBadge": "PH",
    "help": "Help & Schedules",
    "close": "Close",
    "language": "Language",
    "auto": "Automatic",
    "share": "Share tool",
    "shareCopied": "Link copied.",
    "shareFailed": "Unable to share or copy the link.",
    "undo": "Undo",
    "clearedToast": "Cleared inputs.",
    "sampleToast": "Loaded PHP 45,000 sample.",
    "copiedToast": "Payslip summary copied.",
    "csvToast": "Exported CSV payslip.",
    "tabCalc": "Calculate",
    "tabPayslip": "Payslip",
    "tabSchedules": "2025–26 Rates",
    "reviewWarning": "Schedule review due ({date}): Verify latest BIR, SSS, PhilHealth, and Pag-IBIG advisories. Calculator remains open for reference.",
    "liveStripLabel": "Est. Net Take-Home / mo",
    "liveStripSub": "Cutoff {cutoff} · View Payslip →",
    "inputCardTitle": "Salary Input",
    "payBasisLabel": "Entered salary basis",
    "basisMonthly": "Monthly",
    "basisSemi": "Semi-Monthly",
    "basisAnnual": "Annual ÷ 12",
    "basicSalaryLabel": "Basic Salary (PHP)",
    "loadSample": "Sample",
    "clear": "Clear",
    "exceptionsSummary": "Allowances, 13th-Month & Exceptions",
    "taxableAllowLabel": "Taxable Allowance / OT (PHP/mo)",
    "deMinimisLabel": "Non-Taxable De Minimis (PHP/mo)",
    "deMinimisHint": "BIR-exempt allowances (e.g. rice subsidy <= PHP 2,000/mo, uniform, medical).",
    "mweLabel": "Minimum Wage Earner (MWE — 0% TRAIN tax exempt)",
    "auto13thLabel": "Include standard 1x monthly 13th-month pay (exempt up to PHP 90,000/yr)",
    "custom13thLabel": "Annual 13th-Month & Bonuses (PHP/yr)",
    "bracketTitle": "TRAIN Law Marginal Bracket",
    "heroNetLabel": "Estimated Monthly Net Take-Home",
    "heroCutoffLabel": "Semi-Monthly (15th & 30th)",
    "heroKeepRate": "Take-Home Ratio",
    "heroBracket": "Tax Bracket",
    "payslipTitle": "Payroll Breakdown",
    "colItem": "Component",
    "colMonthly": "Monthly",
    "colCutoff": "Semi-Mo",
    "rowGrossBasic": "Basic Salary",
    "rowTaxableAllow": "Taxable Allowance / OT",
    "rowDeMinimis": "De Minimis (Non-Taxable)",
    "rowGrossTotal": "Total Gross Pay",
    "rowSssEe": "SSS Employee (5% · MSC {msc})",
    "rowSssBreakdown": "Reg SS {reg} + MPF {mpf}",
    "rowPhEe": "PhilHealth Employee (2.5%)",
    "rowPagEe": "Pag-IBIG Employee ({rate}% · max 200)",
    "rowStatTotal": "Total Statutory Deductions",
    "rowTaxableIncome": "Taxable Compensation",
    "rowTrainTax": "BIR Withholding Tax (TRAIN)",
    "rowNetPay": "Net Take-Home Pay",
    "ctcSummary": "Employer Cost (CTC): {ctc}/mo (SSS ER+EC {sssEr}, PhilHealth {phEr}, Pag-IBIG {pagEr})",
    "annualSummary": "Annualized (with 13th-Mo): Gross {gross} · Exempt Bonus {exempt} · Annual Tax {tax} · Net {net}",
    "copySummary": "Copy Summary",
    "exportCsv": "Export CSV",
    "printSlip": "Print A4 Slip",
    "disclaimerText": "For local estimation only — not official tax, payroll, or legal advice. Based on 2025–2026 Philippine statutory schedules: BIR TRAIN Law (RA 10963), SSS Circular 2024-006 (15% rate), PhilHealth (RA 11223, 5%), and Pag-IBIG Fund (PHP 200 cap).",
    "schedTitle": "2025–2026 PH Statutory Reference",
    "schedTrainTitle": "BIR TRAIN Law Monthly Withholding Tax",
    "schedContribTitle": "Mandatory Contributions (2025–2026)",
    "guideIntro": "Calculate Philippine net take-home pay offline using RA 10963 (TRAIN Law), 2025 SSS 15% table (MSC PHP 5,000–35,000), PhilHealth 5% (PHP 10,000–100,000 floor/ceiling), and Pag-IBIG PHP 200 cap. All inputs stay on your device.",
    "guidePrivacy": "Zero uploads, zero tracking of salary inputs, and zero runtime external dependencies.",
    "pastTitle": "Version history",
    "pastCurrent": "Current version",
    "pastHint": "Open a fixed version in a new tab with separate settings, or download its HTML file. Your current app stays unchanged.",
    "openPast": "Open",
    "savePast": "Download",
    "pastAll": "Show all versions",
    "pastLoading": "Loading…",
    "pastEmpty": "No earlier versions available.",
    "pastUnavailable": "Connect to the internet and reopen version history to retry.",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "browserUpdates": "Your browser checks for updates when you open this page.",
    "updates": "To update this installed app, select “Check for updates and install”. The new version takes effect next time you open it.",
    "downloadHelp": "Save the current version as an offline HTML file. This does not update the installed app. Download again for a newer version.",
    "fixedVersion": "The HTML file never updates itself, even online. Download it again for a newer version.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "feedback": "Report issue / suggestion / wish",
    "moreApps": "More apps by TaiOne ↗",
    "moreAppsAria": "More apps by TaiOne (opens in a new tab)",
    "checkUpdate": "Check for updates and install",
    "checking": "Checking…",
    "latest": "Already up to date.",
    "updated": "Update saved. It will apply next time you open the app.",
    "updateFailed": "Update failed. Try again when online."
  }
};

function matchLanguage(tag) {
  if (!tag) return;
  const [base] = String(tag).toLowerCase().replaceAll('_', '-').split('-');
  if (Object.hasOwn(messages, base)) return base;
}

function detectLanguage(preferences, language) {
  const primary = preferences?.[0] || language;
  return matchLanguage(primary) || 'en';
}

if (typeof module !== 'undefined') module.exports = { messages, matchLanguage, detectLanguage };
