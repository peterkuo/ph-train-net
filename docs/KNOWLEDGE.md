# ph-train-net 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `ph-train-net` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後 ≤ 150 行）。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 為在菲律賓工作、發薪或計算薪酬的人事與受僱者，提供一款完全本機、離線可用、零上傳且對齊 2025–2026 最新法定費率（TRAIN 稅＋SSS 15%＋PhilHealth 5%＋Pag-IBIG ₱200 上限）的菲律賓實領薪資試算工具。

### 🏛️ 不可動憲法原則
- **雙區歸類 (A) 類硬法規地區限定（`data-region="PH"`）**：所有稅率、上下限與免責三要素須有明確法規依據與 `LAW_META`；過 `reviewDue` 僅顯示低調黃色警示條，仍維持開放試算。
- **極簡工具與零上傳隱私**：無印風格紙感介面、所有數值 `tabular-nums`、零外部 CDN、零帳號與零薪資上傳。
- **雙導流與單語頂列底線**：`#moreApps` 僅放「？」底部（`R110`）；`#share` 收進「？」頂端（`R053`）；Beta 期單語 `[en]` 依 `R127` 隱藏 `#language`。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前須先在 AI 內部跑通硬防線＋獨立唯讀評審團 2.1 雙端截圖閉環達 ≥ 90 分且零 P0/P1。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-27`｜**SSS 2025 15% 費率與 MPF (WISP) 拆帳**｜依 SSS Circular No. 2024-006，2025 年起總費率調升至 15%（受僱者 5%、雇主 10% + EC ₱10/₱30），MSC 上限提高至 ₱35,000；其中超過 ₱20,000 的部分進入個人強制公積金 MPF（仍屬法定免稅扣除項，會於計稅前自應稅薪資扣除）。
- `2026-12-27`｜**BIR 月度預扣稅表 vs 年度 TRAIN 累進公式**｜主表格採用 BIR 官方修正月度預扣稅表（門檻 ₱20,833／₱33,333／₱66,667），與多數菲律賓 HR 薪資單一致；底部另附含第 13 個月薪 ₱90,000 免稅額之年度化 RA 10963 試算供年終核對（兩者僅有極微小的 33 centavo 門檻四捨五入差異）。
- `2026-12-27`｜**Beta 期單語 `[en]` 與轉正條件**｜Beta 期依 `R127` 採單語 `[en]` 並隱藏 `#language`，待未來摘除 `Beta` 轉正式版時須補齊全 18 語系 UI 並通過 `PERSONA-QA.md`。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2027-01-01`｜**A 軌 `calculator-kit` 同位取代與薄適配層**｜所有稅率與勞健退精算邏輯集中於 `tools/calculator-kit/descriptor.json` 並編譯為獨立 `calc-kit.js` / `calc-descriptor.js`（單庫零外部依賴，R236）；`calc.js` 退居超薄相容適配層，完整承接舊 API 與 `ph-train-net.state.v1` 無損遷移／回退，`app.js` 全面採原生 10 態撤回機攔截無效輸入（移除舊 capture-phase monkey-patch）。
- `2026-12-27`｜**全整數 centavos 精算與半月子項守恆**｜所有金額以 1 PHP = 100 centavos 整數（現由 BigInt DAG）運算，保證月度 `net + statutoryEe + tax === gross` 與半月（15th/30th）`basic + taxAllow + deMinimis === sGross` 零尾差。

### 踩坑與解法（防重踩）
- `2027-01-01`｜**`calculator-kit` `logic.if` 直通 `$p.*` 參數會輸出字串而非 `BigInt`**｜參數 JSON 值為字串（如 `"3000"`），若經 `logic.if` 直接接向 `outputs` 會回傳字串；須補一層 `math.add(..., { int: "0" })` 正規化為 `BigInt` `[promote:family]`。
- `2027-01-01`｜**舊版 `calculateMonthlyWithholdingTax` 誤套 `MAX_MONTHLY_CENTS` 夾限**｜月薪 ₱10M＋應稅津貼 ₱500k 時舊版將稅基偷壓為 ₱10M 漏算 35% 所得稅；換代改用 `tier.progressive` 後自動根除。
- `2027-01-01`｜**`checkLawReviewDue` 回傳物件 `{ due, localDate }` 而非布林**｜適配層轉接 `isLawReviewDue` 須明確取 `.due`，勿以 `Boolean(res)` 誤判永遠過期 `[promote:family]`。
- `2027-01-01`｜**全域 `[hidden]` 須保護列印媒體（R202）**｜將 `@media screen { [hidden] ... }` 移出為全域 `[hidden] { display: none !important; }`，避免列印時外洩已隱藏警示或無效薪單。
- `2026-12-27`｜**CSS 媒體查詢層疊順序導致桌機誤顯手機條**｜`.live-strip` 基礎規則若置於 `@media screen and (min-width: 860px)` 之後會以同權重覆蓋 `display: none`，務必將基礎樣式放於媒體查詢之前 `[promote:global]`。
- `2026-12-27`｜**390px 手機 3 欄金額表格右側溢位**｜即使主頁有 `minmax(0, 1fr)`，寬表頭與 `white-space: nowrap` 仍會在 390px 卡片內推爆寬度；需搭配 `.table-scroll`、`max-width: 520px` 緊湊字級（`0.75rem–0.77rem`）及第一欄 `overflow-wrap: anywhere` `[promote:family]`。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-27`｜**不做多員工批次發薪清冊或 BIR 2316 XML 匯出**｜維持單人即時薪資試算 + A4 單頁列印 + CSV 匯出的 80/20 克制邊界。

## 📥 第四層：近期討論收件區（待壓縮）

（本輪首次壓縮完成，收件區已清空）
