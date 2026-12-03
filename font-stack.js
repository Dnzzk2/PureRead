/**
 * PureRead - 字体栈工具
 *
 * 页面字体设置允许用逗号分隔多个字体，例如：
 *   "LXGW WenKai", "PingFang SC", sans-serif
 *
 * CSS 会按顺序做逐字形回退，而不是同时使用多个字体。这个模块负责把用户
 * 输入的字符串拆成安全的 font-family 值，供 content / popup / options 共用。
 */
const FontStack = (() => {
  const GENERIC_FAMILIES = new Set([
    "serif",
    "sans-serif",
    "monospace",
    "cursive",
    "fantasy",
    "system-ui",
    "ui-serif",
    "ui-sans-serif",
    "ui-monospace",
    "ui-rounded",
    "math",
    "emoji",
    "fangsong",
  ]);

  function isGeneric(name) {
    return GENERIC_FAMILIES.has(String(name || "").trim().toLowerCase());
  }

  function escapeFamily(name) {
    return String(name)
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .trim();
  }

  function cleanPart(part) {
    let name = String(part || "").trim();
    if (!name) return "";
    if (
      (name.startsWith('"') && name.endsWith('"')) ||
      (name.startsWith("'") && name.endsWith("'"))
    ) {
      name = name.slice(1, -1);
    }
    // 支持用户在引号里写 \" 或 \\。
    name = name.replace(/\\(["'\\])/g, "$1");
    return name.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  }

  // 按逗号拆分，但引号里的逗号不拆。
  function split(value) {
    if (Array.isArray(value)) value = value.join(",");
    const text = String(value || "");
    const parts = [];
    let current = "";
    let quote = "";

    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (quote) {
        if (ch === "\\" && i + 1 < text.length) {
          current += ch + text[i + 1];
          i += 1;
          continue;
        }
        if (ch === quote) {
          quote = "";
          current += ch;
          continue;
        }
        current += ch;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
        current += ch;
      } else if (ch === ",") {
        parts.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
    parts.push(current);

    return parts.map(cleanPart).filter(Boolean);
  }

  // 生成安全的 CSS font-family 值。通用族保持裸关键字，普通字体名加引号。
  function toCss(value, fallback = "sans-serif") {
    const families = split(value);
    const output = [];
    const seen = new Set();

    for (const family of families) {
      const key = family.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      output.push(isGeneric(family) ? key : `"${escapeFamily(family)}"`);
    }

    const fallbackValue = String(fallback || "").trim();
    const fallbackKey = fallbackValue.toLowerCase();
    if (fallbackValue && !seen.has(fallbackKey)) {
      output.push(fallbackValue);
    }

    return output.join(", ");
  }

  return {
    split,
    toCss,
    isGeneric,
    escapeFamily,
    GENERIC_FAMILIES,
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = { FontStack };
}
