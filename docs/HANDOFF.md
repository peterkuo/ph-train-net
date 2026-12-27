# ph-train-net 接手紀錄

## 基本資訊與發布狀態

- **專案定位**：`PH TRAIN Net Salary Calc`（菲律賓 TRAIN 稅與實領薪資試算），**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 `data-region="PH"`。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首低調署名 `v001 · Beta by TaiOne`）。
- **目前階段**：**已完成本機建置、硬防線全綠與評審團 2.1 驗收並乾淨提交本機 `main`，待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（尚無 GitHub 遠端倉）。

## 評審團 2.1 與自動化硬防線實測紀錄（2026-12-27）

- **評審團 2.1 最終評分**：**94 / 100**（第 2 輪複驗通過；**0 P0 / 0 P1**；R105 / R110 / R099 / R053 / R127 / R130 合規底線全綠）。
  - *第 1 輪（78/100）修正項目*：修正 `.live-strip` CSS 層疊順序使桌機正確隱藏、手機 `390×844` Payslip 表格改緊湊欄寬加 `.table-scroll` 消除 `SEMI-MO` 截斷、統一 `Salary Input` + `Sample`/`Clear` 單行不折行、補齊 `.money-input-wrap` R170 防溢位三行與半月子項 centavo 守恆。
- **`node --test tools/verify.mjs`**：**20 / 20 PASS**（含 `LAW_META`、`reviewDue`、SSS 2025 15% 上下限／MPF／EC、PhilHealth 5%、Pag-IBIG ₱200 上限、TRAIN 累進稅率、MWE 免稅、13 個月薪 ₱90k 免稅額、centavo 零尾差守恆、CSV 公式注入防護、`[en]` + R127 隱藏 `#language`、18 語 `directory-names.json`、離線單檔白名單與 SW 一致性）。
- **`stability-lint.mjs . --strict`**：**0 error / 0 warn**。
- **`stability-smoke.mjs ph-train-net`**：**8 / 8 gates PASS**。
- **雙端實機截圖實測（無頭 Edge，CDP 禁下載）**：
  - 桌機 `1280×800`：`shRatio = 1.06`，左右雙欄一屏完整收盡，`headerHeight = 44px`，無水平溢位。
  - 手機 `390×844`：`headerHeight = 44px`（≤ 56px），Calculate 分頁 `scrollWidth = 390`（`shRatio = 1.0`），Payslip 分頁 `scrollWidth = 390`（`shRatio = 1.31` ≤ 1.6），無溢位與遮擋。

## 18 語系一句話自然簡介草稿（R040，供公開目錄上架使用）

- `en`: Calculate Philippines TRAIN Law income tax, 2025 SSS 15%, PhilHealth 5%, and Pag-IBIG payroll take-home pay offline.
- `zh-TW`: 離線試算菲律賓 TRAIN 所得稅與 2025 年 SSS 15%、PhilHealth 5%、Pag-IBIG 勞健退實領薪資明細。
- `zh-CN`: 离线试算菲律宾 TRAIN 所得税及 2025 年 SSS 15%、PhilHealth 5%、Pag-IBIG 社保扣除与实领工资。
- `ja`: フィリピンの TRAIN 所得税・2025年 SSS 15%・PhilHealth 5%・Pag-IBIG 控除と手取り給与をオフラインで試算。
- `ko`: 필리핀 TRAIN 소득세와 2025년 SSS 15%, PhilHealth 5%, Pag-IBIG 공제 후 실수령액을 오프라인으로 계산합니다.
- `es`: Calcula sin conexión el impuesto TRAIN de Filipinas y las deducciones de SSS 15%, PhilHealth 5% y Pag-IBIG.
- `pt`: Calcule offline o imposto TRAIN das Filipinas e os descontos de SSS 15%, PhilHealth 5% e Pag-IBIG no salário líquido.
- `fr`: Calculez hors ligne l’impôt philippin TRAIN et les cotisations SSS 15 %, PhilHealth 5 % et Pag-IBIG sur le salaire net.
- `de`: Berechnen Sie das philippinische Nettogehalt mit TRAIN-Steuer sowie SSS 15 %, PhilHealth 5 % und Pag-IBIG offline.
- `it`: Calcola offline lo stipendio netto nelle Filippine con imposta TRAIN, SSS 15%, PhilHealth 5% e Pag-IBIG.
- `ru`: Офлайн-расчёт чистой зарплаты на Филиппинах по налогу TRAIN с учётом SSS 15%, PhilHealth 5% и Pag-IBIG.
- `tr`: Filipinler TRAIN gelir vergisi ile 2025 SSS %15, PhilHealth %5 ve Pag-IBIG kesintili net maaşını çevrimdışı hesaplayın.
- `ar`: احسب صافي الراتب في الفلبين دون إنترنت وفق ضريبة TRAIN واشتراكات SSS 15% وPhilHealth 5% وPag-IBIG.
- `hi`: फ़िलीपींस के TRAIN आयकर, 2025 SSS 15%, PhilHealth 5% और Pag-IBIG कटौती के साथ शुद्ध वेतन की ऑफ़लाइन गणना करें।
- `bn`: ফিলিপাইনের TRAIN আয়কর, 2025 SSS 15%, PhilHealth 5% ও Pag-IBIG কর্তনসহ নিট বেতন অফলাইনে হিসাব করুন।
- `id`: Hitung gaji bersih Filipina secara luring dengan pajak TRAIN serta potongan SSS 15%, PhilHealth 5%, dan Pag-IBIG.
- `vi`: Tính lương thực lĩnh tại Philippines ngoại tuyến theo thuế TRAIN, SSS 15% (2025), PhilHealth 5% và Pag-IBIG.
- `th`: คำนวณเงินเดือนสุทธิฟิลิปปินส์แบบออฟไลน์ตามภาษี TRAIN พร้อมหัก SSS 15% (2025), PhilHealth 5% และ Pag-IBIG

## 後續待辦（交由 GH 發布員與未來轉正時處理）

1. **GH 發布員單線建倉與上架**：建立公開 GitHub Repo `ph-train-net`、推送 `main`、啟用 Pages、線上驗證 `index.html` / `version.js` / `offline.html` 與投遞目錄上架（依 `R181` 並標註 `data-region="PH"`）。
2. **未來摘除 `Beta` 轉正前**：補齊全 18 語系 UI 翻譯並透過 `PERSONA-QA.md` 黑盒驗收；2027 年前檢視 `LAW_META.reviewDue` 更新菲律賓最新官方費率。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T14:08:39.159Z
- **GitHub 儲存庫**：https://github.com/peterkuo/ph-train-net（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/ph-train-net/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs ph-train-net --sync --queue` 投遞至 `webApps` 待合批收錄。
