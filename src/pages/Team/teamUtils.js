// "Jamoamiz" sahifasi: umumiy yordamchilar
export const REASONS = [
  { id: "HELP", icon: "🤝", label: "Yordam berdi" },
  { id: "SWAP", icon: "🔄", label: "Darsimni almashtirib berdi" },
  { id: "ADVICE", icon: "💡", label: "Foydali maslahat" },
  { id: "MOOD", icon: "😊", label: "Kayfiyat ko'tardi" },
  { id: "BIRTHDAY", icon: "🎂", label: "Tug'ilgan kun tabrigi" },
  { id: "OTHER", icon: "✨", label: "Boshqa" },
];
export const reasonOf = (id) => REASONS.find((r) => r.id === id) || REASONS[REASONS.length - 1];

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const WEEK = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];

export function bdayWhen(date, inDays) {
  if (inDays === 0) return "Bugun";
  if (inDays === 1) return "Ertaga";
  const d = new Date(`${date}T00:00:00Z`);
  return `${d.getUTCDate()}-${MONTHS[d.getUTCMonth()]}, ${WEEK[d.getUTCDay()]}`;
}

export function wallDate(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getDate()}-${MONTHS[d.getMonth()]}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const errText = (e) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || "Xatolik yuz berdi";
};

/** +998901234567 → +998 90 123 45 67 */
export function fmtPhone(p) {
  const d = String(p || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("998")) {
    return `+998 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
  }
  return p;
}
