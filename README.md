# PH TRAIN Net Salary Calc

An offline-first Philippines payroll & take-home salary calculator implementing the **TRAIN Law (RA 10963)** progressive income tax brackets alongside the **2025–2026 SSS (15% schedule, MSC ₱5,000–₱35,000 incl. MPF/WISP & EC)**, **PhilHealth (5%, ₱10k–₱100k floor/ceiling)**, and **Pag-IBIG (2% capped at ₱200/mo)** mandatory contributions.

All calculations run locally in your browser with integer-centavo precision. No salary inputs are uploaded or tracked.

## Features

- **Monthly, Semi-Monthly & Annual Input**: Enter compensation in your preferred frequency and view side-by-side **Monthly** and **Semi-Monthly (15th & 30th)** breakdowns.
- **2025–2026 Statutory Schedules**:
  - **BIR TRAIN Law**: Revised Monthly Withholding Tax Table (`0%` up to `₱20,833/mo`, up to `35%`) plus annualized computation with the `₱90,000` 13th-month & bonus exemption.
  - **SSS (Circ. 2024-006)**: `15%` total rate (`5%` Employee / `10%` Employer + `₱10`/`₱30` EC), automatically splitting Regular SS (`≤ ₱20,000` MSC) and Mandatory Provident Fund (MPF/WISP, `₱20,001–₱35,000` MSC).
  - **PhilHealth (RA 11223)**: `5.0%` split 50/50 (`2.5%` EE / `2.5%` ER) on `₱10,000–₱100,000` salary bounds.
  - **Pag-IBIG (HDMF)**: `2%` EE (`1%` if `≤ ₱1,500`) / `2%` ER capped at `₱10,000` MFS (`₱200/mo` max).
- **Allowances & Exceptions**: Optional taxable allowances, non-taxable de minimis, Minimum Wage Earner (MWE) tax exemption, and custom 13th-month/bonus overrides.
- **Export & Print**: Copy plain-text summary, export formula-safe UTF-8 CSV, or print a clean A4 payroll slip.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/ph-train-net/`. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release when opened. Installed apps keep a separate copy and update only via **? → Check for updates and install**. Use Ctrl+S, ⌘S, or **? → Download offline HTML** to save a standalone single-file copy.

## Development

Use Node.js 22.15+ or 24+ and Git from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

Written by TaiOne. [MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
