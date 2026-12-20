// Bonus so'm: balans, ketma-ketlik (streak), nishon va tarix.
// Admin uchun qo'lda berish/ayirish formasi ham shu yerda.
import { useState } from "react";
import api from "../../services/axios";
import { BADGES, KIND_LABEL, bonusDate, fmtBonus, useBonus } from "./bonusUtils";
import WinnerBadges from "../Rating/WinnerBadges";

export function BonusHistory({ history }) {
  if (!history?.length) {
    return <p className="text-sm text-gray-400 py-4 text-center">Hali bonus yo'q. Darsga keling — birinchi 100 bonus so'm tushadi!</p>;
  }
  return (
    <ul className="divide-y divide-gray-100 dark:divide-slate-800">
      {history.map((h) => (
        <li key={h.id} className="flex items-center justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <p className="text-sm text-gray-700 dark:text-gray-200 break-words">{h.note || KIND_LABEL[h.kind]}</p>
            <p className="text-[11px] text-gray-400">
              {KIND_LABEL[h.kind]} · {bonusDate(h.created_at)}
            </p>
          </div>
          <span className={`shrink-0 text-sm font-bold ${h.amount >= 0 ? "text-emerald-600" : "text-red-500"}`}>
            {h.amount >= 0 ? "+" : "−"}
            {fmtBonus(Math.abs(h.amount))}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Talaba profilida (admin) yoki talabaning o'zida ko'rsatiladigan panel */
export default function BonusPanel({ url, studentId, showAdmin = false }) {
  const { data, error, reload } = useBonus(url);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [sign, setSign] = useState(1);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [open, setOpen] = useState(false);

  const submit = async () => {
    const n = parseInt(amount, 10);
    if (!n || n <= 0) return setMsg({ ok: false, text: "Miqdorni kiriting" });
    if (note.trim().length < 3) return setMsg({ ok: false, text: "Izoh kamida 3 ta belgi" });
    setSaving(true);
    setMsg(null);
    try {
      const r = await api.post(`/bonus/students/${studentId}`, { amount: sign * n, note: note.trim() });
      setMsg({ ok: true, text: r.data?.message || "Saqlandi" });
      setAmount("");
      setNote("");
      await reload();
    } catch (e) {
      const m = e.response?.data?.message;
      setMsg({ ok: false, text: Array.isArray(m) ? m.join(", ") : m || "Xatolik" });
    } finally {
      setSaving(false);
    }
  };

  if (error) return <p className="text-sm text-red-500">{error}</p>;
  if (!data) return <p className="text-sm text-gray-400">Yuklanmoqda...</p>;
  const badge = data.streak?.badge ? BADGES[data.streak.badge] : null;

  return (
    <div className="rounded-xl border border-amber-200 dark:border-slate-700 bg-amber-50/50 dark:bg-slate-800 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-amber-700/80 dark:text-amber-300">Bonus so'm · faqat do'konda ishlaydi</p>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">💰 {fmtBonus(data.balance)}</p>
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold text-gray-700 dark:text-gray-200">🔥 {data.streak?.current || 0} dars ketma-ket</p>
          {badge && (
            <p className="text-xs text-gray-500" title={badge.hint}>
              {badge.icon} {badge.label} nishon
            </p>
          )}
        </div>
      </div>

      {data.badges?.length > 0 && (
        <div className="mt-2">
          <WinnerBadges badges={data.badges} max={6} />
        </div>
      )}

      {showAdmin && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSign(1);
              setOpen(true);
              setMsg(null);
            }}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
          >
            + Berish
          </button>
          <button
            type="button"
            onClick={() => {
              setSign(-1);
              setOpen(true);
              setMsg(null);
            }}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            − Ayirish
          </button>
        </div>
      )}

      {showAdmin && open && (
        <div className="mt-3 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 p-3 space-y-2">
          <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">
            {sign > 0 ? "Bonus berish" : "Bonusdan ayirish"}
          </p>
          <input
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Miqdor, masalan 500"
            className="w-full rounded-lg border border-gray-200 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            type="text"
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Izoh (majburiy), masalan: Olimpiada g'olibi"
            className="w-full rounded-lg border border-gray-200 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={submit}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60 ${
                sign > 0 ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-500 hover:bg-red-600"
              }`}
            >
              {saving ? "Saqlanmoqda..." : "Saqlash"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-600"
            >
              Bekor
            </button>
          </div>
        </div>
      )}
      {msg && <p className={`mt-2 text-xs ${msg.ok ? "text-emerald-600" : "text-red-500"}`}>{msg.text}</p>}

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-[#1f39a1] dark:text-blue-400">
          Tarix ({data.history.length})
        </summary>
        <div className="mt-2 max-h-64 overflow-y-auto">
          <BonusHistory history={data.history} />
        </div>
      </details>
    </div>
  );
}
