import { useRef, useState } from "react";
import api from "../services/axios";
import { useAuth } from "../contexts/AuthContext";

function getPhotoUrl(photo) {
  if (!photo) return null;
  if (photo.startsWith("http")) return photo;
  const base = import.meta.env.VITE_API_URL?.replace("/api/v1", "") || "http://localhost:3000";
  if (photo.startsWith("/")) return `${base}${photo}`;
  return `${base}/uploads/${photo}`;
}

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : name[0].toUpperCase();
}

function compress(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const MAX = 400;
      let w = img.width;
      let h = img.height;
      if (w > h) {
        h = (h / w) * MAX;
        w = MAX;
      } else {
        w = (w / h) * MAX;
        h = MAX;
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(new File([blob], "photo.jpg", { type: "image/jpeg" }))
            : reject(new Error("Rasm o'qib bo'lmadi")),
        "image/jpeg",
        0.85
      );
    };
    img.onerror = () => reject(new Error("Rasm o'qib bo'lmadi"));
    img.src = URL.createObjectURL(file);
  });
}

export default function PhotoCard() {
  const { user, fetchCurrentUser } = useAuth();
  const fileRef = useRef();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  async function handleFile(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage({ type: "err", text: "Faqat rasm fayli tanlang" });
      return;
    }

    setLoading(true);
    setMessage(null);
    try {
      const small = await compress(file);
      const fd = new FormData();
      fd.append("photo", small);
      await api.patch("/users/me/photo", fd);
      if (fetchCurrentUser) await fetchCurrentUser();
      setMessage({ type: "ok", text: "Rasm yangilandi" });
    } catch (error) {
      const msg = error.response?.data?.message;
      setMessage({
        type: "err",
        text: Array.isArray(msg) ? msg.join(", ") : msg || error.message || "Xatolik yuz berdi",
      });
    } finally {
      setLoading(false);
    }
  }

  const url = getPhotoUrl(user?.photo);

  return (
    <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm p-6 max-w-md">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Profil rasmi</h3>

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

      <div className="flex items-center gap-4">
        {url ? (
          <img src={url} alt={user?.full_name} className="w-20 h-20 rounded-2xl object-cover border border-gray-200" />
        ) : (
          <div className="w-20 h-20 rounded-2xl bg-[#1f39a1] text-white flex items-center justify-center text-2xl font-bold">
            {getInitials(user?.full_name)}
          </div>
        )}
        <div>
          <button
            type="button"
            onClick={() => fileRef.current.click()}
            disabled={loading}
            className="px-4 py-2 bg-[#1f39a1] text-white rounded-lg text-sm hover:bg-[#162870] disabled:opacity-50 transition"
          >
            {loading ? "Yuklanmoqda..." : user?.photo ? "Rasmni almashtirish" : "Rasm yuklash"}
          </button>
          <p className="text-xs text-gray-400 mt-2">JPG, PNG yoki WEBP, 2 MB gacha</p>
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFile} />
      </div>
    </div>
  );
}