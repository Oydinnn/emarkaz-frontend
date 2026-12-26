// Uyga vazifa matni: HTML (muharrirdan) yoki oddiy matn (eski vazifalar)
import DOMPurify from "dompurify";

export const looksLikeHtml = (s) => /<\/?(p|br|h[12]|strong|em|u|s|ol|ul|li|a|blockquote|pre|span)\b/i.test(String(s || ""));

/** HTML dan oddiy matn (bo'shligini tekshirish uchun) */
export function htmlToPlain(s) {
  const text = String(s || "");
  if (!looksLikeHtml(text)) return text.trim();
  const div = document.createElement("div");
  // bloklar orasida bo'sh joy qolsin (aks holda so'zlar yopishib qoladi)
  div.innerHTML = DOMPurify.sanitize(text).replace(/<\/(p|h[12]|li|blockquote|pre|div)>|<br\s*\/?>/gi, "$& ");
  return (div.textContent || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}
