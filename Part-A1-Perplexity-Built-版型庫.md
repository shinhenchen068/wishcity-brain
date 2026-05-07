# Part A1 · Perplexity Built 版型庫

---

## 概覽

### Perplexity Built 是什麼？

「Perplexity Built」並非一個單一的品牌名稱，而是涵蓋三個遞進式的建站/建應用能力層次，全都寄生在 `*.pplx.app` 子網域下發布：

| 層次 | 工具名稱 | 發布時間 | 訂閱要求 | 主要用途 |
|------|---------|---------|---------|---------|
| 1 | **Perplexity Pages** | 2024-05 | Free + Pro | 文章/報告/知識頁面（偏靜態內容） |
| 2 | **Perplexity Labs** | 2025-05 | Pro（$20/月） | 互動式 Web App、儀表板、簡報 |
| 3 | **Perplexity Computer** | 2026-02 | Max（$200/月） | 完整多頁網站、複雜工具、自動化工作流 |

三者的共同特徵是：用自然語言 prompt 驅動 AI 生成 HTML/CSS/JS，產出可公開分享的頁面，部署在 `*.pplx.app` 網域。

### 目前的能力

- **生成介質**：純 HTML + CSS + JavaScript（單頁或多頁）；不依賴任何前端框架（可指定 Tailwind CSS CDN）
- **建站速度**：Labs 約 10–30 分鐘；Computer 約 10–20 分鐘
- **最強項**：資料儀表板、互動工具 App、報告型網站、本地商業官網骨架
- **部署**：一鍵分享連結；可下載 ZIP 後自行托管至 Netlify/Vercel/Cloudflare Pages
- **限制**：
  - 無法內嵌外部 CMS（Strapi/Contentful）或動態資料庫
  - 圖片需自行提供 URL 或 CDN；AI 生成的圖片不含在靜態 HTML 中
  - 多次迭代容易「過度工程化」—更改一個細節可能重寫整個版面
  - 無法實時更新資料（需手動重新 prompt）
  - 生成的商業圖片不可商用（Perplexity Terms of Service）
  - 實驗室 Pro 每月 50 次 Labs query 上限

### 已知產出類型（依公開案例統計）

根據 [Perplexity Labs 官方 Gallery](https://pplx-labs.framer.website)、[DataCamp 實測](https://www.datacamp.com/tutorial/perplexity-labs)、[Codecademy 教學](https://www.codecademy.com/article/how-to-use-perplexity-ai) 及社群分享案例：

1. **互動資料儀表板**（最常見）— 金融、氣候、運動、市場分析
2. **活動/事件頁面**（官網型）— 如 LRIG-NYC 博覽會
3. **個人作品集/知識庫**（個人網站型）— 如 Seth David Clark
4. **落地頁/產品介紹頁**（單 CTA 型）— 如 Standout 求職平台
5. **互動工具 App**（計算器、生成器、追蹤器）
6. **多頁企業官網**（via Computer，17 頁範例）
7. **新聞聚合/RSS 閱讀器**（工具型）

---

## 已知版型分類

### 1. 官網型（公司/產品介紹）

此類型透過 Perplexity Computer 生成效果最佳，可做出多頁完整官網。

#### 案例 A：Mile High Home Electric（本地服務商官網）
- **來源**：[YouTube 教學 — How to Build a Website With Perplexity Computer](https://www.youtube.com/watch?v=Y9Pg3UC8e6w)
- **版型骨架**：
  - **Header**：Logo + 導覽列（Home / Services / Reviews / Contact / Service Areas / FAQ）
  - **Hero**：全寬大標題 + 副標 + 主要 CTA（「Free Quote」+ 電話號碼）
  - **Trust Strip**：「12 年經驗」等數字背書條
  - **Services Section**：卡片式服務列表
  - **Reviews Section**：客戶評價
  - **FAQ**：手風琴式可展開
  - **Footer**：地址 + 服務區域 + 聯絡資訊
- **視覺特徵**：乾淨的現代商業風格、多色版（指定轉換率優化用色）、無特殊動效
- **總頁數**：17 頁

#### 案例 B：LRIG-NYC Spring Expo 2026（活動官網）
- **來源**：[lrig-spring-expo.pplx.app](https://lrig-spring-expo.pplx.app)（真實 pplx.app 網站）
- **版型骨架**：
  - **Hero**：活動名稱 + 日期/地點 + 三個數字指標（22+ 展商、150+ 出席者）
  - **Vendor Showcase**：按贊助等級（Platinum/Gold/Expo）排列的卡片列表，每張含公司描述 + 標籤 + 「Visit Website ↗」
  - **Expo Agenda**：時間軸格式
  - **Featured Speakers**：講者卡片（含佔位符）
  - **Location**：地址 + 停車資訊
  - **CTA**：「Reserve via PayPal」展商報名
- **視覺特徵**：層次化標題（Platinum/Gold 用不同標記）、鏈接皆帶 ↗ 箭頭圖示、強調的數字指標

#### 案例 C：BeardFM 個人品牌官網（媒體人）
- **來源**：[YouTube — I Built 10 Apps in 1 Hour with Perplexity Computer](https://www.youtube.com/watch?v=3OHB0L297Ig)（連結：`perplexity.ai/computer/a/beard-fm`）
- **版型骨架**：
  - **Hero**：個人標語 + AI 生成 quasi-logo
  - **Video Ticker**：橫向滾動的 YouTube 縮圖
  - **各頁面**（About / Portfolio / Contact）
- **視覺特徵**：從 YouTube 頻道汲取靈感，縮圖作為主視覺，有動態滾動效果
- **生成方式**：一次 prompt + 一次後續 prompt 補充圖片，共 2 次對話

---

### 2. 作品集型（個人/設計師）

#### 案例 A：Seth David Clark — 領導力顧問個人站
- **來源**：[sethdavidclark.pplx.app](https://sethdavidclark.pplx.app)（真實 pplx.app 網站）
- **版型骨架**：
  - **Hero**：姓名 + 標語（"Lead like you will die. Because you will."）+ 短傳記 + 統計數字（50+ 客戶、4 本著作）
  - **The Work, Organized**：5 類文章集合（含篇數）
  - **Latest Writing**：10 篇近期文章列表（標題、分類、字數）
  - **Books**：已出版/即將出版書籍
  - **Coaching**：服務介紹
  - **FAQ**：常見問題
  - **CTA**：「Begin with a 30-minute chemistry call」→ 連結至外部預約頁
- **視覺特徵**：
  - 極簡主義文字型排版，高度仰賴 bold 與層次 heading
  - 無背景圖片，以文字和數字指標為主要視覺元素
  - 類似 Gwern.net 風格的知識庫型個人站

#### 案例 B：Standout — 求職平台落地頁（具作品集風格的產品頁）
- **來源**：[standout.pplx.app](https://standout.pplx.app)（真實 pplx.app 網站）
- **版型骨架**（詳見下方落地頁分類）
- **視覺特徵**：學術品牌 logo 列（Stanford/NYU/UCLA），建立信任感；編號式段落（01/02/03）

#### 案例 C：個人品牌工具型微應用（Branded Callout Box Generator）
- **來源**：[Product with Attitude — Perplexity Computer Review](https://karozieminski.substack.com/p/perplexity-computer-review-examples-guide)
- **版型骨架**：單頁工具型，輸入欄 + 即時預覽 + PNG 輸出按鈕
- **視覺特徵**：嚴格依照品牌規範（brand-guidelines.md）產生，含精確色彩與字型

> **目前公開案例少**：純設計師作品集型（如展示 UI/UX 截圖的頁面）在社群分享中較少見，主要原因是此類頁面需要大量自定義圖片，而 Perplexity Built 對圖片處理較弱。最相近替代是「個人知識庫 + 書寫集」型（如 Seth David Clark）或「個人品牌工具」型。

---

### 3. 儀表板型（資料展示）

此類型是 Perplexity Labs/Computer **最強的版型**，公開案例最多。

#### 案例 A：投資組合績效比較儀表板
- **來源**：[Perplexity Labs 官方 Gallery @hamptonism](https://pplx-labs.framer.website) + [DataCamp 實測](https://www.datacamp.com/tutorial/perplexity-labs)
- **版型骨架**：
  - 頂部：整體績效比較圖（折線圖）
  - Tab 分頁：情緒影響分析、總體經濟趨勢、投資組合組成
  - 圖表區：可互動的 Chart.js 視覺化
  - 過濾器：時間段選擇、公司選擇下拉
  - 底部：資料匯出（CSV/PNG）
- **視覺特徵**：深色/淺色模式可切換、清晰的資料卡片佈局、hover 工具提示

#### 案例 B：FC Barcelona 球迷儀表板
- **來源**：[DataCamp — Perplexity Labs Guide](https://www.datacamp.com/tutorial/perplexity-labs)
- **版型骨架**：
  - 最近 5 場比賽結果（含對手、比分、主要數據）
  - 即將到來 5 場賽事
  - 完整陣容列表（按位置分類）
  - 轉會/謠言 Hub
  - 聯賽積分榜、傷病名單、頂級射手
- **視覺特徵**：FC Barcelona 官方色（藍紅）、Tab 式導覽、球員卡片

#### 案例 C：全球氣候溫度視覺化 App
- **來源**：[DataCamp — Perplexity Labs Guide](https://www.datacamp.com/tutorial/perplexity-labs)
- **版型骨架**：
  - 主視圖：互動式熱力地圖
  - 時間滑桿（年/月切換）
  - hover 工具提示（精確溫度數據）
  - 異常值高亮、陸地/海洋溫度過濾
- **視覺特徵**：熱力色彩映射（藍→紅）、響應式設計

#### 案例 D：AI 工具比較儀表板
- **來源**：[YouTube — Perplexity Computer for Beginners](https://www.youtube.com/watch?v=EHpAQwXmseQ)
- **版型骨架**：比較前 10 大 AI 工具，含定價層次、核心功能、推薦矩陣、互動圖表
- **視覺特徵**：資料表格 + 互動圖表混合版面

#### 案例 E：S&P500 泡泡圖網站
- **來源**：[Product with Attitude — Perplexity Computer Review](https://karozieminski.substack.com/p/perplexity-computer-review-examples-guide)
- **版型骨架**：全螢幕泡泡圖視覺化 + 10 個關鍵發現分析文字
- **視覺特徵**：綠→紅梯度色彩（按股價漲跌）、泡泡大小 = 市值

---

### 4. 落地頁型（單一 CTA 轉換）

#### 案例 A：Standout — 學生求職平台
- **來源**：[standout.pplx.app](https://standout.pplx.app)（真實 pplx.app 網站）
- **版型骨架**：
  - **Hero**：「Now open · Free for students」Badge + 大標題 + 副標 + 功能特色（Smart match / One profile）+ 大學 logo 列信任帶
  - **The Product**：三功能介紹（Smart Resume Builder / AI Auto-Apply / Match Intelligence）
  - **What You Get**：三個編號結果（01 Summer income / 02 Internships / 03 Resume）
  - **Why We Exist**：品牌故事 + 創辦人寄語
  - **How It Works**：三步驟（1-2-3）
  - **Join the Waitlist**：Email 表單 CTA
  - **FAQ**：8 個常見問題
- **CTA 位置**：Hero 下方緊接功能特色、每個「What You Get」結尾（三個「Get matched →」）、頁面 2/3 處的 Waitlist 表單
- **視覺特徵**：現代極簡、編號式段落結構（01/02/03）、機構 logo 信任帶、箭頭 → 作為視覺引導

#### 案例 B：Footnote FC（女足推廣頁）
- **來源**：[Instagram — footnote-fc.pplx.app 分享](https://www.instagram.com/p/DXrnSjymMSS/)
- **版型骨架**：可點擊來源的資訊型落地頁（需完整訪問確認）
- **視覺特徵**：女足相關主題，推廣性質

#### 案例 C：社群分享的通用落地頁模板
- **來源**：[YouTube — How to Build a Website with Perplexity Computer](https://www.youtube.com/watch?v=Y9Pg3UC8e6w)（電工網站可作落地頁使用）
- **版型骨架**：Hero + CTA「Free Quote」+ 電話號碼（立即轉換導向）
- **視覺特徵**：「Conversion-focused」設計語言，指定 CTA 按鈕顯著色

#### 案例 D：Branded Callout Box / Table Generator（品牌工具落地頁）
- **來源**：[Product with Attitude](https://karozieminski.substack.com/p/perplexity-computer-review-examples-guide)
- **版型骨架**：單頁工具型落地頁，即時預覽 + 輸出按鈕
- **視覺特徵**：嚴格品牌色彩 + 字型一致性，適合作為品牌系統落地頁

---

### 5. 電商/工具型

#### 案例 A：AI Startup Tracker 儀表板（工具型）
- **來源**：[DataCamp — Perplexity Labs Guide](https://www.datacamp.com/tutorial/perplexity-labs)
- **版型骨架**：
  - 搜尋 + 多維過濾器（融資額度、國家、行業、創立年份、投資者）
  - 新創公司列表卡片（Logo + 名稱 + 創立年份 + 地點 + 融資）
  - 趨勢圖表：融資趨勢折線圖、融資輪次分布圓餅圖
  - 互動地圖：全球新創地點熱力圖
  - 書籤/監察清單功能（有功能性缺陷）
  - 暗黑模式 + CSV 匯出
- **視覺特徵**：clean 商務儀表板風格，資訊密集但佈局清晰

#### 案例 B：Expense Tracker App（支出追蹤工具）
- **來源**：[YouTube — Create Dashboards, Website, Apps with Perplexity AI](https://www.youtube.com/watch?v=4kcZqib6Whc)
- **版型骨架**：支出輸入表單 + 分類圖表 + 月度趨勢
- **視覺特徵**：互動式財務應用 UI，有分類視覺化

#### 案例 C：全球衝突視覺化儀表板（公民科技工具型）
- **來源**：[DataCamp — Perplexity Labs Guide](https://www.datacamp.com/tutorial/perplexity-labs)
- **版型骨架**：
  - 世界地圖（可點擊各地區）
  - 衝突卡片（名稱、區域、關鍵行為者、時間軸、狀態）
  - 過濾器：地區、衝突類型、緊張程度
  - 時間滑桿
  - 地圖/列表視圖切換
- **視覺特徵**：黑紅色主題（緊迫感設計）、依緊張程度分級配色

#### 案例 D：YouTube 標題 + 縮圖生成器（創作者工具）
- **來源**：[YouTube — I Built 10 Apps](https://www.youtube.com/watch?v=3OHB0L297Ig)（連結：`perplexity.ai/computer/a/titleforge-NMmh1Qe8QBWcR0rYgfj3tg`）
- **版型骨架**：文字輸入（影片腳本/逐字稿）→ AI 生成建議標題列表 + 縮圖概念
- **視覺特徵**：工具型 UI，輸入/輸出雙欄版面

> **目前公開電商案例少**：真正的電商（商品頁面、購物車、結帳流程）在 Perplexity Built 上幾乎無公開案例，因其缺乏後端資料庫與支付整合能力。最接近的是「工具型」應用（生成器、比較器、追蹤器）。

---

## Perplexity Built 的「擅長 vs 不擅長」

### 最容易生成的版型

| 版型類型 | 難度 | 說明 |
|---------|------|------|
| 互動資料儀表板 | ⭐ 最容易 | 內建 AI 資料研究 + Chart.js，一次 prompt 即可 |
| 單頁落地頁 | ⭐ 最容易 | 結構清晰，AI 生成 CTA 邏輯強 |
| 活動/事件官網 | ⭐⭐ 容易 | 固定 section 結構（日程/講者/地點）|
| 本地商業官網 | ⭐⭐ 容易 | 標準化結構，AI 自行研究同類競爭者 |
| 個人知識庫/作品集（文字型） | ⭐⭐ 容易 | 無需自定義圖片 |
| 互動工具 App | ⭐⭐ 容易～中 | 單一功能工具（計算器/生成器）成功率高 |
| 多頁完整官網 | ⭐⭐⭐ 需 Computer | 需要 Max 方案，10–20 分鐘 |
| 設計師視覺作品集 | ⭐⭐⭐⭐ 困難 | 需要大量自定義圖片和強設計語言 |
| 電商（購物車/支付） | ✗ 無法做 | 缺乏後端支援 |

### 哪些設計需求它做不到、要手改

1. **自定義圖片/品牌視覺**：AI 不能生成真實產品圖、人物照片並直接嵌入 HTML。需手動替換 `<img src="">` 的 placeholder 為真實 CDN 連結。

2. **第二次迭代穩定性差**：每次修改 prompt 可能重排整個版面、改變色彩系統。最佳實踐是「第一次就把 prompt 寫清楚」，避免反覆迭代。官方描述：[Perplexity Labs 使用者反映](https://www.youtube.com/watch?v=BoYVtxu0k_g)

3. **動效/動畫控制有限**：基本 CSS transition 可以，但複雜 scroll-triggered animation（GSAP 等）需手動加入。

4. **即時資料同步**：所有 Lab 建立的儀表板使用靜態或一次性抓取的資料，不支援後台 API 自動更新。

5. **SEO 結構化資料**：雖然 Perplexity Computer 聲稱可輸出 SEO 優化的 HTML，但 JSON-LD schema、sitemap.xml、robots.txt 等需手動確認。

6. **響應式細節**：整體響應式可生成，但特定斷點（如平板版面）可能需要手動調整。

### 對 Aethermetaverse 團隊成員來說，最高效的使用方式

基於以上研究，建議分三階段策略：

**第一階段：用 Perplexity Labs 快速出骨架（Pro $20/月）**
- 用詳細的一次性 prompt 生成 Aethermetaverse 的核心落地頁骨架（Hero + About + Features + CTA + FAQ）
- 指定：色彩系統（十六進位色碼）、字型（通過 Google Fonts CDN）、section 結構
- 一次 prompt 完成，不要反覆迭代（避免版面崩潰）

**第二階段：手工強化品牌視覺（必做）**
- 替換所有圖片 placeholder 為真實的品牌/宇宙元視覺素材
- 加入品牌特有的動效（CSS keyframes 或 GSAP）
- 確認 Aethermetaverse 的暗色系 + 光粒子效果是否正確渲染

**第三階段：儀表板型內頁用 Labs 生成（選做）**
- 如需展示數據（NFT 持有者分佈、代幣經濟學圖表、Roadmap 視覺化），Labs 是最快路徑
- 將資料以 JSON/CSV 提供給 Labs，指定生成互動視覺化

**最高效 prompt 格式範例**：
```
Build a dark-themed, sci-fi/metaverse landing page for Aethermetaverse.
Brand color: #0D0D1A background, #A78BFA primary accent, #38BDF8 secondary.
Font: Orbitron for headings (via Google Fonts CDN), Inter for body.
Sections:
1. Hero: fullscreen with particle background effect (CSS canvas), H1 "Enter the Aether", subtitle, two CTA buttons (primary: "Enter Now", secondary: "Learn More")
2. Features: 3-column cards with glassmorphism effect
3. Tokenomics: horizontal bar chart (Chart.js)
4. Roadmap: vertical timeline
5. FAQ: accordion
6. Footer: social links
Make it fully responsive. Output as single HTML file with all CSS/JS inline.
```

---

## 引用所有來源 URL

- [Perplexity Labs 官方發布公告](https://www.perplexity.ai/hub/blog/introducing-perplexity-labs)
- [Perplexity Computer 官方發布公告](https://www.perplexity.ai/hub/blog/introducing-perplexity-computer)
- [Perplexity Pages 官方介紹](https://www.perplexity.ai/hub/blog/perplexity-pages)
- [Perplexity Labs Gallery（非官方 Framer 展示站）](https://pplx-labs.framer.website)
- [DataCamp — Perplexity Labs 深度指南（5 個實測範例）](https://www.datacamp.com/tutorial/perplexity-labs)
- [Codecademy — How to Use Perplexity AI（3 個實作項目）](https://www.codecademy.com/article/how-to-use-perplexity-ai)
- [Product with Attitude — Perplexity Computer 一夜測試報告](https://karozieminski.substack.com/p/perplexity-computer-review-examples-guide)
- [Builder.io — Perplexity Computer Review（優缺點分析）](https://www.builder.io/blog/perplexity-computer)
- [YouTube — How to Build a Website With Perplexity Computer（電工官網 17 頁示範）](https://www.youtube.com/watch?v=Y9Pg3UC8e6w)
- [YouTube — I Built 10 Apps in 1 Hour with Perplexity Computer（BeardFM 個人站等）](https://www.youtube.com/watch?v=3OHB0L297Ig)
- [YouTube — Create Cool Websites in Perplexity Labs（Figma 轉 HTML 方法）](https://www.youtube.com/watch?v=BoYVtxu0k_g)
- [YouTube — Create Dashboards, Website, Apps with Perplexity Labs](https://www.youtube.com/watch?v=4kcZqib6Whc)
- [First AI Movers — Perplexity Labs 2025 ROI 指南](https://www.firstaimovers.com/p/perplexity-labs-guide-2025)
- [Reddit — Perplexity Labs Use Cases 社群討論](https://www.reddit.com/r/perplexity_ai/comments/1kythej/perplexity_labs_use_cases/)
- [真實案例 pplx.app — lrig-spring-expo.pplx.app（活動官網）](https://lrig-spring-expo.pplx.app)
- [真實案例 pplx.app — sethdavidclark.pplx.app（個人作品集）](https://sethdavidclark.pplx.app)
- [真實案例 pplx.app — standout.pplx.app（落地頁）](https://standout.pplx.app)
- [Perplexity Computer 導覽（The AI Corner）](https://www.the-ai-corner.com/p/perplexity-computer-complete-guide)
- [Perplexity Labs 使用案例 Reddit 討論](https://www.reddit.com/r/perplexity_ai/comments/1lsr5jn/what_are_some_of_the_daily_use_project_done_using/)
