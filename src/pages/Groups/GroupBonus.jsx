// Talaba ismi yonidagi bonus belgisi, ustozning "+ Bonus" va "− Jazo" tugmalari
import { useEffect, useState } from "react";
import api from "../../services/axios";

const fmt = (n) =>
  Number(n || 0)
    .toLocaleString("ru-RU")
    .replace(/,/g, " ");

export function BonusMini({ info }) {
  if (!info) return null;
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-600"
      title="Bonus so'm va ketma-ket kelgan darslar"
    >
      💰 {fmt(info.balance)}
      {info.streak > 0 && (
        <span className="text-orange-500">· 🔥 {info.streak}</span>
      )}
    </span>
  );
}

const QUICK = [10, 20, 50, 100];

/** Ustoz oynasi: rag'bat (+) yoki jazo (−). Ikkalasi ham izoh bilan, kuniga 1 marta */
function TeacherDialogButton({ mode, groupId, studentId, studentName, info, max = 100, onDone }) {
  const penalty = mode === "penalty";
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(20);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const minNote = penalty ? 5 : 3;

  // Esc bosilsa oyna yopiladi
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (penalty ? info?.penalized_today : info?.given_today) {
    return penalty ? (
      <span className="text-[11px] text-red-500" title="Bu talabadan bugun ayirilgan">
        − bugun ayirildi
      </span>
    ) : (
      <span className="text-[11px] text-emerald-600" title="Bu talabaga bugun bonus berilgan">
        ✓ bugun berildi
      </span>
    );
  }

  const balance = info?.balance ?? 0;
  const tooMuch = penalty && amount > balance;

  const save = async () => {
    if (note.trim().length < minNote) return setErr(`${penalty ? "Sababini" : "Izoh"} yozing (kamida ${minNote} ta belgi)`);
    if (tooMuch) return setErr(balance > 0 ? `Balansda faqat ${fmt(balance)} bor` : "Balans bo'sh, ayirib bo'lmaydi");
    setSaving(true);
    setErr(null);
    try {
      await api.post(penalty ? "/bonus/teacher/penalty" : "/bonus/teacher", {
        group_id: groupId,
        student_id: studentId,
        amount,
        note: note.trim(),
      });
      setOpen(false);
      setNote("");
      onDone?.();
    } catch (e) {
      const m = e.response?.data?.message;
      setErr(Array.isArray(m) ? m.join(", ") : m || "Xatolik");
    } finally {
      setSaving(false);
    }
  };

  const tone = penalty
    ? { btn: "border-red-300 text-red-600 hover:bg-red-50", on: "border-red-500 bg-red-500 text-white", hover: "hover:bg-red-50", main: "bg-red-500 hover:bg-red-600" }
    : { btn: "border-amber-300 text-amber-700 hover:bg-amber-50", on: "border-amber-500 bg-amber-500 text-white", hover: "hover:bg-amber-50", main: "bg-amber-500 hover:bg-amber-600" };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${tone.btn}`}
        title={penalty ? "Jazo sifatida bonus ayirish (izoh bilan)" : "Darsda faol bo'lgani uchun bonus berish"}
      >
        {penalty ? "− Jazo" : "+ Bonus"}
      </button>
      {open && (
        // Jadval ichida qirqilmasligi uchun ekran o'rtasida alohida oyna
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-xs rounded-xl border border-gray-200 bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm font-semibold text-gray-800">
              {penalty ? `${studentName}dan jazo` : `${studentName}ga bonus`}
            </p>
            {penalty && <p className="text-[11px] text-gray-500">Balansi: 💰 {fmt(balance)}</p>}
            <div className="mt-2 flex gap-1.5">
              {QUICK.filter((q) => q <= max).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAmount(q)}
                  className={`flex-1 rounded-lg border px-2 py-1 text-xs font-semibold ${
                    amount === q ? tone.on : `border-gray-200 text-gray-600 ${tone.hover}`
                  }`}
                >
                  {penalty ? `−${q}` : q}
                </button>
              ))}
            </div>
            <input
              type="text"
              maxLength={150}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={penalty ? "Sababi (majburiy): masalan, darsda telefon o'ynadi" : "Nima uchun? Masalan: darsda faol"}
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && !saving && save()}
              className="mt-3 w-full rounded-lg border border-gray-200 px-2.5 py-2 text-sm"
            />
            {tooMuch && !err && (
              <p className="mt-1 text-[11px] text-red-500">
                {balance > 0 ? `Balansda faqat ${fmt(balance)} bor` : "Balans bo'sh, ayirib bo'lmaydi"}
              </p>
            )}
            {err && <p className="mt-1 text-[11px] text-red-500">{err}</p>}
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                disabled={saving || note.trim().length < minNote || tooMuch}
                onClick={save}
                className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-white disabled:opacity-50 ${tone.main}`}
              >
                {saving ? "..." : penalty ? `${amount} ayirish` : `${amount} bonus berish`}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-gray-200 px-2 py-1.5 text-xs text-gray-600"
              >
                Bekor
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-gray-400">
              {penalty
                ? `Kuniga 1 marta, ko'pi bilan ${max}. Sababi talabaga ko'rinadi.`
                : `Kuniga 1 marta, ko'pi bilan ${max}.`}
            </p>
          </div>
        </div>
      )}
    </>
  );
}

export function TeacherBonusButton(props) {
  return <TeacherDialogButton mode="bonus" {...props} />;
}

export function TeacherPenaltyButton(props) {
  return <TeacherDialogButton mode="penalty" {...props} />;
}
