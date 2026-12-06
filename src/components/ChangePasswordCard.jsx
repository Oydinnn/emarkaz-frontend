import { useState } from "react";
import api from "../services/axios";

export default function ChangePasswordCard() {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null); // { type: "ok" | "err", text }

  const inputCls =
    "w-full border border-gray-300 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-200 p-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1f39a1]";

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage(null);

    if (!oldPassword || !newPassword) {
      setMessage({ type: "err", text: "Barcha maydonlarni to'ldiring" });
      return;
    }
    if (newPassword.length < 6) {
      setMessage({ type: "err", text: "Yangi parol kamida 6 belgidan iborat bo'lishi kerak" });
      return;
    }
    if (newPassword !== confirm) {
      setMessage({ type: "err", text: "Yangi parollar bir xil emas" });
      return;
    }

    setLoading(true);
    try {
      await api.patch("/users/me/password", {
        old_password: oldPassword,
        new_password: newPassword,
      });
      setMessage({ type: "ok", text: "Parol muvaffaqiyatli o'zgartirildi" });
      setOldPassword("");
      setNewPassword("");
      setConfirm("");
    } catch (error) {
      const msg = error.response?.data?.message;
      setMessage({
        type: "err",
        text: Array.isArray(msg) ? msg.join(", ") : msg || "Xatolik yuz berdi",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm p-6 max-w-md"
    >
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
        Parolni o'zgartirish
      </h3>

      {message && (
        <div
          className={`mb-4 rounded-lg px-3 py-2 text-sm border ${
            message.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-red-50 border-red-200 text-red-600"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
            Eski parol
          </label>
          <input
            type="password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            autoComplete="current-password"
            className={inputCls}
          />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
            Yangi parol
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="Kamida 6 belgi"
            className={inputCls}
          />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
            Yangi parolni takrorlang
          </label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            className={inputCls}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-5 px-4 py-2 bg-[#1f39a1] text-white rounded-lg text-sm hover:bg-[#162870] disabled:opacity-50 transition"
      >
        {loading ? "Saqlanmoqda..." : "Parolni o'zgartirish"}
      </button>
    </form>
  );
}