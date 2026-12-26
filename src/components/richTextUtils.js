// Uyga vazifa matni: HTML (muharrirdan) yoki oddiy matn (eski vazifalar)
import DOMPurify from "dompurify";

export const looksLikeHtml = (s) => /<\/?(p|br|h[12]|strong|em|u|s|ol|ul|li|a|blockquote|pre|span)\b/i.test(String(s || ""));

/** HTML dan oddiy matn (bo'shligini tekshirish uchun) */
export function htmlToPlain(s) {
  const text = String(s || "");
  if (!looksLikeHtml(text)) return text.trim();
  const div = document.createElement("div");
  div.innerHTML = DOMPurify.sanitize(text);
  return (div.textContent || "").replace(/\u00a0/g, " ").trim();
}
