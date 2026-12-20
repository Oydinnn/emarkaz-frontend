// Reyting: umumiy yordamchilar
export const fmtScore = (n) => Number(n || 0).toLocaleString("ru-RU").replace(/,/g, " ");
export const MEDAL = { 1: "🥇", 2: "🥈", 3: "🥉" };

/** Bir oydagi bir nechta kurs g'olibligini bitta nishonga jamlaydi: "🏆 Dekabr g'olibi" (English, Gitara) */
export function groupBadges(badges) {
  const map = new Map();
  for (const b of badges || []) {
    const cur = map.get(b.month) || { label: b.label, month: b.month, courses: [] };
    cur.courses.push(b.course);
    map.set(b.month, cur);
  }
  return [...map.values()].sort((a, b) => b.month.localeCompare(a.month));
}

export const photoUrl = (photo) => {
  if (!photo) return null;
  if (photo.startsWith("http")) return photo;
  const base = import.meta.env.VITE_API_URL?.replace("/api/v1", "") || "http://localhost:3000";
  return `${base}/uploads/${photo}`;
};
