// DiscountDrawer.jsx — Chegirma berish paneli (oylik va paket kurslar uchun umumiy).
// Turlar: summa, foiz, yangi narx. Ustoz oyligiga ta'sir qilsa — ustozga qoladigan summa (admin kiritadi).
import { useEffect, useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import api from "../../services/axios";

const money = (n) => `${Number(n || 0).toLocaleString("ru-RU")} so'm`;
const pkgKey = (n) => `P${String(n).padStart(4, "0")}`;
const errText = (e, fallback) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || fallback;
};

const inputCls =
  "w-full border border-gray-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-gray-800 dark:text-slate-50 dark:bg-slate-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1f39a1]/30 focus:border-[#1f39a1] transition-all duration-200";
const labelCls = "block text-sm font-medium text-gray-700 dark:text-blue-400 mb-1.5";

/**
 * props:
 *  student: { id, full_name } | null  — null bo'lsa panel yopiq
 *  groupId, price (kurs/oy narxi)
 *  isPackage: paket kurs bo'lsa true
 *  defaultMonth: oylik kurs uchun boshlanish oyi ("YYYY-MM")
 *  defaultPackage: paket kurs uchun boshlanish paketi (raqam)
 */
export default function DiscountDrawer({
  student, groupId, price, isPackage, defaultMonth, defaultPackage = 1, onClose, onSaved, showToast,
}) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!student) return;
    setForm({
      type: "AMOUNT",
      value: "",
      reason: "",
      affects_salary: false, // standart: ustoz oyligiga ta'sir qilmaydi (markaz qoplaydi)
      teacher_amount: "",
      from_month: defaultMonth || "",
      to_month: "",
      from_pkg: String(defaultPackage || 1),
      to_pkg: "",
    });
  }, [student, defaultMonth, defaultPackage]);

  const open = !!student && !!form;
  const value = Number(form?.value);
  const preview =
    form && form.value !== ""
      ? form.type === "NEW_PRICE"
        ? value
        : form.type === "PERCENT"
          ? Math.round(price - (price * value) / 100)
          : price - value
      : null;

  const save = async () => {
    if (!Number.isInteger(value) || value < (form.type === "NEW_PRICE" ? 0 : 1)) {
      showToast("Qiymat butun son bo'lishi kerak", "error");
      return;
    }
    if (form.type === "PERCENT" && value > 100) {
      showToast("Foiz 100 dan oshmaydi", "error");
      return;
    }
    if (form.type === "NEW_PRICE" && value >= price) {
      showToast(`Yangi narx ${money(price)} dan kam bo'lishi kerak`, "error");
      return;
    }
    if (form.type === "AMOUNT" && value > price) {
      showToast("Chegirma narxdan katta bo'lmaydi", "error");
      return;
    }
    if (!form.reason.trim()) {
      showToast("Sababni kiriting", "error");
      return;
    }
    const teacherAmount = Number(form.teacher_amount);
    if (form.affects_salary && (form.teacher_amount === "" || !Number.isInteger(teacherAmount) || teacherAmount < 0)) {
      showToast("Ustozga qoladigan summani kiriting", "error");
      return;
    }

    let from_month;
    let to_month;
    if (isPackage) {
      const f = Number(form.from_pkg);
      const t = form.to_pkg === "" ? null : Number(form.to_pkg);
      if (!Number.isInteger(f) || f < 1) {
        showToast("Boshlanish paketini kiriting", "error");
        return;
      }
      if (t !== null && (!Number.isInteger(t) || t < f)) {
        showToast("Tugash paketi boshlanish paketidan kichik bo'lmaydi", "error");
        return;
      }
      from_month = pkgKey(f);
      to_month = t !== null ? pkgKey(t) : undefined;
    } else {
      if (!/^\d{4}-\d{2}$/.test(form.from_month)) {
        showToast("Boshlanish oyini tanlang", "error");
        return;
      }
      if (form.to_month && form.to_month < form.from_month) {
        showToast("Tugash oyi boshlanish oyidan oldin bo'lmaydi", "error");
        return;
      }
      from_month = form.from_month;
      to_month = form.to_month || undefined;
    }

    // "Yangi narx" — chegirma summasiga aylantiriladi
    const type = form.type === "NEW_PRICE" ? "AMOUNT" : form.type;
    const sendValue = form.type === "NEW_PRICE" ? price - value : value;

    setSaving(true);
    try {
      await api.post("/finance/discounts", {
        student_id: student.id,
        group_id: Number(groupId),
        type,
        value: sendValue,
        reason: form.reason.trim(),
        affects_salary: form.affects_salary,
        teacher_amount: form.affects_salary ? teacherAmount : undefined,
        from_month,
        to_month,
      });
      showToast("Chegirma berildi");
      onSaved();
    } catch (e) {
      showToast(errText(e, "Chegirma berishda xatolik"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/20 dark:bg-black/60 z-40" onClick={onClose} />}
      <div
        className={`fixed top-0 right-0 h-full w-96 max-w-full bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-slate-800">
          <h3 className="font-semibold text-gray-800 dark:text-blue-400">Chegirma berish</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-[#1f39a1]">
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {open && (
          <div className="flex-1 px-6 py-6 space-y-5 overflow-y-auto">
            <div className="rounded-lg bg-[#f0f4ff] dark:bg-slate-800 px-4 py-3 text-sm">
              <p className="font-medium text-gray-800 dark:text-slate-100">{student.full_name}</p>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                {isPackage ? "Paket narxi" : "Oylik narx"}: {money(price)}
              </p>
            </div>

            <div>
              <label className={labelCls}>Turi</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value, value: "" })}
                className={inputCls}
              >
                <option value="AMOUNT">Chegirma summasi (so'm)</option>
                <option value="PERCENT">Foiz (%)</option>
                <option value="NEW_PRICE">Yangi narx (talaba to'laydigan summa)</option>
              </select>
            </div>

            <div>
              <label className={labelCls}>
                {form.type === "PERCENT" ? "Foiz (1-100)" : form.type === "NEW_PRICE" ? "Yangi narx (so'm)" : "Chegirma (so'm)"}{" "}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                placeholder={form.type === "PERCENT" ? "50" : form.type === "NEW_PRICE" ? "500000" : "100000"}
                className={inputCls}
              />
              {preview !== null && Number.isFinite(preview) && (
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                  Talaba to'laydi: <b>{money(Math.max(0, preview))}</b>
                  {isPackage ? " (har paket)" : " (har oy)"}
                </p>
              )}
            </div>

            <div>
              <label className={labelCls}>
                Sabab <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                maxLength={200}
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Masalan: ustoz farzandi"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Ustoz oyligiga ta'sir qilsinmi?</label>
              <select
                value={form.affects_salary ? "yes" : "no"}
                onChange={(e) => setForm({ ...form, affects_salary: e.target.value === "yes", teacher_amount: "" })}
                className={inputCls}
              >
                <option value="no">Yo'q — ustoz odatdagi haqini oladi (markaz qoplaydi)</option>
                <option value="yes">Ha — ustozga qoladigan summani kiritaman</option>
              </select>
            </div>

            {form.affects_salary && (
              <div>
                <label className={labelCls}>
                  Ustozga qoladi (so'm) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.teacher_amount}
                  onChange={(e) => setForm({ ...form, teacher_amount: e.target.value })}
                  placeholder="200000"
                  className={inputCls}
                />
                <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">
                  {isPackage ? "Bitta paket uchun" : "Bir oy uchun"}; talaba kelgan darslarga qarab bo'linadi.
                </p>
              </div>
            )}

            {isPackage ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    Nechanchi paketdan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.from_pkg}
                    onChange={(e) => setForm({ ...form, from_pkg: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Qaysi paketgacha</label>
                  <input
                    type="number"
                    min={form.from_pkg || 1}
                    value={form.to_pkg}
                    onChange={(e) => setForm({ ...form, to_pkg: e.target.value })}
                    placeholder="muddatsiz"
                    className={inputCls}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    Boshlanish oyi <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="month"
                    value={form.from_month}
                    onChange={(e) => setForm({ ...form, from_month: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Tugash oyi</label>
                  <input
                    type="month"
                    min={form.from_month || undefined}
                    value={form.to_month}
                    onChange={(e) => setForm({ ...form, to_month: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
            )}
            <p className="text-xs text-gray-400 dark:text-slate-500 -mt-2">
              {isPackage ? "Tugash paketi" : "Tugash oyi"} bo'sh qolsa, chegirma bekor qilinguncha amal qiladi.
            </p>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 dark:text-slate-400 font-medium rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"
          >
            Bekor qilish
          </button>
          <button
            onClick={save}
            disabled={!form || form.value === "" || !form.reason.trim() || saving}
            className="px-5 py-2 text-sm font-medium text-white bg-[#1f39a1] hover:bg-[#162870] rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-md"
          >
            {saving ? "Saqlanmoqda..." : "Saqlash"}
          </button>
        </div>
      </div>
    </>
  );
}
