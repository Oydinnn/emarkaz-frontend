// "Ustozlar grafigi": umumiy yordamchilar
export const DAYS = [
  { id: "MONDAY", label: "Dushanba", short: "Dush" },
  { id: "TUESDAY", label: "Seshanba", short: "Sesh" },
  { id: "WEDNESDAY", label: "Chorshanba", short: "Chor" },
  { id: "THURSDAY", label: "Payshanba", short: "Pay" },
  { id: "FRIDAY", label: "Juma", short: "Juma" },
  { id: "SATURDAY", label: "Shanba", short: "Shan" },
  { id: "SUNDAY", label: "Yakshanba", short: "Yak" },
];

export const SLOT = 30; // daqiqa
export const ROW_H = 40; // px (30 daqiqa)

export const toMin = (t) => {
  const [h, m] = String(t).split(":").map(Number);
  return h * 60 + (m || 0);
};
export const toTime = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;

/** Kurs bo'yicha rang (bir xil kurs har doim bir xil rangda) */
const PALETTE = [
  { bg: "#dcfce7", border: "#22c55e", text: "#14532d" },
  { bg: "#dbeafe", border: "#3b82f6", text: "#1e3a8a" },
  { bg: "#ede9fe", border: "#8b5cf6", text: "#4c1d95" },
  { bg: "#ffedd5", border: "#f97316", text: "#7c2d12" },
  { bg: "#cffafe", border: "#06b6d4", text: "#164e63" },
  { bg: "#fef9c3", border: "#eab308", text: "#713f12" },
  { bg: "#fae8ff", border: "#d946ef", text: "#701a75" },
  { bg: "#e0e7ff", border: "#6366f1", text: "#312e81" },
];
export const courseColor = (courseIds, id) => PALETTE[Math.max(0, courseIds.indexOf(id)) % PALETTE.length];
export const BUSY_COLOR = { bg: "#ffe4e6", border: "#fb7185", text: "#9f1239" };

export const BUSY_PRESETS = ["Boshqa ish", "Yo'l", "Uyda dars", "Dam olish"];

/**
 * Bir kundagi bloklarni joylashtiradi: ustma-ust tushganlar yonma-yon turadi va `clash` belgilanadi.
 * items: [{ start, end, ... }] → [{ ...item, col, cols, clash }]
 */
export function layoutDay(items) {
  const sorted = [...items].sort((a, b) => toMin(a.start) - toMin(b.start) || toMin(b.end) - toMin(a.end));
  const out = [];
  let cluster = [];
  let clusterEnd = -1;
  const flush = () => {
    const colsEnd = [];
    for (const it of cluster) {
      let c = colsEnd.findIndex((e) => e <= toMin(it.start));
      if (c === -1) { c = colsEnd.length; colsEnd.push(0); }
      colsEnd[c] = toMin(it.end);
      it.col = c;
    }
    for (const it of cluster) out.push({ ...it, cols: colsEnd.length, clash: cluster.length > 1 });
    cluster = [];
  };
  for (const it of sorted) {
    if (cluster.length && toMin(it.start) >= clusterEnd) { flush(); clusterEnd = -1; }
    cluster.push({ ...it });
    clusterEnd = Math.max(clusterEnd, toMin(it.end));
  }
  if (cluster.length) flush();
  return out;
}

/** Grafik chegarasi: odatda 8:00–21:00, undan tashqaridagi darslar bo'lsa kengayadi */
export function gridRange(lessons, busy) {
  let from = 8 * 60;
  let to = 21 * 60;
  for (const x of [...lessons, ...busy]) {
    from = Math.min(from, Math.floor(toMin(x.start) / 60) * 60);
    to = Math.max(to, Math.ceil(toMin(x.end) / 60) * 60);
  }
  return { from, to: Math.min(to, 24 * 60) };
}

export const errText = (e) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || "Xatolik yuz berdi";
};

/** +998901234567 → 90 123 45 67 */
export function shortPhone(p) {
  const d = String(p || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("998")) return `${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
  return p || "";
}
