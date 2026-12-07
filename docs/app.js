(function () {
  "use strict";

  /* ═══════════════════════════════════════════════════════════
     1. Zero-Lag GPU-Upscaled Silky Cobalt Aurora Canvas
     Draws at 160x100 (0.08ms/frame!) so GPU bilinear scaling yields
     silky smooth aurora without expensive CSS filter:blur() lag
     ═══════════════════════════════════════════════════════════ */
  function initAuroraCanvas(canvasId, seedOffset) {
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    var ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var clouds = [
      { x: 0.16, y: 0.2, r: 0.56, ax: 0.3, ay: 0.22, sx: 0.0008, sy: 0.00062, c0: "rgba(6, 46, 184, 0.95)", c1: "rgba(6, 46, 184, 0)" },
      { x: 0.82, y: 0.22, r: 0.58, ax: 0.28, ay: 0.24, sx: -0.00072, sy: 0.00076, c0: "rgba(186, 222, 255, 0.9)", c1: "rgba(186, 222, 255, 0)" },
      { x: 0.5, y: 0.58, r: 0.52, ax: 0.34, ay: 0.2, sx: 0.00088, sy: -0.00066, c0: "rgba(235, 246, 255, 0.78)", c1: "rgba(235, 246, 255, 0)" },
      { x: 0.86, y: 0.84, r: 0.6, ax: 0.26, ay: 0.2, sx: -0.00078, sy: -0.00058, c0: "rgba(8, 54, 206, 0.94)", c1: "rgba(8, 54, 206, 0)" },
      { x: 0.2, y: 0.8, r: 0.52, ax: 0.3, ay: 0.2, sx: 0.00068, sy: -0.00082, c0: "rgba(118, 188, 255, 0.82)", c1: "rgba(118, 188, 255, 0)" },
    ];

    /* Tiny fixed offscreen buffer -> free GPU bilinear smoothing & <0.1ms paint */
    canvas.width = 160;
    canvas.height = 100;

    function draw(t) {
      var w = canvas.width;
      var h = canvas.height;
      var time = t + seedOffset;
      var shift = Math.sin(time * 0.0007) * 0.25;

      var base = ctx.createLinearGradient(0, h * shift, w, h * (1 - shift));
      base.addColorStop(0, "#1249cc");
      base.addColorStop(0.5, "#4c8af4");
      base.addColorStop(1, "#1b5ce0");
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);

      var maxDim = Math.max(w, h);
      for (var i = 0; i < clouds.length; i++) {
        var c = clouds[i];
        var cx = (c.x + Math.sin(time * c.sx + i * 1.4) * c.ax) * w;
        var cy = (c.y + Math.cos(time * c.sy + i * 1.8) * c.ay) * h;
        var pulse = 1 + Math.sin(time * 0.001 + i * 2.0) * 0.12;
        var rad = c.r * maxDim * pulse;
        var grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        grad.addColorStop(0, c.c0);
        grad.addColorStop(1, c.c1);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      /* Soft luminous sweeping aurora band (pure radial ellipse, zero hard edges) */
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      var bx = (0.5 + Math.sin(time * 0.00085) * 0.28) * w;
      var by = (0.38 + Math.cos(time * 0.00065) * 0.16) * h;
      ctx.translate(bx, by);
      ctx.rotate(-0.28 + Math.sin(time * 0.0005) * 0.12);
      ctx.scale(2.1, 0.55);
      var bandGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.42);
      bandGrad.addColorStop(0, "rgba(220, 240, 255, 0.42)");
      bandGrad.addColorStop(0.55, "rgba(130, 190, 255, 0.18)");
      bandGrad.addColorStop(1, "rgba(130, 190, 255, 0)");
      ctx.fillStyle = bandGrad;
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    draw(0);

    if (!reducedMotion) {
      var isVisible = true;
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (entries) {
          isVisible = entries[0] && entries[0].isIntersecting;
        });
        io.observe(canvas);
      }
      var lastFrame = 0;
      var rafLoop = function (now) {
        /* Cap canvas redraw at ~30fps so scroll compositor gets 100% GPU priority */
        if (isVisible && now - lastFrame >= 32) {
          lastFrame = now;
          draw(now);
        }
        requestAnimationFrame(rafLoop);
      };
      requestAnimationFrame(rafLoop);
    }
  }

  initAuroraCanvas("hero-canvas", 0);
  initAuroraCanvas("cta-canvas", 2600);

  /* ═══════════════════════════════════════════════════════════
     2. 120fps Pure-GPU Scroll-Linked Planar -> Frosted-Glass Dock
     Only mutates CSS transform/opacity (ZERO width/padding layout reflow!)
     ═══════════════════════════════════════════════════════════ */
  var dockNav = document.getElementById("island-nav");
  if (dockNav) {
    var MORPH_START = 180;
    var MORPH_END = 380;
    var dockRaf = 0;
    var lastP = -1;
    var isGlassActive = false;

    var syncDockGeometry = function () {
      var fullW = Math.min(1180, Math.max(280, window.innerWidth - 44));
      var pillW = window.innerWidth <= 760 ? Math.min(248, fullW) : Math.min(548, fullW);
      var shift = Math.max(0, (fullW - pillW) / 2 + 7);
      var scaleStart = Math.max(1, fullW / pillW);
      dockNav.style.setProperty("--dock-pill-w", pillW + "px");
      dockNav.style.setProperty("--dock-shift", shift.toFixed(1) + "px");
      dockNav.style.setProperty("--dock-scale-start", scaleStart.toFixed(3));
    };

    var applyDockProgress = function () {
      dockRaf = 0;
      var y = window.scrollY || 0;
      var p = (y - MORPH_START) / (MORPH_END - MORPH_START);
      if (p < 0) p = 0;
      if (p > 1) p = 1;
      if (p === lastP) return;
      lastP = p;

      dockNav.style.setProperty("--dock-p", p.toFixed(4));
      var wantGlass = p > 0.38;
      if (wantGlass !== isGlassActive) {
        isGlassActive = wantGlass;
        dockNav.classList.toggle("is-glass", wantGlass);
      }
    };

    var onScrollDock = function () {
      if (!dockRaf) dockRaf = requestAnimationFrame(applyDockProgress);
    };

    syncDockGeometry();
    applyDockProgress();
    window.addEventListener("scroll", onScrollDock, { passive: true });
    window.addEventListener(
      "resize",
      function () {
        syncDockGeometry();
        lastP = -1;
        onScrollDock();
      },
      { passive: true }
    );
  }

  var revealGroups = document.querySelectorAll("[data-reveal-group]");
  if ("IntersectionObserver" in window && revealGroups.length) {
    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -10px 0px" }
    );
    revealGroups.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealGroups.forEach(function (el) {
      el.classList.add("is-revealed");
    });
  }

  /* ═══════════════════════════════════════════════════════════
     3. Bilingual Dictionary (zh-CN / en)
     ═══════════════════════════════════════════════════════════ */
  var I18N = {
    "zh-CN": {
      pageTitle: "PureRead — 你的字体，网页随你而变",
      pageDesc:
        "PureRead 是一款免费开源、零追踪的浏览器字体替换扩展。独立控制正文、代码等宽与数学公式字体，自动避开图标与播放器，支持 iframe、Shadow DOM 与可视化页面拾取。",
      "nav.skip": "跳至正文",
      "nav.top": "首页",
      "nav.features": "特性",
      "nav.dimensions": "原理",
      "nav.install": "安装",
      "nav.faq": "疑问",
      "nav.downloadAria": "下载 PureRead",
      "hero.pill": "v1.2.0 · 免费开源 · 零数据追踪",
      "hero.title": "你的字体，网页随你而变",
      "hero.sub": "正文、代码等宽与数学公式独立换字，自动避开图标与播放器。",
      "hero.ctaPrimary": "免费下载 v1.2.0",
      "hero.ctaGithub": "查看 GitHub 源码",
      "workbench.original": "原站样式",
      "workbench.enabled": "PureRead 生效",
      "specimen.kicker": "阅读样张 · 点击底部控制栏实时切换",
      "specimen.title": "好字体应当安静地退到文字背后",
      "specimen.body":
        "屏幕长文阅读的疲惫，往往来自拥挤的默认无衬线、难分 0 与 O 的代码字形，以及格格不入的公式排版。PureRead 在页面绘制前写入唯一一段 CSS，让正文、代码与数学公式各自归位，同时完整保留所有图标字体与媒体控件。",
      "specimen.protectedShort": "图标与播放器默认保护",
      "dim.monoShort": "代码 / 等宽",
      "dim.mathShort": "数学公式",
      "slot.std": "正文",
      "slot.mono": "代码",
      "slot.math": "公式",
      "slot.pick": "拾取排除",
      "font.editorial": "Newsreader + 思源宋体",
      "font.literata": "Literata + 思源宋体",
      "font.kai": "霞鹜文楷 / 楷体",
      "font.clean": "Inter + 苹方",
      "font.none": "留空（原字体）",
      "picker.activeTitle": "页面拾取 · 排除模式",
      "picker.hoverHint": "点击下方任意区块将其排除换字",
      "picker.esc": "Esc 退出",
      "picker.undo": "撤销",
      "picker.added": "已排除换字：{selector}",
      "picker.undone": "已撤销排除：{selector}",
      "features.heading": "克制的设计，细腻的工程",
      "features.sub": "不重排网页、不拖慢加载，把每一种棘手的阅读场景都处理到位。",
      "v1.std": "标准正文",
      "v1.mono": "代码 / 等宽 · 行高 1.4",
      "v1.math": "MathML / KaTeX",
      "v2.before": "常规全局换字",
      "v4.saved": "规则已写入",
      "v6.zero": "追踪埋点与账号",
      "f1.title": "三类文字，独立控制",
      "f1.desc": "正文、代码等宽与数学公式彼此分离，留空哪一项即保留原站字体。",
      "f2.title": "图标与播放器零破坏",
      "f2.desc": "选择器层面预先排除图标字体、SVG 与视频控件，从根源告别豆腐块。",
      "f3.title": "穿透 Shadow DOM 与 iframe",
      "f3.desc": "递归注入开放 Shadow Root 与嵌套子框架，并自动识别延迟挂载组件与文字伪元素。",
      "f4.title": "点选即生效的页面拾取",
      "f4.desc": "无需读源码，直接在页面上点选任意元素补充匹配或精准排除，支持 6 秒一键撤销。",
      "f5.title": "字体栈排序与真容预览",
      "f5.desc": "虚拟列表丝滑预览数百款本机字体，拖拽或快捷键调整中英回退优先级。",
      "f6.title": "零追踪、开源与多端同步",
      "f6.desc": "不收集任何浏览数据，界面零远程字体；配置随浏览器账号同步并可导出 JSON。",
      "arch.heading": "为现代复杂网页而写",
      "arch.sub": "不只是换一个 <code>font-family</code>，更是对编辑器、站点开关与最小权限的长期打磨。",
      "arch.c1Tag": "工程细节",
      "arch.c1Title": "编辑器不断行，站点规则双向自由",
      "arch.c1Desc":
        "自动识别 CodeMirror、Monaco、Ace 与 xterm，只替换等宽字族而不强制覆盖行高，避免光标错位；站点开关支持双向语义——全局开启时可把单个站点设为黑名单 OFF，全局关闭时也可把常读站点设为白名单 ON。",
      "arch.c2Tag": "权限透明",
      "arch.c2Title": "仅 4 项最小权限",
      "arch.c2Desc": "不声明 <code>host_permissions</code>，唯一只读外联请求是每 12 小时检查 GitHub 新版本。",
      "perm.storage": "保存字体、方案与站点规则",
      "perm.activeTab": "弹窗打开时匹配当前域名",
      "perm.font": "读取本机已安装字体列表",
      "perm.alarms": "每 12 小时检查 GitHub 新版",
      "perm.link": "阅读完整隐私声明",
      "install.heading": "一分钟安装，即刻换字",
      "install.sub": "支持 Chrome、Edge、Brave、Arc 等 Chromium 内核浏览器，解压即用。",
      "install.s1Title": "下载并解压发布包",
      "install.s1Desc": "前往 GitHub Releases 获取 <code>PureRead-v1.2.0.zip</code>，解压到本地常驻文件夹。",
      "install.s1Btn": "前往 Releases 下载",
      "install.s2Title": "开启扩展开发者模式",
      "install.s2Desc": "在地址栏打开扩展管理页，点亮右上角的「开发者模式」开关。",
      "install.copy": "复制",
      "install.copied": "已复制",
      "install.s3Title": "加载已解压的扩展程序",
      "install.s3Desc": "点击左上角「加载已解压的扩展程序」选中解压目录，固定到工具栏即可开始使用。",
      "install.s3Note": "纯原生 JS · 零构建依赖",
      "install.ffNote":
        'Firefox 用户可借助 <a href="https://addons.mozilla.org/zh-CN/firefox/addon/crxinstaller/" target="_blank" rel="noopener noreferrer">CRX Installer</a> 导入；因 Firefox 未实现 <code>chrome.fontSettings</code>，直接键入本机字体名即可生效。',
      "faq.heading": "常见问题",
      "faq.q1": "会破坏网页布局或出现明显字体闪烁吗？",
      "faq.a1":
        "不会改变布局结构。PureRead 在 <code>document_start</code> 阶段即写入唯一 <code>&lt;style&gt;</code> 标签，在浏览器绘制前就指定目标字体，最大限度避免闪烁。",
      "faq.q2": "可以只换代码块字体，正文保留原网站样式吗？",
      "faq.a2":
        "完全可以。标准、代码等宽与数学公式三项彼此独立，留空哪一项，该类文本就保持网页原样，不写入对应规则。",
      "faq.q3": "某些网站里的特殊组件没换到，或者想排除某一块怎么办？",
      "faq.a3":
        "打开弹窗底部的「页面拾取」，选择对应类别后直接在网页上单击元素即可自动生成 CSS 选择器（含 Shadow DOM 的 ::part 链）并立刻生效，误操作可在 6 秒内一键撤销。",
      "faq.q4": "如何分别指定英文字体和中文字体？",
      "faq.a4":
        "PureRead 原生支持逗号分隔的字体栈：先选英文字体，再追加中文字体作为回退，浏览器会自动按字形逐个匹配。弹窗支持拖拽和 <code>Alt+←/→</code> 随时调序。",
      "faq.q5": "换设备后配置和方案会丢失吗？",
      "faq.a5":
        "字体映射、预设方案与站点规则存于 <code>chrome.storage.sync</code>，登录同一浏览器账号即自动同步；控制中心也支持导出与导入 JSON 文件备份。",
      "closing.title": "换上顺眼的字体，重新爱上网页阅读。",
      "closing.sub": "完全免费 · MIT 开源 · 零账号零追踪",
      "closing.cta": "免费获取 PureRead",
      "footer.desc": "你的字体，你做主。轻量、纯粹的浏览器网页换字扩展。",
      "footer.privacy": "隐私说明",
      "footer.copy": "© 2026 PureRead · 基于 MIT 协议开源",
    },
    en: {
      pageTitle: "PureRead — Your fonts, on every web page",
      pageDesc:
        "A free, open-source, zero-telemetry browser extension that swaps standard, monospace code, and math fonts independently without breaking icons or media players.",
      "nav.skip": "Skip to content",
      "nav.top": "Home",
      "nav.features": "Features",
      "nav.dimensions": "Craft",
      "nav.install": "Install",
      "nav.faq": "FAQ",
      "nav.downloadAria": "Download PureRead",
      "hero.pill": "v1.2.0 · Free & Open Source · Zero Tracking",
      "hero.title": "Your fonts, on every web page",
      "hero.sub":
        "Swap body text, monospace code, and math independently — while leaving icons and media players untouched.",
      "hero.ctaPrimary": "Download v1.2.0 Free",
      "hero.ctaGithub": "View on GitHub",
      "workbench.original": "Original",
      "workbench.enabled": "PureRead Active",
      "specimen.kicker": "Live Reading Specimen · Try switching fonts below",
      "specimen.title": "Good typography steps quietly out of the way",
      "specimen.body":
        "Reading fatigue rarely comes from the prose itself — it comes from cramped sans-serifs, ambiguous code glyphs, and mismatched math formulas. PureRead writes a single stylesheet before first paint so prose, code, and math each follow your own font stack while keeping every icon and player intact.",
      "specimen.protectedShort": "Icons & players protected",
      "dim.monoShort": "Code / Mono",
      "dim.mathShort": "Math",
      "slot.std": "Text",
      "slot.mono": "Code",
      "slot.math": "Math",
      "slot.pick": "Pick Exclude",
      "font.editorial": "Newsreader + Noto Serif",
      "font.literata": "Literata + Noto Serif",
      "font.kai": "LXGW WenKai / Kai",
      "font.clean": "Inter + System",
      "font.none": "Original font",
      "picker.activeTitle": "Element Picker · Exclude Mode",
      "picker.hoverHint": "Click any block below to exclude it from replacement",
      "picker.esc": "Esc to exit",
      "picker.undo": "Undo",
      "picker.added": "Excluded: {selector}",
      "picker.undone": "Undid exclusion: {selector}",
      "features.heading": "Restrained design, careful engineering",
      "features.sub": "Zero layout reflow, zero bloat — handling the hard edges of real web pages.",
      "v1.std": "Standard prose",
      "v1.mono": "Code / Mono · 1.4 line-height",
      "v1.math": "MathML / KaTeX",
      "v2.before": "Naive font replacers",
      "v4.saved": "Rule saved",
      "v6.zero": "Tracking & accounts",
      "f1.title": "Three independent slots",
      "f1.desc": "Configure body prose, monospace code, and math separately. Leave any slot empty to keep the site's original.",
      "f2.title": "Zero broken icons or players",
      "f2.desc": "Icon fonts, SVGs, and media players are excluded upfront at the selector level — never tofu boxes.",
      "f3.title": "Shadow DOM & iframe piercing",
      "f3.desc": "Recursively injects into open shadow roots and subframes, tracking late-mounted widgets and text pseudo-elements.",
      "f4.title": "Point-and-click Element Picker",
      "f4.desc": "Click any element directly on the page to match or exclude it immediately — with a 6-second Undo toast.",
      "f5.title": "Ordered font stacks & previews",
      "f5.desc": "Preview hundreds of local fonts in their own typeface and reorder multi-script fallback stacks effortlessly.",
      "f6.title": "Zero telemetry & profile sync",
      "f6.desc": "No browsing telemetry or remote UI fonts. Sync presets via your browser account or export JSON backups.",
      "arch.heading": "Built for the messy edges of modern web apps",
      "arch.sub": "More than a single <code>font-family</code> — carefully tuned for editors, per-site rules, and minimal permissions.",
      "arch.c1Tag": "Engineering craft",
      "arch.c1Title": "Editor-safe metrics, bidirectional per-site rules",
      "arch.c1Desc":
        "Detects CodeMirror, Monaco, Ace, and xterm automatically and updates only their font-family so cursors stay aligned. Per-site rules work both ways: blocklist individual sites while global is on, or allowlist favorites while global is off.",
      "arch.c2Tag": "Permission transparency",
      "arch.c2Title": "Only 4 minimal permissions",
      "arch.c2Desc": "No <code>host_permissions</code> declared. The sole read-only request checks GitHub Releases every 12 hours.",
      "perm.storage": "Save font stacks, presets, and site rules",
      "perm.activeTab": "Match active tab hostname on popup open",
      "perm.font": "List locally installed fonts for preview",
      "perm.alarms": "Check GitHub Releases every 12 hours",
      "perm.link": "Read full Privacy Policy",
      "install.heading": "Install in under a minute",
      "install.sub": "Works on Chrome, Edge, Brave, Arc, and every Chromium-based browser.",
      "install.s1Title": "Download and unzip the release",
      "install.s1Desc": "Grab <code>PureRead-v1.2.0.zip</code> from GitHub Releases and extract it to a permanent folder.",
      "install.s1Btn": "Download on Releases",
      "install.s2Title": "Enable Developer mode",
      "install.s2Desc": "Open your extensions page and switch on Developer mode in the top-right corner.",
      "install.copy": "Copy",
      "install.copied": "Copied",
      "install.s3Title": "Load unpacked",
      "install.s3Desc": "Click Load unpacked, select the extracted folder, and pin PureRead to your toolbar.",
      "install.s3Note": "Plain JS · zero build step",
      "install.ffNote":
        'Firefox users can import via <a href="https://addons.mozilla.org/en-US/firefox/addon/crxinstaller/" target="_blank" rel="noopener noreferrer">CRX Installer</a>. Because Firefox omits <code>chrome.fontSettings</code>, type any local font name directly.',
      "faq.heading": "Frequently asked questions",
      "faq.q1": "Does it break layouts or cause visible font flicker?",
      "faq.a1":
        "No. PureRead injects a single <code>&lt;style&gt;</code> tag at <code>document_start</code> before first paint and only changes font-family.",
      "faq.q2": "Can I replace only code blocks and leave body text unchanged?",
      "faq.a2":
        "Yes. Standard, Code / Monospace, and Math are completely independent — leaving any slot blank leaves that text untouched.",
      "faq.q3": "What if a specific widget is missed or shouldn't change?",
      "faq.a3":
        "Open Element Picker at the bottom of the popup and click the element on the page. PureRead generates a unique selector (including Shadow DOM ::part chains) and offers a 6-second Undo.",
      "faq.q4": "How do I pair different Latin and CJK fonts?",
      "faq.a4":
        "PureRead supports ordered comma-separated font stacks: pick your Latin font first and append a CJK fallback next. Reorder chips anytime via drag or <code>Alt+←/→</code>.",
      "faq.q5": "Will my presets sync across machines?",
      "faq.a5":
        "Rules and presets are stored in <code>chrome.storage.sync</code> and travel with your browser profile. You can also export and import JSON backups in the Control Center.",
      "closing.title": "Read the web in the typefaces you love.",
      "closing.sub": "Free forever · MIT Open Source · Zero tracking",
      "closing.cta": "Download PureRead Free",
      "footer.desc": "Your font, your rules. A lightweight, clean web font switcher.",
      "footer.privacy": "Privacy",
      "footer.copy": "© 2026 PureRead · Open-sourced under the MIT License",
    },
  };

  function detectInitialLang() {
    try {
      var saved = localStorage.getItem("pureread-landing-lang");
      if (saved === "zh-CN" || saved === "en") return saved;
    } catch (e) {}
    return navigator.language && navigator.language.toLowerCase().startsWith("zh")
      ? "zh-CN"
      : "en";
  }

  var currentLang = detectInitialLang();

  function t(key, vars) {
    var table = I18N[currentLang] || I18N["zh-CN"];
    var str = table[key] || I18N["zh-CN"][key] || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace("{" + k + "}", vars[k]);
      });
    }
    return str;
  }

  var langToggleBtn = document.getElementById("lang-toggle");

  function applyTranslations() {
    document.documentElement.lang = currentLang;
    document.title = t("pageTitle");

    var descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.content = t("pageDesc");

    if (langToggleBtn) {
      langToggleBtn.textContent = currentLang === "zh-CN" ? "EN" : "中文";
    }

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });

    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-html");
      if (key) el.innerHTML = t(key);
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      if (key) el.setAttribute("aria-label", t(key));
    });

    renderShowcase();
  }

  if (langToggleBtn) {
    langToggleBtn.addEventListener("click", function () {
      currentLang = currentLang === "zh-CN" ? "en" : "zh-CN";
      try {
        localStorage.setItem("pureread-landing-lang", currentLang);
      } catch (e) {}
      applyTranslations();
    });
  }

  /* ═══════════════════════════════════════════════════════════
     4. Calm Interactive Showcase & Custom Font-Preview Dropdowns
     ═══════════════════════════════════════════════════════════ */
  var FONT_STACKS = {
    standard: {
      editorial: {
        css: '"Newsreader", "Noto Serif SC", "Songti SC", Georgia, serif',
        chips: ["Newsreader", "Noto Serif SC", "serif"],
        labelKey: "font.editorial",
        metaZh: "典雅书刊衬线",
        metaEn: "Editorial Serif",
      },
      literata: {
        css: '"Literata", "Noto Serif SC", Georgia, serif',
        chips: ["Literata", "Noto Serif SC", "serif"],
        labelKey: "font.literata",
        metaZh: "温润精读衬线",
        metaEn: "Bookish Serif",
      },
      kai: {
        css: '"LXGW WenKai", "Kaiti SC", "STKaiti", "KaiTi", "Newsreader", serif',
        chips: ["LXGW WenKai", "Kaiti SC", "serif"],
        labelKey: "font.kai",
        metaZh: "手写人文楷体",
        metaEn: "Humanist Kai",
      },
      clean: {
        css: '"Inter", "PingFang SC", -apple-system, sans-serif',
        chips: ["Inter", "PingFang SC", "sans-serif"],
        labelKey: "font.clean",
        metaZh: "现代清晰无衬线",
        metaEn: "Modern Crisp Sans",
      },
      "": {
        css: "inherit",
        chips: [],
        labelKey: "font.none",
        metaZh: "保持网页原字体",
        metaEn: "Keep site original",
      },
    },
    mono: {
      jetbrains: {
        css: '"JetBrains Mono", ui-monospace, monospace',
        chips: ["JetBrains Mono", "monospace"],
        label: "JetBrains Mono",
        metaZh: "连字清晰 · 推荐代码",
        metaEn: "Sharp developer mono",
      },
      ibm: {
        css: '"IBM Plex Mono", ui-monospace, monospace',
        chips: ["IBM Plex Mono", "monospace"],
        label: "IBM Plex Mono",
        metaZh: "清爽工程等宽",
        metaEn: "Clean technical mono",
      },
      fira: {
        css: '"Fira Code", ui-monospace, monospace',
        chips: ["Fira Code", "monospace"],
        label: "Fira Code",
        metaZh: "编程连字等宽",
        metaEn: "Ligature code mono",
      },
      "": {
        css: "ui-monospace, SFMono-Regular, Menlo, monospace",
        chips: [],
        labelKey: "font.none",
        metaZh: "保持网页原字体",
        metaEn: "Keep site original",
      },
    },
    math: {
      stix: {
        css: '"STIX Two Text", "Cambria Math", Georgia, serif',
        chips: ["STIX Two Text", "serif"],
        label: "STIX Two Text",
        metaZh: "学术出版级数学体",
        metaEn: "Academic math serif",
      },
      newsreader: {
        css: '"Newsreader", Georgia, serif',
        chips: ["Newsreader", "serif"],
        label: "Newsreader Italic",
        metaZh: "古典书刊斜体",
        metaEn: "Editorial italic serif",
      },
      jetbrains: {
        css: '"JetBrains Mono", ui-monospace, monospace',
        chips: ["JetBrains Mono", "monospace"],
        label: "JetBrains Mono",
        metaZh: "等宽对齐公式",
        metaEn: "Monospace math",
      },
      "": {
        css: "Georgia, serif",
        chips: [],
        labelKey: "font.none",
        metaZh: "保持网页原字体",
        metaEn: "Keep site original",
      },
    },
  };

  var DIM_ORDER = {
    standard: ["editorial", "literata", "kai", "clean", ""],
    mono: ["jetbrains", "ibm", "fira", ""],
    math: ["stix", "newsreader", "jetbrains", ""],
  };

  var state = {
    enabled: true,
    fonts: { standard: "editorial", mono: "jetbrains", math: "stix" },
    picking: false,
    pickedRules: [],
    lastRuleUndo: null,
    toastTimer: null,
  };

  var rootEl = document.documentElement;
  var specimenWindow = document.getElementById("specimen-window");
  var specimenArticle = document.getElementById("specimen-article");
  var codeStandardVal = document.getElementById("code-standard-val");
  var codeMonoVal = document.getElementById("code-mono-val");
  var pickerHud = document.getElementById("picker-hud");
  var pickerHudSelector = document.getElementById("picker-hud-selector");
  var pickerHudCancel = document.getElementById("picker-hud-cancel");
  var pickerTriggerBtn = document.getElementById("btn-pick-exclude");
  var pickerToast = document.getElementById("picker-toast");
  var pickerToastMsg = document.getElementById("picker-toast-msg");
  var pickerToastUndo = document.getElementById("picker-toast-undo");
  var activeRulesBar = document.getElementById("active-rules-bar");

  function getFontLabel(entry) {
    return entry.labelKey ? t(entry.labelKey) : entry.label;
  }

  function formatCssStack(chips) {
    return chips
      .map(function (c) {
        return c === "serif" || c === "sans-serif" || c === "monospace" ? c : '"' + c + '"';
      })
      .join(", ");
  }

  function closeAllFontDropdowns(exceptDropdown) {
    document.querySelectorAll(".font-dropdown.is-open").forEach(function (dd) {
      if (dd === exceptDropdown) return;
      dd.classList.remove("is-open");
      var trigger = dd.querySelector(".slot-trigger");
      var menu = dd.querySelector(".font-menu");
      if (trigger) trigger.setAttribute("aria-expanded", "false");
      if (menu) menu.hidden = true;
    });
  }

  function renderFontDropdown(dim, currentKey) {
    var dd = document.querySelector('.font-dropdown[data-dim="' + dim + '"]');
    if (!dd) return;
    var triggerLabel = dd.querySelector(".font-trigger-label");
    var menu = dd.querySelector(".font-menu");
    var currentEntry = FONT_STACKS[dim][currentKey] || FONT_STACKS[dim][""];

    if (triggerLabel) {
      triggerLabel.textContent = getFontLabel(currentEntry);
      triggerLabel.classList.toggle("is-muted", !currentKey);
      triggerLabel.style.fontFamily = currentKey ? currentEntry.css : "";
    }

    if (!menu) return;
    menu.innerHTML = "";
    DIM_ORDER[dim].forEach(function (key) {
      var entry = FONT_STACKS[dim][key];
      var opt = document.createElement("button");
      opt.type = "button";
      opt.className = "font-option" + (key === currentKey ? " is-selected" : "");
      opt.setAttribute("role", "option");
      opt.setAttribute("aria-selected", key === currentKey ? "true" : "false");

      var copy = document.createElement("span");
      copy.className = "font-option-copy";

      var nameEl = document.createElement("span");
      nameEl.className = "font-option-name";
      nameEl.textContent = getFontLabel(entry);
      if (key) nameEl.style.fontFamily = entry.css;

      var metaEl = document.createElement("span");
      metaEl.className = "font-option-meta";
      metaEl.textContent = currentLang === "zh-CN" ? entry.metaZh : entry.metaEn;

      copy.appendChild(nameEl);
      copy.appendChild(metaEl);

      var checkSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      checkSvg.setAttribute("class", "font-option-check");
      checkSvg.setAttribute("viewBox", "0 0 16 16");
      checkSvg.setAttribute("fill", "none");
      checkSvg.setAttribute("stroke", "currentColor");
      checkSvg.setAttribute("stroke-width", "2");
      checkSvg.setAttribute("stroke-linecap", "round");
      checkSvg.setAttribute("stroke-linejoin", "round");
      checkSvg.setAttribute("aria-hidden", "true");
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "M3.5 8.5 6.5 11.5 12.5 5");
      checkSvg.appendChild(path);

      opt.appendChild(copy);
      opt.appendChild(checkSvg);

      opt.addEventListener("click", function () {
        state.fonts[dim] = key;
        if (key && !state.enabled) state.enabled = true;
        closeAllFontDropdowns(null);
        renderShowcase();
      });

      menu.appendChild(opt);
    });
  }

  function renderPickedRulesBar() {
    if (!activeRulesBar) return;
    activeRulesBar.innerHTML = "";
    state.pickedRules.forEach(function (rule, idx) {
      var pill = document.createElement("span");
      pill.className = "rule-pill";
      pill.textContent = rule.selector;

      var removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.textContent = "×";
      removeBtn.setAttribute("aria-label", "Remove " + rule.selector);
      removeBtn.addEventListener("click", function () {
        removePickedRule(idx);
      });
      pill.appendChild(removeBtn);
      activeRulesBar.appendChild(pill);
    });
  }

  function renderShowcase() {
    var stdEntry = FONT_STACKS.standard[state.fonts.standard] || FONT_STACKS.standard[""];
    var monoEntry = FONT_STACKS.mono[state.fonts.mono] || FONT_STACKS.mono[""];
    var mathEntry = FONT_STACKS.math[state.fonts.math] || FONT_STACKS.math[""];

    rootEl.style.setProperty(
      "--spec-standard",
      state.fonts.standard ? stdEntry.css : "var(--font-sans)"
    );
    rootEl.style.setProperty(
      "--spec-mono",
      state.fonts.mono ? monoEntry.css : "ui-monospace, SFMono-Regular, Menlo, monospace"
    );
    rootEl.style.setProperty(
      "--spec-math",
      state.fonts.math ? mathEntry.css : "Georgia, serif"
    );

    if (specimenArticle) {
      specimenArticle.classList.toggle("is-active", state.enabled);
    }

    document.querySelectorAll(".compare-btn").forEach(function (btn) {
      var wantsOn = btn.getAttribute("data-toggle-master") === "on";
      btn.classList.toggle("is-active", wantsOn === state.enabled);
    });

    if (codeStandardVal) {
      codeStandardVal.textContent =
        state.enabled && state.fonts.standard
          ? formatCssStack(stdEntry.chips)
          : "/* unchanged */";
    }
    if (codeMonoVal) {
      codeMonoVal.textContent =
        state.enabled && state.fonts.mono
          ? formatCssStack(monoEntry.chips)
          : "/* unchanged */";
    }

    ["standard", "mono", "math"].forEach(function (dim) {
      renderFontDropdown(dim, state.fonts[dim]);
    });

    if (pickerTriggerBtn) {
      pickerTriggerBtn.classList.toggle("is-active", state.picking);
    }

    renderPickedRulesBar();
  }

  document.querySelectorAll(".compare-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.enabled = btn.getAttribute("data-toggle-master") === "on";
      renderShowcase();
    });
  });

  document.querySelectorAll(".font-dropdown").forEach(function (dd) {
    var trigger = dd.querySelector(".slot-trigger");
    var menu = dd.querySelector(".font-menu");
    if (!trigger || !menu) return;

    trigger.addEventListener("click", function (event) {
      event.stopPropagation();
      var willOpen = !dd.classList.contains("is-open");
      closeAllFontDropdowns(willOpen ? dd : null);
      dd.classList.toggle("is-open", willOpen);
      trigger.setAttribute("aria-expanded", willOpen ? "true" : "false");
      menu.hidden = !willOpen;
    });
  });

  document.addEventListener("click", function (event) {
    if (!event.target.closest(".font-dropdown")) {
      closeAllFontDropdowns(null);
    }
  });

  /* ═══════════════════════════════════════════════════════════
     5. Live Element Picker inside Showcase
     ═══════════════════════════════════════════════════════════ */
  function setPicking(active) {
    state.picking = active;
    if (specimenWindow) specimenWindow.classList.toggle("is-picking", active);
    if (pickerHud) {
      pickerHud.hidden = !active;
      if (active && pickerHudSelector) {
        pickerHudSelector.textContent = t("picker.hoverHint");
      }
    }
    closeAllFontDropdowns(null);
    renderShowcase();
  }

  function showToast(msg, allowUndo) {
    if (!pickerToast || !pickerToastMsg || !pickerToastUndo) return;
    clearTimeout(state.toastTimer);
    pickerToastMsg.textContent = msg;
    pickerToastUndo.hidden = !allowUndo;
    pickerToast.hidden = false;
    state.toastTimer = setTimeout(function () {
      pickerToast.hidden = true;
      state.lastRuleUndo = null;
    }, 6000);
  }

  function removePickedRule(index) {
    var removed = state.pickedRules.splice(index, 1)[0];
    if (!removed) return;
    if (removed.el) removed.el.removeAttribute("data-picked-override");
    renderPickedRulesBar();
  }

  if (pickerTriggerBtn) {
    pickerTriggerBtn.addEventListener("click", function () {
      setPicking(!state.picking);
    });
  }

  if (pickerHudCancel) {
    pickerHudCancel.addEventListener("click", function () {
      setPicking(false);
    });
  }

  if (pickerToastUndo) {
    pickerToastUndo.addEventListener("click", function () {
      if (!state.lastRuleUndo) return;
      var target = state.lastRuleUndo;
      var idx = state.pickedRules.indexOf(target);
      if (idx !== -1) removePickedRule(idx);
      state.lastRuleUndo = null;
      showToast(t("picker.undone", { selector: target.selector }), false);
    });
  }

  if (specimenArticle) {
    specimenArticle.addEventListener("mouseover", function (event) {
      if (!state.picking || !pickerHudSelector) return;
      var targetEl = event.target.closest("[data-pick-selector]");
      if (targetEl) {
        pickerHudSelector.textContent = targetEl.getAttribute("data-pick-selector");
      }
    });

    specimenArticle.addEventListener("click", function (event) {
      if (!state.picking) return;
      var targetEl = event.target.closest("[data-pick-selector]");
      if (!targetEl) return;
      event.preventDefault();

      var selector = targetEl.getAttribute("data-pick-selector");
      var existingIdx = state.pickedRules.findIndex(function (r) {
        return r.el === targetEl;
      });
      if (existingIdx !== -1) state.pickedRules.splice(existingIdx, 1);

      targetEl.setAttribute("data-picked-override", "exclude");
      var rule = { selector: selector, el: targetEl };
      state.pickedRules.push(rule);
      state.lastRuleUndo = rule;

      setPicking(false);
      showToast(t("picker.added", { selector: selector }), true);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (state.picking) setPicking(false);
      closeAllFontDropdowns(null);
    }
  });

  /* ═══════════════════════════════════════════════════════════
     6. Copy chrome://extensions/ Helper
     ═══════════════════════════════════════════════════════════ */
  var copyBtn = document.getElementById("copy-ext-url");
  var extUrlEl = document.getElementById("chrome-ext-url");
  if (copyBtn && extUrlEl) {
    copyBtn.addEventListener("click", function () {
      var text = extUrlEl.textContent || "chrome://extensions/";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          copyBtn.textContent = t("install.copied");
          setTimeout(function () {
            copyBtn.textContent = t("install.copy");
          }, 1800);
        });
      }
    });
  }

  applyTranslations();
})();
