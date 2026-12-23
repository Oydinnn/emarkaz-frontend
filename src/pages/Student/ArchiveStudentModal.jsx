// Talabani arxivga o'tkazish: sabab majburiy
import { useState } from "react";

const ARCHIVE_REASONS = [
  "💸 To'lov qilmadi",
  "🏠 Ko'chib ketdi",
  "🎓 Kursni tugatdi",
  "😐 Qiziqishi qolmadi",
  "⏰ Vaqti to'g'ri kelmadi",
  "✍️ Boshqa",
];

export default function ArchiveStudentModal({ student, onClose, onConfirm }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const other = reason === "✍️ Boshqa";
  const text = other ? note.trim() : [reason, note.trim()].filter(Boolean).join(": ");
  const ok = !!reason && (!other || note.trim().length >= 3);

  const save = async () => {
    if (!ok) return setErr(other ? "Sababini yozing (kamida 3 ta belgi)" : "Sababni tanlang");
    setBusy(true);
    setErr(null);
    try {
      await onConfirm(text);
    } catch (e) {
      const m = e?.response?.data?.message;
      setErr((Array.isArray(m) ? m.join(", ") : m) || "Arxivga o'tkazib bo'lmadi");
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => !busy && onClose()}>
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-base font-semibold text-gray-800 dark:text-white">
          {student.status === "active" ? "Arxivga o'tkazish" : "Arxivga tushish sababi"}
        </h3>
        <p className="text-sm text-gray-500 mt-0.5">{student.full_name}</p>

        <p className="text-xs text-gray-500 mt-4 mb-1.5">Sababi *</p>
        <div className="grid grid-cols-2 gap-2">
          {ARCHIVE_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              className={`text-left text-sm rounded-lg border px-3 py-2 transition ${
                reason === r
                  ? "border-[#1f39a1] bg-blue-50 text-[#1f39a1] font-medium"
                  : "border-gray-200 text-gray-700 hover:border-[#1f39a1]"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 200))}
          placeholder={other ? "Sababini yozing (majburiy)" : "Qo'shimcha izoh (ixtiyoriy)"}
          className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#1f39a1]"
        />
        {err && <p className="text-sm text-red-600 mt-2">{err}</p>}
        <div className="flex justify-end gap-2 mt-4">
          <button type="button" disabled={busy} onClick={onClose} className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100">
            Bekor
          </button>
          <button
            type="button"
            disabled={busy || !ok}
            onClick={save}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-red-500 text-white hover:bg-red-600 disabled:opacity-50"
          >
            {busy ? "..." : student.status === "active" ? "Arxivga o'tkazish" : "Saqlash"}
          </button>
        </div>
      </div>
    </div>
  );
}
