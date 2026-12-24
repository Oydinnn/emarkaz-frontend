// Bosh sahifa: "💳 To'lov kutilmoqda" — hamma guruhlar bo'yicha to'lamaganlar
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/axios";

const MONTHS = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
const fmt = (n) => `${Math.round(n || 0).toLocaleString("ru-RU").replace(/,/g, " ")} so'm`;
const period = (k) => (k.startsWith("P") ? `${Number(k.slice(1))}-paket` : MONTHS[Number(k.slice(5, 7)) - 1]);

const STATUS = {
  overdue: { dot: "🔴", text: "muddati o'tgan", cls: "text-red-600" },
  current: { dot: "🟠", text: "shu oy", cls: "text-orange-600" },
  soon: { dot: "🟡", text: "1 dars qoldi", cls: "text-amber-600" },
};

export default function DebtorsCard() {
  const [list, setList] = useState(null);
  const [all, setAll] = useState(false);

  useEffect(() => {
    let off = false;
    api
      .get("/finance/debtors")
      .then((r) => !off && setList(r.data?.data ?? []))
      .catch(() => !off && setList([]));
    return () => {
      off = true;
    };
  }, []);

  if (!list) return null;
  const owing = list.filter((d) => d.status !== "soon");
  const total = owing.reduce((s, d) => s + d.amount, 0);
  const shown = all ? list : list.slice(0, 8);

  return (
    <div className="mb-6 rounded-xl border border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 sm:p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold text-gray-800 dark:text-white">💳 To'lov kutilmoqda</h3>
        {owing.length > 0 && (
          <span className="text-xs text-gray-500">
            {owing.length} ta o'quvchi · jami <b className="text-gray-700 dark:text-gray-200">{fmt(total)}</b>
          </span>
        )}
      </div>
      {!list.length ? (
        <p className="text-sm text-gray-400">Hamma to'lagan 🎉</p>
      ) : (
        <>
          <ul className="divide-y divide-gray-100 dark:divide-slate-700">
            {shown.map((d) => {
              const st = STATUS[d.status];
              return (
                <li key={`${d.group.id}-${d.student.id}`}>
                  <Link
                    to={`/payments?group=${d.group.id}${d.billing_type === "MONTHLY" ? `&month=${d.periods[d.periods.length - 1]}` : ""}`}
                    className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-1 py-2.5 hover:bg-gray-50 dark:hover:bg-slate-700/40 rounded-lg"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-gray-800 dark:text-white">{d.student.full_name}</span>
                      <span className="block truncate text-xs text-gray-500">
                        {d.group.name} · {d.periods.map(period).join(", ")}
                      </span>
                    </span>
                    {d.amount > 0 && <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">{fmt(d.amount)}</span>}
                    <span className={`w-32 text-right text-xs font-medium ${st.cls}`}>
                      {st.dot} {st.text}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {list.length > 8 && (
            <button type="button" onClick={() => setAll((v) => !v)} className="mt-2 text-xs font-medium text-[#1f39a1] hover:underline">
              {all ? "Yig'ish" : `Hammasini ko'rish (${list.length})`}
            </button>
          )}
        </>
      )}
    </div>
  );
}
