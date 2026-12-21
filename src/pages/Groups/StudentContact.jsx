// Talaba ismi: ustiga borganda (telefonda 📞 bosilganda) talaba va ota-ona telefonlari chiqadi
import { useEffect, useRef, useState } from "react";
import { contactsOf, fmtPhone } from "./studentContactUtils";

export default function StudentContact({ student, absent = false, className = "" }) {
  const contacts = contactsOf(student);
  const [pos, setPos] = useState(null);
  const anchor = useRef(null);
  const timer = useRef(null);

  const open = () => {
    clearTimeout(timer.current);
    const r = anchor.current?.getBoundingClientRect();
    if (!r) return;
    const width = 280;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    const below = r.bottom + 6;
    const top = below + 220 > window.innerHeight ? Math.max(8, r.top - 6 - 220) : below;
    setPos({ left, top, width });
  };
  const closeSoon = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPos(null), 200);
  };

  // Tashqariga bosilsa yoki sahifa aylantirilsa yopiladi
  useEffect(() => {
    if (!pos) return;
    const close = (e) => {
      if (e.type === "scroll" || !e.target.closest?.("[data-student-contact]")) setPos(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [pos]);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Telefonlar kelmagan bo'lsa (ruxsat yo'q) — oddiy ism
  if (!contacts.length) return <span className={className}>{student.full_name}</span>;

  return (
    <span data-student-contact className={`inline-flex items-center gap-1.5 ${className}`}>
      <span
        ref={anchor}
        onMouseEnter={open}
        onMouseLeave={closeSoon}
        className="cursor-default border-b border-dashed border-gray-300 hover:border-[#1f39a1] hover:text-[#1f39a1]"
      >
        {student.full_name}
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (pos) setPos(null);
          else open();
        }}
        title={absent ? "Kelmadi — qo'ng'iroq qiling" : "Telefon raqamlari"}
        className={`shrink-0 rounded-full px-1 text-xs leading-5 ${
          absent ? "bg-red-50 text-red-600 ring-1 ring-red-200" : "text-gray-400 hover:text-[#1f39a1]"
        }`}
      >
        📞
      </button>
      {pos && (
        <div
          data-student-contact
          onMouseEnter={() => clearTimeout(timer.current)}
          onMouseLeave={closeSoon}
          style={{ position: "fixed", left: pos.left, top: pos.top, width: pos.width }}
          className="z-[200] rounded-xl border border-gray-100 bg-white p-3 text-left shadow-xl dark:border-slate-700 dark:bg-slate-800"
        >
          <div className="mb-2 text-sm font-semibold text-gray-800 dark:text-white">{student.full_name}</div>
          {absent && <div className="mb-2 rounded-md bg-red-50 px-2 py-1 text-xs text-red-600">Bu darsga kelmadi</div>}
          <ul className="space-y-1.5">
            {contacts.map((c) => (
              <li key={`${c.label}-${c.phone}`} className="flex items-start gap-2 text-sm">
                <span className="w-5 shrink-0 text-center">{c.icon}</span>
                <div className="min-w-0">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">{c.label}</div>
                  <a
                    href={`tel:${String(c.phone).replace(/[^\d+]/g, "")}`}
                    className="font-medium text-[#1f39a1] hover:underline dark:text-blue-400"
                  >
                    {fmtPhone(c.phone)}
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </span>
  );
}
