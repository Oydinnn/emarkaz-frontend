// Talaba dars jadvali uchun umumiy yordamchilar
export const DAY_FULL = {
  MONDAY: "Dushanba", TUESDAY: "Seshanba", WEDNESDAY: "Chorshanba", THURSDAY: "Payshanba",
  FRIDAY: "Juma", SATURDAY: "Shanba", SUNDAY: "Yakshanba",
};
export const DAY_SHORT = {
  MONDAY: "Du", TUESDAY: "Se", WEDNESDAY: "Ch", THURSDAY: "Pa", FRIDAY: "Ju", SATURDAY: "Sh", SUNDAY: "Ya",
};
export const WEEK = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const MONTHS = [
  "yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr",
];

/** "2026-12-19" -> "19-dekabr" */
export const dateText = (iso) => `${Number(iso.slice(8, 10))}-${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

/** Bugun / Ertaga / Shanba */
export function dayLabel(lesson, today) {
  if (lesson.date === today) return "Bugun";
  const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
  if (lesson.date === tomorrow) return "Ertaga";
  return DAY_FULL[lesson.day];
}

export const timeText = (l) => (l.end ? `${l.start}–${l.end}` : l.start);
