// Talaba ismi yonidagi bonus belgisi va ustozning "+ Bonus" tugmasi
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

export function TeacherBonusButton({
  groupId,
  studentId,
  studentName,
  info,
  max = 100,
  onDone,
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(20);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);

  // Esc bosilsa oyna yopiladi
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (info?.given_today) {
    return (
      <span
        className="text-[11px] text-emerald-600"
        title="Bu talabaga bugun bonus berilgan"
      >
        ✓ bugun berildi
      </span>
    );
  }

  const save = async () => {
    if (note.trim().length < 3)
      return setErr("Izoh yozing (kamida 3 ta belgi)");
    setSaving(true);
    setErr(null);
    try {
      await api.post("/bonus/teacher", {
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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="rounded-md border border-amber-300 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 hover:bg-amber-50"
        title="Darsda faol bo'lgani uchun bonus berish"
      >
        + Bonus
      </button>
      {open && (
        // Jadval ichida qirqilmasligi uchun ekran o'rtasida alohida oyna
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xs rounded-xl border border-gray-200 bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-semibold text-gray-800">
              {studentName}ga bonus
            </p>
            <div className="mt-2 flex gap-1.5">
              {QUICK.filter((q) => q <= max).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAmount(q)}
                  className={`flex-1 rounded-lg border px-2 py-1 text-xs font-semibold ${
                    amount === q
                      ? "border-amber-500 bg-amber-500 text-white"
                      : "border-gray-200 text-gray-600 hover:bg-amber-50"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
            <input
              type="text"
              maxLength={150}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Nima uchun? Masalan: darsda faol"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && !saving && save()}
              className="mt-3 w-full rounded-lg border border-gray-200 px-2.5 py-2 text-sm"
            />
            {err && <p className="mt-1 text-[11px] text-red-500">{err}</p>}
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={save}
                className="flex-1 rounded-lg bg-amber-500 px-2 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
              >
                {saving ? "..." : `${amount} bonus berish`}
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
              Kuniga 1 marta, ko'pi bilan {max}.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
