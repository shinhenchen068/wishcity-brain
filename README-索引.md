# Aethermetaverse 網站大腦 v1 · WEB-BRAIN-v1

> 整理頂尖網站的版型、組件、設計系統與實戰案例——SaaS 官網、品牌頁、APP UI、電商，從決策樹到落地代碼。

- **建立日期**：2026-05-04
- **建立者**：Ahan & 小P
- **總行數**：5,718 行筆記
- **線上版**：https://aethermetaverse-wbsitebrain.pplx.app
- **這份壓縮包**：純 Markdown 原稿，可直接丟進 Obsidian / Anytype / Notion / mount 資料夾

---

## 7 個 Part 索引

| 檔名 | 行數 | 內容 |
|---|---|---|
| `Part-A1-Perplexity-Built-版型庫.md` | 318 | Perplexity Built（pplx.ai/build）三層工具的擅長與限制：Pages / Labs / Computer，分類目錄（官網型、作品集、儀表板、落地頁、工具型） |
| `Part-A2-商業頂尖網站版型.md` | 979 | 12 個世界級網站的版型骨架完整拆解：Linear、Vercel、Stripe、Notion、Loom、AG1、Glossier、Midjourney、ElevenLabs、Runway、Perplexity、Anthropic |
| `Part-B-APP-UI-模式庫.md` | 754 | 7 種導航模式 × 7 種頁面模板 + 網站轉 APP 轉換規則 |
| `Part-C-Component+Design-Token.md` | 1581 | 9 大 Component 模式 + 4 套 Design Token 完整方案（夢幻光子系 / Studio Ghibli / 極簡科技感 / 光暗儀式感）含 CSS variable、Tailwind config |
| `Part-D-網站美學思維.md` | 498 | 讓人留下來、讓人轉換的設計決策（含真實 A/B test 數據）+ 7 個常見反例 |
| `Part-E-跨域整合決策規則.md` | 489 | 開工前 10 個判斷問題 + 12 條常踩坑 + 跨域決策樹 |
| `Part-F-TASKER-接案實戰.md` | 1099 | 6 種 TASKER 案件類型 × 對應版型 × 報價範圍（custom-dev / beauty / interior / restaurant / photo / sme）+ 3 秒出方案 SOP |

---

## 4 套 Design Token 速查

| 配色方案 | Primary | Accent | Background | 適用 |
|---|---|---|---|---|
| 🌌 夢幻光子系（預設） | `#7C3AED` | `#EC4899` | `#09090F` | Aethermetaverse 核心、AI 產品、品牌 |
| 🌿 Studio Ghibli | `#7D9B5F` | `#E07B4A` | `#FDFAF4` | 美容、餐飲、文創、療癒系 |
| ⚡ 極簡科技感 | `#0070F3` | — | `#FFFFFF` | B2B SaaS、儀表板、企業官網 |
| 🌃 光暗儀式感 | `#00E5FF` | `#FF00A8` | `#0A0A0F` | Web3、AI、夜間品牌 |

完整 Token 表（含 spacing / radius / shadow / typography）見 `Part-C-Component+Design-Token.md`。

---

## TASKER 6 種案件類型 × 報價速查

| 類型 | 報價 | 推薦版型 | 推薦技術棧 |
|---|---|---|---|
| `custom-dev` | NT$80k–300k+ | 客製功能站 | Next.js + Supabase |
| `beauty` | NT$20k–50k | Astro 一頁式 | Astro + Ghibli Token |
| `interior` | NT$30k–80k | 作品集型 | Next.js + Sanity |
| `restaurant` | NT$15k–40k | 一頁式 + 訂位 | Astro / 純 HTML |
| `photo` | NT$25k–60k | 作品集集錦 | Next.js + Cloudinary |
| `sme` | NT$18k–45k | 形象官網 | WordPress / Astro |

完整 SOP（情境 A 美容 3 萬 / 情境 B 名牌代購 10 萬 / 情境 C 裝修 5 千）見 `Part-F-TASKER-接案實戰.md`。

---

## 重要研究結論（速記）

### Hero 三型
- **聲明型**：Linear、Anthropic（一句話打到痛點）
- **說服型**：Stripe、Notion（Hero 直接放產品 demo）
- **產品即 Hero**：Midjourney、Glossier（讓視覺自己說話）

### 真實轉換數據
- Google：手機用戶 53% 在 3 秒內離開（如果載入慢）
- Michael Aagaard A/B：CTA 放在 below-fold +304% 轉換
- HubSpot：Logo cloud 區塊 +28% 表單填寫率

### 7 個必避反例（Part D）
1. Desktop 用 hamburger menu
2. Splash screen 開場動畫
3. 整頁 parallax 滾動
4. 低對比 CTA 按鈕
5. 5 秒內彈 popup
6. Hero 留白過多
7. 無限捲動沒有 footer

---

## 12 條我們做網站常踩的坑（Part E 速查）

詳見 `Part-E-跨域整合決策規則.md`。摘要：
1. 一開始就鎖死 Design Token，後期改不動
2. RWD 只測 iPhone，沒測 Galaxy / iPad
3. Component 各做各的，最後拼不起來
4. CTA 文案「Submit」「Click here」
5. Hero 影片自動播放沒靜音
6. 把 SEO 等到上線才做
7. Form 沒有 inline validation
8. Image 沒上 lazy load
9. Dark mode 用同一組 color token
10. Loading state 只放 spinner
11. 404 / empty state 沒設計
12. Analytics 上線後才裝

---

## 給整理者的建議用法

**丟進 Obsidian：**
解壓縮整個資料夾到 vault 任意位置 → OB 自動 index → 全文搜尋「Hero」「CTA」「決策樹」「Token」「TASKER」即可

**丟進 Anytype：**
用 markdown import → 7 個 Part 變 7 個 Object → 用 Tag 串成「網站大腦 v1」collection

**丟進 Notion：**
Import → Markdown — 會展開成 7 頁，記得手動建一個 parent page 串起來

**mount 進 LLM context：**
直接塞 `Part-E-跨域整合決策規則.md` + `Part-F-TASKER-接案實戰.md` 兩份，遇到接案問題就有完整決策框架

---

— Aethermetaverse 團隊
