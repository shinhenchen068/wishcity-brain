# Part C：Component 模式庫 + Design Token 多套方向提案
## Aethermetaverse 網站大腦研究專案

> 研究資料來源：[shadcn/ui](https://ui.shadcn.com)、[Radix UI](https://www.radix-ui.com)、[Magic UI](https://magicui.design)、[Aceternity UI](https://ui.aceternity.com)、[Tailwind CSS Flowbite](https://flowbite.com)、[Vercel Design System](https://vercel.com/geist/colors)、[Muzli Dark Mode Guide](https://muz.li/blog/dark-mode-design-systems-a-complete-guide-to-patterns-tokens-and-hierarchy/)

---

## Part C-1：Component 模式庫

### 概覽：工具庫定位

| 工具庫 | 定位 | 最強項 | 動畫層 |
|--------|------|--------|--------|
| [shadcn/ui](https://ui.shadcn.com) | 可複製貼上的無樣式基礎元件 | Form、Dialog、DataTable | 無（靠 Radix primitive） |
| [Radix UI](https://www.radix-ui.com/primitives) | 無障礙設計的原語（primitive） | Modal、Select、Tooltip 的 a11y | 無 |
| [Magic UI](https://magicui.design) | 動效特效元件庫 | Hero 背景特效、文字動畫 | Framer Motion + CSS |
| [Aceternity UI](https://ui.aceternity.com) | 視覺震撼的落地頁元件 | Hero beams、Parallax、Spotlight | Framer Motion |
| Tailwind UI | 企業級 UI block | 所有類型的完整 block | 純 CSS transition |

---

## 1. Hero Section（文字排版 + 背景 + CTA）

### 核心結構

```pseudo
<section class="[hero-wrapper]">
  <!-- 背景層（optional）-->
  <div class="[bg-layer]" aria-hidden="true">
    {背景元素：漸層 / 粒子 / 網格 / 光暈}
  </div>
  
  <!-- 內容層 -->
  <div class="[container]">
    <div class="[text-content]">
      <Badge>版本標籤 / 公告 badge（optional）</Badge>
      <h1>[主標題 — 最大字號]</h1>
      <p>[副標題 — 說明文字]</p>
      <div class="[cta-group]">
        <Button variant="primary">[主要 CTA]</Button>
        <Button variant="ghost">[次要 CTA]</Button>
      </div>
    </div>
    {可選：右側/下方展示圖 / 影片 / 裝置 mock}
  </div>
</section>
```

### Tailwind Class 組合建議

```html
<!-- 全幅 Hero，純文字置中 -->
<section class="relative isolate overflow-hidden
                bg-white dark:bg-gray-950
                px-6 pt-14 pb-24
                lg:px-8 lg:pt-32 lg:pb-40">

  <!-- 背景漸層暈染 -->
  <div class="absolute inset-x-0 -top-40 -z-10
              transform-gpu overflow-hidden blur-3xl
              sm:-top-80"
       aria-hidden="true">
    <div class="relative left-[calc(50%-11rem)] aspect-[1155/678]
                w-[36.125rem] -translate-x-1/2 rotate-[30deg]
                bg-gradient-to-tr from-[#ff80b5] to-[#9089fc]
                opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]">
    </div>
  </div>

  <div class="mx-auto max-w-3xl text-center">
    <!-- 宣告 badge（選用）-->
    <div class="mb-8 flex justify-center">
      <span class="inline-flex items-center gap-2
                   rounded-full border border-gray-200 dark:border-gray-700
                   px-4 py-1.5 text-sm text-gray-600 dark:text-gray-300">
        公告文字
        <span class="font-semibold text-primary">了解更多 →</span>
      </span>
    </div>
    
    <h1 class="text-5xl font-bold tracking-tight
               text-gray-900 dark:text-white
               sm:text-7xl
               leading-[1.1]">
      主標題文字
    </h1>
    
    <p class="mt-6 text-lg leading-8
              text-gray-600 dark:text-gray-400
              max-w-2xl mx-auto">
      副標題說明文字
    </p>
    
    <div class="mt-10 flex items-center justify-center gap-x-6 flex-wrap gap-y-3">
      <a class="rounded-lg bg-primary px-5 py-3
                text-sm font-semibold text-white
                shadow-sm hover:bg-primary/90
                transition-colors duration-150
                focus-visible:outline focus-visible:outline-2
                focus-visible:outline-offset-2">
        主要 CTA
      </a>
      <a class="text-sm font-semibold text-gray-900 dark:text-white
                hover:text-primary transition-colors duration-150">
        次要連結 <span aria-hidden="true">→</span>
      </a>
    </div>
  </div>
</section>
```

### 常見變體

| 變體 | 說明 | 推薦工具 |
|------|------|--------|
| 純文字置中 | 最通用、載入最快 | Tailwind 純手寫 |
| 文字左 + 圖右 | 適合有截圖產品 | Tailwind UI |
| 全螢幕視覺衝擊（背景動畫） | 落地頁必備，Aethermetaverse 首選 | [Aceternity Background Beams](https://ui.aceternity.com/components/background-beams) / [Magic UI Particles](https://magicui.design/docs/components/particles) |
| 影片背景 | 品牌感強，但注意效能 | 自訂 `<video>` + `object-cover` |
| 漸層文字（gradient text） | 科技感、奇幻感標題常用 | [Magic UI Animated Gradient Text](https://magicui.design/docs/components/animated-gradient-text) |

### 使用時機
- **用**：任何有品牌宣傳需求的落地頁、SaaS 首頁、作品集
- **Aethermetaverse 建議**：背景用 Magic UI `Particles` 或 `Meteors`，標題用漸層文字，CTA 用 Magic UI `Shimmer Button`
- **別用**：後台管理系統、文件站（訊息密度優先，不需要視覺震撼）

### 常見坑
1. **`isolate` + `overflow-hidden` 忘記加**：背景漸層 blur 會溢出破版
2. **背景動畫拖慢 LCP**：用 `loading="lazy"` 或將動畫延遲到 `onLoad` 之後啟動
3. **手機版字號太大**：`text-5xl sm:text-7xl`，記得 mobile-first 先寫小的
4. **`aspect-ratio` 在 Safari 老版本失效**：Hero 圖片要加 fallback `width`/`height`

---

## 2. Feature Grid（功能展示）

### 核心結構

```pseudo
<section class="[section-wrapper]">
  <div class="[section-header]">
    <h2>[區塊標題]</h2>
    <p>[區塊說明]</p>
  </div>
  
  <div class="[grid-container]">
    {cards.map(card =>
      <FeatureCard>
        <Icon />
        <h3>[功能標題]</h3>
        <p>[功能說明]</p>
      </FeatureCard>
    )}
  </div>
</section>
```

### Tailwind Class 組合建議

```html
<!-- 3 欄 Feature Grid -->
<section class="py-24 px-6 lg:px-8 bg-white dark:bg-gray-950">
  <div class="mx-auto max-w-7xl">
    
    <!-- 區塊標題 -->
    <div class="mx-auto max-w-2xl text-center mb-16">
      <h2 class="text-base font-semibold uppercase tracking-widest
                 text-primary mb-3">功能特色</h2>
      <p class="text-4xl font-bold tracking-tight
                text-gray-900 dark:text-white">
        區塊主標題
      </p>
    </div>
    
    <!-- Grid -->
    <div class="grid grid-cols-1 gap-6
                sm:grid-cols-2
                lg:grid-cols-3">
      
      <!-- 單張卡片 -->
      <div class="relative flex flex-col
                  rounded-2xl border border-gray-200 dark:border-gray-800
                  bg-white dark:bg-gray-900
                  p-8
                  hover:shadow-lg hover:border-primary/30
                  transition-all duration-200">
        <!-- Icon 容器 -->
        <div class="mb-5 inline-flex h-12 w-12 items-center justify-center
                    rounded-xl bg-primary/10 text-primary">
          <svg class="h-6 w-6">{/* icon */}</svg>
        </div>
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          功能標題
        </h3>
        <p class="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
          功能說明文字，建議 2-3 行最佳
        </p>
      </div>
      
    </div>
  </div>
</section>
```

### 常見變體

| 變體 | 結構特色 | 適用場景 |
|------|---------|---------|
| **3欄卡片**（最常見） | `grid-cols-3` | SaaS 功能列表 |
| **Bento Grid**（不等大小） | `grid` + `col-span-2 / row-span-2` | 視覺有設計感的落地頁 |
| **圖示列清單** | 橫向 `flex` + 文字較多 | 技術文件說明 |
| **大型 featured 卡 + 小卡** | 第一張 `col-span-2`，其餘 `col-span-1` | 強調核心功能 |

**Bento Grid 推薦**：[Magic UI Bento Grid](https://magicui.design/docs/components/bento-grid) — 完全相容 shadcn/ui 設計語言，支援動畫進入效果。

### 使用時機
- **用**：介紹 3-9 個功能點；產品比較頁
- **別用**：超過 12 個功能（改用 Tab 分頁或手風琴）

### 常見坑
1. **卡片高度不等**：確保 `flex flex-col` + `grow` 在說明文字，讓卡片等高
2. **Bento 在手機自動崩壞**：`col-span-2` 要加 `sm:` 前綴限制
3. **Icon 顏色沒跟 dark mode 走**：用 `text-primary` 語義 token 而非寫死 hex

---

## 3. Pricing Table（定價表）

### 核心結構

```pseudo
<section class="[pricing-wrapper]">
  <!-- Toggle：月費 / 年費 -->
  <PricingToggle value={isAnnual} onChange={setIsAnnual} />
  
  <!-- 卡片 Grid -->
  <div class="[cards-grid]">
    {plans.map(plan =>
      <PricingCard
        name={plan.name}
        price={isAnnual ? plan.annual : plan.monthly}
        features={plan.features}
        highlighted={plan.isPopular}
      />
    )}
  </div>
</section>
```

### Tailwind Class 組合建議

```html
<!-- 定價卡片（Popular 版） -->
<div class="relative flex flex-col h-full
            p-8 rounded-2xl
            bg-gray-950 dark:bg-white        /* 深色卡片在深色頁反而用白 */
            border-2 border-primary
            shadow-xl shadow-primary/20">
  
  <!-- Popular badge -->
  <div class="absolute -top-4 left-1/2 -translate-x-1/2">
    <span class="inline-flex items-center rounded-full
                 bg-primary px-4 py-1
                 text-xs font-semibold text-white
                 shadow-sm">
      最受歡迎
    </span>
  </div>
  
  <!-- 方案名稱 -->
  <h3 class="text-xl font-bold text-white dark:text-gray-900 mb-1">Pro</h3>
  
  <!-- 價格 -->
  <div class="flex items-baseline gap-x-1 mb-2">
    <span class="text-5xl font-extrabold text-white dark:text-gray-900">$49</span>
    <span class="text-gray-400 dark:text-gray-500">/月</span>
  </div>
  
  <p class="text-sm text-gray-400 dark:text-gray-500 mb-8">
    方案說明一行
  </p>
  
  <!-- CTA -->
  <a class="w-full text-center rounded-xl bg-primary
            px-4 py-3 text-sm font-semibold text-white
            hover:bg-primary/90 transition-colors duration-150
            mb-8 block">
    開始使用
  </a>
  
  <!-- 功能清單 -->
  <ul class="space-y-3 grow">
    {features.map(f =>
      <li class="flex items-start gap-3 text-sm text-gray-300 dark:text-gray-600">
        <svg class="h-5 w-5 shrink-0 text-primary mt-0.5">{/* check icon */}</svg>
        {f}
      </li>
    )}
  </ul>
</div>
```

### 常見變體

| 變體 | 說明 |
|------|------|
| 2欄（Free + Pro） | B2C 常見，決策簡單 |
| 3欄（Free + Pro + Enterprise） | SaaS 標準配置 |
| 橫向比較表 | 功能點多時（>8 個特性）用表格更清楚 |
| 月/年切換 Toggle | 年費折扣時必備，參考 [Cruip 範例](https://cruip.com/how-to-create-a-pricing-table-with-a-monthly-yearly-toggle-in-tailwind-css-and-vue/) |

### 使用時機
- **用**：SaaS 產品、訂閱制服務
- **別用**：一次性付款、複雜企業報價（改用「聯絡業務」模式）

### 常見坑
1. **Popular 卡片 `-top-4` badge 被父元素 `overflow-hidden` 截掉**：父層加 `overflow-visible`
2. **月/年切換動畫閃爍**：用 `transition-all duration-150` 搭配條件 class 而非 v-if/v-show 整個卡片
3. **功能清單長度不一致導致卡片高度不齊**：用 `h-full flex flex-col` + `grow` 修正

---

## 4. Navigation（桌面 + 手機）

### 核心結構

```pseudo
<header class="[header-wrapper]">
  <nav class="[nav-inner]">
    <!-- Logo -->
    <Logo />
    
    <!-- 桌面選單（隱藏在手機） -->
    <ul class="hidden md:flex [desktop-links]">
      <NavItem>首頁</NavItem>
      <DropdownNavItem>產品
        <DropdownPanel>{子選單}</DropdownPanel>
      </DropdownNavItem>
      ...
    </ul>
    
    <!-- 右側 Actions -->
    <div class="hidden md:flex [action-buttons]">
      <ThemeToggle />
      <Button>登入</Button>
      <Button variant="primary">開始使用</Button>
    </div>
    
    <!-- 手機漢堡按鈕（隱藏在桌面） -->
    <MobileMenuButton class="md:hidden" onClick={toggleMenu} />
  </nav>
  
  <!-- 手機展開選單 -->
  <MobileMenu isOpen={menuOpen}>
    {links}
    {actions}
  </MobileMenu>
</header>
```

### Tailwind Class 組合建議

```html
<!-- 固定置頂 Navbar，含毛玻璃效果 -->
<header class="fixed inset-x-0 top-0 z-50
               border-b border-white/10
               bg-white/80 dark:bg-gray-950/80
               backdrop-blur-md">
  <nav class="mx-auto max-w-7xl px-6 lg:px-8
              flex h-16 items-center justify-between">
    
    <!-- Logo -->
    <a href="/" class="flex items-center gap-2">
      <img src="/logo.svg" alt="Logo" class="h-8 w-auto" />
      <span class="font-bold text-gray-900 dark:text-white">Brand</span>
    </a>
    
    <!-- 桌面選單 -->
    <ul class="hidden md:flex items-center gap-8">
      <li>
        <a href="#" class="text-sm font-medium
                           text-gray-600 dark:text-gray-400
                           hover:text-gray-900 dark:hover:text-white
                           transition-colors duration-150">
          功能
        </a>
      </li>
      {/* more links */}
    </ul>
    
    <!-- 右側按鈕 -->
    <div class="hidden md:flex items-center gap-3">
      <a class="text-sm font-medium text-gray-600 dark:text-gray-300
                hover:text-gray-900 dark:hover:text-white
                transition-colors duration-150">
        登入
      </a>
      <a class="rounded-lg bg-primary px-4 py-2
                text-sm font-semibold text-white
                hover:bg-primary/90 transition-colors duration-150">
        免費試用
      </a>
    </div>
    
    <!-- 手機漢堡 -->
    <button class="md:hidden rounded-md p-2
                   text-gray-500 hover:text-gray-900
                   dark:text-gray-400 dark:hover:text-white"
            aria-label="開啟選單">
      <svg class="h-6 w-6">{/* hamburger icon */}</svg>
    </button>
  </nav>
  
  <!-- 手機選單（用 Radix UI Dialog 或 Sheet 包裝） -->
  <!-- 或直接用 max-h-0/max-h-screen + overflow-hidden transition -->
</header>
```

### 常見變體

| 變體 | 適用場景 |
|------|---------|
| **固定置頂 + backdrop-blur** | SaaS / 落地頁標準配置 |
| **捲動後顯示**（`scroll-based`) | 簡潔落地頁，初始沉浸感 |
| **mega menu 下拉**（用 Radix NavigationMenu） | 功能複雜的產品 |
| **Sidebar 手機選單**（Sheet 從右側滑入） | 功能較多時比全螢幕 overlay 更優雅 |

**推薦**：手機選單用 [shadcn/ui Sheet](https://ui.shadcn.com/docs/components/sheet)（基於 Radix Dialog），無障礙設計、焦點管理開箱即用。

### 使用時機
- 幾乎所有網站都需要
- **別用** sticky nav：純文件站或部落格（讀者需要最大閱讀空間）

### 常見坑
1. **`z-index` 衝突**：Navbar `z-50`，任何 Modal/Tooltip 要用 `z-[100]` 以上
2. **手機選單沒有 focus trap**：用 Radix Dialog/Sheet 自動處理，否則鍵盤用戶 Tab 會跑到選單後面的內容
3. **毛玻璃效果在 Firefox 效能差**：確認 `backdrop-filter: blur()` 的 GPU 加速；若效能問題可降級為純白/半透明
4. **Logo 在深色模式下消失**：準備深色版 logo 或用 `invert dark:invert-0`

---

## 5. Footer

### 核心結構

```pseudo
<footer class="[footer-wrapper]">
  <div class="[footer-inner]">
    <!-- 主要內容區 -->
    <div class="[footer-grid]">
      <!-- 品牌列 -->
      <div class="[brand-col]">
        <Logo />
        <p>[品牌一句話說明]</p>
        <SocialLinks />
      </div>
      
      <!-- 連結分欄 -->
      {columns.map(col =>
        <div class="[link-col]">
          <h4>[欄位標題]</h4>
          <ul>{col.links}</ul>
        </div>
      )}
    </div>
    
    <!-- 底部版權列 -->
    <div class="[bottom-bar]">
      <p>[版權聲明]</p>
      <div>[法律連結]</div>
    </div>
  </div>
</footer>
```

### Tailwind Class 組合建議

```html
<footer class="bg-gray-950 text-gray-400 border-t border-gray-800">
  <div class="mx-auto max-w-7xl px-6 py-16 lg:px-8">
    
    <!-- 主網格 -->
    <div class="grid grid-cols-1 gap-10
                sm:grid-cols-2
                lg:grid-cols-5 lg:gap-8">
      
      <!-- 品牌欄（佔 2 格） -->
      <div class="lg:col-span-2">
        <a href="/" class="flex items-center gap-2 mb-4">
          <img src="/logo.svg" alt="Logo" class="h-8" />
          <span class="font-bold text-white">Brand</span>
        </a>
        <p class="text-sm leading-6 mb-6 max-w-xs">
          品牌一句話說明，簡短有力。
        </p>
        <!-- 社群連結 -->
        <div class="flex gap-4">
          {socialLinks.map(s =>
            <a class="text-gray-500 hover:text-white transition-colors duration-150">
              <s.Icon class="h-5 w-5" />
            </a>
          )}
        </div>
      </div>
      
      <!-- 連結欄（各佔 1 格） -->
      {columns.map(col =>
        <div>
          <h4 class="text-sm font-semibold text-white tracking-wider uppercase mb-4">
            {col.title}
          </h4>
          <ul class="space-y-3">
            {col.links.map(link =>
              <li>
                <a href={link.href}
                   class="text-sm hover:text-white transition-colors duration-150">
                  {link.label}
                </a>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
    
    <!-- 版權列 -->
    <div class="mt-12 border-t border-gray-800 pt-8
                flex flex-col md:flex-row justify-between items-center gap-4">
      <p class="text-xs text-gray-600">
        © {year} Brand Name. 保留所有權利。
      </p>
      <div class="flex gap-6">
        <a class="text-xs hover:text-white transition-colors duration-150">隱私政策</a>
        <a class="text-xs hover:text-white transition-colors duration-150">服務條款</a>
      </div>
    </div>
  </div>
</footer>
```

### 使用時機
- **用**：幾乎所有正式網站
- **輕量版**（僅版權列）：單頁 Landing page、dashboard app

### 常見坑
1. **手機 Grid 列數沒調整**：`grid-cols-2 sm:grid-cols-3 lg:grid-cols-5`，確認每個斷點
2. **社群 Icon 沒有 `aria-label`**：無障礙必填
3. **深色 Footer 套在深色頁面融成一片**：確保 Footer 有 `border-t` 做區隔

---

## 6. Modal / Dialog

### 核心結構（基於 [Radix UI Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) / [shadcn/ui Dialog](https://ui.shadcn.com/docs/components/dialog)）

```pseudo
<Dialog>
  <DialogTrigger asChild>
    <Button>[觸發按鈕]</Button>
  </DialogTrigger>
  
  <DialogPortal>
    <DialogOverlay class="[overlay-backdrop]" />
    <DialogContent class="[modal-panel]">
      <DialogHeader>
        <DialogTitle>[標題]</DialogTitle>
        <DialogDescription>[說明（optional）]</DialogDescription>
      </DialogHeader>
      
      {/* 內容 */}
      
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">取消</Button>
        </DialogClose>
        <Button>[確認動作]</Button>
      </DialogFooter>
      
      <DialogClose class="[close-button]">
        <XIcon />
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</Dialog>
```

### Tailwind Class 組合建議

```html
<!-- Overlay -->
<div class="fixed inset-0 z-50
            bg-black/60 backdrop-blur-sm
            data-[state=open]:animate-in
            data-[state=closed]:animate-out
            data-[state=closed]:fade-out-0
            data-[state=open]:fade-in-0" />

<!-- Content Panel -->
<div class="fixed left-[50%] top-[50%] z-50
            w-full max-w-lg
            -translate-x-1/2 -translate-y-1/2
            rounded-2xl
            bg-white dark:bg-gray-900
            border border-gray-200 dark:border-gray-700
            shadow-2xl shadow-black/20
            p-6
            data-[state=open]:animate-in
            data-[state=closed]:animate-out
            data-[state=closed]:fade-out-0
            data-[state=open]:fade-in-0
            data-[state=closed]:zoom-out-95
            data-[state=open]:zoom-in-95
            data-[state=closed]:slide-out-to-left-1/2
            data-[state=closed]:slide-out-to-top-[48%]
            data-[state=open]:slide-in-from-left-1/2
            data-[state=open]:slide-in-from-top-[48%]
            duration-200">

  <!-- Header -->
  <div class="flex items-start justify-between mb-4">
    <div>
      <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
        Dialog 標題
      </h2>
      <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
        說明文字（選填）
      </p>
    </div>
    <!-- Close button -->
    <button class="rounded-lg p-1.5 text-gray-400
                   hover:bg-gray-100 dark:hover:bg-gray-800
                   hover:text-gray-500 transition-colors duration-150">
      <XIcon class="h-4 w-4" />
    </button>
  </div>
  
  <!-- Body -->
  <div class="py-2">
    {/* 內容 */}
  </div>
  
  <!-- Footer -->
  <div class="mt-6 flex items-center justify-end gap-3">
    <button class="rounded-lg border border-gray-300 dark:border-gray-600
                   px-4 py-2 text-sm font-medium
                   text-gray-700 dark:text-gray-300
                   hover:bg-gray-50 dark:hover:bg-gray-800
                   transition-colors duration-150">
      取消
    </button>
    <button class="rounded-lg bg-primary px-4 py-2
                   text-sm font-semibold text-white
                   hover:bg-primary/90 transition-colors duration-150">
      確認
    </button>
  </div>
</div>
```

### 常見變體

| 變體 | 說明 |
|------|------|
| **Confirmation Dialog** | 危險操作確認（刪除等），背景加紅色警示 |
| **Form Dialog** | 包含表單，較大寬度 `max-w-2xl` |
| **Image Lightbox** | 全螢幕 `max-w-none`，純圖片展示 |
| **Drawer**（從下滑入） | 手機首選；用 [shadcn/ui Sheet](https://ui.shadcn.com/docs/components/sheet) bottom 變體 |

### 使用時機
- **用**：確認操作、快速編輯、預覽詳情
- **別用**：多步驟複雜流程（改用獨立頁面或 Stepper wizard）

### 常見坑
1. **忘記 Portal**：Dialog 如果不用 `DialogPortal` 渲染到 `<body>`，會被父層的 `overflow-hidden` 截掉
2. **手機鍵盤彈起後 Modal 被推上去**：加 `max-h-[90vh] overflow-y-auto` 應對虛擬鍵盤
3. **`animate-in/out` 需要 tailwindcss-animate 插件**：shadcn/ui 有預裝，純 Tailwind 需手動加

---

## 7. Form（表單，含驗證）

### 核心結構（基於 [shadcn/ui Form](https://ui.shadcn.com/docs/components/form) + React Hook Form + Zod）

```pseudo
<Form {...form}>
  <form onSubmit={form.handleSubmit(onSubmit)}>
    
    <FormField
      control={form.control}
      name="fieldName"
      render={({ field }) => (
        <FormItem>
          <FormLabel>標籤文字</FormLabel>
          <FormControl>
            <Input placeholder="..." {...field} />
          </FormControl>
          <FormDescription>輔助說明（optional）</FormDescription>
          <FormMessage />   {/* 錯誤訊息 */}
        </FormItem>
      )}
    />
    
    <Button type="submit" disabled={form.formState.isSubmitting}>
      {isSubmitting ? <Spinner /> : "送出"}
    </Button>
  </form>
</Form>
```

### Tailwind Class 組合建議

```html
<!-- FormItem 容器 -->
<div class="space-y-2 mb-6">
  
  <!-- Label -->
  <label class="text-sm font-medium
                text-gray-700 dark:text-gray-300
                leading-none peer-disabled:cursor-not-allowed
                peer-disabled:opacity-70">
    Email
  </label>
  
  <!-- Input -->
  <input
    type="email"
    class="flex h-10 w-full rounded-lg
           border border-gray-300 dark:border-gray-600
           bg-white dark:bg-gray-900
           px-3 py-2 text-sm
           text-gray-900 dark:text-white
           placeholder:text-gray-400 dark:placeholder:text-gray-500
           focus-visible:outline-none
           focus-visible:ring-2
           focus-visible:ring-primary
           focus-visible:ring-offset-2
           focus-visible:ring-offset-white dark:focus-visible:ring-offset-gray-950
           disabled:cursor-not-allowed disabled:opacity-50
           transition-shadow duration-150
           aria-[invalid=true]:border-red-500
           aria-[invalid=true]:focus-visible:ring-red-500"
  />
  
  <!-- 錯誤訊息 -->
  <p class="text-sm font-medium text-red-500">
    此欄位為必填
  </p>
  
</div>
```

### 常見變體

| 變體 | 說明 |
|------|------|
| **登入表單** | Email + Password + Remember me，`max-w-sm` |
| **聯絡表單** | Name + Email + Message (Textarea) |
| **多步驟表單** | 用 `step` state + progress indicator |
| **行內驗證** | `onChange` 即時驗證；登入用 `onBlur` 驗證避免干擾 |

**驗證工具推薦**：
- **Zod**（型別安全）+ **React Hook Form**（效能最佳）：shadcn/ui 預設組合
- **TanStack Form**：shadcn/ui 官方支援中

### 使用時機
- **用**：所有需要用戶輸入的場景
- **注意**：Aceternity UI 的 [Signup Form](https://ui.aceternity.com/components/signup-form-demo) 有漂亮的 label 動畫效果，適合 Aethermetaverse 風格

### 常見坑
1. **`FormMessage` 跳動造成 Layout Shift**：預留高度 `min-h-[20px]` 給錯誤訊息區域
2. **密碼欄位 show/hide toggle 沒有 `aria-label`**：每次 toggle 要更新 aria 屬性
3. **提交按鈕沒有 loading 狀態**：async 操作一定要加 `disabled={isSubmitting}` 防止重複提交
4. **`autocomplete` 屬性缺失**：密碼管理器依賴 `autocomplete="current-password"` 等標準屬性

---

## 8. Data Table

### 核心結構（基於 [shadcn/ui Data Table](https://ui.shadcn.com/docs/components/data-table) + TanStack Table）

```pseudo
// columns.tsx
export const columns: ColumnDef<Payment>[] = [
  {
    id: "select",
    header: ({ table }) => <Checkbox ... />,
    cell: ({ row }) => <Checkbox ... />,
  },
  {
    accessorKey: "status",
    header: ({ column }) => <SortableHeader column={column} label="狀態" />,
    cell: ({ row }) => <StatusBadge value={row.getValue("status")} />,
  },
  {
    accessorKey: "amount",
    header: () => <div class="text-right">金額</div>,
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("amount"))
      return <div class="text-right font-medium">{formatCurrency(amount)}</div>
    },
  },
  {
    id: "actions",
    cell: ({ row }) => <RowActionsDropdown row={row} />,
  },
]

// DataTable.tsx
function DataTable({ columns, data }) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  })
  
  return (
    <div>
      <ToolBar table={table} />  // 搜尋 + 欄位顯示切換
      <Table>
        <TableHeader>...</TableHeader>
        <TableBody>...</TableBody>
      </Table>
      <Pagination table={table} />
    </div>
  )
}
```

### Tailwind Class 組合建議

```html
<!-- Table 容器 -->
<div class="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
  <table class="w-full text-sm">
    <thead class="bg-gray-50 dark:bg-gray-800/50">
      <tr class="border-b border-gray-200 dark:border-gray-700">
        <th class="h-12 px-4 text-left align-middle
                   font-medium text-gray-500 dark:text-gray-400
                   whitespace-nowrap">
          欄位標題
        </th>
      </tr>
    </thead>
    <tbody>
      <tr class="border-b border-gray-200 dark:border-gray-700
                 hover:bg-gray-50 dark:hover:bg-gray-800/30
                 transition-colors duration-100">
        <td class="h-14 px-4 align-middle text-gray-900 dark:text-white">
          資料
        </td>
      </tr>
    </tbody>
  </table>
</div>

<!-- Pagination -->
<div class="flex items-center justify-between px-2 py-4">
  <p class="text-sm text-gray-500 dark:text-gray-400">
    已選 {selectedCount} 列，共 {totalCount} 列
  </p>
  <div class="flex items-center gap-2">
    <button class="..." disabled={!canPrevPage}>上一頁</button>
    <span class="text-sm">第 {page} 頁，共 {pageCount} 頁</span>
    <button class="..." disabled={!canNextPage}>下一頁</button>
  </div>
</div>
```

### 使用時機
- **用**：後台管理、資料密集應用、有排序/篩選需求
- **別用**：展示型靜態資料（改用簡單 `<ul>` 或卡片 Grid）

### 常見坑
1. **手機 Table 水平捲動**：外層加 `overflow-x-auto`；或改用 Card List 在手機版
2. **大量資料效能**：TanStack Table 用 virtual scroll；超過 1000 列要考慮伺服器端分頁
3. **欄位排序指示不明顯**：排序圖示要同時顯示「目前方向」和「點擊後方向」
4. **Row 選取後沒清除 Selection**：刪除/批次操作後要 `table.resetRowSelection()`

---

## 9. Dark Mode 切換

### 核心結構（shadcn/ui + next-themes）

```pseudo
// 1. 安裝 next-themes
// 2. 建立 ThemeProvider（Client Component）
// 3. 包裹根 Layout
// 4. 建立 ModeToggle 元件

// providers.tsx
"use client"
import { ThemeProvider } from "next-themes"

export function Providers({ children }) {
  return (
    <ThemeProvider
      attribute="class"        // 用 class 切換（Tailwind 需要）
      defaultTheme="system"    // 預設跟系統走
      enableSystem             // 允許 system 偵測
      disableTransitionOnChange // 切換時停止 CSS 過渡，防止閃爍
    >
      {children}
    </ThemeProvider>
  )
}

// ModeToggle.tsx
"use client"
import { useTheme } from "next-themes"

export function ModeToggle() {
  const { theme, setTheme } = useTheme()
  
  return (
    <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
      <SunIcon class="rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <MoonIcon class="absolute rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      <span class="sr-only">切換主題</span>
    </button>
  )
}
```

### Tailwind Class 組合建議

```html
<!-- 圖示動畫切換按鈕 -->
<button class="relative inline-flex h-9 w-9 items-center justify-center
               rounded-lg border border-gray-200 dark:border-gray-700
               bg-white dark:bg-gray-900
               text-gray-500 dark:text-gray-400
               hover:bg-gray-100 dark:hover:bg-gray-800
               hover:text-gray-900 dark:hover:text-white
               transition-colors duration-150"
        aria-label="切換深色/淺色模式">
  <!-- Sun（淺色模式顯示） -->
  <svg class="h-4 w-4
              rotate-0 scale-100
              transition-all duration-300
              dark:-rotate-90 dark:scale-0">
    {/* sun icon */}
  </svg>
  <!-- Moon（深色模式顯示） -->
  <svg class="absolute h-4 w-4
              rotate-90 scale-0
              transition-all duration-300
              dark:rotate-0 dark:scale-100">
    {/* moon icon */}
  </svg>
</button>
```

### 常見變體

| 變體 | 說明 |
|------|------|
| **圖示 Toggle**（Sun/Moon） | 最常見，適合 Navbar |
| **三態選擇**（Light/Dark/System） | 下拉或 SegmentedControl，設定頁常見 |
| **動畫過場**（View Transition API） | 現代瀏覽器支援，視覺感強；[Magic UI Animated Theme Toggler](https://magicui.design/docs/components/animated-theme-toggler) |

**針對 Aethermetaverse**：推薦用 [Magic UI Animated Theme Toggler](https://magicui.design/docs/components/animated-theme-toggler)，有粒子過場動畫，符合奇幻宇宙氣質。

### 使用時機
- **一定要有**：任何有深色主題的現代網站

### 常見坑
1. **Hydration mismatch（SSR 閃爍）**：next-themes 的 `suppressHydrationWarning` 屬性要加到 `<html>` 標籤；參考 [shadcn dark mode 文件](https://ui.shadcn.com/docs/dark-mode/next)
2. **`disableTransitionOnChange` 忘記加**：切換主題時全站 CSS transition 會觸發，整個頁面顏色慢慢變，看起來非常奇怪
3. **Tailwind 的 `dark:` prefix 需要 `darkMode: 'class'` 設定**：`tailwind.config.js` 裡必填

---

---

## Part C-2 ⭐ Aethermetaverse Design Token 多套方案

> 負責人指示：先不定錨，提供多套方向候選。以下四套方向各有獨立的視覺基調與 Tailwind 設定。

---

## 方案A：夢幻光子系（粉紫光暈漸層）

### 視覺基調

深宇宙黑為底，粉紫漸層光暈流淌其中，如同星雲深處的光子震盪。標題字發著柔和的玫瑰紫光，背景有隱約的粒子飄動。整體感覺：**魔法奇幻 × 宇宙奇景 × 夢境感**。適合 Aethermetaverse 最核心的奇幻宇宙定位。

### 適用場景
- 元宇宙、NFT 項目、奇幻遊戲官網、AI 藝術平台
- 想要強烈視覺印象、目標用戶偏年輕且重視美學

### 色彩系統

| 角色 | Token 名 | Hex | 說明 |
|------|---------|-----|------|
| 主色 Primary | `aether-violet` | `#7C3AED` | 紫羅蘭，漸層起點 |
| 主色深 | `aether-violet-dark` | `#5B21B6` | hover 狀態 |
| 輔色 Secondary | `aether-rose` | `#EC4899` | 玫瑰粉，漸層終點 |
| 強調色 Accent | `aether-cyan` | `#22D3EE` | 青藍光效，少量點綴 |
| 背景 Base | `aether-bg` | `#09090F` | 深宇宙黑 |
| 背景 Raised | `aether-bg-raised` | `#12121E` | 卡片背景 |
| 背景 Overlay | `aether-bg-overlay` | `#1A1A2E` | Modal 背景 |
| 文字 Primary | `aether-text` | `#F0EEFF` | 冷白偏紫 |
| 文字 Secondary | `aether-text-muted` | `#9B93C5` | 次要文字 |
| 邊框 | `aether-border` | `rgba(124,58,237,0.2)` | 半透明紫邊框 |

### 字型家族

| 用途 | 英文 | 中文 | 備注 |
|------|------|------|------|
| Display/標題 | [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk) | [Noto Serif TC](https://fonts.google.com/noto/specimen/Noto+Serif+TC) | 幾何感英文 + 典雅中文 |
| Body | [Inter](https://fonts.google.com/specimen/Inter) | [Noto Sans TC](https://fonts.google.com/noto/specimen/Noto+Sans+TC) | 高可讀性 |
| Code/技術 | [JetBrains Mono](https://www.jetbrains.com/lp/mono/) | — | — |

### 字級層次

| 層次 | rem | px | Line Height | Letter Spacing |
|------|-----|-----|------------|----------------|
| h1 Display | 4.5rem | 72px | 1.1 | -0.04em |
| h1 | 3rem | 48px | 1.15 | -0.03em |
| h2 | 2rem | 32px | 1.2 | -0.02em |
| h3 | 1.5rem | 24px | 1.3 | -0.01em |
| h4 | 1.25rem | 20px | 1.4 | 0 |
| Body | 1rem | 16px | 1.6 | 0 |
| Body SM | 0.875rem | 14px | 1.5 | 0 |
| Caption | 0.75rem | 12px | 1.4 | 0.02em |

### 間距比例（4px 基準）

```
4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 / 128
```

### 圓角系統

| Token | Value | 用途 |
|-------|-------|------|
| `radius-sm` | 6px | Badge、Tag |
| `radius-md` | 10px | Input、Button |
| `radius-lg` | 16px | Card |
| `radius-xl` | 24px | Panel、Dialog |
| `radius-full` | 9999px | Pill Badge、Avatar |

### 陰影系統

```css
--shadow-sm:  0 1px 3px rgba(124, 58, 237, 0.15);
--shadow-md:  0 4px 16px rgba(124, 58, 237, 0.2), 0 1px 4px rgba(0,0,0,0.4);
--shadow-lg:  0 8px 40px rgba(124, 58, 237, 0.25), 0 2px 8px rgba(0,0,0,0.5);
--shadow-glow: 0 0 40px rgba(124, 58, 237, 0.4);     /* 發光效果 */
--shadow-rose: 0 0 40px rgba(236, 72, 153, 0.3);     /* 玫瑰光暈 */
```

### 動效時長

| Token | 值 | 用途 |
|-------|---|------|
| `duration-fast` | 150ms | Hover、Focus transition |
| `duration-base` | 250ms | Modal open/close、Tab switch |
| `duration-slow` | 400ms | Page 進場、Scroll 動畫 |
| `duration-glow` | 3000ms | 背景光暈呼吸動畫 |

### Tailwind Config Snippet

```js
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        aether: {
          // 主色：紫羅蘭
          violet: {
            DEFAULT: '#7C3AED',
            dark: '#5B21B6',
            light: '#A78BFA',
            glow: 'rgba(124,58,237,0.4)',
          },
          // 輔色：玫瑰粉
          rose: {
            DEFAULT: '#EC4899',
            dark: '#BE185D',
            light: '#F9A8D4',
            glow: 'rgba(236,72,153,0.3)',
          },
          // 強調：青藍
          cyan: {
            DEFAULT: '#22D3EE',
            dark: '#0891B2',
          },
          // 背景層次
          bg: {
            base:    '#09090F',
            raised:  '#12121E',
            overlay: '#1A1A2E',
            float:   '#21213A',
          },
          // 文字
          text: {
            DEFAULT: '#F0EEFF',
            muted:   '#9B93C5',
            subtle:  '#6B5FA0',
          },
          // 邊框
          border: {
            DEFAULT: 'rgba(124,58,237,0.2)',
            strong:  'rgba(124,58,237,0.4)',
          },
        },
      },
      fontFamily: {
        sans:    ['Inter', 'Noto Sans TC', 'sans-serif'],
        display: ['Space Grotesk', 'Noto Serif TC', 'sans-serif'],
        mono:    ['JetBrains Mono', 'monospace'],
      },
      fontSize: {
        'display': ['4.5rem', { lineHeight: '1.1',  letterSpacing: '-0.04em', fontWeight: '700' }],
        'h1':      ['3rem',   { lineHeight: '1.15', letterSpacing: '-0.03em' }],
        'h2':      ['2rem',   { lineHeight: '1.2',  letterSpacing: '-0.02em' }],
        'h3':      ['1.5rem', { lineHeight: '1.3',  letterSpacing: '-0.01em' }],
        'h4':      ['1.25rem',{ lineHeight: '1.4',  letterSpacing: '0' }],
        'body':    ['1rem',   { lineHeight: '1.6' }],
        'sm':      ['0.875rem',{ lineHeight: '1.5' }],
        'caption': ['0.75rem',{ lineHeight: '1.4', letterSpacing: '0.02em' }],
      },
      spacing: {
        '4.5': '1.125rem', '13': '3.25rem', '18': '4.5rem',
        '22': '5.5rem', '26': '6.5rem',
      },
      borderRadius: {
        'sm': '6px', 'md': '10px', 'lg': '16px',
        'xl': '24px', '2xl': '32px',
      },
      boxShadow: {
        'sm':      '0 1px 3px rgba(124,58,237,0.15)',
        'md':      '0 4px 16px rgba(124,58,237,0.2), 0 1px 4px rgba(0,0,0,0.4)',
        'lg':      '0 8px 40px rgba(124,58,237,0.25), 0 2px 8px rgba(0,0,0,0.5)',
        'glow':    '0 0 40px rgba(124,58,237,0.4)',
        'glow-rose':'0 0 40px rgba(236,72,153,0.3)',
      },
      transitionDuration: {
        'fast': '150ms', 'base': '250ms', 'slow': '400ms', 'glow': '3000ms',
      },
      backgroundImage: {
        'gradient-aether':
          'linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)',
        'gradient-aether-radial':
          'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(124,58,237,0.3) 0%, transparent 70%)',
        'gradient-text':
          'linear-gradient(135deg, #A78BFA, #F9A8D4)',
      },
      animation: {
        'glow-pulse':   'glowPulse 3s ease-in-out infinite',
        'float':        'float 6s ease-in-out infinite',
        'shimmer':      'shimmer 2s linear infinite',
      },
      keyframes: {
        glowPulse: {
          '0%, 100%': { opacity: '0.6' },
          '50%':      { opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-8px)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
    require('tailwindcss-animate'),
  ],
}
```

### 靈感參考連結
- [Magic UI 官方展示](https://magicui.design) — Particles、Meteors、Shimmer 效果
- [Aceternity UI Background Beams](https://ui.aceternity.com/components/background-beams) — 光束背景效果
- [Aceternity UI Spotlight](https://ui.aceternity.com/components/spotlight) — 追蹤滑鼠的聚光燈效果
- [shadcn/ui 主題系統](https://ui.shadcn.com/themes)

---

## 方案B：Studio Ghibli 動畫感

### 視覺基調

溫暖如夏日午後的牧場，帶著手繪插圖的質感。土橘、草綠、天空藍交織，像是從《龍貓》或《魔女宅急便》中走出的色彩。字型偏向圓潤有手感，間距寬鬆，讓人感覺有空氣在流動。**溫暖故事 × 自然手作 × 有生命感**。

### 適用場景
- 創意工作室、插畫師作品集、兒童向產品、文化創意品牌
- 想要溫暖人心而非科技震撼的品牌定位

### 色彩系統

| 角色 | Token 名 | Hex | 說明 |
|------|---------|-----|------|
| 主色 | `ghibli-sage` | `#7D9B5F` | 托托羅草綠 |
| 輔色 | `ghibli-wheat` | `#E3C16F` | 金色草原 |
| 強調色 | `ghibli-sky` | `#A3C5E0` | Ghibli 天空藍 |
| 暖色點綴 | `ghibli-rose` | `#FF9EAA` | 魔女玫瑰粉 |
| 背景 Base | `ghibli-cream` | `#FDFAF4` | 溫暖米白 |
| 背景 Warm | `ghibli-parchment` | `#F5EDD4` | 羊皮紙質感 |
| 文字 Primary | `ghibli-earth` | `#2D2417` | 深棕土色 |
| 文字 Secondary | `ghibli-bark` | `#7A6347` | 樹皮棕 |
| 邊框 | `ghibli-border` | `#D4C4A0` | 舊紙邊框 |

來源色彩參考：[HueHive Ghibli Palette](https://huehive.co/ai_generated_palettes/11398)、[ColorMagic Ghibli](https://colormagic.app/palette/675cd16922857110a09d831c)

### Tailwind Config Snippet

```js
// tailwind.config.js
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ghibli: {
          sage:      { DEFAULT: '#7D9B5F', dark: '#5A7542', light: '#A8BF93' },
          wheat:     { DEFAULT: '#E3C16F', dark: '#C49A3A', light: '#F1D99A' },
          sky:       { DEFAULT: '#A3C5E0', dark: '#6E99BE', light: '#C9DEEE' },
          rose:      { DEFAULT: '#FF9EAA', dark: '#D96676', light: '#FFD0D7' },
          cream:     '#FDFAF4',
          parchment: '#F5EDD4',
          mist:      '#EBE3CC',
          earth:     '#2D2417',
          bark:      '#7A6347',
          dust:      '#B5A07A',
          border:    '#D4C4A0',
        },
      },
      fontFamily: {
        sans:    ['"M PLUS Rounded 1c"', 'Noto Sans TC', 'sans-serif'],
        serif:   ['"Lora"', 'Noto Serif TC', 'serif'],
        display: ['"Playfair Display"', 'Noto Serif TC', 'serif'],
      },
      fontSize: {
        'h1':   ['2.75rem', { lineHeight: '1.25', letterSpacing: '-0.02em' }],
        'h2':   ['2rem',    { lineHeight: '1.35', letterSpacing: '-0.01em' }],
        'h3':   ['1.5rem',  { lineHeight: '1.4' }],
        'body': ['1.0625rem', { lineHeight: '1.75' }],   // 稍大體文，閱讀舒適
        'sm':   ['0.875rem',  { lineHeight: '1.6' }],
      },
      borderRadius: {
        'sm': '8px', 'md': '14px', 'lg': '22px',
        'xl': '32px', '2xl': '48px',     // Ghibli 偏愛大圓角
      },
      boxShadow: {
        'paper': '0 2px 12px rgba(45,36,23,0.08), 0 1px 3px rgba(45,36,23,0.06)',
        'warm':  '0 4px 24px rgba(227,193,111,0.25)',
        'leaf':  '0 6px 32px rgba(125,155,95,0.2)',
      },
      backgroundImage: {
        'gradient-meadow': 'linear-gradient(180deg, #A3C5E0 0%, #FDFAF4 40%, #E3C16F 100%)',
        'noise': "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E\")",
      },
      transitionDuration: {
        'fast': '150ms', 'base': '300ms', 'slow': '500ms',
      },
    },
  },
}
```

### 靈感參考連結
- [HueHive Studio Ghibli Palette](https://huehive.co/ai_generated_palettes/3824) — 精確 hex 色彩來源
- [ColorMagic Ghibli Palette](https://colormagic.app/palette/675cd16922857110a09d831c) — 補充色彩
- [M PLUS Rounded 1c on Google Fonts](https://fonts.google.com/specimen/M+PLUS+Rounded+1c) — 圓潤日系字型
- [Lora on Google Fonts](https://fonts.google.com/specimen/Lora) — 手寫感 serif

---

## 方案C：極簡科技感（Vercel / Linear 路線）

### 視覺基調

黑白為絕對主角，幾乎沒有裝飾。一切服務於資訊本身：字型緊湊、間距精確、邊框若有若無。偶爾出現的藍色是功能性而非裝飾性。看起來像工程師親自設計的工具，有一種「我不需要讓你覺得好看，我讓你覺得信任」的信心。**工程師美學 × 極度克制 × 功能驅動**。

### 適用場景
- 開發工具、API 文件、Dashboard、B2B SaaS
- 技術信任感優先；創辦人 / 技術受眾為主

### 色彩系統

來源：[Vercel Design System Colors](https://vercel.com/geist/colors)、[SeedFlip Vercel Design Analysis](https://seedflip.co/blog/vercel-design-system)

| 角色 | Token 名 | Hex | 說明 |
|------|---------|-----|------|
| 背景 | `bg` | `#000000` | 純黑（Vercel 標誌性） |
| 前景 | `fg` | `#FFFFFF` | 純白 |
| Gray 100 | `gray-100` | `#F7F7F7` | 最淺灰 |
| Gray 500 | `gray-500` | `#737373` | 中灰 |
| Gray 900 | `gray-900` | `#171717` | 深灰 |
| Gray 950 | `gray-950` | `#0A0A0A` | 幾乎黑 |
| 強調 Blue | `blue` | `#0070F3` | 唯一品牌色，功能性 |
| 錯誤 | `error` | `#EE0000` | 錯誤狀態 |
| 成功 | `success` | `#50C878` | 成功狀態 |
| 邊框淡 | `border-weak` | `rgba(255,255,255,0.08)` | 深色模式邊框 |
| 邊框強 | `border-strong` | `rgba(255,255,255,0.15)` | hover 邊框 |

### Tailwind Config Snippet

```js
// tailwind.config.js
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Vercel / Linear 精簡系統
        background: '#000000',
        foreground: '#FFFFFF',
        gray: {
          50:  '#FAFAFA',
          100: '#F7F7F7',
          200: '#E5E5E5',
          300: '#D4D4D4',
          400: '#A3A3A3',
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#262626',
          900: '#171717',
          950: '#0A0A0A',
        },
        blue: {
          DEFAULT: '#0070F3',
          dark:    '#0050B3',
          light:   '#3291FF',
        },
        error:   '#EE0000',
        success: '#50C878',
        warning: '#F5A623',
      },
      fontFamily: {
        sans: ['"Geist"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"Geist Mono"', '"SFMono-Regular"', 'monospace'],
      },
      fontSize: {
        'display': ['4rem',  { lineHeight: '1.1',  letterSpacing: '-0.04em', fontWeight: '700' }],
        'h1':      ['3rem',  { lineHeight: '1.15', letterSpacing: '-0.04em' }],
        'h2':      ['2rem',  { lineHeight: '1.2',  letterSpacing: '-0.03em' }],
        'h3':      ['1.5rem',{ lineHeight: '1.3',  letterSpacing: '-0.02em' }],
        'body':    ['1rem',  { lineHeight: '1.5',  letterSpacing: '-0.01em' }],
        'sm':      ['0.875rem',{ lineHeight: '1.4',letterSpacing: '-0.005em' }],
        'caption': ['0.75rem', { lineHeight: '1.4' }],
        'code':    ['0.8125rem',{ lineHeight: '1.6', fontFamily: '"Geist Mono"' }],
      },
      borderRadius: {
        'none': '0px',
        'sm':   '4px',
        'md':   '6px',
        'lg':   '8px',       // Vercel 用極小圓角
        'full': '9999px',
      },
      boxShadow: {
        // Vercel 幾乎不用 shadow，改用 border
        'sm': '0 1px 3px rgba(0,0,0,0.5)',
        'md': '0 4px 16px rgba(0,0,0,0.6)',
        'lg': '0 8px 32px rgba(0,0,0,0.7)',
        // 深色模式只用微妙邊框光
        'border-glow': '0 0 0 1px rgba(255,255,255,0.08)',
      },
      transitionDuration: {
        'fast': '100ms', 'base': '150ms', 'slow': '250ms',
      },
      spacing: {
        // 8px 基準格線
        '0.5': '2px', '1': '4px', '1.5': '6px', '2': '8px',
        '3': '12px', '4': '16px', '6': '24px', '8': '32px',
        '10': '40px', '12': '48px', '16': '64px', '20': '80px',
      },
    },
  },
}
```

### 靈感參考連結
- [Vercel Design System Colors](https://vercel.com/geist/colors) — 官方色彩文件
- [Vercel Design System Typography](https://vercel.com/geist/typography) — 官方字型文件
- [SeedFlip Vercel Design Analysis](https://seedflip.co/blog/vercel-design-system) — 深度分析
- [Linear.app](https://linear.app) — 深色優先設計典範

---

## 方案D：光與暗的儀式感（暗色主導 + 霓虹點綴）

### 視覺基調

像是深夜的電子祭典，一切都在黑暗中展開。界面像儀式空間，有秩序、有張力。霓虹青（Cyan）和紫光點亮關鍵元素，像電路板在皮膚下發光。JetBrains Mono 字型帶來 Hacker 質感。**暗黑儀式 × 電馭賽博 × 終端美學**。對應 Arc Browser 的流動性 + Anthropic 的深邃感。

### 適用場景
- 安全工具、開發者工具、Web3 項目、暗黑美學品牌
- 夜間用戶為主；想給用戶「進入另一個空間」的沉浸感

### 色彩系統

來源：[Muzli Dark Mode Design Guide](https://muz.li/blog/dark-mode-design-systems-a-complete-guide-to-patterns-tokens-and-hierarchy/)、[mager.co design system](https://www.mager.co/blog/2026-02-08-mager-frontend-design/)

| 角色 | Token 名 | Hex | 說明 |
|------|---------|-----|------|
| 背景 Base | `ritual-bg` | `#0A0A0F` | 近純黑（非全黑）|
| 背景 Raised | `ritual-raised` | `#101018` | 卡片背景 |
| 背景 Overlay | `ritual-overlay` | `#16162A` | Modal / Panel |
| 背景 Float | `ritual-float` | `#1E1E3A` | Dropdown / Tooltip |
| 主霓虹 Cyan | `ritual-cyan` | `#00E5FF` | 主要強調，發光 |
| 紫霓虹 | `ritual-purple` | `#BF5AF2` | 次要強調 |
| 綠霓虹 | `ritual-green` | `#39FF14` | 成功 / 線上狀態 |
| 文字 Primary | `ritual-text` | `#E8E8F0` | 冷白帶藍 |
| 文字 Secondary | `ritual-text-muted` | `#8888AA` | 次要文字 |
| 文字 Dim | `ritual-text-dim` | `#555577` | 輔助說明 |
| 邊框 | `ritual-border` | `rgba(0,229,255,0.12)` | 青色半透明邊框 |
| 邊框 Strong | `ritual-border-strong` | `rgba(0,229,255,0.25)` | hover/focus 邊框 |

### Tailwind Config Snippet

```js
// tailwind.config.js
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ritual: {
          // 背景層次（4 層）
          bg:      '#0A0A0F',
          raised:  '#101018',
          overlay: '#16162A',
          float:   '#1E1E3A',
          
          // 霓虹強調色
          cyan:   { DEFAULT: '#00E5FF', dim: 'rgba(0,229,255,0.15)', glow: 'rgba(0,229,255,0.4)' },
          purple: { DEFAULT: '#BF5AF2', dim: 'rgba(191,90,242,0.15)', glow: 'rgba(191,90,242,0.4)' },
          green:  { DEFAULT: '#39FF14', dim: 'rgba(57,255,20,0.12)' },
          amber:  { DEFAULT: '#FFB800', dim: 'rgba(255,184,0,0.15)' },
          red:    { DEFAULT: '#FF453A', dim: 'rgba(255,69,58,0.15)' },
          
          // 文字層次
          text: {
            DEFAULT: '#E8E8F0',
            muted:   '#8888AA',
            dim:     '#555577',
          },
          
          // 邊框
          border: {
            DEFAULT: 'rgba(0,229,255,0.12)',
            strong:  'rgba(0,229,255,0.25)',
            purple:  'rgba(191,90,242,0.15)',
          },
        },
      },
      fontFamily: {
        sans:    ['"Space Grotesk"', '"Noto Sans TC"', 'system-ui', 'sans-serif'],
        mono:    ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
        display: ['"Space Grotesk"', 'sans-serif'],
      },
      fontSize: {
        'display': ['4rem',   { lineHeight: '1.05', letterSpacing: '-0.04em', fontWeight: '700' }],
        'h1':      ['3rem',   { lineHeight: '1.1',  letterSpacing: '-0.03em' }],
        'h2':      ['2rem',   { lineHeight: '1.2',  letterSpacing: '-0.02em' }],
        'h3':      ['1.5rem', { lineHeight: '1.3',  letterSpacing: '-0.015em' }],
        'body':    ['1rem',   { lineHeight: '1.6',  letterSpacing: '-0.005em' }],
        'sm':      ['0.875rem',{ lineHeight: '1.5' }],
        'code':    ['0.875rem',{ lineHeight: '1.6',  fontFamily: '"JetBrains Mono"' }],
      },
      borderRadius: {
        'sm': '4px', 'md': '8px', 'lg': '12px',
        'xl': '20px', '2xl': '28px',
      },
      boxShadow: {
        // 暗色模式不用傳統陰影，用「發光」代替
        'glow-cyan':   '0 0 20px rgba(0,229,255,0.35), 0 0 60px rgba(0,229,255,0.15)',
        'glow-purple': '0 0 20px rgba(191,90,242,0.35), 0 0 60px rgba(191,90,242,0.15)',
        'glow-sm':     '0 0 10px rgba(0,229,255,0.2)',
        'inner-top':   'inset 0 1px 0 rgba(255,255,255,0.06)',
        'elevation-1': '0 1px 8px rgba(0,0,0,0.6)',
        'elevation-2': '0 4px 24px rgba(0,0,0,0.8)',
        'elevation-3': '0 8px 48px rgba(0,0,0,0.9)',
      },
      transitionDuration: {
        'fast': '100ms', 'base': '200ms', 'slow': '350ms', 'glow': '2000ms',
      },
      backgroundImage: {
        'gradient-ritual':
          'linear-gradient(135deg, #0A0A0F 0%, #16162A 50%, #0A0A0F 100%)',
        'gradient-cyan-purple':
          'linear-gradient(135deg, #00E5FF 0%, #BF5AF2 100%)',
        'gradient-radial-cyan':
          'radial-gradient(ellipse 60% 50% at 50% -10%, rgba(0,229,255,0.2) 0%, transparent 70%)',
        'grid-lines':
          'linear-gradient(rgba(0,229,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.04) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid': '40px 40px',
      },
      animation: {
        'neon-pulse': 'neonPulse 2s ease-in-out infinite',
        'scan-line':  'scanLine 4s linear infinite',
        'flicker':    'flicker 0.15s linear 2',
      },
      keyframes: {
        neonPulse: {
          '0%, 100%': { opacity: '0.8', filter: 'brightness(1)' },
          '50%':      { opacity: '1',   filter: 'brightness(1.2)' },
        },
        scanLine: {
          '0%':   { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.8' },
        },
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
    require('tailwindcss-animate'),
  ],
}
```

### 靈感參考連結
- [Muzli Dark Mode Design Systems Guide](https://muz.li/blog/dark-mode-design-systems-a-complete-guide-to-patterns-tokens-and-hierarchy/) — 表面層次 + Semantic Token 架構
- [Arc Browser](https://arc.net) — 流動性 UI，暗色優先
- [mager.co design blog](https://www.mager.co/blog/2026-02-08-mager-frontend-design/) — JetBrains Mono + 霓虹配色實踐
- [Aceternity UI Shooting Stars](https://ui.aceternity.com/components/shooting-stars-and-stars-background) — 深色背景星空效果

---

## 四套方案快速對照表

| 面向 | A 夢幻光子 | B Ghibli 動畫 | C 極簡科技 | D 光暗儀式 |
|------|-----------|--------------|-----------|-----------|
| **底色** | `#09090F` 宇宙黑 | `#FDFAF4` 米白 | `#000000` 純黑 | `#0A0A0F` 深夜黑 |
| **主色** | 紫 `#7C3AED` | 草綠 `#7D9B5F` | 藍 `#0070F3` | 青 `#00E5FF` |
| **情緒** | 奇幻夢境 | 溫暖故事 | 冷靜信任 | 電馭儀式 |
| **動效** | 粒子 + 光暈呼吸 | 溫和 easing，無誇張特效 | 極少，只有 hover | 霓虹閃爍 + scan line |
| **字型英文** | Space Grotesk | Playfair Display | Geist | Space Grotesk |
| **字型中文** | Noto Serif TC | Noto Serif TC | Noto Sans TC | Noto Sans TC |
| **圓角** | 大圓角（16-24px）| 超大圓角（22-48px）| 極小（4-8px）| 中圓角（8-12px） |
| **陰影風格** | 紫色光暈 | 暖色紙張影 | 幾乎無陰影 | 霓虹發光 |
| **推薦場景** | Aethermetaverse 核心 | 創意/藝術品牌 | B2B / 工具 | Web3/開發者 |
| **Magic UI 親和度** | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

---

## 延伸建議：Aethermetaverse 整合路線

若要選一套主方向，建議以 **方案A（夢幻光子系）** 為主骨幹，並從以下工具組合：

| 功能 | 推薦選擇 |
|------|---------|
| Component 基礎 | [shadcn/ui](https://ui.shadcn.com) + [Radix UI](https://www.radix-ui.com/primitives) |
| Hero 背景特效 | [Magic UI Particles](https://magicui.design/docs/components/particles) / [Aceternity Background Beams](https://ui.aceternity.com/components/background-beams) |
| 標題動畫 | [Magic UI Animated Gradient Text](https://magicui.design/docs/components/animated-gradient-text) + [Blur Fade](https://magicui.design/docs/components/blur-fade) |
| 按鈕 | [Magic UI Shimmer Button](https://magicui.design/docs/components/shimmer-button) |
| Feature Grid | [Magic UI Bento Grid](https://magicui.design/docs/components/bento-grid) |
| Dark Mode Toggle | [Magic UI Animated Theme Toggler](https://magicui.design/docs/components/animated-theme-toggler) |
| 表單 | shadcn/ui Form + React Hook Form + Zod |
| Data Table | shadcn/ui DataTable + TanStack Table |
| Modal / Dialog | shadcn/ui Dialog（Radix 底層） |
| Navigation | shadcn/ui NavigationMenu + Sheet（手機） |

---

*研究完成日期：2025年*
*資料來源均以行內連結標示於各章節*
