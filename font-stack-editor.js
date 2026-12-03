/**
 * PureRead - 字体栈 Chips 编辑器
 *
 * 输入框仍然是字体栈的原始文本，chips 只是把顺序、删除和“当前编辑位”
 * 变得可见。下拉选择时：
 *   - 没有 active chip：追加到栈尾；
 *   - 点击过某个 chip：替换那一位。
 * 支持拖动排序，也支持 Alt + ←/→ 和 Delete。
 */
const FontStackChips = (() => {
  const instances = new WeakMap();
  const STYLE_ID = "font-stack-chips-style";
  const MAX_VISIBLE = 6;

  const text = (key, fallback, params) => {
    if (typeof I18n !== "undefined" && I18n.t) {
      return I18n.t(key, params);
    }
    return fallback;
  };

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .font-stack-value {
        display: none !important;
      }
      .font-stack-search {
        display: block;
        width: 100%;
        min-width: 0;
        flex: 1 1 auto;
        height: 42px;
        box-sizing: border-box;
        font-family: var(--font, sans-serif);
        font-size: 13px;
        color: var(--text, #1a1a1a);
        outline: none;
        transition:
          border-color 0.2s ease,
          box-shadow 0.2s ease;
      }
      .font-stack-search--popup {
        padding: 12px 62px 12px 38px;
        background: var(--bg, #fff);
        border: 1px solid var(--border, #e4e4e7);
        border-radius: 4px;
      }
      .font-stack-search--popup:focus {
        border-color: var(--primary-fg, #5c6167);
        box-shadow: var(--shadow-focus, 0 0 0 3px rgba(44, 62, 80, 0.1));
      }
      .font-stack-search--form {
        padding: 12px 14px;
        background: var(--surface, #fff);
        border: 1px solid var(--border, #e4e4e7);
        border-radius: var(--radius-sm, 8px);
      }
      .font-stack-search--form:focus {
        border-color: var(--border-strong, #d4cfd8);
        box-shadow: 0 0 0 3px var(--focus-ring, rgba(92, 97, 103, 0.12));
      }
      .font-stack-search::placeholder {
        color: var(--text-muted, #999);
      }
      .font-stack-chips {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 100%;
        max-height: 132px;
        margin-top: 8px;
        overflow-y: auto;
        overscroll-behavior: contain;
        scroll-snap-type: y proximity;
        scrollbar-width: none;
        -ms-overflow-style: none;
      }
      .font-stack-chips::-webkit-scrollbar {
        display: none;
        width: 0;
        height: 0;
      }
      .font-stack-chip {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        width: 100%;
        height: 38px;
        flex: 0 0 auto;
        padding: 6px 9px;
        border: 1px solid var(--border, #e4e4e7);
        border-radius: var(--radius-sm, 4px);
        background: var(--surface, var(--bg, #fff));
        color: var(--text, #1a1a1a);
        font-size: 12px;
        line-height: 1.3;
        box-sizing: border-box;
        cursor: grab;
        user-select: none;
        scroll-snap-align: start;
        transition:
          border-color 0.16s ease,
          box-shadow 0.16s ease,
          background 0.16s ease;
      }
      .font-stack-chip:hover {
        border-color: var(--border-strong, #d4cfc7);
      }
      .font-stack-chip.primary {
        border-color: var(--border-strong, #d4cfc7);
      }
      .font-stack-chip.primary .font-stack-chip-rank {
        background: var(--primary, #5c6167);
        color: #fff;
      }
      .font-stack-chip:active {
        cursor: grabbing;
      }
      .font-stack-chip:focus-visible,
      .font-stack-chip.active {
        outline: none;
        border-color: var(--primary-fg, #5c6167);
        box-shadow: 0 0 0 3px var(--primary-soft, rgba(92, 97, 103, 0.12));
      }
      .font-stack-chip-rank {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        min-width: 24px;
        height: 20px;
        padding: 0 5px;
        border-radius: 4px;
        background: var(--primary-soft, rgba(92, 97, 103, 0.08));
        color: var(--primary-fg, #5c6167);
        font-size: 9px;
        font-weight: 600;
        letter-spacing: 0.02em;
        box-sizing: border-box;
      }
      .font-stack-chip-name {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .font-stack-chip-remove {
        flex: 0 0 auto;
        border: 0;
        background: none;
        padding: 0 3px;
        color: var(--text-muted, #999);
        font: inherit;
        font-size: 15px;
        line-height: 1;
        cursor: pointer;
      }
      .font-stack-chip-remove:hover {
        color: var(--text, #1a1a1a);
      }
      .font-stack-overflow {
        color: var(--text-muted, #999);
        font-size: 10px;
        padding: 0 2px;
        flex: 0 0 auto;
      }
      .font-stack-title-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        width: 100%;
      }
      .font-stack-title-row--popup {
        margin-bottom: 8px;
      }
      .font-stack-title-row--popup .setting-label {
        margin-bottom: 0;
      }
      .font-stack-title-nav {
        display: inline-flex;
        align-items: center;
        gap: 1px;
        margin-left: auto;
        flex: 0 0 auto;
      }
      .font-stack-title-nav[hidden] {
        display: none;
      }
      .font-stack-nav-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        padding: 0;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: var(--text-muted, #999);
        cursor: pointer;
      }
      .font-stack-nav-btn:hover:not(:disabled) {
        background: var(--primary-soft, rgba(92, 97, 103, 0.08));
        color: var(--primary-fg, #5c6167);
      }
      .font-stack-nav-btn:disabled {
        opacity: 0.25;
        cursor: default;
      }
      .font-stack-nav-btn svg {
        width: 12px;
        height: 12px;
      }
      .font-stack-nav-fallback {
        display: flex;
        justify-content: flex-end;
        width: 100%;
        margin-top: 4px;
      }
      .font-stack-nav-fallback[hidden] {
        display: none;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function familiesOf(input) {
    return FontStack.split(input.value);
  }

  function dedupe(families) {
    const seen = new Set();
    const result = [];
    for (const family of families) {
      const key = family.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(family);
    }
    return result;
  }

  function setFamilies(state, families) {
    const next = dedupe(families);
    state.input.value = next.length ? FontStack.toCss(next, "") : "";
    state.active = -1;
    state.search.value = "";
    if (state.onChange) state.onChange();
    render(state);
  }

  function moveChip(state, from, to) {
    const families = familiesOf(state.input);
    if (
      from < 0 ||
      to < 0 ||
      from >= families.length ||
      to >= families.length ||
      from === to
    ) {
      return;
    }
    const [item] = families.splice(from, 1);
    families.splice(to, 0, item);
    setFamilies(state, families);
    state.active = to;
    render(state);
  }

  function removeChip(state, index) {
    const families = familiesOf(state.input);
    if (index < 0 || index >= families.length) return;
    families.splice(index, 1);
    setFamilies(state, families);
  }

  function render(state) {
    const { host, input } = state;
    const families = familiesOf(input);
    host.replaceChildren();
    host.hidden = families.length === 0;
    if (!families.length) return;

    const visible = families.slice(0, state.max);
    visible.forEach((family, index) => {
      const chip = document.createElement("span");
      chip.className = "font-stack-chip";
      if (index === 0) chip.classList.add("primary");
      if (index === state.active) chip.classList.add("active");
      chip.tabIndex = 0;
      chip.draggable = true;
      chip.dataset.index = String(index);
      const rankLabel =
        index === 0
          ? text("fontStack.primary", "Primary")
          : text("fontStack.fallback", "Fallback");
      chip.title = `${family} · ${rankLabel} · ${text(
        "fontStack.chipHint",
        "Click to target; choosing a font replaces this slot",
      )}`;

      const rank = document.createElement("span");
      rank.className = "font-stack-chip-rank";
      rank.textContent = String(index + 1);
      rank.title =
        index === 0
          ? text("fontStack.primary", "Primary")
          : text("fontStack.fallback", "Fallback");
      chip.appendChild(rank);

      const name = document.createElement("span");
      name.className = "font-stack-chip-name";
      name.textContent = family;
      if (typeof FontPreview !== "undefined") {
        FontPreview.apply(name, family);
      }
      chip.appendChild(name);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "font-stack-chip-remove";
      remove.textContent = "×";
      remove.setAttribute(
        "aria-label",
        text("fontStack.remove", "Remove {font}", { font: family }),
      );
      remove.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        removeChip(state, index);
      });
      chip.appendChild(remove);

      chip.addEventListener("click", (event) => {
        if (event.target.closest(".font-stack-chip-remove")) return;
        state.active = state.active === index ? -1 : index;
        render(state);
      });

      chip.addEventListener("keydown", (event) => {
        if (
          event.altKey &&
          (event.key === "ArrowLeft" || event.key === "ArrowRight")
        ) {
          event.preventDefault();
          moveChip(
            state,
            index,
            index + (event.key === "ArrowLeft" ? -1 : 1),
          );
        } else if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault();
          removeChip(state, index);
        } else if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          state.active = index;
          render(state);
          input.focus();
        }
      });

      chip.addEventListener("dragstart", (event) => {
        state.dragIndex = index;
        event.dataTransfer.effectAllowed = "move";
        try {
          event.dataTransfer.setData("text/plain", String(index));
        } catch (_) {}
      });
      chip.addEventListener("dragover", (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
      });
      chip.addEventListener("drop", (event) => {
        event.preventDefault();
        const from = Number.parseInt(
          event.dataTransfer.getData("text/plain"),
          10,
        );
        moveChip(state, Number.isNaN(from) ? state.dragIndex : from, index);
      });

      host.appendChild(chip);
    });

    if (families.length > visible.length) {
      const overflow = document.createElement("span");
      overflow.className = "font-stack-overflow";
      overflow.textContent = text("fontStack.more", "+{count} more", {
        count: families.length - visible.length,
      });
      overflow.title = families.slice(visible.length).join(", ");
      host.appendChild(overflow);
    }
    window.requestAnimationFrame(() => updateNav(state));
  }

  function updateNav(state) {
    if (!state.nav) return;
    const { host, nav, up, down } = state;
    const scrollable = !host.hidden && host.scrollHeight > host.clientHeight + 1;
    nav.hidden = !scrollable;
    if (!scrollable) return;
    up.disabled = host.scrollTop <= 0;
    down.disabled =
      host.scrollTop + host.clientHeight >= host.scrollHeight - 1;
  }

  function scrollStack(state, direction) {
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    state.host.scrollBy({
      top: direction * 44,
      behavior: reduce ? "auto" : "smooth",
    });
  }

  function createNav(state) {
    const nav = document.createElement("span");
    nav.className = "font-stack-title-nav";
    nav.hidden = true;

    const makeButton = (direction) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "font-stack-nav-btn";
      button.setAttribute(
        "aria-label",
        text(
          direction < 0 ? "fontStack.scrollUp" : "fontStack.scrollDown",
          direction < 0 ? "Scroll up" : "Scroll down",
        ),
      );
      button.title = button.getAttribute("aria-label");
      button.innerHTML =
        direction < 0
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 15 12 9 18 15"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
      button.addEventListener("click", () => scrollStack(state, direction));
      return button;
    };

    state.up = makeButton(-1);
    state.down = makeButton(1);
    nav.append(state.up, state.down);
    state.nav = nav;

    const settingLabel = state.input
      .closest(".setting-item")
      ?.querySelector(".setting-label");
    const labelCell = state.input.closest("tr")?.querySelector("td");
    if (settingLabel) {
      // 不能把 nav 塞进 label：popup 的 label 带 data-i18n，localizePage()
      // 会重写 textContent，把 nav 一起冲掉。用独立的一行包住 label + nav。
      const row = document.createElement("div");
      row.className = "font-stack-title-row font-stack-title-row--popup";
      settingLabel.parentNode.insertBefore(row, settingLabel);
      row.append(settingLabel, nav);
    } else if (labelCell) {
      const row = document.createElement("div");
      row.className = "font-stack-title-row";
      while (labelCell.firstChild) row.appendChild(labelCell.firstChild);
      labelCell.appendChild(row);
      row.appendChild(nav);
    } else {
      nav.classList.add("font-stack-nav-fallback");
      state.host.insertAdjacentElement("beforebegin", nav);
    }

    state.host.addEventListener(
      "scroll",
      () => updateNav(state),
      { passive: true },
    );
    if (typeof ResizeObserver !== "undefined") {
      state.resizeObserver = new ResizeObserver(() => updateNav(state));
      state.resizeObserver.observe(state.host);
    }
  }

  function attach(input, { after = null, max = MAX_VISIBLE, onChange = null } = {}) {
    if (!input) return null;
    const existing = instances.get(input);
    if (existing) return existing;

    ensureStyle();
    const host = document.createElement("div");
    host.className = "font-stack-chips";
    host.hidden = true;
    const anchor = after || input;
    anchor.insertAdjacentElement("afterend", host);

    const initialValue = input.value;
    input.type = "hidden";
    input.classList.add("font-stack-value");
    input.tabIndex = -1;

    const search = document.createElement("input");
    search.type = "text";
    search.className =
      "font-stack-search " +
      (input.closest(".input-group")
        ? "font-stack-search--popup"
        : "font-stack-search--form");
    search.placeholder = text(
      "fontStack.searchPlaceholder",
      "Search fonts to add…",
    );
    search.setAttribute("aria-label", search.placeholder);
    search.autocomplete = "off";
    search.spellcheck = false;
    input.insertAdjacentElement("afterend", search);

    const state = {
      input,
      search,
      host,
      active: -1,
      max,
      dragIndex: -1,
      onChange,
      applyFont(font) {
        applyFont(input, font);
      },
    };
    instances.set(input, state);
    createNav(state);
    input.value = initialValue;
    render(state);
    window.requestAnimationFrame(() => updateNav(state));
    return state;
  }

  function sync(input) {
    const state = instances.get(input);
    if (!state) return;
    state.search.value = "";
    render(state);
  }

  function applyFont(input, font) {
    const state = instances.get(input);
    if (!state) {
      input.value = font;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    const families = familiesOf(input);
    if (state.active >= 0 && state.active < families.length) {
      families[state.active] = font;
    } else {
      families.push(font);
    }
    setFamilies(state, families);
    window.requestAnimationFrame(() => {
      if (state.host.scrollHeight > state.host.clientHeight) {
        state.host.scrollTop = state.host.scrollHeight;
      }
    });
  }

  return {
    attach,
    sync,
    applyFont,
    get(input) {
      return instances.get(input) || null;
    },
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = { FontStackChips };
}
