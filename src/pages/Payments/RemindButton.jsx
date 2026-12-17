// "📩 Eslatma": talaba va ota-onasiga (Telegram botga ulanganlarga) joriy qarz haqida xabar
import { useState } from "react";
import api from "../../services/axios";

const errText = (e, fallback) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || fallback;
};

export default function RemindButton({ student, showToast, label = "📩 Eslatma", className = "" }) {
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!window.confirm(`${student.full_name}: ota-onasiga to'lov eslatmasi yuborilsinmi?`)) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/finance/students/${student.id}/remind`);
      showToast(data.message || "Eslatma yuborildi");
    } catch (e) {
      showToast(errText(e, "Eslatma yuborilmadi"), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={send}
      disabled={busy}
      title="Ota-onaga Telegram orqali to'lov eslatmasi"
      className={`text-xs font-medium px-3 py-1.5 rounded-lg border border-[#1f39a1]/30 text-[#1f39a1] hover:bg-[#f0f4ff] dark:text-blue-400 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap ${className}`}
    >
      {busy ? "Yuborilmoqda..." : label}
    </button>
  );
}
