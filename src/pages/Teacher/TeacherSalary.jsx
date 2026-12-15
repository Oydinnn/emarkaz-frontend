// TeacherSalary.jsx — Ustoz paneli: "Mening oyligim".
// Faqat o'z oyligi: guruhlar va talabalar kesimida (to'lov/chegirma ma'lumotisiz).
import { useCallback, useEffect, useState } from "react";
import RefreshIcon from "@mui/icons-material/Refresh";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import api from "../../services/axios";

const money = (n) => `${Number(n || 0).toLocaleString("ru-RU")} so'm`;
const currentMonth = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }).slice(0, 7);
const errText = (e, fallback) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || fallback;
};

const STATUS = {
  DRAFT: { text: "Hisoblanmoqda", cls: "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300" },
  APPROVED: { text: "Tasdiqlangan", cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  PAID: { text: "To'landi", cls: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" },
};

export default function TeacherSalary() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null); // ochilgan guruh nomi

  const load = useCallback(async () => {
    if (!month) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/finance/payroll/me", { params: { month } });
      setData(res.data?.data ?? null);
    } catch (e) {
      setData(null);
      setError(errText(e, "Oylikni yuklashda xatolik"));
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  const st = STATUS[data?.status] || STATUS.DRAFT;
  const groups = data?.groups ?? [];
  const isCurrent = month === currentMonth();

  return (
    <div className="p-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-slate-100">Mening oyligim</h2>
            <button onClick={load} className="text-gray-400 hover:text-[#1f39a1]" title="Yangilash">
              <RefreshIcon className="w-5 h-5" />
            </button>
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

        {loading ? (
          <p className="text-sm text-gray-400 text-center py-10">Yuklanmoqda...</p>
        ) : (
          data && (
            <>
              <div className="rounded-xl bg-[#f0f4ff] dark:bg-slate-800 p-5 mb-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Oylik ({month})</p>
                  <p className="text-3xl font-bold text-[#1f39a1] dark:text-blue-400 mt-1">{money(data.total)}</p>
                </div>
                <span className={`self-start md:self-auto text-sm px-3 py-1 rounded-full font-medium ${st.cls}`}>
                  {st.text}
                </span>
              </div>

              <p className="text-xs text-gray-400 mb-5">
                Har bir talaba uchun: stavka ÷ oydagi dars kunlari × talaba kelgan darslar. Paket kurslarda: paket bo'yicha summa ÷ paketdagi darslar × talaba kelgan darslar.
                {isCurrent && " Oy hali tugamagan: summa keyingi darslar bilan o'zgaradi."}
              </p>

              {groups.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">
                  Bu oy uchun hisob yo'q. Stavka qo'yilmagan bo'lsa, administratorga murojaat qiling.
                </p>
              ) : (
                <div className="space-y-3">
                  {groups.map((g) => {
                    const isOpen = open === g.group;
                    return (
                      <div key={g.group} className="rounded-xl border border-gray-100 dark:border-slate-800 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setOpen(isOpen ? null : g.group)}
                          className="w-full flex items-center justify-between px-4 py-3 text-left"
                        >
                          <span className="flex items-center gap-2 font-medium text-gray-800 dark:text-slate-100">
                            <ExpandMoreIcon className={`text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                            {g.group}
                            <span className="text-xs text-gray-400 font-normal">{new Set(g.students.map((s) => s.student)).size} ta talaba</span>
                          </span>
                          <span className="font-semibold text-gray-800 dark:text-slate-100">{money(g.amount)}</span>
                        </button>
                        {isOpen && (
                          <div className="border-t border-gray-100 dark:border-slate-800 bg-gray-50/60 dark:bg-slate-800/40 px-4 py-3 overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-xs text-gray-500 dark:text-slate-400 text-left">
                                  <th className="py-2 pr-3 font-medium">Talaba</th>
                                  <th className="py-2 pr-3 font-medium">Kelgan / darslar</th>
                                  <th className="py-2 text-right font-medium">Summa</th>
                                </tr>
                              </thead>
                              <tbody>
                                {g.students.map((s, idx) => (
                                  <tr
                                    key={`${s.student}-${s.month}-${idx}`}
                                    className="border-t border-gray-100 dark:border-slate-700 text-gray-700 dark:text-slate-200"
                                  >
                                    <td className="py-2 pr-3">
                                      {s.student}
                                      {!s.package_no && s.month !== month && (
                                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">
                                          Tuzatish ({s.month})
                                        </span>
                                      )}
                                      {s.package_no && (
                                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-[#1f39a1]">
                                          {s.package_no}-paket
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-2 pr-3 whitespace-nowrap">
                                      {s.planned != null ? `${s.attended} / ${s.planned}` : "—"}
                                    </td>
                                    <td className={`py-2 text-right whitespace-nowrap font-medium ${s.amount < 0 ? "text-red-500" : ""}`}>
                                      {money(s.amount)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )
        )}
      </div>
    </div>
  );
}
