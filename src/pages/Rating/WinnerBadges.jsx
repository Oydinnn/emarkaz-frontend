// "🏆 Dekabr g'olibi" nishonlari — hamma joyda bir xil ko'rinadi
import { groupBadges } from "./ratingUtils";

export default function WinnerBadges({ badges, light = false, max = 3 }) {
  const list = groupBadges(badges);
  if (!list.length) return null;
  return (
    <span className="inline-flex flex-wrap gap-1">
      {list.slice(0, max).map((b) => (
        <span
          key={b.month}
          title={`${b.label}: ${b.courses.join(", ")}`}
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            light ? "bg-white/25 text-white" : "bg-amber-100 text-amber-700"
          }`}
        >
          {b.label}
          {b.courses.length ? ` · ${b.courses.join(", ")}` : ""}
        </span>
      ))}
      {list.length > max && <span className="text-[11px] text-gray-400">+{list.length - max}</span>}
    </span>
  );
}
