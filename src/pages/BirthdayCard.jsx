// "🎂 Bugun va shu hafta tug'ilgan kunlar" — admin bosh sahifasi
import { useEffect, useState } from "react";
import api from "../services/axios";
import { photoUrl } from "./Rating/ratingUtils";

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const WEEK = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];

function whenLabel(date, inDays) {
  if (inDays === 0) return "Bugun";
  if (inDays === 1) return "Ertaga";
  const d = new Date(`${date}T00:00:00Z`);
  return `${d.getUTCDate()}-${MONTHS[d.getUTCMonth()]}, ${WEEK[d.getUTCDay()]}`;
}

export default function BirthdayCard() {
  const [list, setList] = useState(null);
  useEffect(() => {
    let off = false;
    api
      .get("/bonus/birthdays")
      .then((r) => !off && setList(r.data?.data ?? []))
      .catch(() => !off && setList([]));
    return () => {
      off = true;
    };
  }, []);
  if (!list) return null;

  return (
    <div className="mb-6 rounded-xl border border-pink-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 sm:p-5 shadow-sm">
      <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3">
        🎂 Bugun va shu hafta tug'ilgan kunlar
      </h3>
      {!list.length ? (
        <p className="text-sm text-gray-400">Shu hafta tug'ilgan kun yo'q.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((p) => {
            const today = p.in_days === 0;
            const img = photoUrl(p.photo);
            return (
              <li
                key={`${p.type}-${p.id}-${p.date}`}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 ${
                  today ? "bg-pink-50 dark:bg-pink-900/20 ring-1 ring-pink-200" : "bg-gray-50 dark:bg-slate-700/40"
                }`}
              >
                {img ? (
                  <img src={img} alt="" className="w-9 h-9 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-[#1f39a1] text-white flex items-center justify-center text-sm font-semibold shrink-0">
                    {(p.full_name || "?").trim().charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-gray-800 dark:text-white truncate">
                    {today && "🎉 "}
                    {p.full_name}
                    {p.type === "teacher" ? (
                      <span className="ml-2 text-xs font-normal px-1.5 py-0.5 rounded bg-blue-100 text-[#1f39a1]">Ustoz</span>
                    ) : (
                      p.age > 0 && <span className="ml-2 text-xs font-normal text-gray-500">{p.age} yosh</span>
                    )}
                  </div>
                  {p.groups?.length > 0 && (
                    <div className="text-xs text-gray-500 truncate">{p.groups.join(", ")}</div>
                  )}
                </div>
                <span
                  className={`text-xs font-semibold whitespace-nowrap ${
                    today ? "text-pink-600" : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {whenLabel(p.date, p.in_days)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-[11px] text-gray-400">
        Tug'ilgan kuni 1-yanvar deb yozilganlar ko'rsatilmaydi (haqiqiy sanasini kiriting).
      </p>
    </div>
  );
}
