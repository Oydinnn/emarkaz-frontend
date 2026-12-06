import { useEffect, useState } from "react";
import api from "../../services/axios";

const WEEKDAY_UZ = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
const MONTH_UZ = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(m, delta) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthTitle(m) {
  const [y, mo] = m.split("-").map(Number);
  return `${MONTH_UZ[mo - 1]} ${y}`;
}

export default function StudentLessonPlan({ groupId }) {
  const [month, setMonth] = useState(currentMonth());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!groupId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .get(`/groups/${groupId}/plan`, { params: { month } })
      .then((res) => {
        if (cancelled) return;
        const data = res.data?.data;
        const saved = new Map((data?.items || []).map((i) => [i.date, i]));
        const dates = new Set([...(data?.days || []), ...saved.keys()]);
        setRows(
          [...dates].sort().map((date) => ({
            date,
            topic: saved.get(date)?.topic || "",
            description: saved.get(date)?.description || "",
          }))
        );
      })
      .catch((e) => {
        if (cancelled) return;
        setRows([]);
        setError(e.response?.data?.message || "Rejani yuklab bo'lmadi");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [groupId, month]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="px-6 sm:px-8 py-5">
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => setMonth((m) => shiftMonth(m, -1))}
          className="px-3 py-1.5 border border-gray-200 dark:border-slate-700 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-slate-800"
        >
          ←
        </button>
        <span className="font-semibold text-gray-800 dark:text-white min-w-[140px] text-center">
          {monthTitle(month)}
        </span>
        <button
          onClick={() => setMonth((m) => shiftMonth(m, 1))}
          className="px-3 py-1.5 border border-gray-200 dark:border-slate-700 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-slate-800"
        >
          →
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-9 h-9 border-4 border-[#1f39a1] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="py-12 text-center text-sm text-red-500">{error}</div>
      ) : rows.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-400">Bu oyda darslar yo'q</div>
      ) : (
        <div className="border border-gray-100 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="bg-[#f0f4ff]/70 dark:bg-slate-800/50 text-xs font-bold text-[#1f39a1] dark:text-blue-400 uppercase tracking-wide">
                <th className="px-5 py-3">Sana</th>
                <th className="px-5 py-3">Mavzu</th>
                <th className="px-5 py-3">Izoh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {rows.map((r) => {
                const isToday = r.date === today;
                const past = r.date < today;
                return (
                  <tr key={r.date} className={isToday ? "bg-[#eef2ff] dark:bg-slate-800/60" : ""}>
                    <td className={`px-5 py-3 text-sm whitespace-nowrap ${past ? "text-gray-400" : "text-gray-700 dark:text-gray-200"}`}>
                      <span className="font-semibold">{r.date.slice(8)}.{r.date.slice(5, 7)}</span>{" "}
                      <span className="text-gray-400">
                        {WEEKDAY_UZ[new Date(`${r.date}T00:00:00Z`).getUTCDay()]}
                      </span>
                      {isToday && (
                        <span className="ml-2 text-[10px] bg-[#1f39a1] text-white px-1.5 py-0.5 rounded-full">
                          bugun
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-800 dark:text-gray-200 font-medium">
                      {r.topic || <span className="text-gray-400 font-normal">Mavzu hali kiritilmagan</span>}
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {r.description || "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}