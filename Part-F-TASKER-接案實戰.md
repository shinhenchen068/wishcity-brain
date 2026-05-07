# Part F · TASKER 接地版型庫
## Aethermetaverse 網站大腦研究專案 — Jayde 統整

> **任務定位**：本文件為團隊成員在 [tasker.com.tw/cases/top](https://tasker.com.tw/cases/top) 接案的實戰手冊。所有版型建議均連結至 Part A2 骨架模式庫與 Part C-2 Design Token 四套方案，可直接複製提案文字使用。

---

## 目錄

1. [TASKER 案件類型 × 版型建議對應表](#一tasker-案件類型--版型建議對應表)
2. [TASKER 接案 SOP 七步驟](#二tasker-接案-sop-七步驟)
3. [三個常見案件「秒出方案」範例](#三三個常見案件秒出方案範例)
4. [Aethermetaverse 自家專案版型建議](#四aethermetaverse-自家專案版型建議)

---

## 一、TASKER 案件類型 × 版型建議對應表

### 總覽快查

| 案件類型 | 預算區間 | 技術棧 | Design Token | 製作時程 |
|---------|---------|--------|-------------|---------|
| 客製化開發網站（名牌代購） | 8–15 萬 | Next.js + Supabase | C（極簡科技）| 4–8 週 |
| 美容美體形象站 | 2.5–5 萬 | Astro / HTML+CSS | B（Ghibli 溫暖）| 1–2 週 |
| 室內裝修/設計工作室 | 3–6 萬 | Astro / Next.js | C（極簡科技）| 1.5–3 週 |
| 餐飲業官網 | 1.5–3.5 萬 | HTML+CSS / Wix | B（Ghibli 溫暖）| 1–2 週 |
| 攝影工作室作品集 | 2–4 萬 | Astro / Next.js | C 或 D（儀式感）| 1–2 週 |
| 中小企業簡介站（製造業） | 1.5–3 萬 | HTML+CSS / WordPress | C（極簡科技）| 5–10 天 |

---

### 1-1 客製化開發網站（如名牌代購）

#### 案件特徵

| 項目 | 內容 |
|------|------|
| **預算範圍** | 8–15 萬（有時可談到 20 萬+） |
| **典型需求** | 商品上架管理、購物車、金流（綠界/藍新）、多語言（繁中/英/日）、會員登入、AI 品牌辨識、後台 CMS |
| **客戶痛點** | 之前用蝦皮/Line 接單很混亂，想要正式網站 + 自動化訂單管理，但不知道技術要怎麼選 |
| **接案重點** | 這類案子技術複雜，開發者要確認客戶預算是否支撐全端開發；若預算不足先砍 AI 辨識，保留金流核心 |

#### 建議版型骨架

參考 [Part A2 §5.1 原型B「說服型 Hero」](../part-a-commercial/findings.md#原型-b說服型-hero（stripe--ag1-式）) + [AG1 DTC 電商模式](../part-a-commercial/findings.md#三電商-dtc-分析)：

```
Sticky Nav（Logo + 商品分類 + 語言切換 + 購物車圖示 + 登入）
↓
Hero — 情境圖（精品包款）+ 「正品保證 × AI 辨識」主標 + 立即選購 CTA
↓
信任帶（正品保證徽章 × 3：AI 鑑定 / 代購資歷 N 年 / 5星評價）
↓
商品分類展示（Grid 卡片，含品牌 Logo 牆：LV / Gucci / Chanel 等）
↓
AI 辨識功能說明（3步驟圖解：拍照→AI比對→出報告）
↓
客戶見證（引言卡片 × 3，帶購買品牌 + 評分）
↓
常見問題 FAQ（Accordion，至少 8 條）
↓
Footer（4 欄：品牌 / 商品分類 / 政策 / 聯絡）
```

**Section 模式對應**：
- Hero → [Part A2 §5.1 原型B](../part-a-commercial/findings.md#原型-b說服型-hero)
- 信任帶 → [Part A2 §5.2 統計數字橫列](../part-a-commercial/findings.md#52-social-proof--信任帶)
- 商品 Grid → [Part A2 §5.3 3欄 Feature Grid](../part-a-commercial/findings.md#53-feature-section-五種模式)
- FAQ → 標準 Accordion

#### 建議 Design Token 方案

**方案 C（極簡科技感）** — 參考 [Part C-2 §方案C](../part-c-components/findings.md#方案c極簡科技感vercel--linear-路線)

- **理由**：精品代購需要「信任感 + 質感」，Vercel/Linear 的黑白精確美學讓頁面看起來專業高端，避免過度花俏降低信任度。
- **主色調整**：底色從純黑改為深灰（`#0F0F0F`），強調色改為金色（`#C9A96E`）替換原有藍色，呼應精品氛圍。
- **字型**：標題改用 Cormorant Garamond（襯線，精品感）+ 內文 Inter

#### 技術棧建議

```
前端：Next.js 14（App Router）+ TypeScript
樣式：Tailwind CSS + shadcn/ui
後端：Supabase（PostgreSQL + Auth + Storage）
金流：綠界 ECPay SDK 或 藍新 NewebPay
AI 辨識：選用，可接 Google Vision API 或 Replicate
多語言：next-intl 或 next-i18next
圖片 CDN：Cloudflare Images 或 Supabase Storage
部署：Vercel（前端）+ Supabase Cloud（後端）
```

#### 接單報價建議

| 模組 | 報價 |
|------|------|
| 設計（UI/UX Wireframe + 高保真稿） | 1.5 萬 |
| 前端開發（Next.js + 響應式） | 2.5 萬 |
| 後端 API + 資料庫（Supabase） | 2 萬 |
| 金流串接（綠界） | 1 萬 |
| 後台 CMS（商品管理） | 1.5 萬 |
| 多語言（繁中/英） | 0.8 萬 |
| AI 辨識功能（選配） | 2 萬 |
| **基礎版合計（無AI）** | **9.3 萬** |
| **完整版合計（含AI）** | **11.3 萬** |

> 報價建議分三期付款：簽約 30% → 設計確認 30% → 上線驗收 40%

#### 製作時程估算

```
Week 1：需求釐清 + UI Wireframe
Week 2：設計高保真稿（2次修改）
Week 3-4：前端開發
Week 5：後端 API + Supabase 建置
Week 6：金流串接 + 測試
Week 7：後台 CMS 開發
Week 8：整合測試 + 驗收調整
```

---

### 1-2 美容美體形象站

#### 案件特徵

| 項目 | 內容 |
|------|------|
| **預算範圍** | 2.5–5 萬（含 Logo 設計可到 6 萬） |
| **典型需求** | 形象官網 + IG 預約連結 + Google Map 嵌入 + 服務項目展示 + 優惠訊息 + LINE 官方帳號按鈕 |
| **客戶痛點** | 目前只有 IG，潛在客戶找不到詳細資訊；競爭者都有官網，感覺自己落後；想讓 Google 搜尋到自己 |
| **接案重點** | 這類客戶非常重視「好看」，要有真實的服務/環境照片；CTA 一定要有 LINE 或 IG 預約按鈕 |

#### 建議版型骨架

參考 [Part A2 §3.2 Glossier DTC 模式](../part-a-commercial/findings.md#32-glossier) + [§5.1 原型B](../part-a-commercial/findings.md#原型-b說服型-hero)：

```
Sticky Nav（Logo + 服務項目 / 價格 / 關於 / 聯絡 + 立即預約 CTA）
↓
Hero — 全寬環境/人物美感照 + 店名 + 一句 Tagline + 「LINE 預約」按鈕
↓
服務項目 Section（3欄卡片：臉部護理 / 身體護理 / 特殊療程，各有圖 + 說明 + 價格）
↓
About Section（左圖右文：創辦人故事 / 理念，1-2 段）
↓
Google Map + 交通資訊（嵌入地圖 + 地址 + 營業時間）
↓
客戶評價（Google 評論截圖 × 3–5 則）
↓
Instagram Feed 嵌入（顯示最新 6–9 張貼文）
↓
Footer（聯絡資訊 + LINE + IG + 版權）
```

#### 建議 Design Token 方案

**方案 B（Studio Ghibli 動畫感）** — 參考 [Part C-2 §方案B](../part-c-components/findings.md#方案b：studio-ghibli-動畫感)

- **理由**：美容美體客戶（通常為女性業主、女性受眾）偏好溫暖、放鬆、有質感的視覺；Ghibli 的米白暖系比冷科技感更能傳達「舒緩」的品牌情感。
- **主色調整**：根據店家品牌色調整 `ghibli-sage`，若是粉系美甲/美睫可換成 `#E8B4C0`（玫瑰粉）為主色。
- **字型**：標題用 Playfair Display（優雅、女性感）+ 中文 Noto Serif TC

#### 技術棧建議

| 情境 | 建議 | 說明 |
|------|------|------|
| 業主不懂技術、要自己改文字 | **Wix 或 Squarespace** | 可教業主自行更新，月費平台省去維護麻煩 |
| 快速交付（不需業主自改） | **HTML+CSS + Netlify** | 用 Perplexity Labs 出骨架，一天可交付 |
| 需要部落格/促銷功能擴展 | **Astro** | 輕量、SEO 良好、未來可加 CMS |

#### 接單報價建議

| 項目 | 報價 |
|------|------|
| 形象網站設計 + 開發（5頁內） | 2–3 萬 |
| Logo 設計（含 3 款提案） | 5,000–8,000 |
| IG 版面設計（9宮格規劃 + 3 款模板） | 3,000–5,000 |
| Google Map 優化（GMB 設定 + 關鍵字） | 1,500–2,500 |
| 月維護費（更新文字/促銷） | 1,500–3,000/月 |

#### 製作時程估算

```
Day 1–2：需求訪談 + 素材收集（請業主提供照片）
Day 3–4：Wireframe + 版型確認
Day 5–7：設計高保真稿
Day 8–10：開發 + 測試
Day 11：驗收 + 上線
```

---

### 1-3 室內裝修/設計工作室

#### 案件特徵

| 項目 | 內容 |
|------|------|
| **預算範圍** | 3–6 萬 |
| **典型需求** | 作品集展示（施工前後對比）、服務流程介紹、免費估價 CTA、Line/電話聯絡按鈕、公司簡介 |
| **客戶痛點** | 業主在 Google 搜尋時被競爭者超過；靠口碑接案不穩定；想讓客戶看到過去案例建立信心 |
| **接案重點** | 照片品質是一切，業主必須提供高品質作品圖；強調「免費估價」降低聯絡門檻 |

#### 建議版型骨架

參考 [Part A2 §2.1 創意工作室類型](../part-a-commercial/findings.md#代表案例一創意工作室類如-drool-design-studioalien-design)：

```
Sticky Nav（Logo + 服務 / 案例 / 關於 / 聯絡 + 免費估價按鈕）
↓
Hero — 精選裝修完工照（全寬）+ 公司名 + Tagline（「打造你夢想中的空間」）+ CTA
↓
信任帶（成立年份 / 完成案例數 / 客戶滿意度）
↓
服務範圍（3欄：住宅設計 / 商業空間 / 老屋翻新）
↓
精選案例 Masonry Grid（6–9 個案例，含施工前後對比 + 點擊展開）
↓
工作流程（5步驟橫列：免費諮詢→設計提案→確認報價→施工→驗收）
↓
客戶評價（引言卡片 × 3）
↓
免費估價 CTA Section（大字 + 表單或 LINE 按鈕）
↓
Footer（聯絡 + 地址 + 社群）
```

#### 建議 Design Token 方案

**方案 C（極簡科技感）** — 參考 [Part C-2 §方案C](../part-c-components/findings.md#方案c極簡科技感vercel--linear-路線)

- **理由**：室內設計工作室需要傳達「專業感」與「品味」，過於溫暖或花俏的版型反而扣分；極簡黑白讓作品圖片本身成為主角。
- **色調**：底色米白（`#FAFAFA`）而非純黑，讓裝修照片在白底上更加清晰。強調色改用暖灰（`#8C8C8C`）。
- **字型**：標題用 Cormorant Garamond 或 Playfair Display，傳達設計感；中文 Noto Serif TC。

#### 技術棧建議

```
首選：Astro（靜態生成，SEO 優良，圖片優化好）
備選：Next.js（若業主想要後台自行更新案例）
樣式：Tailwind CSS
圖片處理：Cloudinary 或 Astro Image
部署：Netlify / Cloudflare Pages（免費）
```

#### 接單報價建議

| 項目 | 報價 |
|------|------|
| 形象網站（作品集型，6–8頁） | 3–4.5 萬 |
| 含簡易後台（業主自行新增案例） | +1.5 萬 |
| DM/傳單設計（A4 雙面） | 2,000–4,000 |
| SEO 基礎優化（Title/Description/Schema） | 3,000–5,000 |

#### 製作時程估算

```
Week 1：需求確認 + 素材整理（業主提供最少 10 組案例照）
Week 2：設計稿 + 版型確認
Week 3：開發 + 案例資料建置
Week 4：測試 + SEO + 上線
```

---

### 1-4 餐飲業官網

#### 案件特徵

| 項目 | 內容 |
|------|------|
| **預算範圍** | 1.5–3.5 萬 |
| **典型需求** | 菜單展示、訂位表單或 iframe 嵌入（EZTABLE/Inline）、地圖、營業時間、外送平台連結（UberEats/Foodpanda）|
| **客戶痛點** | 靠口碑、Google 評論；想要客戶在網路上找到正確資訊（避免電話錯誤、營業時間更新慢）|
| **接案重點** | 餐飲預算普遍偏低，要控制工時；菜單頁要確認業主願不願意定期更新（不願意就做靜態版）|

#### 建議版型骨架

參考 [Part A2 §5.1 原型B 說服型 Hero](../part-a-commercial/findings.md#原型-b說服型-hero) + [Loom 清單型 Feature](../part-a-commercial/findings.md#15-loom)：

```
固定 Nav（Logo + 菜單 / 訂位 / 關於 / 聯絡）
↓
Hero — 招牌料理照（全寬）+ 店名 + Tagline + 「立即訂位」或「查看菜單」CTA
↓
特色亮點（3圖示：招牌料理 / 特色食材 / 獎項或媒體報導）
↓
菜單預覽 Section（卡片 Grid 或 Tab 分類）
↓
訂位方式（嵌入 EZTABLE iframe 或 Google 表單）
↓
地址 + Google Map 嵌入 + 交通方式
↓
營業時間表（簡單表格）
↓
IG 嵌入（最近 6 張）
↓
Footer（外送連結 + 社群 + 版權）
```

#### 建議 Design Token 方案

**方案 B（Studio Ghibli 溫暖感）** — 參考 [Part C-2 §方案B](../part-c-components/findings.md#方案b：studio-ghibli-動畫感)

- **理由**：餐飲講求「食慾感」與「溫馨感」，暖色調（米白、橙黃）最能喚起食慾。
- **色調調整**：主色改為食慾橙（`#E8762C`）或深棕（`#4A2C17`），背景用奶油白 `#FFFEF7`。
- **字型**：標題用 Noto Serif TC（典雅）或 M PLUS Rounded 1c（親切感）。

#### 技術棧建議

| 需求 | 推薦 |
|------|------|
| 業主要自己更新菜單 | WordPress + Elementor（低技術門檻） |
| 快速製作 | HTML+CSS + Netlify（用 PPLX Labs 出骨架）|
| 想要更好的效能/SEO | Astro |

#### 接單報價建議

| 項目 | 報價 |
|------|------|
| 基礎形象官網（4頁：首頁/菜單/訂位/聯絡） | 1.5–2.5 萬 |
| 菜單設計（PDF 版） | 2,000–5,000 |
| Google 商家優化 | 1,500–2,500 |
| IG 貼文模板（6套） | 2,000–3,500 |

#### 製作時程估算

```
Day 1–3：需求確認 + 菜單資料收集 + 照片取得
Day 4–6：設計 + 開發
Day 7–8：測試 + 上線 + 教學
```

---

### 1-5 攝影工作室作品集

#### 案件特徵

| 項目 | 內容 |
|------|------|
| **預算範圍** | 2–4 萬 |
| **典型需求** | 作品展示（婚攝/商業/人像/風景分類）、方案價格、聯絡表單、IG 連結 |
| **客戶痛點** | 想讓作品在有架構的平台上展示，脫離 IG 的演算法限制；想讓準新人「在網站上比較後直接詢問」|
| **接案重點** | 網站速度非常重要（大量高清圖）；要懶載入 + 圖片壓縮；作品集版型不需要太多文字，要讓圖片說話 |

#### 建議版型骨架

參考 [Part A2 §2.1 Awwwards 作品集型](../part-a-commercial/findings.md#代表案例一創意工作室類如-drool-design-studioalien-design)：

```
極簡 Nav（Logo + 婚攝/商業/人像 + 方案 + 聯絡）
↓
Hero — 全螢幕精選作品輪播（或靜態最強作品圖）+ 攝影師名字
↓
作品集分類 Tab（點擊切換：婚禮/人像/商業/風景）
↓
Masonry 圖片 Grid（12–24 張，hover 顯示簡介，點擊全螢幕）
↓
關於攝影師（半屏：左大圖右文字，風格 + 理念 + 資歷）
↓
拍攝方案（3 欄 Pricing Cards：輕巧方案/標準方案/完整方案）
↓
客戶見證（2-3 則，帶婚禮現場照片背景）
↓
聯絡 CTA + 表單（姓名/活動類型/日期/預算/訊息）
↓
Footer（社群連結）
```

#### 建議 Design Token 方案

**方案 C（極簡科技感）** 或 **方案 D（光暗儀式感）**，依攝影風格選擇：

- **婚禮/人像攝影**：方案 C，白底讓照片最突出，字型用 Cormorant Garamond（典雅）
- **商業/時尚攝影**：方案 D（暗色），深黑背景讓高對比商業照片更震撼，參考 [Part C-2 §方案D](../part-c-components/findings.md#方案d光與暗的儀式感暗色主導--霓虹點綴)

#### 技術棧建議

```
首選：Astro + 圖片優化（astro-imagetools 或 @astrojs/image）
圖片 CDN：Cloudinary（自動壓縮 + WebP 轉換）
互動效果：Lightgallery.js（圖片全螢幕放大）
部署：Netlify / Cloudflare Pages
```

#### 接單報價建議

| 項目 | 報價 |
|------|------|
| 作品集網站（含分類 + Pricing + 聯絡） | 2–3.5 萬 |
| 圖片優化 + CDN 設定 | +3,000 |
| 部落格/拍攝紀錄頁（SEO 用） | +0.5–1 萬 |

---

### 1-6 中小企業簡介站（鐵工廠/製造業）

#### 案件特徵

| 項目 | 內容 |
|------|------|
| **預算範圍** | 1.5–3 萬 |
| **典型需求** | 公司簡介、產品/服務項目（含規格）、聯絡資訊、Google Map、詢價表單 |
| **客戶痛點** | B2B 客戶（工廠、建商、貿易商）在 Google 搜尋供應商，沒有官網很難被找到；老闆覺得「不是沒有網站，只是沒更新」|
| **接案重點** | 製造業客戶不在意視覺是否特別，在意的是「資訊清楚、聯絡方便、看起來正式」；SEO 優化（Google 搜尋 + Google 商家）比視覺設計更重要 |

#### 建議版型骨架

參考 [Part A2 §5.1 原型B 說服型 Hero](../part-a-commercial/findings.md#原型-b說服型-hero) + [PPLX Built 本地商業官網](../part-a-perplexity-built/findings.md#案例-amile-high-home-electric本地服務商官網)：

```
Sticky Nav（公司 Logo + 關於/產品/服務/聯絡）
↓
Hero — 工廠/產品照 + 公司名 + 核心服務描述 + 「立即詢價」CTA + 電話
↓
信任帶（成立年份 / 客戶數 / 通過認證如 ISO）
↓
主要產品/服務（3欄卡片，含圖片 + 規格重點）
↓
工廠設備/環境照片（Masonry 或輪播）
↓
關於公司（文字 + 年表）
↓
詢價/聯絡表單（姓名/公司/需求/Email/電話）
↓
Google Map + 聯絡資訊
↓
Footer（版權 + 政策）
```

#### 建議 Design Token 方案

**方案 C（極簡科技感）** — 參考 [Part C-2 §方案C](../part-c-components/findings.md#方案c極簡科技感vercel--linear-路線)

- **理由**：製造業 B2B 客戶（採購人員、工程師）偏好「看起來正式、資訊清楚」，不需要華麗特效，簡潔可信即可。
- **色調**：白底深字，強調色用品牌藍（`#1A4E8F`）或工業灰（`#5A5A5A`）。

#### 技術棧建議

| 選項 | 適用情況 |
|------|---------|
| HTML+CSS（純靜態）| 預算最低、快速交付、無需更新 |
| WordPress + Elementor | 業主想自己更新，有圖文更新需求 |
| Astro | 推薦的現代棧，SEO 最佳 |

#### 接單報價建議

| 項目 | 報價 |
|------|------|
| 基礎形象官網（5頁以內） | 1.5–2.5 萬 |
| 中英雙語版 | +0.8 萬 |
| Google 商家優化 | 1,500–2,500 |
| 年維護費 | 3,000–6,000/年 |

#### 製作時程估算

```
Day 1–2：需求確認 + 資料收集（請業主提供公司簡介、產品規格、照片）
Day 3–4：設計 + 開發（可用 PPLX Labs 出骨架）
Day 5：調整 + 測試
Day 6：上線 + Google 商家設定
```

---

## 二、TASKER 接案 SOP 七步驟

> 這是團隊看到 TASKER 案件後的標準作業流程，從看到需求到交付維護，每一步都有可執行的動作清單。

---

### 步驟 1：看到需求 → 30 秒判斷要不要接

**判斷檢查表**（打勾 4 個以上才接）：

| 檢查項目 | 是 | 否 |
|---------|----|----|
| ✅ 預算達到最低門檻（形象站 ≥ 1.5萬，開發站 ≥ 8萬） | | |
| ✅ 需求描述清楚（知道要做什麼，不是「幫我做個網站」） | | |
| ✅ 客戶有提供聯絡方式或願意視訊說明 | | |
| ✅ 案件類型是你熟悉的（美容/裝修/代購/攝影）| | |
| ✅ 時程合理（超過 1 週，除非單純 DM/海報） | | |
| ✅ 不需要你提供攝影/影片拍攝（你不是攝影師）| | |
| ⚠️ 業主有實體店面或公司（避免接個人陌生需求）| | |

**立即跳過的案件**：
- 「預算面議」且描述模糊
- 要求 2 天內交付完整網站
- 「做好再說要不要付款」
- 同時要求 Logo + 網站 + 所有 IG 貼文，預算卻 < 1 萬

---

### 步驟 2：提案撰寫 → 打動業主的框架

**提案結構（PACS 框架）**：

```
P — Problem（指出業主的痛點）
A — Approach（你的解決方式）
C — Credentials（你的相關經驗/作品）
S — Specifics（具體交付內容 + 時程 + 費用）
```

**提案範本（通用）**：

```
您好，我看到您需要 [案件類型]，

目前許多 [行業] 業者面臨的問題是：[具體痛點，如「IG 流量不穩定，
新客戶找不到完整服務資訊」]。

我的解決方式是：為您打造一個 [具體交付物]，讓您的潛在客戶能：
1. 透過 Google 搜尋找到您
2. 快速了解服務項目與價格
3. 直接透過 LINE/表單聯絡預約

我過去曾協助類似的 [行業] 業者完成 [類似作品或成果]。

我的報價方案：
基礎版：[費用] — 包含 [交付內容清單]
完整版：[費用] — 另含 [額外功能]

預計交期：簽約後 [X] 個工作天

可以安排一個 20 分鐘的視訊說明嗎？
```

---

### 步驟 3：需求釐清會議 → 必問清單（8 個問題）

在提案被業主回覆後，安排 20–30 分鐘視訊或電話：

| # | 問題 | 目的 |
|---|------|------|
| 1 | 「您目前有沒有舊網站或競爭對手的網站，可以給我參考？」| 了解業主審美偏好，避免設計方向跑掉 |
| 2 | 「您希望訪客看到網站後，第一個動作是什麼？」| 確認核心 CTA（預約/詢價/購買）|
| 3 | 「您手邊有沒有高畫質的品牌照片/產品照片/環境照？」| 沒有照片就要額外報攝影費或用 Stock Photo |
| 4 | 「這個網站主要給什麼樣的人看？」| 確認目標受眾（本地/全台/國際？年齡？）|
| 5 | 「上線之後，誰來維護和更新內容？」| 決定是否需要後台 CMS + 是否要月維護費 |
| 6 | 「您有沒有域名（網址）和主機空間？」| 確認是否有額外費用，避免事後扯皮 |
| 7 | 「目前有 Line 官方帳號、IG、Facebook 嗎？需要串接嗎？」| 確認整合範圍 |
| 8 | 「您對設計風格的偏好是？（可以給我 2-3 個喜歡的網站例子）」| 避免主觀色彩問題的扯皮 |

**進階加問（大案必問）**：
- 「這個網站有沒有需要繁中以外的語言版本？」
- 「有沒有金流需求（線上付款）？」
- 「是否需要 SEO 優化或 Google 廣告整合？」
- 「是否有 GDPR/個資保護的合規需求？」

---

### 步驟 4：報價拆解 → 怎麼拆才不被砍

**核心原則：讓業主自己選擇砍什麼，而不是你主動降價**

**報價結構建議（模組化）**：

```
必選模組（核心交付）：
├── 設計（Wireframe + 高保真）：X 元
├── 前端開發（N 頁 / 響應式）：X 元
└── 基本 SEO（Title/Description）：X 元

選配模組（業主自選）：
├── Logo 設計：X 元
├── 後台 CMS（自行更新）：X 元
├── 金流串接：X 元
├── 多語言版本：X 元
└── 月維護費（選購）：X 元/月

合計：基礎版 X 元 / 完整版 X 元
```

**抵禦砍價的話術**：
- 「這個模組如果移除，您上線後要更新文字就需要每次聯絡我，會比較不方便。」
- 「金流串接的費用包含我的測試時間和對接文件閱讀，這塊的工時其實很固定。」
- 「如果預算有限，我建議優先確保核心功能上線，其他功能可以第二期再加。」

**付款條件建議**：
- 3萬以下案件：**簽約 50%，驗收 50%**
- 3萬以上：**簽約 30%，設計確認 30%，上線驗收 40%**
- 超過 10 萬：**四期付款（30/20/30/20）**

---

### 步驟 5：製作流程 → 用 Perplexity Labs 起骨架，再手改

**完整製作工作流**：

```
Phase 1：起骨架（PPLX Labs/Computer）
├── 撰寫詳細 prompt（包含：色彩 hex / 字型 / Section 順序 / 中文內容）
├── 生成 HTML+CSS+JS 骨架（一次出，不要反覆迭代）
└── 下載 ZIP，檢查結構

Phase 2：品牌化（手工強化）
├── 替換所有 placeholder 圖片為業主提供的真實素材
├── 調整品牌色（修改 Tailwind Config 或 CSS 變數）
├── 確認中文字型渲染（Google Fonts CDN 正確載入）
└── 加入品牌 Logo

Phase 3：功能串接
├── LINE 按鈕（href="line://ti/p/..."）
├── Google Map iframe 嵌入
├── IG 嵌入（elfsight 或原生 embed）
└── 聯絡表單（Netlify Forms 免費方案 or Formspree）

Phase 4：優化 + 上線
├── 圖片壓縮（tinypng.com 或 Squoosh）
├── 基礎 SEO（Title/Description/OG Tags/robots.txt）
├── 手機版測試（Chrome DevTools + 真機）
└── 部署（Netlify / Vercel / Cloudflare Pages）
```

**PPLX Labs Prompt 模板（形象站版）**：

```
Build a professional business website for [業主名稱], a [行業] located in [城市].

Design: Clean, modern style. 
Background: [色碼], Primary color: [色碼], Accent: [色碼].
Font: [英文字型 via Google Fonts CDN] for headings, [中文字型] for body.

Sections (top to bottom):
1. Sticky Nav: Logo left, links [服務/關於/聯絡], CTA button "[立即預約]"
2. Hero: Full-width background with overlay, H1 "[主標題]", subtitle "[副標]", CTA button
3. Services: 3-column cards with icons, titles: [服務1/服務2/服務3]
4. About: Left text, right image placeholder
5. Google Map: Embedded iframe placeholder
6. Testimonials: 3 quote cards with stars
7. Contact: Form (Name, Phone, Service type, Message) + LINE button
8. Footer: Copyright + social links

Make fully responsive. Use Tailwind CSS CDN. All text in Traditional Chinese. 
Output as single HTML file.
```

---

### 步驟 6：驗收 → 業主常見刁難點與應對

**常見刁難點與標準應對**：

| 刁難點 | 應對話術 |
|--------|---------|
| 「這個顏色我不喜歡，改一下」 | 「好的，這在我們的合約修改次數內（N 次）。請您指定您喜歡的色碼或參考網站，我來調整。」 |
| 「這個字體看起來不對，換個感覺好一點的」| 「您可以給我 1-2 個您喜歡的字體範例嗎？字型調整會影響整體排版，確認後我一次更新到位。」|
| 「版面感覺和我想的不一樣」 | 先問：「您當初提供的參考網站是 [X]，您覺得哪裡有落差？」→ 圖釘到具體差異，避免無限修改 |
| 「你說的都做好了嗎，我不確定」 | 拿出合約的功能清單，逐項確認：「我們合約裡的功能包含 1.2.3.4，我一一截圖給您確認。」|
| 「我朋友說還要加 XXX 功能」 | 「這個功能很好，不在原本合約範圍內，我可以報追加費用：約 [X] 元，[X] 天完成。」|

**驗收 Checklist（交付前自己先過一遍）**：

- [ ] 所有頁面在手機/平板/桌面正常顯示
- [ ] 所有連結可以點（無 404）
- [ ] 聯絡表單實際發送測試（收到 Email 確認）
- [ ] LINE 按鈕可以打開
- [ ] Google Map 正確顯示業主地址
- [ ] 圖片全部顯示（無破圖）
- [ ] 載入速度 < 3 秒（用 PageSpeed Insights 測試）
- [ ] OG 圖片設定（分享到 LINE/FB 時顯示正確）
- [ ] 繁體中文無錯別字（特別是業主提供的文字）
- [ ] Google Analytics 或 Clarity 已安裝（若有約定）

---

### 步驟 7：後續維護 → 月費模式設計

**月維護費方案建議**：

| 方案 | 月費 | 包含內容 |
|------|------|---------|
| **基礎方案** | 1,200–1,800/月 | 文字/圖片更新 × 2次、主機費代繳、安全性備份 |
| **標準方案** | 2,500–3,500/月 | 上述 + IG 貼文設計 × 4 張、Google 商家更新 |
| **成長方案** | 5,000–8,000/月 | 上述 + SEO 月報、Google Ads 管理（預算另計）|

**讓業主願意簽月費的話術**：

> 「網站上線後其實最重要的是持續更新——Google 喜歡活躍的網站，新活動、新方案要讓客戶看到。如果每次都要單獨委託，費時費事。月維護方案讓您隨時有人處理，我們也更了解您的品牌，長期合作效果更好。」

**月費客戶管理方式**：
- 每月 1 日發 Invoice（信任感）
- 建立共享 Google 試算表讓業主填寫更新需求
- 每季做一次 Google Analytics 報告（增加黏著度）

---

## 三、三個常見案件「秒出方案」範例

---

### 情境 A：美容美體業者 IG 預約 + Google Map + 形象網站，預算 3 萬

---

#### A-1 完整提案文字（可直接貼回 TASKER）

```
您好！我是 Aethermetaverse 團隊的開發者，專注於美容美體、個人品牌類型的官網設計。

看到您的需求，我完全了解現在只靠 IG 的困境——新客戶找不到詳細資訊，
預約訊息容易漏掉，Google 搜尋也很難被找到。

我提供的方案包含：
✅ 形象官網（電腦/手機版，含 5 個頁面）
✅ LINE 預約按鈕（點擊直接開啟 LINE）
✅ Google Map 嵌入（讓新客戶輕鬆找到您）
✅ IG 動態嵌入（自動顯示最新 IG 貼文）
✅ 服務項目 + 價格展示
✅ 基礎 SEO（Google 可以搜尋到您的店名）

費用說明：
基礎版（不含 Logo）：28,000 元
完整版（含 Logo 設計）：34,000 元

預計交期：簽約後 10 個工作天

我可以安排一個 20 分鐘的視訊說明，確認您的品牌風格偏好，
這樣設計出來的網站才能真正符合您的氣質。

請問您方便什麼時候聊聊？
```

---

#### A-2 建議版型（具體色票 + Section 順序）

**Design Token**：方案 B（Ghibli 溫暖系）調整版

| 色彩角色 | Hex | 用途 |
|---------|-----|------|
| 背景 | `#FDFAF4` | 頁面底色（暖米白）|
| 主色 | `#C87B8A` | 按鈕、強調文字（玫瑰粉）|
| 輔色 | `#E3D0C0` | Section 背景、卡片底色 |
| 文字 | `#2D2417` | 主要文字 |
| 文字次要 | `#7A6347` | 說明文字 |

**Section 順序**：
```
1. Nav：Logo（左）+ 服務/關於/聯絡（中）+ LINE 預約（右，玫瑰粉底白字）
2. Hero：全寬店內環境照（暖調） + 店名 H1（Playfair Display） + Tagline + LINE 預約按鈕
3. 服務項目：3欄卡片，含服務名 + 時間 + 價格
4. About：左半圖（老闆娘照）+ 右半文（品牌故事 2 段）
5. Google Map：全寬嵌入 + 地址 + 營業時間表格
6. 客戶評價：3 則 Google 評論卡片（5星）
7. IG 嵌入：標題「追蹤我們的日常」+ 6 宮格
8. Footer：LINE + IG + 版權
```

**字型**：
- 標題：Playfair Display（英文） + Noto Serif TC（中文）
- 內文：Inter + Noto Sans TC

---

#### A-3 報價拆解

| 模組 | 費用 |
|------|------|
| 設計（Wireframe + 高保真，2 次修改） | 8,000 |
| 前端開發（5頁 + 響應式） | 10,000 |
| IG 嵌入 + LINE 按鈕設定 | 2,000 |
| Google Map + SEO 基礎 | 3,000 |
| 部署 + 域名協助設定 | 2,000 |
| 備用修改（驗收後調整） | 3,000 |
| **合計** | **28,000** |

---

#### A-4 預計交期

```
Day 1：視訊確認需求 + 業主提供照片/文字素材
Day 2-3：PPLX Labs 出骨架 + 品牌化調整
Day 4-5：設計高保真稿，等業主確認
Day 6-7：開發 + 功能串接（LINE/Map/IG）
Day 8-9：手機版測試 + SEO
Day 10：驗收 + 交付教學（如何傳訊息給我更新）
```

---

### 情境 B：名牌代購網站完整開發，預算 10 萬（對應高單價案件）

---

#### B-1 技術棧確認單

在報名前先確認業主指定的技術，並讓業主知道你的選擇：

| 技術 | 確認 | 說明 |
|------|------|------|
| **前端框架** | Next.js 14（App Router）| 最佳 SEO + 圖片優化 |
| **後端/資料庫** | Supabase（PostgreSQL）| 商品管理、訂單、會員 |
| **金流** | 綠界 ECPay（首選）| 台灣主流，文件完整 |
| **圖片 CDN** | Cloudflare Images | 商品圖高清壓縮 |
| **部署** | Vercel（前端）+ Supabase Cloud | 各自最佳平台 |
| **域名** | 業主自行購買（GoDaddy/Cloudflare） | 避免域名控制權問題 |
| **AI 辨識（選配）** | Google Vision API | 若業主要正品辨識功能 |

---

#### B-2 必確認的 12 個需求細節

```
1. 商品分類結構：幾個品牌？每個品牌幾個商品類別？（影響資料庫設計）
2. 商品數量：預計上架多少商品？（影響後台設計複雜度）
3. 語言版本：繁中/英文/日文？（每種語言 +0.8萬）
4. 會員系統：需要會員登入嗎？（帳號歷史訂單、收藏清單）
5. 金流方式：信用卡付款？ATM 轉帳？LINE Pay？
6. 運費計算：固定運費？還是依重量/地區計算？
7. 庫存管理：需要即時庫存顯示？（影響後端設計）
8. 訂單通知：業主如何收到新訂單通知？（Email？LINE？）
9. AI 辨識：這個功能有多重要？（可第二期加入）
10. 後台管理：業主要能自己上架商品嗎？還是由你代勞？
11. 多幣別：只收台幣？還是需要 USD/JPY 顯示？
12. SEO 需求：有沒有指定要排名的關鍵字？
```

---

#### B-3 分階段交付建議

```
Phase 1（Week 1-2）：設計 + 架構
├── UI Wireframe 所有頁面（首頁/商品列表/商品頁/購物車/結帳/會員）
├── 設計高保真稿（首頁 + 商品頁）
└── 資料庫 Schema 設計確認

Phase 2（Week 3-4）：前端開發
├── 首頁 + 商品列表
├── 商品詳情頁（含圖片 Gallery）
└── 回應式設計（手機優先）

Phase 3（Week 5-6）：後端 + 金流
├── Supabase 商品管理 API
├── 購物車 + 結帳流程
└── 綠界 ECPay 串接 + 測試

Phase 4（Week 7）：後台 CMS
├── 業主後台（商品上架/下架/庫存）
├── 訂單管理介面
└── 多語言切換（若有）

Phase 5（Week 8）：測試 + 上線
├── 全流程測試（下單→付款→通知→出貨）
├── SEO 基礎設定
├── 壓力測試
└── 上線 + 業主教學文件
```

---

#### B-4 報價拆解

| 模組 | 費用 |
|------|------|
| 設計（全站 UI，2 輪修改） | 15,000 |
| 前端開發（Next.js，所有頁面） | 25,000 |
| 後端 API + Supabase 建置 | 20,000 |
| 金流串接（綠界） | 10,000 |
| 後台 CMS（商品/訂單管理） | 15,000 |
| 多語言（繁中 + 英文） | 8,000 |
| 測試 + 上線 + 教學文件 | 7,000 |
| **合計** | **100,000** |

> AI 辨識功能（選配）：+20,000，可第二期加入

**付款方式**：四期付款
- 簽約後：30,000
- 設計確認後：20,000
- Phase 3 完成後：30,000
- 驗收上線：20,000

---

### 情境 C：室內裝修公司要 DM + 海報 + 簡單形象頁，預算 5 千

---

#### C-1 為什麼這個案子應該接（雖然小但容易）

1. **工時少、變動少**：DM + 形象頁都是靜態輸出，沒有後端複雜度，一個下午可以完成。
2. **素材易取得**：裝修業者通常有大量施工前後對比照，拿來直接用。
3. **易轉大案**：這類業主接觸到你的服務品質後，後續有 80% 機率追加正式形象站（2–4 萬）。
4. **練習效率**：這種小案是測試 PPLX Labs 出骨架效率的最佳場景。

---

#### C-2 一個下午完成的工作流

```
上午（準備）：
10:00 — 確認業主提供：公司名稱、服務項目、聯絡電話、3–5 張工程照片
10:30 — 確認 DM 用途（A4 傳單？還是 IG 貼圖 1080×1080？）

下午（製作）：
13:00 — PPLX Labs 生成形象頁骨架（prompt 詳見下方）
13:30 — 手動替換圖片 + 品牌色 + 文字
14:30 — Canva 出 DM（用「室內裝修/室內設計」模板，替換內容）
15:30 — 出 A4 海報（Canva）
16:00 — 把形象頁部署到 Netlify（免費）
16:30 — 打包 ZIP（HTML + DM PDF + 海報 PNG）發給業主
17:00 — 收尾，發 Invoice
```

---

#### C-3 用 PPLX Labs 出形象頁 + Canva 出設計檔的整合做法

**PPLX Labs Prompt（形象頁，5 分鐘出骨架）**：

```
Build a single-page portfolio website for a Taiwanese interior renovation company.

Brand: [公司名稱]
Tagline: [打造您夢想中的家]
Contact: [電話] | [LINE ID]
Services: 住宅設計, 商業空間, 老屋翻新, 衛浴改造

Design style: Clean, minimal, professional. White background, charcoal text.
Primary color: #1A4E8F (deep blue)
Accent: #C9A96E (warm gold)
Font: Noto Serif TC for headings, Noto Sans TC for body (Google Fonts CDN)

Sections:
1. Sticky Nav: Logo + Services/About/Contact + "免費估價" CTA button (blue)
2. Hero: Dark overlay photo background, H1 "[公司名]", subtitle, CTA
3. Services: 4 cards with icons (住宅設計/商業空間/老屋翻新/衛浴改造)
4. Portfolio: 6 image grid (use placeholder: https://picsum.photos/800/600)
5. Process: 5 horizontal steps (諮詢→設計→報價→施工→驗收)
6. Contact: Phone number + LINE button + address + embedded Google Map
7. Footer: Copyright

Fully responsive, Traditional Chinese, single HTML file with inline CSS/JS.
```

**Canva DM 製作步驟**：
1. 開 Canva → 搜尋「室內設計傳單」
2. 選深色質感版型（配合公司專業感）
3. 替換：Logo 位置放公司名 + 電話 + 地址
4. 放入 2–3 張最佳工程完工照
5. 加上服務項目（4–6 個要點）
6. 下載為 PDF（高清版 + 低解析 Email 版）

**整合做法的優點**：
- 形象頁用 PPLX Labs 快速出骨架，省 2–3 小時設計時間
- DM 用 Canva 出，省排版工時
- 兩者使用同一套色票（深藍 `#1A4E8F` + 暖金 `#C9A96E`）確保品牌一致性
- 形象頁直接 Netlify 免費部署，給業主一個「可以貼在名片上的網址」

---

## 四、Aethermetaverse 自家專案版型建議

---

### 4-1 Aethermetaverse.com 主網站

**定位**：元宇宙 × AI × 奇幻宇宙的入口，需要強烈的視覺印象與品牌聲明感。

**版型建議**：

採用 [Part A2 §2.1 創意工作室類型的「沉浸式 Hero」](../part-a-commercial/findings.md#代表案例一創意工作室類如-drool-design-studioalien-design) + [ElevenLabs 的「雙平台分流」策略](../part-a-commercial/findings.md#42-elevenlabs)：

```
Sticky Nav（透明→滾動後加毛玻璃）
↓
全螢幕 Hero（粒子背景 Magic UI Particles + 主標題「Enter the Aether」）
↓
雙路徑分流（左：AI 角色頁 | 右：接案/合作入口）
↓
宇宙世界觀說明（3欄 Bento Grid：Universe / AI Agent / Technology）
↓
精選作品展示（Masonry）
↓
社群入口（Discord / X / IG）
↓
Footer
```

**Design Token**：**方案 A（夢幻光子系）** — 參考 [Part C-2 §方案A](../part-c-components/findings.md#方案a夢幻光子系粉紫光暈漸層)

- 底色 `#09090F`，主色 `#7C3AED`（紫羅蘭），輔色 `#EC4899`（玫瑰粉）
- Magic UI Particles + Aceternity Spotlight 作為 Hero 背景
- 標題字 Space Grotesk（英文）+ Noto Serif TC（中文）
- **核心視覺元素**：半透明光暈卡片（glassmorphism）+ 粒子飄動背景

---

### 4-2 AI 角色官方頁面（角色頁/作品展示）

**定位**：AI 角色的個人品牌頁，展示角色設定、作品集、接案能力。

**版型建議**：

採用 [Part A2 §2.2 個人作品集互動概念型](../part-a-commercial/findings.md#代表案例二作品集個人網站如-working-stiff-filmschus-margallo-space) + [Seth David Clark 個人站的知識庫風格](../part-a-perplexity-built/findings.md#案例-aseth-david-clark--領導力顧問個人站)：

```
沉浸式 Hero（AI 角色立繪 + 動態背景 + 角色介紹一句話）
↓
能力展示（設計/開發/AI 顧問 3 大方向，各有代表作品縮圖）
↓
精選作品集（可篩選：網站設計/Logo/DM/AI 工具）
↓
角色世界觀（關於此 AI 角色：來自哪裡、做什麼、相信什麼）
↓
合作/接案 CTA（「委託製作」→ TASKER 或 Email）
↓
聯絡
```

**Design Token**：**方案 A（夢幻光子系）** 為主，加入方案 D 的霓虹點綴：

- 以方案 A 的紫系為底，在特定作品卡片邊框加方案 D 的 `#00E5FF`（青色霓虹）作為 hover 效果
- 立繪展示可用 Aceternity UI 的 [3D Pin Effect](https://ui.aceternity.com/components/3d-pin)

---

### 4-3 小店/電商

**定位**：Aethermetaverse 周邊商品（可能是數位商品、印刷品、合作授權品）的銷售頁面。

**版型建議**：

採用 [Part A2 §3.1 AG1 DTC 電商轉換模式](../part-a-commercial/findings.md#31-ag1) 的信任建立邏輯，融合 Glossier 的感性文案風格：

```
Announcement Bar（限時優惠 / 新品上架）
↓
Hero（商品主視覺 + Tagline + 「立即選購」CTA）
↓
信任帶（正品 / 數位授權 / 安全付款）
↓
商品展示（卡片 Grid，含價格 + 加入購物車）
↓
關於宇宙（品牌故事 2 段，建立情感連結）
↓
客戶評價（訂購者截圖 / 評論）
↓
FAQ（常見問題）
↓
Footer
```

**Design Token**：**方案 A（夢幻光子系）** 調整電商版：

- 背景從深宇宙黑改為稍淺的 `#12121E`（方案 A 的 `aether-bg-raised`），讓商品圖片更易辨識
- CTA 按鈕使用方案 A 的 `gradient-aether`（紫→粉漸層）Shimmer Button
- 商品卡片使用玻璃質感（glassmorphism）：背景 `rgba(26,26,46,0.6)` + 紫色光暈邊框

**技術棧**：
- Shopify（標準方案，最省時）— 配合 Dawn 主題大幅客製
- 或 Next.js Commerce + Stripe（技術棧統一，若已有 Next.js 主站）

---

### 4-4 未來 APP UI 框架

**定位**：Aethermetaverse 旗下 App（可能是 AI 工具、宇宙探索遊戲、社群平台）的 UI 系統。

**版型建議方向**：

採用 [Part A2 §4.3 Runway 的電影感深邃 UI](../part-a-commercial/findings.md#43-runway) 作為基礎，參考 Linear 的高密度資訊設計：

- **方案 D（光暗儀式感）** 作為 App 的核心 Design Token — 參考 [Part C-2 §方案D](../part-c-components/findings.md#方案d光與暗的儀式感暗色主導--霓虹點綴)
- 底色 `#0A0A0F`，霓虹青 `#00E5FF` 作為互動元素強調色
- 字型 Space Grotesk（英文）+ JetBrains Mono（技術型數據顯示）
- 網格背景使用方案 D 的 `grid-lines`（青色 4% 透明度格線）

**Component 建議**：
- 側邊欄導航（Sidebar Navigation）使用 shadcn/ui + 方案 D 色系
- 資料展示卡片使用 Magic UI Bento Grid 改造
- 狀態指示器用方案 D 的 `ritual-green`（`#39FF14`）作為「在線/活躍」色
- 過場動畫使用 Framer Motion 的 layout 動畫（模擬宇宙穿梭感）

---

## 附錄：Design Token 快速選型指南（TASKER 案件用）

| 產業 | 推薦方案 | 理由 |
|------|---------|------|
| 美容美體、美甲、美睫 | **B（Ghibli 溫暖）** | 暖色、溫柔、女性向 |
| 婚禮攝影、人像攝影 | **C（極簡科技）** 白底版 | 讓作品圖成為主角 |
| 商業攝影、時尚攝影 | **D（光暗儀式）** | 高對比黑底，震撼視覺 |
| 室內設計、裝潢 | **C（極簡科技）** 白底版 | 專業感，作品說話 |
| 名牌代購、精品電商 | **C（極簡科技）** 金色調整版 | 質感、信任、高端 |
| 餐飲、咖啡廳、甜點 | **B（Ghibli 溫暖）** | 食慾感、溫馨 |
| 製造業、鐵工廠 | **C（極簡科技）** | 正式、可信、功能導向 |
| AI 顧問、科技服務 | **D（光暗儀式）** | 技術感、前衛 |
| 會計事務所 | **C（極簡科技）** | 專業、低調、值得信任 |

---

*撰寫日期：2025–2026*
*資料來源：[Part A2 商業版型庫](../part-a-commercial/findings.md) × [Part C-2 Design Token 方案](../part-c-components/findings.md) × [Part A1 PPLX Built 版型庫](../part-a-perplexity-built/findings.md)*
