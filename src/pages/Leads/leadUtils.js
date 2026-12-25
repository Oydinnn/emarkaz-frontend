// Arizalar: umumiy yordamchilar
export const LEAD_STATUSES = [
  { id: "NEW", label: "Yangi", cls: "bg-blue-100 text-blue-700" },
  { id: "TRIAL", label: "Probniyga yozildi", cls: "bg-purple-100 text-purple-700" },
  { id: "JOINED", label: "Qoldi", cls: "bg-green-100 text-green-700" },
  { id: "LOST", label: "Qolmadi", cls: "bg-gray-200 text-gray-600" },
];
export const statusOf = (id) => LEAD_STATUSES.find((s) => s.id === id) ?? LEAD_STATUSES[0];

export const LEAD_SOURCES = [
  { id: "INSTAGRAM", label: "Instagram" },
  { id: "TELEGRAM", label: "Telegram" },
  { id: "FRIEND", label: "Tanish orqali" },
  { id: "WALKIN", label: "O'zi keldi" },
  { id: "OTHER", label: "Boshqa" },
];
export const sourceLabel = (id) => LEAD_SOURCES.find((s) => s.id === id)?.label ?? "Boshqa";

export const LOST_REASONS = ["Narxi qimmat", "Vaqti to'g'ri kelmadi", "Uzoq", "Boshqa markazga ketdi", "Javob bermayapti"];

export const errText = (e) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || "Xatolik yuz berdi";
};

/** "2026-12-29" → "29.12" */
export const ddmm = (iso) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}` : "");

const WEEK = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
export const weekdayOf = (iso) => (iso ? WEEK[new Date(`${iso}T00:00:00`).getDay()] : "");

/** +998901234567 → +998 90 123 45 67 */
export function prettyPhone(p) {
  const d = String(p || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("998")) return `+998 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
  return p || "";
}

export function todayIso() {
  const now = new Date(Date.now() + 5 * 3600e3); // Toshkent
  return now.toISOString().slice(0, 10);
}
