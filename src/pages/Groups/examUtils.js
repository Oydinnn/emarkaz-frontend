// Imtihon: umumiy yordamchilar
export const TZ = "Asia/Tashkent";

/** ISO → "25.12.2026 10:00" (Toshkent) */
export function fmtDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  const date = d.toLocaleDateString("ru-RU", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
  const time = d.toLocaleTimeString("ru-RU", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
  return `${date} ${time}`;
}

/** ISO → datetime-local qiymati (Toshkent) */
export function toLocalInput(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("sv-SE", { timeZone: TZ }).slice(0, 16).replace(" ", "T");
}

/** datetime-local qiymati → ISO (+05:00) */
export const fromLocalInput = (v) => (v ? `${v}:00+05:00` : "");

export const EXAM_STATE = {
  upcoming: { label: "Kutilmoqda", cls: "bg-gray-100 text-gray-600" },
  open: { label: "Davom etmoqda", cls: "bg-green-100 text-green-700" },
  closed: { label: "Tugagan", cls: "bg-blue-100 text-[#1f39a1]" },
};

export const MODE = {
  OFFLINE: { label: "Markazda", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  ONLINE: { label: "Onlayn", cls: "bg-purple-50 text-purple-700 border-purple-200" },
};

export const fileUrl = (f) => {
  if (!f) return null;
  const base = import.meta.env.VITE_API_URL?.replace("/api/v1", "") || "http://localhost:3000";
  return `${base}/uploads/${f}`;
};

export const errText = (e, fb = "Xatolik") => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || fb;
};

/** Imtihon bonusi (backend bilan bir xil): 90+ → 300, 75+ → 150 */
export const examBonus = (score) => (score >= 90 ? 300 : score >= 75 ? 150 : 0);
