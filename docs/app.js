(function () {
  "use strict";

  /* ═══════════════════════════════════════════════════════════
     1. Zero-Lag GPU-Upscaled Silky Cobalt Aurora Canvas
     Draws at 160x100 (<0.1ms/frame) so GPU bilinear scaling yields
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

  /* ═══════════════════════════════════════════════════════════
     3. Staggered Section Reveal
     ═══════════════════════════════════════════════════════════ */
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
     4. Locale Strings for Dynamic Interactive Controls Only
     (Static page copy stays pre-rendered in HTML for SEO & GEO)
     ═══════════════════════════════════════════════════════════ */
  var isZh = (document.documentElement.lang || "zh-CN").toLowerCase().startsWith("zh");
  var UI_TEXT = isZh
    ? {
        "font.editorial": "Newsreader + 思源宋体",
        "font.literata": "Literata + 思源宋体",
        "font.kai": "霞鹜文楷 / 楷体",
        "font.clean": "Inter + 苹方",
        "font.none": "留空（原字体）",
        "picker.hoverHint": "点击下方任意区块将其排除换字",
        "picker.added": "已排除换字：{selector}",
        "picker.undone": "已撤销排除：{selector}",
        "install.copy": "复制",
        "install.copied": "已复制",
      }
    : {
        "font.editorial": "Newsreader + Noto Serif",
        "font.literata": "Literata + Noto Serif",
        "font.kai": "LXGW WenKai / Kai",
        "font.clean": "Inter + System",
        "font.none": "Original font",
        "picker.hoverHint": "Click any block below to exclude it from replacement",
        "picker.added": "Excluded: {selector}",
        "picker.undone": "Undid exclusion: {selector}",
        "install.copy": "Copy",
        "install.copied": "Copied",
      };

  function t(key, vars) {
    var str = UI_TEXT[key] || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace("{" + k + "}", vars[k]);
      });
    }
    return str;
  }

  /* ═══════════════════════════════════════════════════════════
     5. Interactive Hero Showcase & Custom Font-Preview Dropdowns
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
      metaEl.textContent = isZh ? entry.metaZh : entry.metaEn;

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
     6. Live Element Picker inside Showcase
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
     7. Copy chrome://extensions/ Helper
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

  renderShowcase();
})();
