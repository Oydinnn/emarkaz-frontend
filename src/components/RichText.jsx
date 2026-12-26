// Uyga vazifa matnini xavfsiz ko'rsatish: HTML bo'lsa tozalanadi (DOMPurify), oddiy matn bo'lsa o'zicha
import DOMPurify from "dompurify";
import "./richText.css";
import { looksLikeHtml } from "./richTextUtils";

const ALLOWED_TAGS = ["p", "br", "h1", "h2", "strong", "b", "em", "i", "u", "s", "blockquote", "pre", "code", "ol", "ul", "li", "a", "span"];
const ALLOWED_ATTR = ["href", "target", "rel", "class", "data-list", "spellcheck"];

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A") {
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
  }
});


export default function RichText({ value, className = "" }) {
  const text = String(value || "");
  if (!looksLikeHtml(text)) {
    return <p className={`whitespace-pre-wrap leading-relaxed ${className}`}>{text}</p>;
  }
  const html = DOMPurify.sanitize(text, { ALLOWED_TAGS, ALLOWED_ATTR });
  return <div className={`rich-text ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

