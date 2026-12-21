// Do'kon: umumiy yordamchilar
export const shopPhotoUrl = (photo) => {
  if (!photo) return null;
  if (photo.startsWith("http")) return photo;
  const base = import.meta.env.VITE_API_URL?.replace("/api/v1", "") || "http://localhost:3000";
  return `${base}/uploads/${photo}`;
};

export const ORDER_STATUS = {
  PENDING: { label: "Kutilmoqda", icon: "⏳", cls: "bg-amber-100 text-amber-700" },
  DELIVERED: { label: "Berildi", icon: "✅", cls: "bg-emerald-100 text-emerald-700" },
  CANCELLED: { label: "Bekor qilindi", icon: "❌", cls: "bg-gray-100 text-gray-500" },
};

export const fmtNum = (n) => Number(n || 0).toLocaleString("ru-RU").replace(/,/g, " ");

export const shopDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const [y, m, day] = d.toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }).split("-");
  const t = d.toLocaleTimeString("ru-RU", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit" });
  return `${day}.${m}.${y} ${t}`;
};

export const errText = (e, fallback = "Xatolik") => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || fallback;
};

/** Mahsulot kimlar uchun */
export const AUDIENCE = {
  STUDENT: { label: "Talabalar", icon: "🎓", cls: "bg-blue-50 text-[#1f39a1]" },
  TEACHER: { label: "Ustozlar", icon: "👩‍🏫", cls: "bg-purple-50 text-purple-700" },
  ALL: { label: "Hamma", icon: "👥", cls: "bg-emerald-50 text-emerald-700" },
};

/** Buyurtma egasi: talaba yoki ustoz */
export const buyerOf = (o) =>
  o.teacher ? { ...o.teacher, isTeacher: true } : { ...(o.student || { full_name: "—" }), isTeacher: false };
