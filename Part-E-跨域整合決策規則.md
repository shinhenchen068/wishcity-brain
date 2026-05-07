# Part E · 跨域整合決策規則
## Aethermetaverse 「超級網站大師」判斷手冊

> 條理清晰、實用導向、不囉嗦。每條規則直接可用。

---

## 1. ⭐ 任何網站開始前要問的 10 個判斷問題

---

### Q1：使用者是已經在找這個產品，還是被廣告引流來的？

**為什麼問**：使用者的預備知識決定 Hero Section 的訊息策略。認知程度高的人不需要說明，認知程度低的人不需要賣力推銷才能感受到——他需要先被說服「這跟我有關」。

**判斷方式**：流量來源 + 品牌知名度。如果是 SEO / 直接訪問流量 → 已有意圖；如果是社群廣告 / 冷流量 → 需要說服。

**答案如何決定後續版型**：
- 已有意圖 → **聲明型 Hero**（[Part A2 Linear 路線](../part-a-commercial/findings.md#11-linearlinearapp)）：一句話標題 + 零或一個 CTA，不解釋，直接進入功能展示
- 被廣告引流 → **說服型 Hero**（[Part A2 Stripe 路線](../part-a-commercial/findings.md#13-stripestripecom)）：清楚說明「這是什麼 / 解決什麼問題」+ 信任指標帶 + 雙 CTA
- 混合流量 → Stripe 路線更安全（誰都看得懂，不怕矯枉過正）

---

### Q2：這個網站的「主要目標行動」是什麼？

**為什麼問**：一個頁面只能有一個主角。CTA 競爭 = 沒有 CTA。

**判斷方式**：問自己「如果使用者只做一件事就離開，我希望是哪一件？」。這個答案決定整個頁面的視覺重力中心。

**答案如何決定後續版型**：
- 立即試用 / 免費註冊 → Hero 放主 CTA，上方不需要 social proof
- 了解更多（B2B 長決策週期）→ 先放 value prop，CTA 在中段以後（[Part D 第 3 章 CRO](../part-d-aesthetics/findings.md#3-轉換率設計cro--conversion-rate-optimization)：Michael Aagaard 的 CTA 移到頁面底部後轉換率 +304%）
- 購買商品 → 產品圖 + 訂閱/一次性 Toggle 放 Above the Fold（[Part A2 AG1 模型](../part-a-commercial/findings.md#31-ag1drinkag1com)）

---

### Q3：目標客群是技術人員還是一般消費者？

**為什麼問**：技術受眾和消費者對設計語言的解讀完全不同。技術人員對「花俏設計」有免疫反應；消費者看不懂工程精確美學。

**判斷方式**：問「這個人平常用什麼工具、看什麼媒體？」開發者看 HackerNews → 技術感；年輕消費者看 TikTok/IG → 視覺感。

**答案如何決定後續版型**：
- 技術人員 → [Vercel 美學](../part-a-commercial/findings.md#12-vercelvercelcom)（黑白精準 + Blueprint Grid）或 [Linear 美學](../part-a-commercial/findings.md#11-linearlinearapp)（深色極簡）；字型用 Geist / Inter
- 一般消費者 → [Glossier 式情感文案](../part-a-commercial/findings.md#32-glossierglossierscom) + 生活情境攝影；或 [Loom 式活潑橘色](../part-a-commercial/findings.md#15-loomloomcom) + 清楚的 bullet list
- B2B 決策者 → [Stripe 式金融信任](../part-a-commercial/findings.md#13-stripestripecom)（白底 + 數字 + Logo Cloud）
- 元宇宙 / 奇幻受眾（Aethermetaverse 主力）→ [Part C-2 方案A 夢幻光子系](../part-c-components/findings.md#方案a夢幻光子系粉紫光暈漸層)（深宇宙黑 + 粉紫漸層 + 粒子）

---

### Q4：品牌有多少「已有的社會證明」？

**為什麼問**：社會證明的質量決定 Hero 下方用什麼信任帶。沒有社會證明卻硬放 Logo Cloud 會讓人覺得虛假；有社會證明卻不放是浪費資源。

**判斷方式**：盤點手上有什麼：已知客戶 Logo / 媒體提及 / 用戶數 / 具名評語 / 認證標章。

**答案如何決定後續版型**：
- 有知名品牌客戶 → [Logo Cloud](../part-a-commercial/findings.md#52-social-proof--信任帶)（ElevenLabs 的 Disney/NVIDIA 做法）
- 有大數字 → 統計數字橫列（Stripe $1.9T / Loom 400K 企業）
- 有具名用戶引言 → Quote Cards（必須含：全名 + 職稱 + 具體數字，[Part D 第 6 章](../part-d-aesthetics/findings.md#6-信任信號trust-signals)）
- 什麼都沒有 → 先做出產品，用「免費試用 / 快速上手」替代社會證明；不要放假 Logo

---

### Q5：這個網站要靠 SEO 還是靠廣告/社群帶流量？

**為什麼問**：SEO 需求決定 HTML 結構、內容深度和技術選型。廣告落地頁可以是純靜態 HTML，SEO 站需要 SSR / SSG 框架。

**判斷方式**：主要增長引擎是什麼？如果不確定，預設 SEO 優化（後悔成本低）。

**答案如何決定後續版型**：
- SEO 為主 → Next.js SSG + 結構化 `<h1>/<h2>` 層次 + JSON-LD + 每個 Section 要有可被索引的文字內容
- 廣告落地頁（高速迭代）→ Perplexity Labs 生成 HTML 骨架即可（[Part A1 最高效使用方式](../part-a-perplexity-built/findings.md#對-aethermetaverse-團隊成員來說最高效的使用方式)），手動強化品牌視覺
- 混合 → Next.js + MDX，行銷頁 SSG、動態內容 SSR

---

### Q6：這個網站多久需要更新一次內容？

**為什麼問**：維護成本決定技術選型。靜態 HTML 零維護、CMS 增加複雜度但降低日常維護成本。

**判斷方式**：問「誰來更新？多頻繁？」非技術人員每週要改內容 → CMS；一年只動一次 → 靜態 HTML。

**答案如何決定後續版型**：
- 幾乎不更新（作品集 / 活動頁）→ 純 HTML/CSS/JS，Perplexity Computer 生成後部署到 Netlify/Vercel/Cloudflare Pages（[Part A1 部署方式](../part-a-perplexity-built/findings.md#目前的能力)）
- 定期更新（部落格 / 新聞 / 產品更新）→ Next.js + Sanity/Contentful（無頭 CMS）
- 高頻動態資料（儀表板 / 交易紀錄）→ Next.js + API Route + 資料庫（[Part A1 限制提醒](../part-a-perplexity-built/findings.md#目前的能力)：Perplexity Built 不支援後端資料庫）

---

### Q7：這個網站是否需要支援手機 APP 版本，或本身就是 APP？

**為什麼問**：網站 ≠ APP。設計決策在兩個平台根本不同。如果未來要出 APP，現在就要預留設計語言一致性。

**判斷方式**：問「使用者會在通勤中用這個嗎？主要操作是否一次完成？」是 → APP 思維；否 → 網站思維。

**答案如何決定後續版型**：
- 純網站（桌面為主）→ 最大化 Desktop 版型的資訊密度；RWD 為輔
- 行動優先落地頁 → Mobile-first 設計，CTA 用 Sticky Bottom Button（[Part B 決策點 4](../part-b-app-ui/findings.md#決策點-4cta--網站按鈕--app-sticky-cta-還是浮層)）
- 網站 + APP 雙軌 → 共用設計 Token（[Part C-2 Design Token 方案](../part-c-components/findings.md#part-c-2-⭐-aethermetaverse-design-token-多套方案)），但 APP 版本導航改用 Bottom Tab Bar（[Part B 決策點 1](../part-b-app-ui/findings.md#決策點-1navigation--top-nav--底部導航還是-hamburger)）

---

### Q8：視覺風格優先「說服力」還是「品牌感」？

**為什麼問**：說服力驅動的設計（CRO 優化）和品牌感驅動的設計（Awwwards 水準）有時是相互矛盾的。Awwwards 得獎的網站不一定轉換率高；轉換率高的網站不一定拿得了設計獎。

**判斷方式**：這個階段是「衝轉換」還是「建品牌」？早期新創通常需要轉換；成熟品牌可以投資品牌感。

**答案如何決定後續版型**：
- 說服力優先 → 按 [Part D 的 CRO 原則](../part-d-aesthetics/findings.md#3-轉換率設計cro--conversion-rate-optimization)：對比度最高 CTA + 信任帶緊鄰 CTA + 頁面結構清晰、無裝飾噪音
- 品牌感優先 → 按 [Part A2 Awwwards 美學](../part-a-commercial/findings.md#21-awwwards-近期得獎作品分析)：大字排版 + Scroll-triggered 動畫 + 作品優先展示
- Aethermetaverse 建議：品牌感框架 + 說服力 CTA，兩者並行——深色奇幻美學做背景，但 CTA 永遠是對比色、永遠可見

---

### Q9：預算和時間充足嗎？

**為什麼問**：不同的資源約束對應不同的最佳路徑。有充裕時間 → 手寫精品代碼；時間緊 → Perplexity Labs 快速骨架 + 手工強化。

**判斷方式**：用一張表快速評估：「這個網站的最終交付日是什麼時候？有多少工時可以投入？」

**答案如何決定後續版型**：
- 緊急（< 1 天）→ Perplexity Labs 一次 prompt 出骨架，重要視覺手動改（[Part A1 第一階段策略](../part-a-perplexity-built/findings.md#對-aethermetaverse-團隊成員來說最高效的使用方式)）
- 中期（1–3 天）→ shadcn/ui + Tailwind 手寫，用 [Part C-1 Component 模式庫](../part-c-components/findings.md#part-c-1component-模式庫) 作為零件庫
- 充裕（1 週+）→ 完整設計系統 + 自訂動效 + Playwright QA + 效能優化

---

### Q10：這個網站最大的「信任破壞點」是什麼？

**為什麼問**：不同產品類型有不同的「第一道恐懼」。金融產品：「這安全嗎？」NFT/元宇宙：「這是詐騙嗎？」未知品牌：「有人用過嗎？」設計應該主動消除這個恐懼，而不是繞過它。

**判斷方式**：假想一個完全不認識你的人第一次到達這個頁面，他在 5 秒內最大的疑慮是什麼？

**答案如何決定後續版型**：
- 「這是詐騙嗎」（新品牌 / 元宇宙 / 加密）→ 優先放：創辦人真實照片 + 媒體報導 + 安全審計報告
- 「這適合我嗎」（複雜 SaaS）→ Use Cases Section + 角色分類（「我是設計師」「我是工程師」）
- 「這貴嗎 / 值得嗎」（電商 / 訂閱）→ [AG1 式成本比較圖表](../part-a-commercial/findings.md#31-ag1drinkag1com) + 退款保證標章
- 「真的有人用嗎」（早期產品）→ Waitlist 計數器 + Beta 用戶引言（哪怕只有 10 個人）

---

## 2. 「這個版型用在這個專案對嗎」決策樹

```
你的網站是什麼類型？
│
├── A. SaaS / 工具？
│   ├── 複雜度：功能多（> 5 個核心功能）
│   │   ├── 目標：企業 B2B
│   │   │   ├── 品牌成熟（有客戶）→ Linear 路線（聲明型，暗色，極簡）
│   │   │   └── 品牌新創（需轉換）→ Stripe 路線（白底，數字，CTA 多觸點）
│   │   └── 目標：個人 / 小團隊
│   │       ├── 品牌成熟 → Notion 路線（暖色，Warm Minimalism，計算機）
│   │       └── 品牌新創 → Loom 路線（活潑，社會證明優先，功能清單）
│   └── 複雜度：單一工具（< 3 個功能）
│       ├── 目標：快速轉換 → 落地頁路線（見 D 分支）
│       └── 目標：開發者採用 → Vercel 路線（Blueprint Grid，API 展示，程式碼示例）
│
├── B. 品牌 / 作品集？
│   ├── 複雜度：設計師 / 創意工作室
│   │   ├── 目標：業界認可 → Awwwards 路線（WebGL Hero + 大字排版 + 滾動動畫）
│   │   └── 目標：快速找客戶 → 極簡白底路線（作品 Grid + 清晰 CTA + 少動畫）
│   ├── 複雜度：個人知識庫 / KOL
│   │   ├── 品牌成熟（有讀者）→ Seth David Clark 路線（文字型，文章集，數字指標）
│   │   └── 品牌新創 → Standout 落地頁路線（帶社會證明的說服型）
│   └── 複雜度：企業品牌站
│       ├── 目標：B2B 信任 → Anthropic 路線（米白，Serif 標題，研究機構感）
│       └── 目標：消費者情感 → Glossier 路線（感性文案，UGC，粉調）
│
├── C. 電商 / DTC？
│   ├── 複雜度：訂閱制消費品
│   │   ├── 目標：說服新客 → AG1 路線（科學背書 + 名人 + 比較圖表 + 訂閱默認）
│   │   └── 目標：社群驅動 → Glossier 路線（Gen Z 語言 + UGC + 稀缺性標籤）
│   ├── 複雜度：純電商（商品頁 + 購物車）
│   │   └── 注意：Perplexity Built 無法做電商（無後端）→ 必須用 Shopify / Next.js + Stripe
│   └── 複雜度：工具型 DTC（生成器、計算器）
│       └── Part A1 電商/工具型路線（Lab 生成工具 UI + 品牌色 + 即時預覽）
│
├── D. 落地頁 / 活動？
│   ├── 複雜度：單一 CTA 轉換頁
│   │   ├── 目標：廣告流量轉換 → Standout 路線（Badge + 大學 Logo + 編號段落 + Email 表單）
│   │   └── 目標：本地服務轉換 → Mile High Electric 路線（Trust Strip + FAQ + 電話號碼）
│   └── 複雜度：活動 / 展覽頁
│       ├── 品牌成熟 → LRIG-NYC 路線（數字指標 Hero + 時間軸 + 贊助等級展示）
│       └── 品牌新創 → 簡化版（Hero + 日程 + 演講者 + 報名 CTA）
│
└── E. 儀表板 / 內部工具？
    ├── 複雜度：資料視覺化
    │   ├── 目標：快速出原型 → Part A1 儀表板路線（Labs 一次 prompt + Chart.js）
    │   └── 目標：長期維護 → shadcn/ui DataTable + Recharts（Part C-1 第 8 節）
    ├── 複雜度：管理後台
    │   ├── 品牌成熟 → shadcn/ui 完整後台模板（DataTable + Form + Modal + 側邊欄）
    │   └── 品牌新創 → 最快路徑：Perplexity Labs 生成骨架，只做需要的功能
    └── 複雜度：個人效率工具
        └── Cash App / Revolut Hub-and-Spoke 路線（Part B 第 1 章：首頁儀表板 + 輪轂輻條）
```

**對應 Part A/C 的具體版型快速查詢**：

| 決策結果 | 對應 Part | 對應節點 |
|---------|-----------|---------|
| Linear 路線 | Part A2 §1.1 | [SaaS 官網分析 Linear](../part-a-commercial/findings.md#11-linearlinearapp) |
| Stripe 路線 | Part A2 §1.3 | [SaaS 官網分析 Stripe](../part-a-commercial/findings.md#13-stripestripecom) |
| AG1 路線 | Part A2 §3.1 | [電商 DTC AG1](../part-a-commercial/findings.md#31-ag1drinkag1com) |
| Awwwards 路線 | Part A2 §2.1 | [品牌作品集分析](../part-a-commercial/findings.md#21-awwwards-近期得獎作品分析) |
| Hero 元件 | Part C §1 | [Hero Section](../part-c-components/findings.md#1-hero-section文字排版--背景--cta) |
| Feature Grid | Part C §2 | [Feature Grid](../part-c-components/findings.md#2-feature-grid功能展示) |
| 儀表板路線 | Part A1 §3 | [儀表板型案例](../part-a-perplexity-built/findings.md#3-儀表板型資料展示) |

---

## 3. 從「確認要做一個 XX 網站」到「第一行程式碼」的最短路徑

### 步驟一：釐清核心需求（10 分鐘）

**該做什麼**：問 Q1–Q10（本文第 1 節），至少確認 Q1/Q2/Q3/Q9 四個問題。

**用什麼工具**：口頭問答 + 記在一張紙上。不需要工具。

**預期產出**：一份「網站一句話定義」：`這是一個 [類型] 網站，主要 CTA 是 [行動]，目標受眾是 [誰]，風格偏 [方向]。`

**大約耗時**：10 分鐘。

**PPLX Built 建議**：如果在這步就確認是「儀表板型 / 工具型 / 落地頁型」，可以直接進入步驟三用 Labs 出骨架，跳過步驟二。

---

### 步驟二：選定版型方向 + 設計 Token（15 分鐘）

**該做什麼**：用第 2 節決策樹選出版型路線，再從 [Part C-2 四套 Token 方案](../part-c-components/findings.md#part-c-2-⭐-aethermetaverse-design-token-多套方案) 選一套色彩/字型方向。

**用什麼工具**：
- 參考 [Part A2 版型骨架](../part-a-commercial/findings.md) 的截圖 / 色彩數值
- Tailwind Play（`play.tailwindcss.com`）快速驗色
- Fontshare / Google Fonts 預覽字型搭配

**預期產出**：
- 確定主色 hex、背景色 hex、強調色 hex
- 確定標題字型 + Body 字型
- 確定版型骨架（Hero 類型 + Section 順序）

**大約耗時**：15 分鐘。

**PPLX Built 建議**：此步驟的產出直接成為步驟三的 prompt 材料。越詳細，Labs 生成的結果越接近目標、越不需要二次修改（[Part A1 最高效 prompt 格式](../part-a-perplexity-built/findings.md#對-aethermetaverse-團隊成員來說最高效的使用方式)中的 prompt 範例）。

---

### 步驟三：用 Perplexity Labs 出骨架（10–30 分鐘）

**該做什麼**：把步驟二的產出整合成一次性詳細 prompt，在 Perplexity Labs（Pro）生成骨架 HTML。

**用什麼工具**：Perplexity Labs（Pro $20/月）或 Perplexity Computer（Max $200/月）。Labs 適合落地頁 / 儀表板；Computer 適合多頁官網（[Part A1 三層次對比](../part-a-perplexity-built/findings.md#perplexity-built-是什麼)）。

**預期產出**：一個含有完整 HTML/CSS/JS 的單一文件骨架，包含所有 Section 的結構。

**大約耗時**：Labs 約 10–30 分鐘；Computer 約 10–20 分鐘。

**PPLX Built 建議**：
- **一次 prompt 完成，不反覆迭代**（[Part A1 限制說明](../part-a-perplexity-built/findings.md#哪些設計需求它做不到要手改)：多次迭代容易版面崩潰）
- Prompt 必須包含：色彩 hex、Google Fonts CDN 字型名、每個 Section 的確切內容
- 如果出來不滿意，直接重寫更清晰的 prompt，不要在原結果上修改

---

### 步驟四：手工強化品牌視覺（30–60 分鐘）

**該做什麼**：
1. 替換所有圖片 placeholder 為真實素材（或用 AI 生成視覺後上傳至 CDN）
2. 加入品牌特有的動效（CSS keyframes 或 GSAP）
3. 驗證暗色背景 + 特效（粒子、光暈）在真實瀏覽器中正確渲染
4. 確認 CTA 按鈕的對比度（[Part D 反例 4](../part-d-aesthetics/findings.md#反例-4cta-顏色融入品牌色低對比-cta)：轉灰階後按鈕還在嗎？）

**用什麼工具**：VS Code + Live Server；[Magic UI Particles / Meteors](https://magicui.design) 替換粒子背景；Tailwind CDN 快速調整 class。

**預期產出**：符合品牌 Token 的完整版面，所有元素有真實內容。

**大約耗時**：30–60 分鐘。

---

### 步驟五：元件升級（視需求，可選）

**該做什麼**：如果骨架需要互動元件（Form / Modal / Table / Pricing Toggle），從 [Part C-1 Component 模式庫](../part-c-components/findings.md#part-c-1component-模式庫) 直接複製 Tailwind HTML 或安裝 shadcn/ui。

**用什麼工具**：
- 基礎功能 → shadcn/ui（`npx shadcn-ui@latest add [component]`）
- 視覺震撼效果 → [Aceternity UI](https://ui.aceternity.com) / [Magic UI](https://magicui.design)（Aethermetaverse 奇幻感必備）
- 企業資料元件（Table / Form）→ 純 shadcn/ui

**預期產出**：完整功能的元件，帶無障礙設計（Radix 底層）。

**大約耗時**：每個元件 5–15 分鐘（複製貼上 + 調樣式）。

---

### 步驟六：效能 + 信任信號 + 上線前 Checklist（30 分鐘）

**該做什麼**：跑完 [Part D 綜合判斷框架「團隊設計審查清單」](../part-d-aesthetics/findings.md#附錄綜合判斷框架團隊設計審查清單)所有 12 條，再用 Google PageSpeed Insights 驗 LCP < 2.5s。

**用什麼工具**：
- Google PageSpeed Insights（免費）
- 手機真實裝置測試（不要只信模擬器）
- [Perplexity Computer publish_website](../part-a-perplexity-built/findings.md#目前的能力)（直接出 `*.pplx.app` 連結）或 Netlify/Vercel 免費部署

**預期產出**：可以分享給他人的正式連結，LCP 達標，信任信號齊備。

**大約耗時**：30 分鐘（含修 Bug）。

---

## 4. ⭐ 網站開發常見陷阱清單（12 條）

---

### 坑 1：桌面端用漢堡選單

**坑的描述**：為了頁面「乾淨」，把導航列藏進漢堡選單，連桌面版也這樣做。

**為什麼會踩**：習慣從手機設計思維出發，或者覺得「選單太多、頁面很亂」。

**怎麼避免**：桌面端導航永遠可見。[NNG 研究](https://www.nngroup.com/articles/hamburger-menus/)證明隱藏導航讓任務完成時間延長 39%；實際 A/B test：改回橫向選單後 lead +150%。

**對應 Part**：[Part D 反例 1](../part-d-aesthetics/findings.md#反例-1桌面端隱藏漢堡選單desktop-hamburger-menu)

---

### 坑 2：反覆迭代 Perplexity Labs prompt

**坑的描述**：生成出骨架後，覺得「這裡不對那裡不對」，不停地追加 prompt 修改，導致版面越改越奇怪。

**為什麼會踩**：完美主義 + 不理解 Labs 的工作原理（每次修改都可能影響整個版面）。

**怎麼避免**：一次 prompt 完成。如果不滿意，直接重寫更清晰的 prompt，不在原結果上疊加修改。([Part A1 限制說明](../part-a-perplexity-built/findings.md#哪些設計需求它做不到要手改)：第二次迭代穩定性差)

**對應 Part**：[Part A1 · 擅長 vs 不擅長](../part-a-perplexity-built/findings.md#perplexity-built-的擅長-vs-不擅長)

---

### 坑 3：CTA 顏色融入頁面主色

**坑的描述**：品牌色是紫色，所以 CTA 也用紫色，結果使用者找不到「按哪裡」。

**為什麼會踩**：追求「設計一致性」，但一致性 ≠ 全部同色。

**怎麼避免**：拿截圖轉灰階——CTA 按鈕還在嗎？如果不在，就要換對比色。[CXL 明確指出](https://cxl.com/blog/call-to-action/)沒有「最佳轉換色」，只有「對比度最高色」。

**對應 Part**：[Part D 反例 4](../part-d-aesthetics/findings.md#反例-4cta-顏色融入品牌色低對比-cta)

---

### 坑 4：Section 間距太小，頁面像擠在一起

**坑的描述**：Section 之間間距只有 30–40px，整個頁面看起來密密麻麻，沒有品牌感。

**為什麼會踩**：節省空間的本能，或者不清楚業界標準數值。

**怎麼避免**：Section 垂直間距 ≥ 80px（標準），旗艦 SaaS（Apple/Stripe/Linear）常用 100–120px。CTA 周圍淨空 ≥ 40px。（[Part D 第 2 章留白哲學](../part-d-aesthetics/findings.md#2-留白哲學whitespace-philosophy)：Section 間距工業標準）

**對應 Part**：[Part D §2](../part-d-aesthetics/findings.md#2-留白哲學whitespace-philosophy)

---

### 坑 5：進站即彈出 Pop-up

**坑的描述**：使用者剛到達頁面，立刻彈出「訂閱電子報」或「取得折扣」的 Pop-up。

**為什麼會踩**：Lead generation 的衝動，想「捕捉」每一個進站者。

**怎麼避免**：Pop-up 限用於 Exit Intent 或滾動超過 50% 頁面後。[Coalition for Better Ads 研究](https://www.activecampaign.com/blog/do-pop-ups-work)：50% 使用者認為進站即 pop-up 為「極度煩人」——直接破壞信任。

**對應 Part**：[Part D 反例 5](../part-d-aesthetics/findings.md#反例-5太早出現的-pop-up--exit-intent)

---

### 坑 6：Hero Section 是大圖 + 模糊 CTA

**坑的描述**：首屏放了很漂亮的全螢幕圖片，文案只有品牌口號，CTA 藏在視覺角落。

**為什麼會踩**：視覺衝擊優先，忘記 Hero 的核心任務是「回答三個問題」。

**怎麼避免**：Hero 必須在 5 秒內回答「這是什麼？」「這對我有什麼幫助？」「我該做什麼？」（[Part D 反例 6](../part-d-aesthetics/findings.md#反例-6過度奢華的-hero大圖--短-copy--模糊-cta)）。然後才討論美學。

**對應 Part**：[Part D 反例 6](../part-d-aesthetics/findings.md#反例-6過度奢華的-hero大圖--短-copy--模糊-cta)、[Part C-1 Hero Section 使用時機](../part-c-components/findings.md#1-hero-section文字排版--背景--cta)

---

### 坑 7：全頁面都有動畫，沒有靜止的地方

**坑的描述**：每個元素進場都有飛入動畫、所有 Section 都有 Parallax、背景有粒子還有滾動觸發效果。

**為什麼會踩**：想要「有質感」，認為動畫越多越精緻。

**怎麼避免**：動畫必須「教人東西」或「讓人感受產品」，純裝飾性動畫是視覺噪音。加密貨幣客戶加入 3D 動畫後轉換率明顯下降，回復簡單版後回升（[Part D 反例 3](../part-d-aesthetics/findings.md#反例-3全頁面-parallax--過度滾動動畫)）。

**對應 Part**：[Part D 反例 3](../part-d-aesthetics/findings.md#反例-3全頁面-parallax--過度滾動動畫)、[Part D §5 滾動敘事](../part-d-aesthetics/findings.md#5-滾動敘事scroll-based-storytelling)

---

### 坑 8：Hero 圖片用 CSS background-image 而非 `<img>`

**坑的描述**：用 `background-image: url(...)` 設定 Hero 背景圖，結果 LCP 分數很差。

**為什麼會踩**：CSS 寫法更方便 `object-fit`，不知道這影響 LCP 計算。

**怎麼避免**：Hero 主視覺必須用 `<img loading="eager" fetchpriority="high">`，Google 的 LCP 算法只計算 `<img>` 元素，不計算 CSS background。（[Part D §4 載入體驗](../part-d-aesthetics/findings.md#4-載入體驗first-impression前-3-秒決定一切)）

**對應 Part**：[Part D §4](../part-d-aesthetics/findings.md#4-載入體驗first-impression前-3-秒決定一切)

---

### 坑 9：Feature Grid 卡片高度不一致

**坑的描述**：Feature Grid 的卡片因為文字長短不一，每張高度不同，看起來很亂。

**為什麼會踩**：沒有用 flexbox 的 `flex flex-col` + `grow` 控制卡片等高。

**怎麼避免**：卡片容器加 `flex flex-col h-full`，說明文字的 `<p>` 加 `grow`，讓最後的文字或按鈕對齊底部。（[Part C-1 Feature Grid 常見坑 1](../part-c-components/findings.md#常見坑-1)）

**對應 Part**：[Part C-1 §2 Feature Grid](../part-c-components/findings.md#2-feature-grid功能展示)

---

### 坑 10：網站版本導航移植到 APP 沒有改

**坑的描述**：從網站直接出 APP，保留了頂部導航欄的所有 6 個連結，APP 版本也一樣。

**為什麼會踩**：以為 RWD 就等於「手機端 APP」。

**怎麼避免**：網站 Top Nav → APP Bottom Tab Bar（3–5 個高頻功能）+ Hamburger 放次要功能。Facebook 把導航改為 Bottom Tab 後參與度顯著提升（[Part B 決策點 1](../part-b-app-ui/findings.md#決策點-1navigation--top-nav--底部導航還是-hamburger)）。

**對應 Part**：[Part B §4 網站→APP 轉換 Checklist](../part-b-app-ui/findings.md#4-⭐-網站app-轉換-checklist)

---

### 坑 11：Testimonials 沒有具體數字和職稱

**坑的描述**：放了客戶評語，但只有「這個服務很棒！強力推薦。— John」沒有任何可查驗的資訊。

**為什麼會踩**：以為有評語就夠了，不知道「具體性」是信任建立的核心。

**怎麼避免**：每則 Testimonial 必須有：全名 + 職稱 + 公司 + 具體數字 + 時間框架。壞的：「很好用！」好的：「ROI 在 90 天內回本，每月 lead 從 3 個增加到 38 個。」（[Part D §6 信任信號](../part-d-aesthetics/findings.md#6-信任信號trust-signals)）

**對應 Part**：[Part D §6](../part-d-aesthetics/findings.md#6-信任信號trust-signals)

---

### 坑 12：Bento Grid 在手機版崩潰

**坑的描述**：精心設計的不等大小 Bento Grid（有 `col-span-2` 的主卡），在手機上變成一堆寬度不一的奇怪排版。

**為什麼會踩**：Tailwind 的 `col-span-2` 沒加 `sm:` 前綴，在手機端也強制生效。

**怎麼避免**：Bento Grid 的大卡要寫 `sm:col-span-2`，手機版預設全部 `col-span-1`（[Part C-1 Feature Grid 常見坑 2](../part-c-components/findings.md#常見坑-2)）。手機版先設計靜態版本，再考慮動畫增強——[Part D 滾動設計鐵律 3](../part-d-aesthetics/findings.md#5-滾動敘事scroll-based-storytelling)。

**對應 Part**：[Part C-1 §2](../part-c-components/findings.md#2-feature-grid功能展示)、[Part D §5](../part-d-aesthetics/findings.md#5-滾動敘事scroll-based-storytelling)

---

## 5. 「超級網站大師」核心心法（一頁式總結）

---

**一段話總結**

做網站的本質是：**在正確的時機，向正確的人，傳遞正確的訊息，然後消除他採取行動的每一個障礙**。視覺是工具，轉換是目標，技術是實現路徑——三者缺一不可，但次序不能顛倒。先問「這個頁面要讓誰做什麼」，再問「怎麼讓這件事在視覺上顯而易見」，最後才問「用什麼技術實現」。Aethermetaverse 團隊的網站哲學融合了 [Part D 的美學思維](../part-d-aesthetics/findings.md)：**留白是主動設計**（不是填充失敗）；**動畫是說故事的句點**（不是炫技的舞台）；**信任是感受，不是宣告**（展示數字，不要說「我們最好」）；**CTA 的對比度比顏色更重要**（先讓人找到按鈕，再談品牌一致性）。從 [Part A1 的 Perplexity Built 工具觀](../part-a-perplexity-built/findings.md)到 [Part A2 的頂尖商業版型庫](../part-a-commercial/findings.md)，從 [Part B 的網站→APP 轉換邏輯](../part-b-app-ui/findings.md)到 [Part C 的元件即積木](../part-c-components/findings.md)——真正的超級網站大師不是記住所有規則，而是知道在什麼情況下打破哪條規則，以及為什麼可以這樣打破。Linear 可以不放 CTA，因為它不需要；AG1 可以放名人背書，因為信任是它的最大摩擦；Midjourney 可以不做行銷官網，因為產品本身就是最好的行銷。規則是地圖，脈絡是羅盤——沒有脈絡的規則是廢紙，沒有規則的脈絡是迷路。**每一個網站開工前，都要先問：「如果使用者只做一件事就離開，我希望是哪一件？」**——這個答案，就是整個頁面的設計起點。

---

### 心法速查卡

| 情境 | 實作規則 |
|------|-----------|
| 要加動畫嗎？ | 問：這個動畫教了什麼？ → 教了才加，裝飾就不加 |
| CTA 放哪裡？ | 簡單訴求放 ATF；複雜產品先 value prop 再 CTA |
| 留白夠了嗎？ | Section 間距 < 80px = 加倍；CTA 周圍 < 40px = 清場 |
| 信任感夠嗎？ | 最高摩擦點旁邊一定要有信任信號 |
| 版面對嗎？ | 第一眼閉眼再睜開看到什麼 = 那就是頁面主張 |
| Labs 出的骨架夠用嗎？ | 骨架夠，圖片/動效/品牌色必須手工強化 |
| 要做 APP 嗎？ | 先問：使用者在通勤中用嗎？行動是否一次完成？ |
| 這個設計讓人信任嗎？ | 具體數字 > 形容詞；真實姓名 > 匿名 |

---

*整合日期：2025–2026 年資料*
*整合來源：Part A1（Perplexity Built）、Part A2（商業版型庫）、Part B（APP UI）、Part C（元件庫）、Part D（美學思維）*
*整合者：Aethermetaverse 團隊，Aethermetaverse 網站大腦研究專案*
