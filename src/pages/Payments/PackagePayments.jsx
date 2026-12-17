// PackagePayments.jsx — Paket kurs guruhi to'lovlari (gitara, pianino ...).
// Talaba har N ta dars (paket) uchun to'laydi. Paketdan ayriladi: keldi va sababsiz kelmadi.
// Ayrilmaydi: sababli (S), probniy, yo'qlama yo'q, bekor qilingan kun.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import api from "../../services/axios";
import DiscountDrawer from "./DiscountDrawer";
import RemindButton from "./RemindButton";

const METHODS = [
  { value: "CASH", label: "Naqd" },
  { value: "CARD", label: "Karta" },
  { value: "TRANSFER", label: "O'tkazma" },
];
const METHOD_LABEL = Object.fromEntries(METHODS.map((m) => [m.value, m.label]));

const money = (n) => `${Number(n || 0).toLocaleString("ru-RU")} so'm`;
const tashkentDay = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
const ddmm = (iso) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "");
const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString("ru-RU", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const errText = (e, fallback) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || fallback;
};
const pkgNo = (key) => Number(String(key).slice(1));
const discountValue = (d) => (d.type === "PERCENT" ? `${Number(d.value)}%` : money(d.value));

const inputCls =
  "w-full border border-gray-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-gray-800 dark:text-slate-50 dark:bg-slate-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1f39a1]/30 focus:border-[#1f39a1] transition-all duration-200";

export default function PackagePayments({ group, isOwner, search, showToast: showToastProp }) {
  // showToast har renderda yangi bo'lishi mumkin: ref orqali (qayta yuklash sikli bo'lmasin)
  const toastRef = useRef(showToastProp);
  useEffect(() => {
    toastRef.current = showToastProp;
  });
  const showToast = useCallback((...a) => toastRef.current(...a), []);
  const [rows, setRows] = useState([]);
  const [discounts, setDiscounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [saving, setSaving] = useState(false);

  const [payFor, setPayFor] = useState(null); // talaba qatori
  const [form, setForm] = useState({ pkg: "1", amount: "", method: "CASH", paid_at: tashkentDay(), note: "" });
  const [discFor, setDiscFor] = useState(null); // { student, defaultPackage }

  const price = Number(group?.course_price || 0);
  const perPackage = group?.course_package_lessons || 0;

  const load = useCallback(async () => {
    if (!group?.id) return;
    setLoading(true);
    const [pk, disc] = await Promise.allSettled([
      api.get("/finance/packages", { params: { group_id: group.id } }),
      api.get("/finance/discounts", { params: { group_id: group.id } }),
    ]);
    if (pk.status === "fulfilled") setRows(pk.value.data?.data ?? []);
    else {
      setRows([]);
      showToast(errText(pk.reason, "Paketlarni yuklashda xatolik"), "error");
    }
    if (disc.status === "fulfilled") setDiscounts(disc.value.data?.data ?? []);
    else setDiscounts([]);
    setLoading(false);
  }, [group?.id, showToast]);

  useEffect(() => {
    setExpanded(null);
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = (search || "").trim().toLowerCase();
    return rows.filter((r) => !q || r.student.full_name.toLowerCase().includes(q));
  }, [rows, search]);

  const totals = useMemo(
    () => ({
      paid: rows.reduce((s, r) => s + r.packages.reduce((a, p) => a + p.paid, 0), 0),
      debt: rows.reduce((s, r) => s + r.debt, 0),
      debtors: rows.filter((r) => r.debt > 0).length,
    }),
    [rows],
  );

  const discountsByStudent = useMemo(() => {
    const map = new Map();
    for (const d of discounts) {
      if (!map.has(d.student_id)) map.set(d.student_id, []);
      map.get(d.student_id).push(d);
    }
    return map;
  }, [discounts]);

  // To'lov: qarzi bor eng birinchi paket, bo'lmasa keyingi paket (oldindan to'lov)
  const openPay = (r) => {
    const firstDebt = r.packages.find((p) => p.debt > 0);
    const target = firstDebt ?? r.packages[r.current_no] ?? { no: r.current_no + 1, due: price, paid: 0 };
    const left = Math.max(0, (target.due ?? price) - (target.paid ?? 0));
    setPayFor(r);
    setForm({ pkg: String(target.no), amount: String(left || ""), method: "CASH", paid_at: tashkentDay(), note: "" });
  };

  const pkgOptions = payFor ? Array.from({ length: payFor.current_no + 1 }, (_, i) => i + 1) : [];
  const selectedPkg = payFor?.packages.find((p) => p.no === Number(form.pkg));
  const selectedLeft = selectedPkg ? Math.max(0, selectedPkg.due - selectedPkg.paid) : price;

  const savePayment = async () => {
    const amount = Number(form.amount);
    if (!Number.isInteger(amount) || amount < 1) {
      showToast("Summa butun son bo'lishi kerak", "error");
      return;
    }
    setSaving(true);
    try {
      await api.post("/finance/payments", {
        student_id: payFor.student.id,
        group_id: Number(group.id),
        month: `P${String(form.pkg).padStart(4, "0")}`,
        amount,
        method: form.method,
        paid_at: form.paid_at || undefined,
        note: form.note.trim() || undefined,
      });
      showToast("To'lov saqlandi");
      setPayFor(null);
      await load();
    } catch (e) {
      showToast(errText(e, "To'lovni saqlashda xatolik"), "error");
    } finally {
      setSaving(false);
    }
  };

  const cancelPayment = async (p) => {
    const reason = window.prompt(`${money(p.amount)} to'lovni bekor qilish sababi:`);
    if (!reason || !reason.trim()) return;
    setSaving(true);
    try {
      await api.patch(`/finance/payments/${p.id}/cancel`, { reason: reason.trim() });
      showToast("To'lov bekor qilindi");
      await load();
    } catch (e) {
      showToast(errText(e, "Bekor qilishda xatolik"), "error");
    } finally {
      setSaving(false);
    }
  };

  const cancelDiscount = async (d) => {
    if (!window.confirm(`${discountValue(d)} chegirma bekor qilinsinmi?`)) return;
    setSaving(true);
    try {
      await api.patch(`/finance/discounts/${d.id}/cancel`);
      showToast("Chegirma bekor qilindi");
      await load();
    } catch (e) {
      showToast(errText(e, "Chegirmani bekor qilishda xatolik"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-900/40 p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">Jami tushgan</p>
          <p className="text-xl font-bold text-green-700 dark:text-green-400 mt-1">{money(totals.paid)}</p>
        </div>
        <div className="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40 p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">Umumiy qarz</p>
          <p className="text-xl font-bold text-red-600 dark:text-red-400 mt-1">{money(totals.debt)}</p>
        </div>
        <div className="rounded-xl bg-[#f0f4ff] dark:bg-slate-800 border border-[#1f39a1]/10 p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Paket: {perPackage} dars · {money(price)}
          </p>
          <p className="text-xl font-bold text-[#1f39a1] dark:text-blue-400 mt-1">Qarzdorlar: {totals.debtors}</p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400 text-center py-10">Yuklanmoqda...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-10">O'quvchilar topilmadi</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 dark:text-slate-400 border-b border-gray-100 dark:border-slate-800">
                <th className="py-3 pr-3 font-medium">O'quvchi</th>
                <th className="py-3 pr-3 font-medium">Joriy paket</th>
                <th className="py-3 pr-3 font-medium">Qolgan darslar</th>
                <th className="py-3 pr-3 font-medium">Qarz</th>
                <th className="py-3 text-right font-medium">Amal</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const open = expanded === r.student.id;
                const sDisc = discountsByStudent.get(r.student.id) || [];
                const full = r.current_left === 0;
                return (
                  <Fragment key={r.student.id}>
                    <tr className="border-b border-gray-50 dark:border-slate-800 text-gray-700 dark:text-slate-200">
                      <td className="py-3 pr-3 font-medium text-gray-800 dark:text-slate-100">
                        <button
                          onClick={() => setExpanded(open ? null : r.student.id)}
                          className="inline-flex items-center gap-1"
                        >
                          <ExpandMoreIcon
                            className={`w-5 h-5 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
                          />
                          {r.student.full_name}
                          {r.archived && (
                            <span className="ml-1.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400">
                            arxiv
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        {r.current_started ? (
                          <>
                            {r.current_no}-paket: <b>{r.current_used}</b>/{r.per_package} dars
                          </>
                        ) : (
                          <span className="text-gray-400">1-paket: boshlanmagan</span>
                        )}
                        {r.carry && (
                          <div className="text-[11px] text-gray-400 mt-0.5">
                            "{r.carry.from_group}" {Number(String(r.carry.from_key).slice(1))}-paketidan:{" "}
                            {r.carry.used}/{r.carry.total} dars
                          </div>
                        )}
                      </td>
                      <td className={`py-3 pr-3 whitespace-nowrap ${full ? "text-amber-600 font-medium" : ""}`}>
                        {full ? "Paket tugadi" : `${r.current_left} ta`}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap text-red-600 dark:text-red-400">
                        {r.debt ? money(r.debt) : "—"}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {isOwner && (
                            <button
                              onClick={() => setDiscFor({ student: r.student, defaultPackage: r.current_no })}
                              className="text-xs font-medium px-3 py-1.5 rounded-lg border border-[#1f39a1]/30 text-[#1f39a1] hover:bg-[#f0f4ff] dark:text-blue-400 dark:hover:bg-slate-800"
                            >
                              Chegirma
                            </button>
                          )}
                          {r.debt > 0 && r.tg_linked && (
                            <RemindButton student={r.student} showToast={showToast} />
                          )}
                          <button
                            onClick={() => openPay(r)}
                            className="inline-flex items-center gap-1 bg-[#1f39a1] hover:bg-[#162870] text-white text-xs font-medium px-3 py-1.5 rounded-lg shadow-sm"
                          >
                            <AddIcon className="w-4 h-4" />
                            To'lov
                          </button>
                        </div>
                      </td>
                    </tr>

                    {open && (
                      <tr className="bg-gray-50/70 dark:bg-slate-800/50">
                        <td colSpan={5} className="px-6 py-3 space-y-2">
                          {sDisc.map((d) => {
                            const off = !!d.cancelled_at;
                            return (
                              <div
                                key={`d${d.id}`}
                                className="flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs bg-[#f0f4ff] dark:bg-slate-900 border border-[#1f39a1]/10 rounded-lg px-3 py-2"
                              >
                                <div className={off ? "line-through text-gray-400" : "text-gray-700 dark:text-slate-200"}>
                                  <span className="font-semibold text-[#1f39a1] dark:text-blue-400">
                                    Chegirma {discountValue(d)}
                                  </span>{" "}
                                  · {pkgNo(d.from_month)}-paketdan
                                  {d.to_month ? ` ${pkgNo(d.to_month)}-paketgacha` : ", muddatsiz"} · {d.reason} ·{" "}
                                  {d.affects_salary
                                    ? d.teacher_amount != null
                                      ? `ustozga ${money(d.teacher_amount)}`
                                      : "ustoz oyligidan ham"
                                    : "markaz qoplaydi"}
                                </div>
                                {!off && isOwner && (
                                  <button
                                    onClick={() => cancelDiscount(d)}
                                    disabled={saving}
                                    className="text-red-500 hover:text-red-700 font-medium disabled:opacity-40"
                                  >
                                    Bekor qilish
                                  </button>
                                )}
                              </div>
                            );
                          })}

                          {r.packages.map((p) => (
                            <div
                              key={p.key}
                              className="rounded-lg border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                            >
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-1">
                                <div className="text-gray-700 dark:text-slate-200">
                                  <b>{p.no}-paket</b> · {p.used}/{r.per_package} dars
                                  {p.first_date && ` · ${ddmm(p.first_date)} — ${ddmm(p.last_date)}`}
                                  {!p.started && <span className="ml-1 text-gray-400">(hali boshlanmagan)</span>}
                                </div>
                                <div className="text-gray-600 dark:text-slate-300">
                                  Narx {money(p.price)}
                                  {p.discount > 0 && <span className="text-[#1f39a1]"> − {money(p.discount)}</span>} · To'langan{" "}
                                  <span className="text-green-700">{money(p.paid)}</span>
                                  {p.debt > 0 && <span className="text-red-600"> · Qarz {money(p.debt)}</span>}
                                  {p.overpaid > 0 && <span className="text-green-600"> · Ortiqcha {money(p.overpaid)}</span>}
                                </div>
                              </div>
                              {p.payments.map((pay) => {
                                const off = !!pay.cancelled_at;
                                return (
                                  <div
                                    key={pay.id}
                                    className="mt-1 flex flex-col md:flex-row md:items-center justify-between gap-1 border-t border-gray-50 dark:border-slate-800 pt-1"
                                  >
                                    <span className={off ? "line-through text-gray-400" : "text-gray-600 dark:text-slate-300"}>
                                      {money(pay.amount)} · {METHOD_LABEL[pay.method] || pay.method} ·{" "}
                                      {ddmm(String(pay.paid_at).slice(0, 10))}
                                    </span>
                                    <span className="text-gray-500 dark:text-slate-400">
                                      Kiritdi: <b>{pay.created_by_name || "—"}</b>, {fmtDateTime(pay.created_at)}
                                      {off && <span className="text-red-500"> · Bekor qilingan ({pay.cancel_reason})</span>}
                                    </span>
                                    {!off && isOwner && (
                                      <button
                                        onClick={() => cancelPayment(pay)}
                                        disabled={saving}
                                        className="text-red-500 hover:text-red-700 font-medium disabled:opacity-40"
                                      >
                                        Bekor qilish
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ))}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* To'lov paneli */}
      {payFor && <div className="fixed inset-0 bg-black/20 dark:bg-black/60 z-40" onClick={() => setPayFor(null)} />}
      <div
        className={`fixed top-0 right-0 h-full w-96 max-w-full bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col transition-transform duration-300 ${
          payFor ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-slate-800">
          <h3 className="font-semibold text-gray-800 dark:text-blue-400">To'lov (paket)</h3>
          <button onClick={() => setPayFor(null)} className="text-gray-400 hover:text-[#1f39a1]">
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>
        {payFor && (
          <div className="flex-1 px-6 py-6 space-y-5 overflow-y-auto">
            <div className="rounded-lg bg-[#f0f4ff] dark:bg-slate-800 px-4 py-3 text-sm">
              <p className="font-medium text-gray-800 dark:text-slate-100">{payFor.student.full_name}</p>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                {form.pkg}-paket qoldig'i: {money(selectedLeft)}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-blue-400 mb-1.5">Paket</label>
              <select
                value={form.pkg}
                onChange={(e) => {
                  const p = payFor.packages.find((x) => x.no === Number(e.target.value));
                  const left = p ? Math.max(0, p.due - p.paid) : price;
                  setForm({ ...form, pkg: e.target.value, amount: String(left || "") });
                }}
                className={inputCls}
              >
                {pkgOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}-paket{n > payFor.current_no ? " (oldindan to'lov)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-blue-400 mb-1.5">
                Summa (so'm) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-blue-400 mb-1.5">To'lov turi</label>
              <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className={inputCls}>
                {METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-blue-400 mb-1.5">To'lov sanasi</label>
              <input
                type="date"
                max={tashkentDay()}
                value={form.paid_at}
                onChange={(e) => setForm({ ...form, paid_at: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-blue-400 mb-1.5">Izoh</label>
              <input
                type="text"
                maxLength={300}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        )}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-slate-800">
          <button
            onClick={() => setPayFor(null)}
            className="px-4 py-2 text-sm text-gray-600 dark:text-slate-400 font-medium rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"
          >
            Bekor qilish
          </button>
          <button
            onClick={savePayment}
            disabled={!form.amount || saving}
            className="px-5 py-2 text-sm font-medium text-white bg-[#1f39a1] hover:bg-[#162870] rounded-lg disabled:opacity-40 shadow-md"
          >
            {saving ? "Saqlanmoqda..." : "Saqlash"}
          </button>
        </div>
      </div>

      <DiscountDrawer
        student={discFor?.student ?? null}
        groupId={group?.id}
        price={price}
        isPackage
        defaultPackage={discFor?.defaultPackage}
        onClose={() => setDiscFor(null)}
        onSaved={() => {
          setDiscFor(null);
          load();
        }}
        showToast={showToast}
      />
    </>
  );
}
