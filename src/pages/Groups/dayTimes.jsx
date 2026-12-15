// Kunlarga qarab boshqa dars vaqti (masalan Sesh 10:00, Yak 15:00).
// Backend: group.day_times = { SUNDAY: "15:00" }; yo'q kunlar asosiy vaqtda (start_time) o'tadi.

export const WEEK_ORDER = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const JS_DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

export const DAY_SHORT = {
  MONDAY: "Dush", TUESDAY: "Sesh", WEDNESDAY: "Chor", THURSDAY: "Pay",
  FRIDAY: "Jum", SATURDAY: "Shan", SUNDAY: "Yak",
};

const hhmm = (t) => (typeof t === "string" ? t.slice(0, 5) : t);

/** Shu hafta kunidagi vaqt ("TUESDAY" -> "10:00") */
export function timeForDay(guruh, weekDay) {
  const t = guruh?.day_times?.[weekDay];
  return hhmm(t || guruh?.start_time || "");
}

/** Sana (Date) qaysi hafta kuni */
export function weekDayOf(date) {
  return JS_DAYS[date.getDay()];
}

/** Ro'yxat uchun matn: "14:00" yoki "Sesh 10:00, Pay 15:00" */
export function scheduleText(guruh, weekDays) {
  const days = sortDays(weekDays ?? guruh?.week_day ?? guruh?.weekDay ?? []);
  const dt = guruh?.day_times;
  if (!dt || !Object.keys(dt).length || !days.length) return hhmm(guruh?.start_time) || "—";
  return days.map((d) => `${DAY_SHORT[d] ?? d} ${timeForDay(guruh, d)}`).join(", ");
}

export const sortDays = (days) => [...days].sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b));

/**
 * Formadagi tahrirlagich. value: null (hamma kun bir vaqtda) yoki { DAY: "HH:mm" }.
 * Belgilansa, tanlangan har bir kun uchun vaqt kiritiladi.
 */
export function DayTimesEditor({ weekDays, startTime, value, onChange, inputCls }) {
  const enabled = value != null;
  const days = sortDays(weekDays);

  const toggle = () => {
    if (enabled) return onChange(null);
    onChange(Object.fromEntries(days.map((d) => [d, startTime || "09:00"])));
  };

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={enabled}
          onChange={toggle}
          disabled={!days.length}
          className="accent-[#1f39a1]"
        />
        Kunlarga qarab boshqa vaqt
      </label>
      {enabled && (
        <div className="grid grid-cols-2 gap-2">
          {days.map((d) => (
            <div key={d} className="flex items-center gap-2">
              <span className="w-10 text-xs font-medium text-gray-500">{DAY_SHORT[d]}</span>
              <input
                type="time"
                className={inputCls}
                value={value[d] ?? startTime ?? ""}
                onChange={(e) => onChange({ ...value, [d]: e.target.value })}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Saqlashdan oldin: faqat tanlangan kunlar, asosiy vaqtdan farqlilari; bo'sh bo'lsa null */
export function cleanDayTimes(value, weekDays, startTime) {
  if (!value) return null;
  const out = {};
  for (const d of weekDays) {
    const t = value[d];
    if (t && t !== startTime) out[d] = t;
  }
  return Object.keys(out).length ? out : null;
}

const addMinutes = (time, minutes) => {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + Number(minutes || 0);
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

/** Kunlar bo'yicha oraliq: "Sesh 10:00–10:40, Jum 17:00–17:40" (faqat day_times bor bo'lsa ishlating) */
export function scheduleRangeText(guruh, weekDays, durationMinutes) {
  const days = sortDays(weekDays ?? guruh?.week_day ?? guruh?.weekDay ?? []);
  return days
    .map((d) => {
      const t = timeForDay(guruh, d);
      return `${DAY_SHORT[d] ?? d} ${t}${durationMinutes ? `–${addMinutes(t, durationMinutes)}` : ""}`;
    })
    .join(", ");
}

/** Kunlarga qarab boshqa vaqt bormi */
export const hasDayTimes = (guruh) => !!guruh?.day_times && Object.keys(guruh.day_times).length > 0;
