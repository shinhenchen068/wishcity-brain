# Part B · APP UI 模式庫 + 網站→APP 轉換規則

> 研究對象：Revolut、Duolingo、Notion Mobile、Arc Search、Linear Mobile、Cash App、Spotify、Airbnb  
> 設計系統參考：Apple HIG、Material Design 3、Radix UI  
> 近期案例來源：Mobbin、Awwwards Mobile、Eleken、UX Planet

---

## 1. 核心導航模式（5–7 種）

### 1.1 Bottom Tab Bar（底部標籤列）

**定義**  
固定於螢幕底部，顯示 3–5 個頂層導航入口，每個入口以圖示加文字標籤表示。

**適用情境**  
- 有 3–5 個地位相等的頂層功能區（如首頁、探索、通知、個人頁）  
- 使用者需在頂層區域之間頻繁來回切換  
- 單手拇指操作優先（大拇指自然落點在螢幕下半部）

**範例 APP**  
- **Spotify**：Home / Search / Your Library / Premium（底部四標籤，點擊音樂後出現 mini player 浮層）  
- **Airbnb**：Explore / Wishlists / Trips / Messages / Profile  
- **Duolingo**：Learn / Practice / Leaderboard / Quest / Profile（2026 年重新設計後，從不一致的 tab 標頭走向統一框架，[詳見 Duolingo Blog](https://blog.duolingo.com/core-tabs-redesign/)）  
- **Instagram**：Home / Search / Reels / Shop / Profile

**技術規格（Apple HIG）**  
- iOS 18+ 採用 Liquid Glass 背景，允許內容在標籤列下方透視  
- 最多 5 個標籤；超過則出現 More 選項（不建議）  
- 標籤列與 MiniPlayer 等附件可在向下滾動時合併縮小，[參考 Apple Tab Bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)  
- 徽章（Badge）：紅色橢圓顯示數字或驚嘆號，保留給重要通知

**Material Design 3 規格**  
- 用於 compact 寬度（< 600dp）與 medium 寬度（600–839dp）  
- 2025 年 Expressive 更新新增 Flexible 變體，支援較短高度與橫向導航項目，[參考 M3 Navigation Bar](https://m3.material.io/components/navigation-bar/overview)  
- 活躍目的地以對比色 pill 形狀標示

**優點**  
- 一鍵即達頂層區域，操作效率最高  
- 始終可見，使用者不易迷失  
- 符合拇指操作人體工學

**缺點**  
- 佔用 7–10% 螢幕高度  
- 最多只能放 5 個入口，功能複雜的 APP 不適用  
- 不適合深層階層；Revolut 採用「僅主頁面顯示底部導航，深入後消失」策略，[參考 UX Collective](https://uxdesign.cc/navigation-patterns-in-mobile-applications-how-to-make-the-right-choice-fa3c228e5097)

---

### 1.2 Hamburger / Navigation Drawer（抽屜選單）

**定義**  
以三條線圖示（☰）觸發側邊拉出式選單，通常從左側進入，呈現主要或次要導航。

**適用情境**  
- 功能入口超過 5 個，且不需要頻繁切換  
- 具有複雜的內容層級或多帳號管理（如 Gmail 標籤管理）  
- 內容型或工具型 APP，主要互動在當前頁面完成

**範例 APP**  
- **Notion Mobile**：側邊欄呈現工作空間架構（Page tree），可折疊各層頁面  
- **Gmail**：左側抽屜管理標籤、資料夾、帳戶切換  
- **Facebook**：Tab Bar 負責主功能，Hamburger 容納次要功能（saved、events、settings）

**優點**  
- 主畫面保持整潔，不佔用底部空間  
- 可容納更多導航選項與帳號切換

**缺點**  
- 功能被隱藏，使用者探索率下降  
- 頂部位置在大螢幕裝置上難以單手觸及  
- Facebook 內部實驗顯示，改為 Bottom Tab 後參與度顯著提升（被業界廣泛引用的教訓）

---

### 1.3 Hub-and-Spoke（輪轂輻條）

**定義**  
以中心頁（Hub）連接各功能模組（Spoke），使用者從中心出發，完成任務後返回中心。

**適用情境**  
- 任務型 APP，每個任務相對獨立（如金融轉帳、電商結帳）  
- 使用者旅程為：選擇目的地 → 完成任務 → 回到中心

**範例 APP**  
- **Cash App**：首頁儀表板 → 轉帳、接收、Invest、Bitcoin 等各功能，完成後回首頁  
- **Revolut**：模組化首頁 Dashboard → 各金融功能（Vault、Analytics、Card Controls）  
- **Duolingo（課程模式）**：技能地圖首頁 → 單一課程 → 完成後返回地圖

**優點**  
- 使用者心智模型清晰，「我在哪」的定位感強  
- 適合需要明確起點與終點的任務流程

**缺點**  
- 任務間切換需回到 Hub，效率較低  
- Hub 頁面設計壓力大，必須清楚展示所有路徑

---

### 1.4 Card Stack / Swipe Deck（卡片堆疊）

**定義**  
一次顯示一張卡片，使用者以左右滑動決策（接受/拒絕）或以上下滑動切換內容。

**適用情境**  
- 需要使用者對單一項目做出二元決策（接受 / 跳過）  
- 單一焦點瀏覽體驗，不需同時比較多項

**範例 APP**  
- **Tinder**：左滑拒絕、右滑接受，標誌性決策機制  
- **Arc Search**：Browse for Me 結果以卡片方式呈現，左滑返回結果頁  
- **Spotify（每日推薦新音樂）**：垂直滑動切換歌曲

**優點**  
- 互動感強，決策路徑極簡  
- 單一焦點讓使用者完整關注當前項目

**缺點**  
- 缺乏全局視野，無法快速比較  
- 不適合資訊密度高的內容

---

### 1.5 Full-Screen Navigation（全螢幕選單）

**定義**  
點擊觸發後，選單覆蓋全螢幕或佔大部分螢幕，呈現豐富的視覺化選項。

**適用情境**  
- 複雜的多層級菜單，且視覺化選項比文字列表更有效  
- 電商類目導航、生活風格 APP 的品類瀏覽

**範例 APP**  
- **Airbnb（Explore 頁面）**：大圖 + 類別 Grid，點擊後全螢幕進入搜尋流程  
- **Nike**：類別全螢幕選單

**優點**  
- 設計彈性大，可加入圖片、層級、描述文字  
- 適合引導探索型使用者

**缺點**  
- 覆蓋主內容，使用者短暫失去定位感  
- 頻繁導航時，每次都要打開大菜單效率低

---

### 1.6 Bottom Sheet（底部浮層）

**定義**  
從螢幕底部向上滑出的半遮蓋或全遮蓋面板，用於顯示情境相關的選項或詳情。

**適用情境**  
- 需要使用者對當前內容做操作（分享、篩選、排序）  
- 詳情頁的補充資訊，不值得切換至全新頁面  
- 操作確認（刪除、重置）

**範例 APP**  
- **Airbnb**：地圖 Pin 點擊後從底部浮出房源簡介卡片  
- **Cash App**：轉帳確認、金額輸入  
- **Linear**：Issue 快速操作（assign、status change）

**設計注意**  
根據 [Nielsen Norman Group](https://www.nngroup.com/articles/bottom-sheet/) 研究，Bottom Sheet 展開至全螢幕時，使用者容易誤以為是普通頁面，嘗試使用返回手勢（但部分 Bottom Sheet 不支援）。需配合清楚的關閉把手（handle）或關閉按鈕。

**優點**  
- 保持上下文，不需切換頁面  
- 可逐步展開（peek → half → full）

**缺點**  
- 展開至全螢幕時容易與頁面混淆  
- 多層 Bottom Sheet 堆疊會造成混亂

---

### 1.7 Gesture-First Navigation（手勢優先導航）

**定義**  
以手勢（邊緣滑動、下拉、長按）作為主要導航手段，減少或消除可見按鈕。

**適用情境**  
- 需要最大化內容顯示空間的 APP（閱讀、媒體播放）  
- 使用者熟悉度高、有精熟意圖的工具型 APP

**範例 APP**  
- **Arc Search（iOS）**：「從任意位置左滑返回」，不需右上角按鈕；下拉刷新；[參考 Arc Help](https://resources.arc.net/hc/en-us/articles/20887042551831-Arc-for-iOS-Android-Arc-Search)  
- **Instagram Stories**：左右滑動切換故事，上滑看詳情  
- **iOS 系統**：iOS 26 開始，返回手勢可從螢幕任意位置觸發（非僅左緣）

**優點**  
- 螢幕最大化，沉浸感強  
- 快速熟悉後操作效率高

**缺點**  
- 可發現性低（不適合新使用者）  
- 必須保留視覺備援（按鈕）以確保可及性  
- 需避免與系統手勢衝突（詳見第 3 章）

---

## 2. 常見頁面模板

### 2.1 列表頁（List / Feed / Grid / Card Stack）

#### Feed（時間流/動態牆）
**典型結構**
```
[頂部 Tab 或篩選器]
[無限滾動列表] ← 每項：頭像 + 標題 + 摘要 + 操作按鈕
[底部 Tab Bar]
```
**互動模式**：下拉刷新（Pull to Refresh）、無限滾動（Infinite Scroll）、向左/右滑動揭露快速操作（Swipe Actions）  
**可複用 Token**：`card-radius: 12px`、`card-shadow: 0 2px 8px rgba(0,0,0,0.1)`、`list-item-height: 72–88dp`、`meta-text: caption/12sp`

#### Grid 網格
**適用**：以視覺決策為主、商品相似度高的內容（服裝電商、圖片收藏）  
**典型結構**：2 欄（商品）、3 欄（Instagram 個人頁）、瀑布流（Pinterest）  
**決策規則**：「Grid 看圖，List 看字」——當使用者需要文字資訊來做決策，選 List；純視覺比較選 Grid，[參考 UX Planet](https://uxplanet.org/mobile-ux-design-list-view-and-grid-view-8f129b56fd5b)  
**可複用 Token**：`grid-gap: 2–4px`（密集）或 `8–12px`（寬鬆）、`aspect-ratio: 1:1`（正方）或 `3:4`（垂直圖）

#### Card Stack（卡片組）
**適用**：Onboarding 步驟、單一焦點瀏覽（餐廳推薦、求職卡片）  
**互動模式**：水平滑動翻頁、Page Indicator 小點顯示位置

---

### 2.2 詳情頁

#### 媒體型（Media Detail）
**場景**：Spotify 歌單、Airbnb 房源、YouTube 影片  
**典型結構**
```
[Hero 大圖/影片（可全螢幕）]
[標題 + 評分 + 基本 meta]
[主 CTA：播放/預訂/下載]
[Tab 切換：詳情 / 評論 / 相關]
[相關內容橫向 Scroll Row]
```
**互動模式**：上滑揭露更多、橫向捲動相關推薦、長按出現快速操作（加入播放清單、分享）

#### 資料型（Data Detail）
**場景**：Revolut 交易詳情、Linear Issue 詳情  
**典型結構**
```
[頂部 Back + 標題]
[狀態 Badge + 時間]
[Key-Value 資料列（金額、狀態、備注）]
[可展開的詳細資訊區塊]
[底部操作列：次要操作按鈕群]
```
**互動模式**：各 Section 可獨立折疊、敏感資料可遮蓋（點擊顯示）

#### 操作型（Action Detail）
**場景**：Cash App 轉帳流程、Airbnb 預訂確認  
**典型結構**
```
[操作摘要卡片（轉給誰、多少錢）]
[費率/手續費計算顯示]
[主 CTA：Sticky Bottom Button]
[安全說明文字（小字）]
```
**互動模式**：Sticky CTA 隨滾動固定在底部；確認前有「確認詳情」步驟作為安全摩擦  
**可複用 Token**：`sticky-cta-height: 80dp`（含 safe area）、`cta-color: primary`

---

### 2.3 設定頁（Settings）

**典型結構**：分組的 List（UITableView / M3 List），每組有 Section Header  
```
[個人資料摘要卡片]
--- 帳戶 ---
[電子郵件]  [箭頭 →]
[密碼與安全]  [箭頭 →]
--- 通知 ---
[推播通知]  [Toggle ⚡]
[電子郵件通知]  [Toggle]
--- 其他 ---
[關於 / 版本號]
[登出]  [危險色]
```
**互動模式**：Toggle（即時生效，無需儲存按鈕）；破壞性操作（刪除帳號、登出）用紅色文字 + 確認彈窗  
**設計重點**：Linear 2026 年起可自訂底部工具列，把常用的 Projects / Initiatives 固定在設定中，[參考 Linear Changelog](https://linear.app/changelog/2026-01-22-customize-your-navigation-in-linear-mobile)

---

### 2.4 首頁 / 儀表板（Home / Dashboard）

**模式一：任務型 Dashboard（Cash App / Revolut）**
```
[帳戶餘額大數字（主視覺焦點）]
[快速操作按鈕列：Send / Receive / Invest]
[最近交易 Feed]
[模組化 Widget 區（可自訂）]
```
**Revolut 設計特點**：模組化佈局 + 清晰視覺層級 + 帶趣味性的目標與獎勵展示，建立信任感，[參考 Oddit](https://oddit.co/blogs/fresh-takes/ux-case-study-examples)

**模式二：探索型 Dashboard（Airbnb / Spotify）**
```
[搜尋列（永遠可見）]
[個人化推薦橫向滾動 Row]
[編輯精選大 Hero Card]
[類別 Grid（旅行類型 / 音樂類型）]
[最近瀏覽 / 繼續收聽]
```
**Spotify 設計特點**：動態首頁根據使用行為即時重排；轉場平滑；焦點永遠在「正在播放」或「即將播放」

**可複用 Token**：`section-title: 18–20sp bold`、`section-margin: 24dp`、`horizontal-scroll-padding: 16dp`

---

### 2.5 Onboarding 流程

**結構模式：Value Proposition + Personalization + Action**

```
[1. 歡迎頁（3–5 張 Swipe Cards，展示核心價值）]
    ↓ 跳過 或 繼續
[2. 個人化問題（1–2 個問題，答案真的影響體驗）]
    ↓
[3. 帳號建立（名字 → Email → 密碼，各佔一頁）]
    ↓
[4. 權限請求（先解釋為何需要，再觸發系統彈窗）]
    ↓
[5. 第一個有意義的操作（First Value Action）]
```

**Duolingo 反常規模式（Inverted Onboarding）**  
直接讓使用者完成第一堂課 → 課後才詢問「建立帳號以儲存進度？」。這個順序改變被 Duolingo 設計團隊公開稱為對早期留存率最高影響的改變之一，[參考 UXCam](https://uxcam.com/blog/10-apps-with-great-user-onboarding/)

**最佳實踐**  
- 保持在 3–5 個步驟；顯示進度指示器（「第 2 步，共 4 步」）  
- 「先體驗，再註冊」可將啟動率提升 10–30%  
- 延遲索取通知/位置權限，至少等到使用者理解價值後再問，[參考 Webisoft](https://webisoft.com/articles/mobile-onboarding-best-practices/)

---

### 2.6 登入 / 註冊（Auth Flow）

**典型結構（現代 APP）**
```
[App Logo + Tagline]
[「繼續使用 Apple 登入」← 最顯眼]
[「繼續使用 Google 登入」]
[分隔線 ─── 或 ───]
[Email 登入（次要入口）]
[新使用者：建立帳號連結]
```
**Biometric 啟用時機**：首次登入後詢問；成功登入後出現「啟用 Face ID / 指紋，下次更快進入？」。不強制。系統提示由 iOS（Face ID & Touch ID API）/ Android（Biometric Prompt）控制，不可自訂，[參考 Orbix Studio](https://www.orbix.studio/blogs/biometric-authentication-app-design)

**Revolut 安全模式**：高風險操作（大額轉帳、修改帳號資料）追加生物辨識或 PIN 確認；日常操作（查看餘額）無需額外驗證——「對的時機加摩擦」原則

---

### 2.7 空狀態（Empty State）

**三種類型**

| 類型 | 情境 | 設計目標 |
|------|------|---------|
| 首次使用（First-Time Use） | 剛註冊，沒有任何資料 | 教學 + 激勵 + 單一 CTA |
| 搜尋無結果 | 過濾條件過嚴或拼字錯誤 | 告知原因 + 提供修正路徑 |
| 完成清空（Celebratory） | Inbox Zero、完成所有任務 | 正向強化 + 微動畫慶祝 |

**設計規則**
- 回答「為什麼是空的？使用者該做什麼？」兩個問題  
- 提供明確 CTA（「建立你的第一個 Issue」而非「尚無資料」）  
- 品牌插圖或微動畫增加親和感  
- 不要用「No data found」——太冷漠，[參考 Setproduct](https://www.setproduct.com/blog/empty-state-ui-design)

---

## 3. 手勢互動邏輯

### 3.1 iOS 標準手勢

| 手勢 | 標準動作 | 注意事項 |
|------|---------|---------|
| **Tap（點擊）** | 啟動控件、選取項目 | 觸控目標最小 44×44pt（Apple 建議） |
| **Swipe Left/Right（水平滑動）** | 揭露操作（郵件刪除/封存）、切換頁面 | 若 APP 內橫滑已被使用，需避免衝突 |
| **Swipe from Left Edge** | 返回上一頁（Back Navigation） | iOS 26 起可從螢幕任意位置觸發，[參考 MacRumors](https://www.macrumors.com/2025/06/10/ios-26-tweaks-swipe-back-gesture/) |
| **Pull Down（下拉）** | 刷新內容（Pull to Refresh） | 只在可刷新的列表使用 |
| **Pull Down（模態頁）** | 關閉 Modal / Sheet | 系統手勢，應用保持一致 |
| **Long Press（長按）** | 顯示上下文選單（Context Menu）、進入編輯模式 | 搭配觸覺回饋（Haptic Feedback） |
| **Double Tap（雙擊）** | 縮放、讚（Instagram）、主要動作（Apple Watch） | 避免與系統輔助功能衝突（Zoom）|
| **Pinch（捏合）** | 縮放視圖或內容 | 是標準手勢，應在地圖、圖片查看器中支援 |
| **Three-Finger Swipe Left** | 系統撤銷（Undo） | 不要在 APP 內重複定義此手勢 |
| **Shake** | 撤銷 | 可讓使用者在設定中關閉 |

**來源**：[Apple Human Interface Guidelines – Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)

---

### 3.2 Android 標準手勢

| 手勢 | 標準動作 |
|------|---------|
| **Swipe Up from Bottom Edge** | 返回主畫面（Home） |
| **Swipe Right from Left Edge** | 返回上一頁（Back，等同 iOS 左滑返回） |
| **Swipe Up（Hold）from Bottom** | 顯示最近應用 |
| **Long Press on App Icon** | 快速操作 / App Shortcuts |
| **Predictive Back Gesture** | Android 13+ 支援預覽式返回動畫 |

**`setSystemGestureExclusionRects` API**：若 APP 有從左緣滑出的側邊欄，需用此 API 宣告排除區域，避免與系統返回手勢衝突，[參考 LinkedIn Technical Guide](https://www.linkedin.com/pulse/implementing-gesture-navigation-android-apps-shubham-sorathiya-wisfe)

---

### 3.3 避免衝突的黃金規則

1. **平台優先原則**：iOS 用 iOS 慣例，Android 用 Material Design 慣例。不要跨平台強搬手勢（例如在 Android 上強制模仿 iOS 左邊緣返回）。

2. **系統手勢禁區**：
   - iOS：不要攔截螢幕左右邊緣的滑動（系統用於返回 / Edge Swipe），不要用滾動手上翻作為 Back。
   - Android：不要攔截底部邊緣上滑（Home）或左邊緣右滑（Back），除非使用 `setSystemGestureExclusionRects` 明確排除。
   - 不要攔截 iOS Three-Finger Swipe（Undo/Redo）。
   - 不要用滾動手勢（Roll Wrist）在 visionOS 中自定義動作。

3. **不得唯一化（No Exclusive Gestures）**：任何重要功能都必須有「備援入口」（按鈕、選單）。手勢只作為加速快捷，不作為唯一路徑。

4. **一致性原則**：若左滑在 APP 某處代表刪除，所有列表的左滑都應代表刪除，[參考 Sidekick Interactive](https://www.sidekickinteractive.com/designing-your-app/gesture-navigation-in-mobile-apps-best-practices/)

5. **回饋原則**：觸覺回饋（Haptic）+ 視覺動畫雙確認。特別是長按、滑動刪除這類隱形手勢，必須有明確的進行中反饋。

6. **觸控目標最小尺寸**：
   - iOS：44×44 points
   - Android：48×48 dp（[LinkedIn](https://www.linkedin.com/advice/1/how-do-you-avoid-accidental-taps-swipes-mobile-interfaces)）

7. **輔助功能衝突**：iOS VoiceOver、Zoom 等輔助功能使用多指手勢，APP 自訂多指手勢前必須測試輔助模式下的相容性，[參考 Create with Swift](https://www.createwithswift.com/navigating-pitfalls-the-dos-and-donts-of-gestural-interfaces/)

---

## 4. ⭐ 網站→APP 轉換 Checklist

> 格式：**決策點** → **判斷規則** → **範例**

---

### 決策點 1：Navigation — Top Nav → 底部導航還是 Hamburger？

**問題**：網站頂部有 6 個導航項目，APP 應該怎麼對應？

**規則**
1. **3–5 個高頻頂層功能** → Bottom Tab Bar（首選）
2. **超過 5 個，但其中 3–4 個是核心** → Bottom Tab 放核心，Hamburger 放次要
3. **功能深且層次複雜** → Hamburger Drawer 搭配 Top Navigation Bar（輔助層級標題）
4. **混合模式**：Facebook / Gmail 模型：Tab Bar 頂層 + Hamburger 二級功能

**Aethermetaverse 對應建議**  
若網站 Top Nav 有「首頁 / 探索 / 專案 / 關於 / 聯絡」5 項，APP 版本應把「首頁 / 探索 / 專案」放 Bottom Tab（高頻），「關於 / 聯絡」移入 Profile Tab 底部設定區，或 Hamburger 次級位置。

**範例**  
[Revolut](https://www.eleken.co/blog-posts/mobile-ux-design-examples) 選擇底部三個主入口（Home / Payments / Hub），次要功能進入各頁面內部或設定。

---

### 決策點 2：Hero Section — 網站長 Hero → APP Onboarding 還是直接首頁？

**問題**：網站首頁有全螢幕 Hero + Tagline + CTA，APP 版本怎麼處理？

**規則**
- **現有使用者**（已登入）→ 直接進入 Dashboard / 首頁，不再顯示行銷 Hero
- **新使用者**（首次開啟）→ Onboarding 替代 Hero，但要精簡至 3–5 步
- **Hero 的內容是行銷文案** → APP 不需要，刪除。APP 使用者是已下載者，需要的是「快速看到價值」
- **Hero 有功能性元素**（搜尋框、CTA 按鈕）→ 提取這些元素成為 APP 首頁的主要元件

**範例**  
Airbnb 網站有巨大搜尋 Hero，APP 版本則直接在首頁頂部放一個精簡搜尋欄，Hero 轉化為「大圖背景輪播 + 即時推薦卡片」。

---

### 決策點 3：資訊密度 — 網站一屏多區塊 → APP 拆成幾屏？

**問題**：網站首頁有 5 個 Section（Hero / Features / Testimonials / Pricing / CTA），APP 怎麼分配？

**規則**  
- **APP 的「一屏」定義**：使用者不需要滾動即可看到的內容區域
- **每屏一個核心目的**：不要在同一屏混合「展示功能」和「引導購買」
- **滾動 vs. 分屏**：APP 不適合水平分屏（除非 Onboarding Swipe Cards）；垂直滾動 Section 是主流
- **資訊密度降低規則**：
  - 桌面 1 欄 = APP 1 個全寬 Section（保留，但簡化文字）
  - 桌面 2 欄對比 = APP 上下排列或 Horizontal Scroll Row
  - 桌面表格資料 = APP 單欄 Key-Value 列表
- **砍掉 30% 文字**：APP 使用者在行動中，沒有耐心讀長段落

**範例**  
[The Skins Factory](https://www.theskinsfactory.com/uiux-design-blog/fintech-ui-ux-design) 指出：「行動裝置上，需要三次點擊才能完成的桌面任務，APP 應該只需一次點擊。」

---

### 決策點 4：CTA — 網站按鈕 → APP Sticky CTA 還是浮層？

**問題**：網站有多個「立即購買」「開始使用」按鈕散佈頁面，APP 怎麼設計？

**規則**

| 情境 | APP 對應 |
|------|---------|
| 單頁主 CTA（結帳確認、立即預訂）| Sticky Bottom Button（全寬，高 56dp，貼近安全區） |
| 創建類動作（新增 Issue、發文）| Floating Action Button（FAB，右下角，直徑 56dp） |
| 情境 CTA（詳情頁「預訂」）| 嵌入頁面內，隨滾動消失後改為 Sticky |
| 破壞性操作 CTA（刪除、取消）| 紅色文字按鈕，置於頁面底部，遠離主 CTA |
| 頁面內次要 CTA | Outlined Button 或 Text Button |

**Sticky CTA 安全距離**：底部 CTA 容器需包含 `safeAreaInsets.bottom`（iOS Home Indicator 高度 = 34pt）確保不被遮擋。

**範例**  
Cash App 轉帳流程：金額輸入完成後，「Pay」按鈕固定底部，全綠色全寬，[參考 Page Flows](https://pageflows.com/ios/products/cash-app/)。

---

### 決策點 5：Form — 網站長表單 → APP 怎麼分步驟？

**問題**：網站的「開始使用」表單有 8 個欄位（姓名 / Email / 密碼 / 公司 / 職位 / 電話 / 地址 / 偏好設定），APP 版本應該？

**規則**
- **每步驟最多 2–3 個欄位**（理想是 1 個），避免鍵盤彈出遮擋多個欄位
- **使用進度條**：「第 2 步，共 4 步」減少放棄率
- **延遲非必要欄位**：先收集名字 + Email + 密碼即可建帳號；公司/職位等放到「設定完善頁」
- **利用 APP 原生能力**：
  - Email 欄位 → 自動帶出 Keyboard Type 為 `emailAddress`（啟用 `@` 鍵）
  - 電話 → `phoneNumber` keyboard
  - 密碼 → 支援 Password AutoFill（iOS Keychain / Android Autofill）
  - 地址 → 優先用系統地圖 API 搜尋，避免手動輸入
- **放棄率規律**：表單每增加一個必填欄位，放棄率增加約 11%（行業估計）

**範例**  
Airbnb 將 Onboarding 表單拆成「輸入名字→下一步」「輸入生日→下一步」「輸入Email→下一步」——每屏只問一件事，[參考 Diginnovators](https://www.diginnovators.com/blog/15-best-onboarding-flow-examples/)。

---

### 決策點 6：動效 — 網站滑動敘事 → APP 的微互動

**問題**：網站有 ScrollTrigger 動畫（滾動觸發的段落飛入、圖表計數），APP 應該怎麼對應？

**規則**
- **取消滾動觸發的大型敘事動畫**：APP 中使用者不會慢速滾動觸發故事，他們快速掃視
- **改用頁面轉場動畫**：進入詳情頁時的 Hero 圖片 Shared Element Transition（Airbnb / Google Maps 的定義式過場）
- **微互動清單**：

| 觸發時機 | 微互動設計 |
|---------|---------|
| 按鈕點擊確認 | Scale down 0.97 + Haptic（輕震）|
| 資料載入完成 | Fade in + Slide up 8dp |
| 任務完成（如「已發送」）| 綠色勾 + Confetti 粒子（選用）|
| 下拉刷新 | 自訂 Pull-to-refresh 圖示動畫 |
| Tab 切換 | 底部 Tab indicator 平滑移動 |
| Error 狀態 | 輸入框 Shake 動畫 + 紅色邊框 |

- **動效時長規則**：進入動畫 200–300ms，退出動畫 150–200ms；超過 500ms 會感覺卡頓
- **`prefers-reduced-motion` 對應**：iOS 無障礙「減少動態效果」設置時，所有動畫應退化為淡入淡出

**範例**  
Linear Mobile 使用「即時狀態變化 + 輕量轉場」，沒有炫技動畫，但每個操作都有即刻視覺回饋，[參考 Eleken](https://www.eleken.co/blog-posts/mobile-ux-design-examples)。

---

### 決策點 7：內容深度 — 網站 SEO 內容 → APP 是否需要？

**問題**：網站有大量 SEO 落地頁、Blog 文章、詳細說明文字，APP 要搬嗎？

**規則**
- **APP 不需要 SEO 文字**：APP 不被搜尋引擎索引（Deep Link 除外），長段說明文字意義不大
- **保留使用情境的說明**：在使用功能前的說明（「為什麼需要你的生日？」）必須保留，但要大幅精簡
- **文件 / 幫助中心**：不建議在 APP 內大量複製，改為連結至手機瀏覽器的 Help Center 或 in-app WebView
- **Landing Page 的功能賣點**：網站用長文描述，APP 改為「互動式 Feature Discovery」（使用時動態出現 Tooltip，而非靜態頁面）
- **法律條款 / 隱私政策**：必須保留（App Store / Play Store 要求），但可以 WebView 呈現

**範例**  
Notion 網站有大量「Notion vs. 競品」比較頁，APP 完全不存在；APP 的功能說明只出現在 Onboarding 或空狀態的單行提示。

---

### 決策點 8：載入體驗 — 網站 Lazy Load → APP Skeleton Screen

**問題**：網站用 Intersection Observer 做圖片懶載入，APP 應用什麼策略？

**規則**

| 情境 | 建議策略 |
|------|---------|
| 列表頁初次載入（1–3 秒）| Skeleton Screen（灰色佔位，帶動畫）|
| 短暫等待（< 1 秒）| 什麼都不顯示，或 Inline Spinner |
| 用戶主動觸發操作（「提交」）| Button 轉為 Loading 狀態（防止重複點擊）|
| 下拉刷新 | Pull-to-refresh 指示器 |
| 圖片載入 | 先顯示模糊縮圖（BlurHash / ThumbHash），完成後 fade in |
| 分頁載入 | 滾動到底部顯示 Skeleton Row（而非 Spinner）|

**Skeleton Screen vs. Spinner 選擇原則**  
「結構化內容（列表、卡片）」→ Skeleton；「不確定時長的操作」→ Spinner；「已知時長的進度」→ Progress Bar，[參考 LogRocket Blog](https://blog.logrocket.com/ux-design/skeleton-loading-screen-design/)

**APP 原生優勢**：可用 `URLCache` / `NSCache` 預先快取最近瀏覽資料，下次開啟直接顯示舊資料，後台靜默刷新，實現「零等待」體驗。

---

### 決策點 9：Auth — 網站社群登入 → APP 生物辨識整合

**問題**：網站有「Google 登入 / GitHub 登入 / Email 登入」，APP 應該怎麼設計？

**規則**

**登入順序優先級（APP 版）**：
1. **Sign in with Apple**（iOS 必須提供，若有第三方登入）→ 最顯眼位置
2. **Google Sign In** → 第二
3. **Email / Password** → 分隔線以下
4. **Biometric（生物辨識）** → 不在登入頁，而是登入成功後主動詢問「是否啟用」

**生物辨識啟用流程**：
```
[首次成功登入] 
   ↓
[彈出 Bottom Sheet：「用 Face ID 快速登入？」+ 說明文字 + 「啟用」/ 「稍後再說」]
   ↓
[後續每次：自動彈出系統 Face ID / Touch ID prompt（iOS）或 Biometric Prompt（Android）]
```

**禁止做的事**：
- 不可強制要求生物辨識（必須保留密碼/PIN 備援）
- 不可自訂系統生物辨識 UI（Apple/Google 要求使用系統級 Prompt）
- 高風險操作（轉帳 > 某閾值）應再次要求生物驗證，[參考 Orbix Studio](https://www.orbix.studio/blogs/biometric-authentication-app-design)

**範例**  
Revolut：日常使用 Biometric 快速進入，但修改帳戶設定或大額轉帳需要 PIN 確認——「有區別的安全摩擦」。

---

### 決策點 10：通知 — 網站 Email → APP Push Notification 設計

**問題**：網站目前用 Email 做所有溝通（週報 / 交易確認 / 系統公告），APP 版本如何規劃通知策略？

**規則**

**Email vs. Push 分工**：

| 訊息類型 | 建議通道 |
|---------|---------|
| 即時事件（轉帳成功、有人@你）| Push（行動優先） |
| 交易確認 / 收據 | Email（使用者可能需要之後查找） |
| 時間敏感提醒（付款即將到期）| Push + Email 雙發 |
| 行銷活動 / 週報 | Email（在 APP 設定中可選擇 Push）|
| 安全警報（異常登入）| Push + Email 雙發（重要性最高）|

**Push Notification 設計原則**：
- **只在有價值時才推**：Push 的平均開啟率約 20%（遠高於 Email 的 2%），[參考 Venn Apps](https://www.vennapps.com/blog/push-notifications-vs-email)，但濫推會導致使用者直接關閉通知權限
- **個人化**：針對使用者行為的通知比通用通知效果高 4 倍
- **時機**：9–11 AM 或 6–8 PM 效果最佳；避免深夜推送（除非是使用者設置的重要警報）
- **索取通知權限時機**：完成 Onboarding 後，在使用者第一次遇到「通知有價值」的場景時才詢問（如「轉帳完成！是否開啟通知以追蹤未來轉帳？」），而非 APP 啟動時立即詢問
- **通知分類 (iOS NotificationCategory)**：讓使用者在系統設定中精細控制各類通知，而非全開全關

---

### 決策點 11：資訊架構 — 網站的多欄佈局 → APP 單欄縱向流

**問題**：網站在 1440px 上有三欄佈局（Side Nav + Main Content + Right Panel），APP 如何重新架構？

**規則**
- **Side Nav** → Bottom Tab Bar 或 Hamburger（已於決策點 1 討論）
- **Main Content** → 全寬（去除左右 padding 浪費，改為 16dp 側邊距）
- **Right Panel（相關推薦、快速操作）** → 轉為頁面底部的 Related Section 或獨立 Tab
- **浮動快捷工具列** → 轉為 FAB 或底部工具列（Bottom App Bar）
- **Hover 效果** → APP 不存在 hover，改為 Long Press Context Menu

**範例**  
Notion 桌面版有三欄（WorkspaceTree / Content / Properties），APP 版將左欄變為側滑抽屜，Properties 面板變為點擊標題後出現的 Bottom Sheet，主體只剩內容編輯區。

---

### 決策點 12：搜尋入口 — 網站搜尋框 → APP 搜尋體驗

**問題**：網站頂部有全寬搜尋框，APP 搜尋框應該怎麼放？

**規則**
- **高頻搜尋 APP**（Airbnb、電商）→ 搜尋框放首頁最顯眼位置，點擊後全螢幕搜尋介面
- **輔助功能搜尋 APP** → 搜尋圖示放 Bottom Tab 或頂部右上角
- **搜尋 UX 差異**：
  - 網站：輸入後按 Enter 載入結果頁
  - APP：邊輸入邊即時顯示建議（Typeahead），減少確認步驟
  - iOS 可在 Bottom Tab 最右加 Search Tab（Apple HIG 建議）
- **Arc Search 設計**：搜尋是 APP 唯一入口，底部搜尋欄始終存在，簡化到極致，[參考 Freethink](https://www.freethink.com/consumer-tech/arc-search-app)

---

## 5. 設計 Token 速查表

以下為可直接套用至 APP 設計系統的基礎 Token：

```
/* 間距系統（4px 基礎格） */
--space-xs: 4px
--space-sm: 8px
--space-md: 16px
--space-lg: 24px
--space-xl: 32px
--space-2xl: 48px

/* 圓角 */
--radius-sm: 8px      /* 小元件（標籤、Badge）*/
--radius-md: 12px     /* 卡片 */
--radius-lg: 16px     /* Sheet、大卡片 */
--radius-xl: 24px     /* Modal */
--radius-full: 9999px /* Pill、Avatar */

/* 觸控目標 */
--touch-min: 44px     /* iOS 最小（44×44pt）*/
--touch-android: 48px /* Android 最小（48×48dp）*/

/* 底部導航安全距離 */
--bottom-nav-height: 56px
--safe-area-bottom: env(safe-area-inset-bottom) /* iOS Home Indicator */
--sticky-cta-padding: calc(16px + env(safe-area-inset-bottom))

/* 字型比例（iOS SF Pro / Android Roboto 基礎）*/
--text-xs: 12px    /* Caption */
--text-sm: 14px    /* Secondary */
--text-md: 16px    /* Body */
--text-lg: 18px    /* Subheading */
--text-xl: 20px    /* Heading */
--text-2xl: 24px   /* Title */
--text-3xl: 32px   /* Display */

/* 動效時長 */
--duration-fast: 150ms   /* 退出動畫、hover */
--duration-default: 250ms /* 進入動畫、彈窗 */
--duration-slow: 400ms   /* 頁面轉場 */
--ease-standard: cubic-bezier(0.2, 0, 0, 1) /* Material 標準緩動 */
--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1) /* 彈性效果 */
```

---

## 6. 參考來源索引

| 來源 | 主要參考內容 |
|------|------------|
| [Apple HIG – Tab Bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) | Tab Bar 規格、iOS 標準 |
| [Apple HIG – Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures) | iOS 手勢完整表、自訂手勢規則 |
| [Apple HIG – Progress Indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators) | Loading 指示器規格 |
| [Material Design 3 – Navigation Bar](https://m3.material.io/components/navigation-bar/overview) | M3 底部導航規格（2025 Expressive 更新）|
| [Duolingo Blog – Core Tabs Redesign](https://blog.duolingo.com/core-tabs-redesign/) | Tab 設計決策、一致性與目的性平衡 |
| [Linear Changelog – Custom Navigation](https://linear.app/changelog/2026-01-22-customize-your-navigation-in-linear-mobile) | Mobile 底部工具列自訂化 |
| [NN/G – Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/) | Bottom Sheet UX 陷阱 |
| [Eleken – Mobile UX Examples](https://www.eleken.co/blog-posts/mobile-ux-design-examples) | Revolut、Linear、Cash App、Spotify 案例 |
| [UXCam – App Onboarding](https://uxcam.com/blog/10-apps-with-great-user-onboarding/) | Onboarding 最佳實踐、Duolingo 反常規模式 |
| [Orbix Studio – Biometric UX](https://www.orbix.studio/blogs/biometric-authentication-app-design) | 生物辨識設計規則 |
| [Venn Apps – Push vs Email](https://www.vennapps.com/blog/push-notifications-vs-email) | Push 與 Email 通知效能對比 |
| [LogRocket – Skeleton Loading](https://blog.logrocket.com/ux-design/skeleton-loading-screen-design/) | Skeleton Screen 設計指南 |
| [Setproduct – Empty State](https://www.setproduct.com/blog/empty-state-ui-design) | 空狀態設計規則 |
| [MacRumors – iOS 26 Back Gesture](https://www.macrumors.com/2025/06/10/ios-26-tweaks-swipe-back-gesture/) | iOS 26 新手勢行為 |
| [Sidekick Interactive – Gesture Best Practices](https://www.sidekickinteractive.com/designing-your-app/gesture-navigation-in-mobile-apps-best-practices/) | 手勢設計通則 |
| [Arc Search Help](https://resources.arc.net/hc/en-us/articles/20887042551831-Arc-for-iOS-Android-Arc-Search) | Arc Search 手勢優先導航 |
| [Sthambh – Website to App](https://www.sthambh.com/blog/how-to-convert-a-responsive-website-into-a-mobile-app-a-step-by-step-guide/) | 網站轉 APP 架構決策 |
| [The Skins Factory – Fintech Mobile UX](https://www.theskinsfactory.com/uiux-design-blog/fintech-ui-ux-design) | 行動裝置資訊密度原則 |
| [UX Collective – Navigation Patterns 2023](https://uxdesign.cc/navigation-patterns-in-mobile-applications-how-to-make-the-right-choice-fa3c228e5097) | 各類 APP 導航模式深度分析 |
| [365Crea – Navigation Patterns 2024](https://365crea.com/2024/09/05/essential-mobile-app-navigation-patterns-elevating-user-experience-with-effective-design/) | Tab Bar、Drawer、FAB 範例 |
| [Spotify – Tablet Redesign](https://newsroom.spotify.com/2026-04-16/new-tablet-app-experience/) | Spotify 多裝置導航策略 |
| [Oddit – UX Case Studies](https://oddit.co/blogs/fresh-takes/ux-case-study-examples) | Revolut、Duolingo、Spotify 設計案例 |
