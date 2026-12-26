// Reports.jsx — Hisobot (faqat filialning asosiy admini).
// Oy tanlanadi: tushum (to'lov sanasi bo'yicha), qarz (hozirgi holat), ustozlar oyligi, qoldiq.
import { useCallback, useEffect, useState } from "react";
import RefreshIcon from "@mui/icons-material/Refresh";
import api from "../../services/axios";
import RemindButton from "../Payments/RemindButton";
import HomeworkReport from "./HomeworkReport";

const money = (n) => `${Number(n || 0).toLocaleString("ru-RU")} so'm`;
const short = (n) => {
  const v = Number(n || 0);
  if (v >= 1e6) return `${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)} mln`;
  if (v >= 1e3) return `${Math.round(v / 1e3)} ming`;
  return String(v);
};
const currentMonth = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }).slice(0, 7);
const errText = (e, fallback) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || fallback;
};
const MONTHS = ["Yan", "Fev", "Mar", "Apr", "May", "Iyun", "Iyul", "Avg", "Sen", "Okt", "Noy", "Dek"];
const MONTHS_FULL = [
  "Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr",
];
const monthShort = (m) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(2, 4)}`;
const periodText = (k) =>
  k.startsWith("P") ? `${Number(k.slice(1))}-paket` : `${MONTHS_FULL[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`;

const METHOD = { CASH: "Naqd", CARD: "Karta", TRANSFER: "O'tkazma" };
const STATUS = {
  DRAFT: { text: "Qoralama", cls: "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300" },
  APPROVED: { text: "Tasdiqlangan", cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  PAID: { text: "To'landi", cls: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" },
};

const cardCls = "rounded-xl p-4";
const boxCls = "bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-4 sm:p-6";
const thCls = "py-2 pr-3 font-medium";

function Chart({ data }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.payroll]));
  return (
    <div>
      <div className="flex items-end gap-2 sm:gap-4 h-48">
        {data.map((d) => (
          <div key={d.month} className="flex-1 flex flex-col items-center justify-end h-full min-w-0">
            <div className="flex items-end gap-1 h-full w-full justify-center">
              <div
                className="w-1/3 max-w-[28px] rounded-t bg-[#1f39a1]"
                style={{ height: `${(d.income / max) * 100}%` }}
                title={`Tushum: ${money(d.income)}`}
              />
              <div
                className="w-1/3 max-w-[28px] rounded-t bg-amber-400"
                style={{ height: `${(d.payroll / max) * 100}%` }}
                title={`Oylik: ${money(d.payroll)}`}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2 sm:gap-4 mt-2">
        {data.map((d) => (
          <div key={d.month} className="flex-1 text-center min-w-0">
            <p className="text-[11px] text-gray-500 truncate">{monthShort(d.month)}</p>
            <p className="text-[10px] text-[#1f39a1] truncate">{short(d.income)}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-4 mt-3 text-xs text-gray-500">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#1f39a1]" /> Tushum
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-amber-400" /> Ustozlar oyligi
        </span>
      </div>
    </div>
  );
}

function FinanceReport() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = (text, type = "success") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    if (!month) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/finance/report", { params: { month } });
      setData(res.data?.data ?? null);
    } catch (e) {
      setData(null);
      setError(errText(e, "Hisobotni yuklashda xatolik"));
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  const t = data?.totals;
  const methodsTotal = data ? Object.values(data.methods).reduce((s, v) => s + v, 0) : 0;

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[100] px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium ${
            toast.type === "success" ? "bg-green-600" : "bg-red-600"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className={boxCls}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-slate-100">Hisobot</h2>
            <button onClick={load} className="text-gray-400 hover:text-[#1f39a1] transition-colors" title="Yangilash">
              <RefreshIcon className="w-5 h-5" />
            </button>
            {loading && <span className="text-xs text-gray-400">Yuklanmoqda...</span>}
          </div>
          <input
            type="month"
            value={month}
            max={currentMonth()}
            onChange={(e) => setMonth(e.target.value)}
            className="border border-gray-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-gray-800 dark:text-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1f39a1]/30"
          />
        </div>

        {error && <p className="text-sm text-red-500 mb-4">{error}</p>}

        {t && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`${cardCls} bg-green-50 dark:bg-slate-800`}>
              <p className="text-xs text-gray-500">💰 Tushum</p>
              <p className="text-base sm:text-xl font-semibold text-green-700 dark:text-green-400">{money(t.income)}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">{t.payments} ta to'lov · to'lov sanasi bo'yicha</p>
            </div>
            <div className={`${cardCls} bg-red-50 dark:bg-slate-800`}>
              <p className="text-xs text-gray-500">🔴 Qarz (hozir)</p>
              <p className="text-base sm:text-xl font-semibold text-red-600 dark:text-red-400">{money(t.debt)}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">{t.debtors} ta qarzdorlik</p>
            </div>
            <div className={`${cardCls} bg-amber-50 dark:bg-slate-800`}>
              <p className="text-xs text-gray-500">👨‍🏫 Ustozlar oyligi</p>
              <p className="text-base sm:text-xl font-semibold text-amber-700 dark:text-amber-400">{money(t.payroll)}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">Oyliklar sahifasi bilan bir xil</p>
            </div>
            <div className={`${cardCls} bg-[#f0f4ff] dark:bg-slate-800`}>
              <p className="text-xs text-gray-500">✅ Qoldiq</p>
              <p className={`text-base sm:text-xl font-semibold ${t.net < 0 ? "text-red-600" : "text-[#1f39a1] dark:text-blue-400"}`}>
                {money(t.net)}
              </p>
              <p className="text-[11px] text-gray-400 mt-0.5">tushum − oylik</p>
            </div>
          </div>
        )}
      </div>

      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className={`${boxCls} lg:col-span-2`}>
            <p className="font-semibold text-gray-700 dark:text-slate-200 mb-4">Oxirgi 6 oy</p>
            <Chart data={data.chart} />
            <p className="text-[11px] text-gray-400 mt-2">
              O'tgan oylar oyligi: faqat tasdiqlangan oyliklar.
            </p>
          </div>
          <div className={boxCls}>
            <p className="font-semibold text-gray-700 dark:text-slate-200 mb-4">To'lov usullari</p>
            <div className="space-y-3">
              {Object.entries(data.methods).map(([k, v]) => (
                <div key={k}>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-slate-300">{METHOD[k] ?? k}</span>
                    <span className="font-medium text-gray-800 dark:text-slate-100">{money(v)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100 dark:bg-slate-800 mt-1">
                    <div
                      className="h-2 rounded-full bg-[#1f39a1]"
                      style={{ width: `${methodsTotal ? (v / methodsTotal) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {data && (
        <div className={boxCls}>
          <p className="font-semibold text-gray-700 dark:text-slate-200 mb-1">Guruhlar bo'yicha</p>
          <p className="text-xs text-gray-400 mb-3">
            Oylik kurslar: {month} hisobi. Paket kurslar: boshlangan paketlar (umumiy).
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100 dark:border-slate-800">
                  <th className={thCls}>Guruh</th>
                  <th className={thCls}>Talabalar</th>
                  <th className={thCls}>To'lanishi kerak</th>
                  <th className={thCls}>To'langan</th>
                  <th className={thCls}>Qarz</th>
                  <th className={thCls}>Shu oyda tushgan</th>
                </tr>
              </thead>
              <tbody>
                {data.groups.map((g) => (
                  <tr key={g.id} className="border-b border-gray-50 dark:border-slate-800">
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-gray-800 dark:text-slate-100">{g.name}</p>
                      <p className="text-[11px] text-gray-400">
                        {g.course} · {g.billing_type === "PACKAGE" ? "paket" : "oylik"}
                      </p>
                    </td>
                    <td className="py-2.5 pr-3">{g.students}</td>
                    <td className="py-2.5 pr-3">{money(g.due)}</td>
                    <td className="py-2.5 pr-3 text-green-700 dark:text-green-400">{money(g.paid)}</td>
                    <td className="py-2.5 pr-3 text-red-600 dark:text-red-400">{g.debt ? money(g.debt) : "—"}</td>
                    <td className="py-2.5 pr-3">{g.income ? money(g.income) : "—"}</td>
                  </tr>
                ))}
                {!data.groups.length && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-gray-400">Ma'lumot yo'q</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={boxCls}>
            <p className="font-semibold text-gray-700 dark:text-slate-200 mb-1">Qarzdorlar</p>
            <p className="text-xs text-gray-400 mb-3">Hozirgi holat (tanlangan oydan qat'i nazar)</p>
            <div className="space-y-2">
              {data.debtors.map((d) => (
                <div
                  key={`${d.student.id}:${d.group.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gray-50 dark:bg-slate-800 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 dark:text-slate-100 truncate">{d.student.full_name}</p>
                    <p className="text-[11px] text-gray-400 truncate">
                      {d.group.name} · {d.periods.map(periodText).join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold text-red-600 dark:text-red-400">{money(d.debt)}</span>
                    {d.tg_linked && <RemindButton student={d.student} showToast={showToast} />}
                  </div>
                </div>
              ))}
              {!data.debtors.length && <p className="text-sm text-gray-400 py-4 text-center">Qarzdorlar yo'q 🎉</p>}
            </div>
          </div>

          <div className={boxCls}>
            <p className="font-semibold text-gray-700 dark:text-slate-200 mb-3">Ustozlar oyligi ({month})</p>
            <div className="space-y-2">
              {data.teachers.map((tr) => (
                <div
                  key={tr.teacher.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 dark:bg-slate-800 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 dark:text-slate-100 truncate">{tr.teacher.full_name}</p>
                    <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${STATUS[tr.status]?.cls}`}>
                      {STATUS[tr.status]?.text ?? tr.status}
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-gray-800 dark:text-slate-100 shrink-0">{money(tr.total)}</span>
                </div>
              ))}
              {!data.teachers.length && <p className="text-sm text-gray-400 py-4 text-center">Ustozlar yo'q</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Reports() {
  const [tab, setTab] = useState("finance");
  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b border-gray-200 dark:border-slate-800">
        {[{ k: "finance", t: "Moliya" }, { k: "homework", t: "Uy vazifalar" }].map((x) => (
          <button key={x.k} onClick={() => setTab(x.k)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === x.k ? "border-[#1f39a1] text-[#1f39a1] dark:text-blue-300" : "border-transparent text-gray-500"}`}>
            {x.t}
          </button>
        ))}
      </div>
      {tab === "finance" ? <FinanceReport /> : <HomeworkReport />}
    </div>
  );
}
