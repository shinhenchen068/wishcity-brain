# Part A2 · 全球頂尖商業網站版型模式庫

> **研究範圍**：SaaS 官網 × 5、品牌/作品集 × 3、電商 DTC × 2、AI 產品官網 × 5
> **研究目的**：拆解版型骨架，建立「直接可用」的設計模式庫供 Aethermetaverse 採用

---

## 目錄

1. [SaaS 官網分析](#一saas-官網分析)
   - Linear
   - Vercel
   - Stripe
   - Notion
   - Loom
2. [品牌/作品集分析](#二品牌作品集分析)
   - Awwwards 近期得獎案例
   - Dribbble 風格參考
3. [電商 DTC 分析](#三電商-dtc-分析)
   - AG1
   - Glossier
4. [AI 產品官網分析](#四ai-產品官網分析)
   - Midjourney
   - ElevenLabs
   - Runway
   - Perplexity
   - Anthropic
5. [跨站可複用 Section 模式庫](#五跨站可複用-section-模式庫)
6. [色彩與字型系統總覽](#六色彩與字型系統總覽)
7. [設計決策原則整理](#七設計決策原則整理)

---

## 一、SaaS 官網分析

### 1.1 Linear（[linear.app](https://linear.app)）

#### 版型骨架（上到下）

```
Sticky Nav（Logo 左 · 中央頁面連結 · 右側 CTA「Sign up」）
↓
Hero — 一句話標題 + 兩行描述 + 零 CTA（刻意無按鈕）
↓
產品功能截圖動態展示（Skewed 3D 角度，淡出效果）
↓
Feature 深度展示 Section × 5（各有獨立 h2 + 描述 + UI 截圖）
  1.0 Intake→Backlog（AI 問題分類）
  2.0 Plan→（產品方向規劃）
  3.0 Build→（AI Agent 協作）
  4.0 Diffs→（PR Review）
  5.0 Monitor→（進度追蹤 Dashboard）
↓
Changelog（3 條近期更新，卡片格式）
↓
客戶見證（3 則引言 + 統計數字「25,000+ teams」）
↓
Footer（簡約 4 欄）
```

#### 核心設計決策

**為什麼 Hero 沒有 CTA 按鈕？**
Linear 的目標受眾是已有工程師文化的產品團隊，他們本能地對「免費試用」按鈕有免疫力。移除 CTA 反而傳遞一種訊號：「我們不需要賣力推銷。」產品本身就是答案。這是極度自信的品牌姿態，只有產品真正優秀才敢這樣做。

**為什麼每個功能獨立一個 Section？**
每個 Section 都對應一個用戶痛點（收件、規劃、執行、審閱、監控），循序漸進說服訪客「整個產品生命週期都可以在這裡完成」，這是「產品即系統」的敘事策略。

**Skewed 3D 截圖的作用：**
首屏截圖以略帶角度的 3D 視角呈現，製造深度感，比平面截圖更有質感。配合淡出（fade）效果，看起來像是產品從黑暗中浮現。

#### 色彩與字型系統

| 元素 | 規格 |
|------|------|
| 主色 | 近黑色背景（#0E0E10 級），強調色為柔和紫色（Purple accent） |
| 背景 | 深色為主（Dark-mode first） |
| 字型 | 自有設計系統，介面字型精確，接近 Inter/SF Pro |
| 字級 | Hero H1 超大（~80-96px），Section H2 約 48px，Body 約 16-18px |
| 間距 | 大量留白，每個 Section 上下 padding 極大（≥120px） |

- [Linear UI 重設計官方部落格](https://linear.app/now/how-we-redesigned-the-linear-ui)
- [Linear Hero Section 分析 YouTube](https://www.youtube.com/watch?v=-BqfjXlMCII)

#### 使用情境

**適合**：開發者工具、B2B 生產力 SaaS、任何需要傳達「頂尖工程文化」的產品
**不適合**：需要強調 ROI 數字或功能清單的企業軟體（那樣的受眾需要更多說明）

---

### 1.2 Vercel（[vercel.com](https://vercel.com)）

#### 版型骨架（上到下）

```
Sticky Nav（黑底白字，產品/解決方案/資源/定價 + Sign Up）
↓
Hero — 主標語（約 40-60 字）+ 副標語 + 兩個 CTA（主要：Get Started，次要：View demos）
↓
AI 能力展示區（「AI Toolkit for TypeScript」代碼示例卡片）
↓
模型排行榜（Top models 動態數據，展示 AI Gateway 功能）
↓
核心功能矩陣（Server、Security、Frameworks 三大主題，各有子功能卡片）
↓
使用場景橫列（電商 / 行銷 / SaaS × 3 卡片）
↓
框架生態展示（Next.js、Nuxt、SvelteKit 等 Logo 牆）
↓
統計數字（「Helping teams ship 6× faster」）
↓
開發者社群/文件入口
↓
Footer（深色 5 欄）
```

#### 核心設計決策

**Blueprint Grid 美學（Vercel Aesthetic）**
Vercel 以「帶有細格線或點矩陣的背景」搭配極簡黑白色系，創造出如藍圖般精確的設計語言，業界稱之為「Vercel aesthetic」。格線透明度僅 10-20%，屬於「感覺到、但不刻意看不見」的層次。這傳遞精確、工程感與可信度。其他數十家 SaaS（Stripe、Tailwind、Linear）隨後跟進此風格。

- [Vercel Aesthetic 完整分析](https://www.setproduct.com/blog/complete-guide-to-blueprint-grid-design)

**為什麼主頁要放 AI 模型排行榜？**
Vercel 同時銷售 AI Gateway 產品，排行榜（Top models）是「Live demo as hero content」的策略——用即時數據證明產品在運作，比任何文案都更有說服力。

#### 色彩與字型系統

| 元素 | 規格 |
|------|------|
| 主色 | 純黑（#000）白（#FFF）二元，無主題色 |
| 強調 | 偶爾出現藍色或綠色漸層，點綴 AI 相關內容 |
| 字型 | **Geist Sans**（Vercel 自家字體）+ **Geist Mono**（程式碼） |
| 字型風格 | 幾何感無襯線，介於 Inter 與 SF Pro 之間，略帶工業感 |
| 間距 | 12px Grid，大量 64-120px Section 間距 |

#### 使用情境

**適合**：開發者工具、基礎設施、AI 平台、任何以工程師為主要受眾的產品
**不適合**：消費性商品、暖調品牌、非技術受眾

---

### 1.3 Stripe（[stripe.com](https://stripe.com)）

#### 版型骨架（上到下）

```
Sticky Nav（白底漸層，左 Logo + 中產品選單 + 右 Sign in / Get started）
↓
Hero — 主標語（金融基礎設施） + 副標語 + 雙 CTA（「Get started」+ 「Sign up with Google」）
↓
Business Models Section（「Flexible solutions for every business model」+ 客戶見證輪播）
↓
統計數字 4 欄（$1.9T 支付量、135+ 貨幣、99.999% uptime、200M+ 訂閱）
↓
企業客戶展示（「Powering businesses of all sizes」+ 案例卡片 × 4）
↓
客戶故事卡片（Lovable、Runway、Supabase、Linear 等案例，每個附 CTA）
↓
整合/技術能力（API 文件 CTA + 500M+ API 請求/日 統計）
↓
年度亮點/新聞（卡片新聞牆）
↓
Footer（白底，多欄連結 + 版權）
```

#### 核心設計決策

**為什麼 Stripe 要放 $1.9T 的數字？**
金融產品的核心信任問題是：「你們能扛住我的規模嗎？」四個關鍵指標一次解決：交易量（scale）、貨幣數（coverage）、可靠度（uptime）、訂閱數（track record）。這是社會證明與技術信任的組合拳。

**白底到底 + 細膩彩色卡片：**
Stripe 近期改版將整個頁面維持白底，重點區域用帶有圓角的彩色漸層卡片（紫、藍、綠的 Stripe 品牌漸層）呈現，打破「全白無聊」的感覺，同時保持閱讀清晰度。

- [Stripe 網站 UI 設計詳細分析影片](https://www.youtube.com/watch?v=WkISbVp5wt8)

**Google 登入 CTA 的設計邏輯：**
「Sign up with Google」次級按鈕大幅降低帳號創建摩擦，針對 B2B 客戶（大多使用 Google Workspace）是重要轉換優化。

#### 色彩與字型系統

| 元素 | 規格 |
|------|------|
| 主色 | Stripe 紫（#635BFF）+ 白背景 |
| 漸層 | 紫→藍→青的品牌漸層（用於 Hero 和卡片裝飾） |
| 字型 | Sohne（Stripe 授權字體）或類似的 Weight-300-400 優雅歐式無襯線 |
| 字號 | H1 約 64px，Section H2 約 40px，Body 16px |
| 按鈕 | 主要按鈕高度 48px，圓角 6-8px |
| 間距 | 12 欄 Grid，48px 列間距 |

#### 使用情境

**適合**：金融科技、企業 B2B、需要建立信任感的 SaaS 產品
**不適合**：純粹視覺導向的創意品牌（色調太正式）

---

### 1.4 Notion（[notion.so](https://www.notion.so)）

#### 版型骨架（上到下）

```
Sticky Nav（白底，產品/解決方案/資源/定價 + Get Notion Free）
↓
Hero — 主標語（「Keep work moving 24/7」）+ 功能介紹（Q&A Agents）
↓
Custom Agents 功能展示（4 個 Use Case 卡片：Triage feedback / Resolve tickets / Security alerts / Weekly reporting）
↓
CTA Section（「Create your own Custom Agent」）
↓
Ask Assistants Section（「Your on-demand assistants」）
↓
整合 Section（「Bring all your work together」）
↓
計算機 Section（「More productivity. Fewer tools.」+ 省錢計算器）
↓
客戶見證（「Trusted by teams that ship」）
↓
最終 CTA（「Try for free」）
↓
附加產品入口（Notion Mail + Notion Calendar 下載）
↓
Footer
```

#### 核心設計決策

**為什麼用「省錢計算機」？**
Notion 的主要競爭策略是「取代多個工具」，計算機讓訪客具體看見：「如果取代 Slack + Confluence + Asana，每月可省 $X。」這將抽象的「All-in-one」訴求轉化為個人化的財務動機。

**Agent 導向的新版 Hero：**
2024-2025 年，Notion 把 Hero 訊息從「協作工作空間」轉向「AI Agent 工作系統」，呼應 AI 浪潮。這是一次品牌轉型而非升級，版型選擇強調 Agent 功能 Use Cases 而非傳統功能截圖。

#### 色彩與字型系統

| 元素 | 規格 |
|------|------|
| 主色 | 米白（#FFFDF7 暖白）+ 黑色文字 |
| 強調 | 淡奶油色裝飾元素，偶爾出現卡其色或淡藍 |
| 字型 | **Georgia 或 Times New Roman 類 Serif** 標題 + 無襯線 Body |
| 字型特色 | 標題有意使用襯線字（Serif）傳達知識感、人文溫度，與競爭對手的無襯線字型形成差異 |
| 風格 | 「Warm Minimalism」，有質感但親切，不冷硬 |

#### 使用情境

**適合**：生產力工具、知識管理、教育 SaaS、任何需要「智識氛圍」的品牌
**不適合**：強調技術精確度的開發者工具（暖色調與工程感不相容）

---

### 1.5 Loom（[loom.com](https://www.loom.com)）

#### 版型骨架（上到下）

```
Announcement Bar（頂部公告，多為功能更新）
↓
Sticky Nav（Logo + 產品/解決方案/定價 + Get for free）
↓
Hero — 標語「Connect over video」+ 主 CTA「Get Loom for free」
↓
社會證明（「Millions of people across 400,000 companies」）
↓
功能展示（8 項功能 Bullet List 或卡片：錄屏、分享、剪輯、下載、字幕、隱私控制）
↓
Use Cases 橫列（各職能用法）
↓
Footer
```

#### 核心設計決策

**為什麼首屏先放數字？**
Loom 的核心轉換障礙是「這是個小工具還是大家都在用？」400,000 家企業直接消除這個疑慮。類似 AG1、Stripe 的「Scale 作為社會證明」策略。

**功能清單為何用 Bullet 而非卡片？**
Loom 的功能本身直白（錄屏、分享、剪輯），不需要圖文配合解釋，用清單格式反而更快速掃讀，轉換效率更高。

#### 色彩與字型系統

| 元素 | 規格 |
|------|------|
| 主色 | 橘紅漸層（Loom brand orange-red，#FF4C00 附近） |
| 背景 | 白底為主 |
| 字型 | 現代幾何無襯線（可能為 Plus Jakarta Sans 或 Circular） |
| 整體感 | 友好、活潑，比 Linear/Vercel 更 B2C 導向 |

#### 使用情境

**適合**：消費者導向的 SaaS、協作工具、生產力應用
**不適合**：需要嚴肅金融/安全信任感的企業平台

---

## 二、品牌/作品集分析

### 2.1 Awwwards 近期得獎作品分析

根據 [Awwwards Sites of the Day](https://www.awwwards.com/websites/sites_of_the_day/) 與 [Orpetron 2025 年度最佳網站](https://orpetron.com/blog/design-legends-of-2025-showcasing-the-best-websites-of-the-year/)，2025 年得獎作品展現以下共同版型模式：

#### 代表案例一：創意工作室類（如 Drool Design Studio、ALIEN Design）

**版型骨架**
```
全螢幕沉浸式 Hero（WebGL / Three.js 3D 場景，無文字或極少文字）
↓
作品縮圖牆（Masonry 或 Grid，Hover 時放大預覽）
↓
品牌聲明（大字 Manifesto，1-3 句話）
↓
部分案例深入展示（Project Deep Dive × 3-5）
↓
工作流程/關於（About + Services，極簡）
↓
聯絡 CTA（通常是大字「Let's talk」或 Email）
↓
Footer（極簡，1-2 行）
```

**核心設計決策**
- **以作品取代說明**：頂尖創意工作室從不「描述」自己做什麼，而是直接展示。首屏就是作品本身（通常以動態或 3D 呈現）。
- **滾動觸發動畫（Scroll-triggered）**：2024-2025 年幾乎所有 Awwwards 得獎作品都有精緻的滾動動畫，使頁面從靜態文件變成互動體驗。
- **超大字排版（Display Typography）**：標題往往佔據 30-50% 的螢幕高度，字型本身就是視覺主角。

#### 代表案例二：作品集個人網站（如 Working Stiff Films、Chus Margallo Space）

**版型骨架**
```
獨特 Hero 概念（如：模擬舊作業系統 UI、全螢幕視頻、互動遊戲）
↓
作品展示（非線性或互動式導覽）
↓
關於/背景
↓
聯絡
```

**核心設計決策**
- **以互動性代替資訊量**：最佳個人作品集用「讓訪客互動」代替「給訪客看」。Chus Margallo 的「仿作業系統介面」讓作品集本身就是設計作品。
- **Readymag 2025 評審觀察**：「動態與節奏已成為設計系統的核心組成部分——動畫、互動、轉場被用來塑造網站的感受，而不只是外觀。」

- [Readymag 2025 年度最佳網站](https://blog.readymag.com/websites-of-the-year-2025/)
- [Orpetron 設計傳奇 2025](https://orpetron.com/blog/design-legends-of-2025-showcasing-the-best-websites-of-the-year/)

#### 色彩與字型系統（Awwwards 得獎作品通用特徵）

| 特徵 | 說明 |
|------|------|
| 色彩 | 通常採用「有立場」的色彩（全黑、全白、或非常特定的品牌色），避免安全的藍/綠 |
| 字型 | 使用授權的展示型字體（Display Fonts），如 Neue Haas Grotesk、Editorial New、Canela 等 |
| 排版 | 字型本身作為視覺語言，往往有超大/超小的尺寸對比 |
| 動畫 | GSAP、Three.js、WebGL 為主流技術棧 |

---

### 2.2 Dribbble 頂尖網站設計風格參考

Dribbble 上最多讚的網站設計類作品（2024-2025）展現以下模式：

**熱門版型一：漸層 SaaS Landing Page**
- 深色背景（#050510 黑紫色調）
- 中央放射漸層光暈（hero glow）
- 玻璃質感卡片（Glassmorphism）
- Inter / DM Sans 字型

**熱門版型二：極簡白底 Portfolio**
- 全白或米白背景
- 黑色粗體標題
- Hover 縮略圖效果
- 大量留白

**熱門版型三：Bold Type Editorial**
- 超大字排版（fullscreen headline）
- 最少兩種字型對比（Serif + Sans）
- 高對比色彩（黑白或補色）

---

## 三、電商 DTC 分析

### 3.1 AG1（[drinkag1.com](https://www.drinkag1.com)）

#### 版型骨架（上到下）

```
Announcement Bar（「Includes free member gifts - $47 value」）
↓
Sticky Nav（Logo + 產品 / 科學 / 訂閱 + Shop CTA）
↓
Hero — 情境照片（高顏值生活方式） + 「每日健康的完整解決方案」
↓
信任指標帶（「Clinically backed」/ 「Patent pending」/ 「Third party certified」三個背書標籤）
↓
產品主推 Section（訂閱式 + 一次性購買，Default 為訂閱）
↓
如何使用（3 步驟圖解）
↓
成分比較圖表（AG1 vs 多個其他補充品的成本比較）
↓
Andrew Huberman 等名人背書
↓
社會證明（「50,000+ 5星評價」+ 評論輪播）
↓
成分詳解
↓
訂閱優勢展示（訂閱 vs 單次對比表，訂閱有加值禮）
↓
FAQ Accordion
↓
Footer
```

#### 核心設計決策

**為什麼 Subscription 是 Default 選項？**
AG1 是習慣型產品（每天喝），訂閱才是最高 LTV 的路徑。將訂閱設為預設選項，讓選擇路徑從「要不要訂閱」變成「要不要換成單次」，心理上大幅提升訂閱率。

**成本比較圖表是轉換神器：**
「如果你要分別買維生素、益生菌、魚油……要 $225。AG1 一次 $79。」這個圖表把「貴」的 AG1 變成「省錢」的選擇，是 DTC 補充品業最有效的反對意見解除工具之一。

**Announcement Bar 的貨真價實：**
頂部公告「免費贈品 $47 價值」不是虛假折扣，而是具體的補充包禮物，可見實物照片，大幅降低「是否值得買」的猶豫。

- [AG1 Landing Page CRO 分析影片](https://www.youtube.com/watch?v=GWwfkhuBBrM)

#### 色彩與字型系統

| 元素 | 規格 |
|------|------|
| 主色 | 深綠（#2D6A4F 附近）+ 米白/奶油色背景 |
| 強調 | 白色文字於深色背景，對比清晰 |
| 字型 | 現代無襯線，偏向 DTC 親切感（Circular 或類似） |
| 意象 | 大量戶外運動、健康生活方式的高品質攝影 |
| 整體感 | Premium Health，介於奢華品牌與運動品牌之間 |

#### 使用情境

**適合**：健康保健 DTC、訂閱制消費品、任何需要「科學背書 + 社群認同」組合的產品
**不適合**：B2B、快時尚等需要衝動消費快速結帳的品類

---

### 3.2 Glossier（[glossier.com](https://www.glossier.com)）

#### 版型骨架（上到下）

```
Sticky Nav（超細字 Logo + 購物分類 + 搜尋 + 帳號 + 購物車）
↓
Hero — 情境視頻/大圖（「You Smell Like Vacation」式感性文案）
↓
促銷 Section（Spring Fever Sale，商品格狀展示 + 標籤「Top-rated」/ 「Leaving Soon」）
↓
Shop 分類 CTA（「Shop Sale」/ 「Shop Fragrance」等大按鈕）
↓
香水系列情境展示
↓
「Get the Look」搭配推薦
↓
商品列表頁入口
↓
Footer（多欄，含 Instagram 連結）
```

#### 核心設計決策

**「感性優先」的商品敘述：**
Glossier 從不說「這個精華液含 X% Retinol」，而是說「You Smell Like Vacation」「The attraction of you」。這是目標受眾（16-25歲女性，Gen Z）語言，建立情感連結比功能說明更重要。

**包裝本身就是行銷：**
標誌性的粉紅泡泡紙袋讓 Instagram 用戶主動拍照 tag，產品包裝即 UGC 觸發器。網站設計延伸此視覺語言——柔粉色、米白、低飽和度攝影。

**「Leaving Soon」稀缺性標籤：**
比「Sale」更高效的心理觸發：「你快要失去這個機會」比「你可以節省 X 元」更能促進立即行動。

- [Glossier 品牌分析](https://www.blueticksocial.com/blog/anatomy-of-a-beauty-brand-glossiers-rise-to-cult-status)
- [Glossier 行銷策略案例研究](https://www.enrichlabs.ai/case-study/glossier-marketing-strategy)

#### 色彩與字型系統

| 元素 | 規格 |
|------|------|
| 主色 | Glossier Pink（#F5C0B8 附近的嬰兒粉）+ 白 |
| 文字 | 深灰近黑，輕盈感 |
| 字型 | 現代但略帶柔感的無襯線（接近 Futura 或 Avenir） |
| 攝影 | 自然光、無妝感模特、真實皮膚、多元化，刻意非精緻 |
| 整體感 | 「平易近人的奢華」——Premium 但可親近 |

#### 使用情境

**適合**：美妝護膚 DTC、Gen Z 消費品、任何以「真實感」和「社群認同」為主軸的品牌
**不適合**：需要強調科技感、精確度或 B2B 應用的場景

---

## 四、AI 產品官網分析

### 4.1 Midjourney（[midjourney.com](https://www.midjourney.com)）

#### 版型骨架

Midjourney 官網極度反直覺——它幾乎沒有傳統的行銷官網結構：

```
純文字 About 頁（Midjourney 是什麼 + 11 人團隊簡介）
↓
Discord Moderators 名單（極長清單）
↓
Careers Section
↓
Contact Section（支援 Discord + 信箱）
```

#### 核心設計決策

**刻意「反行銷」的網站：**
Midjourney 的產品體驗在 Discord 和 midjourney.com/app 上，官方網站不是轉換頁面，而是「真實性宣言」。沒有定價、沒有功能比較、沒有見證輪播，傳遞的訊號是：「我們是研究機構，不是 SaaS 公司。」

這個策略在某種程度上強化了神秘感和高端感——「不需要說服你」本身就是一種品牌聲明。

**意涵**：如果你的產品本身足夠強大且用戶自然推薦，官網可以做成「成就說明書」而非「說服手冊」。

#### 色彩與字型系統

（官網極簡，以純文字為主）

| 元素 | 規格 |
|------|------|
| 主色 | 白底黑字（接近純文字排版） |
| 字型 | 系統字型，無裝飾 |
| 設計感 | 刻意無設計感，傳遞「研究機構」氣質 |

---

### 4.2 ElevenLabs（[elevenlabs.io](https://elevenlabs.io)）

#### 版型骨架（上到下）

```
Announcement Bar（「Introducing Scribe v2」）
↓
Sticky Nav（深色/黑底，Sign up + Contact sales）
↓
Hero — 「Bringing technology to life」+ 產品範疇說明
↓
信任帶（Trusted by 18+ 企業 Logo：Disney、NVIDIA、Cisco、Meta 等）
↓
雙平台展示（ElevenCreative + ElevenAgents 並列卡片，各有 CTA）
↓
ElevenCreative 功能深入（6 項功能：語音/音樂/SFX/影像/Voices/AI編輯器）
↓
客戶見證嵌入（NVIDIA、Duolingo 使用案例）
↓
ElevenAgents 功能深入（5 項功能：全通道/分析/測試/安全/工作流程）
↓
API 展示（TTS API + STT API + Music API，附代碼示例）
↓
研究時間軸（2023-2026 模型發布歷程）
↓
Safety Section（內容安全、問責、溯源）
↓
Latest Updates / Blog 摘要
↓
Footer
```

#### 核心設計決策

**抽象的「Voice Signatures」視覺語言：**
ElevenLabs 刻意迴避 AI 圖像（AI 生成人臉、機器人等），改以「音波形」和「流動形態」的抽象視覺元素呈現語音技術。[AREA 17 設計總監 Thomas Squire 說](https://area17.com/clients/elevenlabs)：「我們刻意迴避了充斥市場的 AI 生成圖像和角色，轉而採用開放詮釋的抽象視覺語言。」

這個決策使 ElevenLabs 在 AI 產品中顯得與眾不同，因為競爭對手大多用類似的「科技感漸層 + 人臉圖像」。

**「互動即說服」設計原則：**
整個網站以互動試用為核心——訪客可以直接在頁面上播放語音示例、試聽不同語言，比任何文案更有說服力。這呼應了設計代理機構 AREA 17 的洞察：「Interacting is believing」（互動即信服）。

**雙平台分流（ElevenCreative vs ElevenAgents）：**
用戶在第一屏就被分流至「我要創作」或「我要部署 AI Agent」，減少決策疲勞，提升各路徑的轉換率。

#### 色彩與字型系統

| 元素 | 規格 |
|------|------|
| 主色 | 深黑底（#0A0A0A）+ 白色文字 |
| 強調 | 音波橘（#FF6B35 附近）+ 局部冷藍/紫調漸層 |
| 視覺語言 | 抽象音波圖形（Voice Signatures）+ 流動形態（Sound Flows） |
| 字型 | 精確的現代無襯線，接近 Neue Haas Grotesk 或 Söhne |
| 整體感 | 「科技深度研究機構」——深色沉靜、精密感 |

- [ElevenLabs 品牌設計完整故事（AREA 17）](https://area17.com/clients/elevenlabs)
- [ElevenLabs 網站設計過程訪談（YouTube）](https://www.youtube.com/watch?v=-G-TAriCkuk)

#### 使用情境

**適合**：AI 基礎設施公司、技術 API 平台、需要在深色沉穩氛圍中建立技術公信力的產品
**不適合**：面向消費者的簡單工具（視覺語言較複雜，對非技術用戶有一定門檻）

---

### 4.3 Runway（[runwayml.com](https://runwayml.com)）

#### 版型骨架（上到下）

```
Sticky Nav（極深暗底，Logo + 產品/研究/公司 + Get Started）
↓
Hero — 「Building AI to Simulate the World」+ 主 CTA + 簡短說明
↓
合作夥伴聲明（「We partner with the world's leading organizations」）
↓
最新研究/產品 Section × 4（Gen-4.5 / GWM Robotics / GWM Worlds / Runway Characters）
↓
Research Section（「General World Models」研究說明 + 3 個子研究項目）
↓
Runway Characters 深入展示
↓
GWM-1 深入展示
↓
Gen-4.5 深入展示
↓
企業合作（NVIDIA、Lionsgate、UCLA、KPF 等案例）
↓
結語 + Careers CTA
↓
Footer
```

#### 核心設計決策

**「研究機構 + 產品公司」雙重身份：**
Runway 在官網上同時扮演「前沿 AI 研究機構」和「生成式影片工具」。首屏使用「Simulate the World」這種研究機構語言，而非「Make videos」這種工具語言。這個策略將產品從「工具」提升為「技術使命」，吸引合作夥伴、投資者和頂尖人才。

**電影工業背書策略：**
Runway 與 Lionsgate 合作是意義深遠的信任背書——不是「500 家企業用我們」，而是「好萊塢跟我們合作」，直接定義了使用場景和行業地位。

**深色電影感 UI：**
全站使用極深黑底（接近 #050510），配合視頻內容，製造電影院般的沉浸感。這與產品本身（AI 影片）高度一致——「連網站都是 Cinematic」。

- [Runway 設計系統參考](https://getdesign.md/runwayml/design-md)

#### 色彩與字型系統

| 元素 | 規格 |
|------|------|
| 主色 | 極深黑（#050510）+ 白色文字 |
| 強調 | 影片縮圖本身（豐富色彩的影片畫面作為視覺強調） |
| 字型 | 精確無襯線，可能為 Neue Haas Grotesk 或 ABC Diatype |
| 視覺主角 | 影片 Demo（產品本身就是最好的視覺） |
| 整體感 | 「電影院等級的 AI 研究機構」 |

#### 使用情境

**適合**：AI 基礎研究機構、創意科技、媒體/娛樂行業 AI 工具、需要電影感的高端技術品牌
**不適合**：輕量 SaaS、需要建立「親切感」的工具

---

### 4.4 Perplexity（[perplexity.ai](https://www.perplexity.ai)）

#### 版型骨架

Perplexity 主頁極度「以產品為中心」：

```
（無傳統 Nav，或極簡浮動 Nav）
↓
全螢幕搜索框（「Ask anything...」）
↓
輸入建議提示
↓
（幾乎無其他行銷內容）
```

#### 核心設計決策

**產品即頁面：**
Perplexity 的主頁就是產品本身。這是 Google 式的「單一工具」心智——「我的價值主張不需要解釋，你一用就懂。」訪客到達時已經是搜索動作，沒有轉換摩擦。

這個策略極其有效但風險極高：必須確保產品體驗出色，因為沒有任何行銷語言補救差劣的首次體驗。

#### 使用情境

**適合**：工具類產品，用戶有明確任務意圖，無需說服就會開始使用
**不適合**：新品類產品（需要解釋「為什麼你需要這個」）

---

### 4.5 Anthropic（[anthropic.com](https://www.anthropic.com)）

#### 版型骨架（上到下）

```
Sticky Nav（白底，Anthropic Logo + 產品/研究/公司 + Try Claude）
↓
Hero Section（安全與研究訊息，可能有 Claude 品牌視覺）
↓
最新發布（Claude Opus 4.7 等模型卡片）
↓
研究/安全亮點（Project Glasswing 等研究項目）
↓
Claude 使用場景（Claude 作為思考空間的文案）
↓
里程碑（Claude on Mars - NASA 合作）
↓
研究發表列表
↓
Footer（多欄，含 Policy / Research / Company 分類）
```

#### 核心設計決策

**「AI 安全研究機構」而非「AI 工具公司」：**
Anthropic 的官網主要在建立機構公信力，而非轉換用戶使用 Claude。「We're working to build reliable, interpretable, and steerable AI systems」是使命宣言，適合對話投資者、人才和監管機構，而非普通消費者。

**Claude 品牌與 Anthropic 品牌的分離：**
Anthropic 本身是研究機構，Claude 是消費產品。官網上這兩個身份並存，但 Claude 的使用 CTA 只是次要元素。這種分層品牌架構在 AI 公司中比較罕見（OpenAI 就把 ChatGPT 和公司混在一起）。

#### 色彩與字型系統

| 元素 | 規格 |
|------|------|
| 主色 | 米白/奶油白（#FAF7F0 附近）背景 |
| 強調 | 珊瑚橘（Claude 品牌色，接近 #E8865A）|
| 字型 | Tiempos Text 類 Serif（標題）+ 無襯線（Body） |
| 整體感 | 「學術研究機構的溫暖版」——比 Runway/ElevenLabs 更親切，但比 Notion 更嚴肅 |

#### 使用情境

**適合**：AI 研究機構、需要建立「負責任技術」信任感的品牌、雙重受眾（研究者 + 企業客戶）的公司
**不適合**：需要快速轉換、衝動消費的場景

---

## 五、跨站可複用 Section 模式庫

以下 Section 在多個頂尖網站中重複出現，可作為 Aethermetaverse 的標準零件庫：

### 5.1 Hero Section 三種原型

#### 原型 A：「聲明型 Hero」（Linear 式）
```
主標題（1-2 句，無動詞，純狀態描述）
副標題（2-3 行，說明對象和核心價值）
零或一個 CTA
背景：深色 + 漸層光暈 或 截圖斜角展示
```
**觸發時機**：產品知名度高，目標用戶已有認知，不需要解釋「這是什麼」

#### 原型 B：「說服型 Hero」（Stripe / AG1 式）
```
主標題（明確說明產品是什麼）
副標題（說明解決什麼問題）
主要 CTA（醒目）+ 次要 CTA（降低門檻）
下方：3-4 個信任指標 或 社會證明數字
```
**觸發時機**：需要新用戶轉換，或產品對訪客尚不熟悉

#### 原型 C：「產品即 Hero」（Perplexity / Loom 式）
```
產品界面直接呈現（搜索框、錄製按鈕等）
極少文案
一個行動指令（開始使用）
```
**觸發時機**：工具類產品，用戶有明確任務意圖，即時示範比說明更有效

---

### 5.2 Social Proof / 信任帶

| 模式 | 說明 | 代表網站 |
|------|------|--------|
| Logo 牆（Logo Cloud） | 水平滾動的客戶 Logo，無文字 | Stripe、ElevenLabs、Vercel |
| 統計數字橫列 | 3-4 個大數字 + 標籤（付款量、用戶數、可靠度） | Stripe（$1.9T）、Loom（400K 企業） |
| 引言卡片（Quote Cards） | 客戶頭像 + 一句話引言 + 公司名 | Linear（Gabriel Peal/OpenAI）、Stripe |
| 媒體背書（Press Logos） | Forbes、TechCrunch 等媒體 Logo 帶評分 | Glossier、AG1 |
| 案例卡片（Case Study Cards） | 品牌 + 成果數字（如「減少支持成本 65%」） | Stripe、ElevenLabs |

**建議**：Aethermetaverse 使用「統計數字橫列 + 引言卡片」的組合，數字建立規模感，引言建立情感連結。

---

### 5.3 Feature Section 五種模式

| 模式 | 結構 | 最佳用途 |
|------|------|---------|
| 3 欄 Feature Grid | 圖示 + 標題 + 2 句說明，3 欄並排 | 快速掃描，適合功能清單 |
| 交替 Feature Row | 左圖右文 / 左文右圖交替，各 Section 一個功能 | 需要詳細說明每個功能 |
| 深度 Section（Linear 式） | 每個功能獨立大 Section（含 Demo / 截圖） | 功能複雜，需要深入展示 |
| Tab/Toggle 展示 | 一個視覺區域，Tab 切換不同功能 | 多功能但空間有限 |
| Scroll-triggered Reveal | 滾動時功能逐一進場 | 適合說故事的線性敘述 |

---

### 5.4 Pricing Section

| 模式 | 結構 | 適用 |
|------|------|------|
| 3 Tier（免費/Pro/企業） | 3 欄卡片，中間高亮「Most Popular」| 標準 SaaS |
| 訂閱 vs 一次性 Toggle | 一組卡片 + 月付/年付切換 | 訂閱制 SaaS |
| 計算機型 | 根據用量/人數動態計算金額 | 用量計費 SaaS、企業定價 |
| DTC 訂閱模式（AG1 式） | 訂閱為 Default + 一次性購買為備選，訂閱有加值禮 | 消費品 DTC |

---

### 5.5 Changelog / Latest Updates

多個頂尖網站在「功能介紹」和「Footer」之間放置 Changelog Section，用於：
- 展示產品持續進化（而非靜止狀態）
- 為 SEO 提供定期新鮮內容
- 給回訪用戶提供「有什麼新功能」的快速掃描點

**建議模式**：3 條最近更新，日期 + 標題 + 1 句說明 + 「View all →」

---

### 5.6 Footer 標準 4 欄結構

```
欄1：品牌（Logo + 一句 tagline + 社群媒體）
欄2：產品（功能頁連結）
欄3：公司（About / Blog / Careers / Press）
欄4：資源（文件 / 支援 / 狀態頁）
底部：版權 + 隱私政策 + 服務條款
```

---

## 六、色彩與字型系統總覽

### 6.1 SaaS 與 AI 深色系設計語言

| 網站 | 背景色 | 強調色 | 主字型 | 風格關鍵詞 |
|------|--------|--------|--------|-----------|
| Linear | #0E0E10（近黑） | 柔和紫 | 精確無襯線 | Ultra-minimal / 工程精確 |
| Vercel | #000000（純黑） | 無固定強調色 | **Geist Sans + Geist Mono** | Blueprint Grid / 黑白精準 |
| ElevenLabs | #0A0A0A | 橘色 + 冷藍漸層 | 現代無襯線 | 音波美學 / 深度研究 |
| Runway | #050510（黑紫） | 影片彩色 | 精確無襯線 | 電影院 / General World Model |
| Midjourney | 白（官網）| 無（純文字）| 系統字型 | 反行銷 / 研究機構 |
| Perplexity | 白或深藍 | 青綠 | 現代無襯線 | Search-first / 極簡工具 |
| Anthropic | 米白 #FAF7F0 | 珊瑚橘 | Tiempos Serif + Sans | 暖調研究 / 負責任 AI |

### 6.2 商業 SaaS 淺色系設計語言

| 網站 | 背景色 | 強調色 | 主字型 | 風格關鍵詞 |
|------|--------|--------|--------|-----------|
| Stripe | 白 + 漸層卡片 | 品牌紫 #635BFF | Sohne（Weight 300-400） | 金融信任 / 優雅精準 |
| Notion | 暖白 #FFFDF7 | 無固定（局部黑色） | Georgia/Serif + Sans | Warm Minimalism / 知識感 |
| Loom | 白 | 橘紅 #FF4C00 | 幾何無襯線 | 親切 / 活潑 / 協作 |

### 6.3 DTC 電商設計語言

| 網站 | 背景色 | 強調色 | 主字型 | 風格關鍵詞 |
|------|--------|--------|--------|-----------|
| AG1 | 米白/奶油 | 深綠 #2D6A4F | 現代無襯線 | Premium Health / 科學背書 |
| Glossier | 白 + Glossier Pink | 嬰兒粉 #F5C0B8 | 幾何感無襯線 | Gen Z 美學 / 平易近人奢華 |

### 6.4 字型配對建議（直接可用）

| 配對類型 | 標題字型 | 內文字型 | 程式碼字型 | 適用場景 |
|---------|---------|---------|---------|---------|
| 工程精確 | Geist Sans / Inter | Inter | Geist Mono / JetBrains Mono | 開發者工具、SaaS、AI 平台 |
| 金融優雅 | Sohne / GT Walsheim | GT Walsheim Light | Inconsolata | 金融科技、企業 B2B |
| 溫暖知識 | Editorial New / Canela | DM Sans / Plus Jakarta | Courier | 教育、知識型產品、作品集 |
| 電影深邃 | Neue Haas Grotesk | Neue Haas Grotesk | N/A | AI 影片、創意科技 |
| Gen Z 清爽 | Circular / Avenir | Circular | N/A | 消費品 DTC、社群工具 |

---

## 七、設計決策原則整理

以下是從所有分析中提煉的核心設計哲學，可直接應用於 Aethermetaverse：

### 7.1 Hero Section 第一原則：目標受眾已知度決定訊息策略

| 受眾認知程度 | 策略 | 範例 |
|------------|------|------|
| 高（已知道你是誰）| 聲明型，零解釋 | Linear：「The system for product development」 |
| 中（知道產品類別，不知道你）| 差異化定位 | Stripe：「Financial infrastructure to grow your revenue」 |
| 低（完全新品類）| 教育型，解決「這是什麼」 | ElevenLabs：「Bringing technology to life」+ 功能說明 |

### 7.2 社會證明金字塔

```
最有力（但最難獲得）
↓ 名人/KOL 引言（Andrew Huberman for AG1）
↓ 知名公司客戶（OpenAI / Ramp 用 Linear）
↓ 企業 Logo 牆（ElevenLabs 的 Disney/NVIDIA）
↓ 大數字（Stripe $1.9T / Loom 400K 企業）
↓ 用戶評分數量（AG1 50,000+ 5星評價）
↓ 最基礎（但最易獲得）
```

### 7.3 CTA 設計的「摩擦最小化」法則

- **主要 CTA**：1 個，清楚說明行動（Start for free / Get started / Try now）
- **次要 CTA**：降低承諾（Watch demo / See how it works / Learn more）
- **Google/社交 登入**：降低帳號創建摩擦（Stripe、Notion 皆採用）
- **避免**：同一區域超過 2 個 CTA（導致決策疲勞）

### 7.4「Vercel Aesthetic」的技術精確公式

適合 Aethermetaverse 的技術感方向：

```css
/* 格線背景 */
background-image:
  linear-gradient(rgba(0,0,0,0.05) 1px, transparent 1px),
  linear-gradient(90deg, rgba(0,0,0,0.05) 1px, transparent 1px);
background-size: 24px 24px;

/* 暗色版 */
background-image:
  linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
  linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
background-size: 24px 24px;
```

- [Vercel Aesthetic 完整實作指南](https://www.setproduct.com/blog/complete-guide-to-blueprint-grid-design)

### 7.5 DTC 轉換版型黃金公式（AG1 模型）

```
Announcement Bar（具體利益，非折扣）
↓ Hero（情境感 × 信任指標）
↓ 訂閱選項（Default = 訂閱，並視覺化訂閱優惠）
↓ 如何使用（3步驟，降低使用門檻）
↓ 比較圖表（We vs 替代方案的成本分析）
↓ 名人背書（具體人名，非匿名）
↓ 大量評論（50,000+ 並顯示真實評論）
↓ FAQ（解除最常見的購買障礙）
↓ 最後 CTA（訂閱 + 加值禮物）
```

### 7.6 可複用設計決策：「互動即說服」

從 ElevenLabs、Perplexity、Linear 的設計中提煉：
> **最好的行銷是讓用戶使用產品本身。**

- ElevenLabs：在首頁直接播放語音示例
- Perplexity：主頁就是搜索框
- Linear：首頁截圖是完整的產品 UI，而非行銷圖

**Aethermetaverse 應用方向**：在官網 Hero 放置可互動的 Demo 或試用入口，讓訪客在離開前就已經體驗產品。

---

## 附錄：版型選型決策樹

```
你的產品是什麼類型？
│
├── 開發者工具 / AI 平台
│   ├── 高知名度 → Linear 型（聲明式，極簡，暗色）
│   └── 需要說服 → Vercel/Stripe 型（Blueprint Grid，白色精準）
│
├── AI 研究/基礎設施
│   ├── B2B 技術受眾 → ElevenLabs/Runway 型（深色沉穩，抽象視覺）
│   └── 兼顧大眾 → Anthropic 型（暖色研究機構，Serif 標題）
│
├── 生產力 SaaS
│   ├── 取代多個工具 → Notion 型（暖色，計算機，All-in-one 敘事）
│   └── 影片/協作工具 → Loom 型（橘色活潑，社會證明優先）
│
├── 電商 DTC
│   ├── 健康補充品 → AG1 型（科學背書+名人+訂閱默認+成本比較）
│   └── 美妝護膚 → Glossier 型（情感文案+UGC+粉色調+Gen Z 語言）
│
└── 創意品牌/作品集
    ├── 工作室/代理商 → Awwwards 型（WebGL Hero+大字排版+作品優先）
    └── 個人作品集 → 互動概念型（作品集本身就是設計作品）
```

---

*研究日期：2025-2026 年資料*
*資料來源均以行內連結標註*
*下一步：Part B — 技術實作模式（Next.js / Framer / CSS 架構）*
