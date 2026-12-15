// Payroll.jsx — Ustozlar oyligi (faqat filialning asosiy admini).
// Oy tanlanadi; har bir ustoz: qoralama/tasdiqlangan/to'langan, jami va talabalar kesimi.
import { Fragment, useCallback, useEffect, useState } from "react";
import RefreshIcon from "@mui/icons-material/Refresh";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import api from "../../services/axios";

const money = (n) => `${Number(n || 0).toLocaleString("ru-RU")} so'm`;
const currentMonth = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }).slice(0, 7);
const errText = (e, fallback) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || fallback;
};

const STATUS = {
  DRAFT: { text: "Qoralama", cls: "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300" },
  APPROVED: { text: "Tasdiqlangan", cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  PAID: { text: "To'landi", cls: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" },
};

const rateText = (i) =>
  i.rate_type === "PERCENT" ? `${i.rate_value}%` : money(i.rate_value);

export default function Payroll() {
  const [month, setMonth] = useState(currentMonth());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null); // ochilgan ustoz id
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
      const res = await api.get("/finance/payroll", { params: { month } });
      setRows(res.data?.data ?? []);
    } catch (e) {
      setRows([]);
      setError(errText(e, "Oyliklarni yuklashda xatolik"));
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn, confirmText, okText) => {
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    try {
      await fn();
      showToast(okText);
      await load();
    } catch (e) {
      showToast(errText(e, "Xatolik yuz berdi"), "error");
    } finally {
      setBusy(false);
    }
  };

  const approve = (r) =>
    act(
      () => api.post("/finance/payroll/approve", { month, teacher_id: r.teacher.id }),
      `${r.teacher.full_name}: ${month} oyligi ${money(r.total)} tasdiqlansinmi?`,
      "Oylik tasdiqlandi",
    );
  const markPaid = (r) =>
    act(
      () => api.patch(`/finance/payroll/${r.payroll_id}/paid`),
      `${r.teacher.full_name}ga ${money(r.total)} to'langan deb belgilansinmi? Keyin tasdiqni bekor qilib bo'lmaydi.`,
      "To'langan deb belgilandi",
    );
  const cancel = (r) =>
    act(
      () => api.delete(`/finance/payroll/${r.payroll_id}`),
      `${r.teacher.full_name}: ${month} oyligining tasdig'i bekor qilinsinmi? Oylik qayta qoralama bo'ladi.`,
      "Tasdiq bekor qilindi",
    );

  const total = rows.reduce((s, r) => s + Number(r.total || 0), 0);
  const isCurrent = month === currentMonth();

  return (
    <div className="p-6">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[100] px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium ${
            toast.type === "success" ? "bg-green-600" : "bg-red-600"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-slate-100">Oyliklar</h2>
            <button
              onClick={load}
              className="text-gray-400 hover:text-[#1f39a1] transition-colors"
              title="Yangilash"
            >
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

        {isCurrent && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            <WarningAmberIcon style={{ fontSize: 18 }} />
            <span>
              {month} oyi hali tugamagan. Raqamlar hozirgacha bo'lgan darslar bo'yicha. Tasdiqlashni oy
              oxirida qiling: keyingi darslar keyingi oyga tuzatish bo'lib tushadi.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="rounded-xl bg-[#f0f4ff] dark:bg-slate-800 p-4">
            <p className="text-xs text-gray-500 dark:text-slate-400">Jami oylik ({month})</p>
            <p className="text-2xl font-bold text-[#1f39a1] dark:text-blue-400 mt-1">{money(total)}</p>
          </div>
          <div className="rounded-xl bg-green-50 dark:bg-slate-800 p-4">
            <p className="text-xs text-gray-500 dark:text-slate-400">Ustozlar</p>
            <p className="text-2xl font-bold text-green-700 dark:text-green-400 mt-1">
              {rows.filter((r) => r.status === "PAID").length} / {rows.length} to'landi
            </p>
          </div>
        </div>

        {error && <p className="text-sm text-red-500 mb-4">{error}</p>}

        {loading ? (
          <p className="text-sm text-gray-400 text-center py-10">Yuklanmoqda...</p>
        ) : rows.length === 0 && !error ? (
          <p className="text-sm text-gray-400 text-center py-10">
            Bu oy uchun oylik yo'q. Guruh sahifasida ustozlarga stavka qo'yilganini tekshiring.
          </p>
        ) : (
          <div className="space-y-3">
            {rows.map((r) => {
              const st = STATUS[r.status] || STATUS.DRAFT;
              const isOpen = open === r.teacher.id;
              const items = r.items ?? [];
              return (
                <div
                  key={r.teacher.id}
                  className="rounded-xl border border-gray-100 dark:border-slate-800 overflow-hidden"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : r.teacher.id)}
                      className="flex items-center gap-2 text-left"
                    >
                      <ExpandMoreIcon
                        className={`text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                      <span className="font-medium text-gray-800 dark:text-slate-100">
                        {r.teacher.full_name}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${st.cls}`}>
                        {st.text}
                      </span>
                    </button>

                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-lg font-semibold text-gray-800 dark:text-slate-100">
                        {money(r.total)}
                      </span>
                      {r.status === "DRAFT" && (
                        <button
                          disabled={busy || items.length === 0}
                          onClick={() => approve(r)}
                          className="text-xs font-medium px-3 py-1.5 rounded-lg bg-[#1f39a1] hover:bg-[#162870] text-white disabled:opacity-40"
                        >
                          Tasdiqlash
                        </button>
                      )}
                      {r.status === "APPROVED" && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() => markPaid(r)}
                            className="text-xs font-medium px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white disabled:opacity-40"
                          >
                            To'landi
                          </button>
                          <button
                            disabled={busy}
                            onClick={() => cancel(r)}
                            className="text-xs font-medium px-3 py-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 disabled:opacity-40"
                          >
                            Tasdiqni bekor qilish
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-gray-100 dark:border-slate-800 bg-gray-50/60 dark:bg-slate-800/40 px-4 py-3 overflow-x-auto">
                      {items.length === 0 ? (
                        <p className="text-xs text-gray-400">Hisoblanadigan talaba yo'q</p>
                      ) : (
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-xs text-gray-500 dark:text-slate-400 text-left">
                              <th className="py-2 pr-3 font-medium">Guruh</th>
                              <th className="py-2 pr-3 font-medium">Talaba</th>
                              <th className="py-2 pr-3 font-medium">Kelgan / darslar</th>
                              <th className="py-2 pr-3 font-medium">Stavka</th>
                              <th className="py-2 text-right font-medium">Summa</th>
                            </tr>
                          </thead>
                          <tbody>
                            {items.map((i) => {
                              const correction = !i.package_no && i.month !== month;
                              return (
                                <Fragment key={`${i.charge_id}-${i.month}`}>
                                  <tr className="border-t border-gray-100 dark:border-slate-700 text-gray-700 dark:text-slate-200">
                                    <td className="py-2 pr-3">{i.group}</td>
                                    <td className="py-2 pr-3">
                                      {i.student}
                                      {correction && (
                                        <span
                                          className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700"
                                          title="Tasdiqlangan oydan keyingi o'zgarish (kech to'lov, yo'qlama tuzatish va h.k.)"
                                        >
                                          Tuzatish ({i.month})
                                        </span>
                                      )}
                                      {i.package_no && (
                                        <span
                                          className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-[#1f39a1]"
                                          title="Paket kurs: faqat talaba kelgan darslar uchun (paket summasi / paketdagi darslar)"
                                        >
                                          {i.package_no}-paket
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-2 pr-3 whitespace-nowrap">
                                      {i.planned != null ? `${i.attended} / ${i.planned}` : "—"}
                                    </td>
                                    <td className="py-2 pr-3 whitespace-nowrap">{rateText(i)}</td>
                                    <td
                                      className={`py-2 text-right whitespace-nowrap font-medium ${
                                        i.amount < 0 ? "text-red-500" : ""
                                      }`}
                                    >
                                      {money(i.amount)}
                                    </td>
                                  </tr>
                                </Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
