// Talaba va ota-onaning Telegram botga ulanishi (faqat admin)
import { useEffect, useState } from "react";
import api from "../../services/axios";
import RemindButton from "../Payments/RemindButton";

const ROLE_TITLE = { STUDENT: "O'quvchi", PARENT: "Ota-ona", PARENT2: "Ikkinchi ota-ona" };

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
}

export default function StudentTelegram({ studentId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(null);
  const [busy, setBusy] = useState(null);
  const [note, setNote] = useState(null);

  const load = () =>
    api
      .get(`/students/${studentId}/telegram`)
      .then((r) => setData(r.data.data))
      .catch((e) => setError(e.response?.data?.message || "Yuklab bo'lmadi"));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const copy = async (c) => {
    try {
      await navigator.clipboard.writeText(c.link);
      setCopied(c.role);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      window.prompt("Havolani nusxalang:", c.link);
    }
  };

  const unlink = async (c) => {
    if (!window.confirm(`${c.name || ROLE_TITLE[c.role]}: Telegram ulanishini uzasizmi?`)) return;
    setBusy(c.role);
    try {
      await api.delete(`/students/${studentId}/telegram/${c.role}`);
      await load();
    } finally {
      setBusy(null);
    }
  };

  if (error) return <p className="text-sm text-red-500">{error}</p>;
  if (!data) return <p className="text-sm text-gray-400">Yuklanmoqda...</p>;
  if (!data.enabled) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 dark:border-slate-700 p-4 text-sm text-gray-400">
        Telegram bot sozlanmagan
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {data.contacts.map((c) => (
        <div
          key={c.role}
          className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 dark:bg-slate-800 rounded-xl px-4 py-3"
        >
          <div className="min-w-0">
            <p className="text-xs text-gray-400">{ROLE_TITLE[c.role]}</p>
            <p className="font-semibold text-[#4a5568] dark:text-gray-200 truncate">{c.name || "—"}</p>
            {c.linked ? (
              <p className="text-xs text-green-600 mt-0.5">
                ✅ Ulangan{c.tg_username ? ` · @${c.tg_username}` : ""} · {formatDate(c.linked_at)}
              </p>
            ) : (
              <p className="text-xs text-gray-400 mt-0.5">Ulanmagan</p>
            )}
          </div>
          <div className="flex gap-2 shrink-0">
            {c.link && (
              <button
                type="button"
                onClick={() => copy(c)}
                className="px-3 py-1.5 rounded-lg border border-[#1f39a1]/30 text-[#1f39a1] text-xs font-medium hover:bg-[#f0f4ff]"
              >
                {copied === c.role ? "Nusxalandi ✓" : "Havolani nusxalash"}
              </button>
            )}
            {c.linked && (
              <button
                type="button"
                disabled={busy === c.role}
                onClick={() => unlink(c)}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 text-xs font-medium hover:bg-gray-100 disabled:opacity-50"
              >
                Uzish
              </button>
            )}
          </div>
        </div>
      ))}
      {data.contacts.some((c) => c.linked) && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <RemindButton
            student={{ id: studentId, full_name: data.contacts.find((c) => c.role === "STUDENT")?.name || "" }}
            label="📩 To'lov eslatmasini yuborish"
            showToast={(text, type = "success") => setNote({ text, type })}
          />
          {note && (
            <span className={`text-xs ${note.type === "error" ? "text-red-500" : "text-green-600"}`}>{note.text}</span>
          )}
        </div>
      )}
      <p className="text-xs text-gray-400">
        Havolani ota-onaga yuboring: bosishi bilan ulanadi. Yoki ular @{data.bot_username} botiga{" "}
        <b>/start</b> yozib, telefon raqamini yuborsa ham ulanadi (raqam formadagi bilan bir xil bo'lishi kerak).
      </p>
    </div>
  );
}
