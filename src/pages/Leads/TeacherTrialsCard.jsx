// Ustoz uchun: o'z guruhlariga probniyga yozilgan yangi o'quvchilar
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/axios";
import { ddmm, prettyPhone, weekdayOf } from "./leadUtils";

export default function TeacherTrialsCard() {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    let alive = true;
    api.get("/leads/teacher-trials").then((r) => alive && setRows(r.data.data || [])).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!rows.length) return null;
  return (
    <div className="mb-6 rounded-2xl border border-purple-200 dark:border-purple-900 bg-purple-50/60 dark:bg-slate-900 p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="px-1.5 rounded bg-purple-600 text-white text-xs font-bold">P</span>
        <h2 className="font-semibold text-gray-800 dark:text-slate-100">Yangi probniy o'quvchilar ({rows.length})</h2>
      </div>
      <div className="space-y-2">
        {rows.map((r) => (
          <Link
            key={r.id}
            to={`/teacher/groups/${r.group.id}`}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-xl bg-white dark:bg-slate-800 border border-purple-100 dark:border-slate-700 px-3 py-2 hover:shadow"
          >
            <div>
              <div className="font-medium text-gray-800 dark:text-slate-100">
                {r.full_name}{r.age ? `, ${r.age} yosh` : ""}
              </div>
              <div className="text-xs text-gray-500">
                {r.course} · {r.group.name}{r.wish ? ` · ${r.wish}` : ""}{r.note ? ` · ${r.note}` : ""}
              </div>
            </div>
            <div className="text-sm sm:text-right">
              <div className={`font-semibold ${r.today ? "text-purple-700" : "text-gray-700 dark:text-slate-200"}`}>
                {r.today ? "Bugun" : `${ddmm(r.trial_date)} ${weekdayOf(r.trial_date)}`} · {r.time}
              </div>
              <div className="text-xs text-gray-500">{prettyPhone(r.phone)}</div>
            </div>
          </Link>
        ))}
      </div>
      <p className="text-xs text-gray-500 mt-2">Dars kuni jurnalda unga "P" (probniy) belgisini qo'ying — to'lov chiqmaydi.</p>
    </div>
  );
}
