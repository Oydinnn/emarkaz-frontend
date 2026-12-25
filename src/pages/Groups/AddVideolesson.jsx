// Video dars qo'shish: faqat YouTube havolasi (server diski to'lmasligi uchun fayl yuklanmaydi)
import { useEffect, useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import YouTubeIcon from "@mui/icons-material/YouTube";
import api from "../../services/axios";
import { youtubeId, youtubeThumb } from "../../utils/homeworkDeadline";

const errText = (e) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || "Xatolik yuz berdi";
};

export default function AddVideolesson({ open, guruh, onClose, onUploaded }) {
  const [lessons, setLessons] = useState([]);
  const [lessonId, setLessonId] = useState("");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    if (!open || !guruh?.id) return;
    let alive = true;
    api
      .get(`/lessons/my/group/${guruh.id}`)
      .then((res) => {
        if (!alive) return;
        const data = res.data?.data ?? res.data ?? [];
        const list = Array.isArray(data) ? data : [];
        setLessons(list);
        setLessonId(list[0]?.id ? String(list[0].id) : "");
      })
      .catch(() => alive && setLessons([]));
    return () => { alive = false; };
  }, [open, guruh?.id]);

  if (!open) return null;

  const id = youtubeId(url);
  const close = () => {
    if (saving) return;
    setUrl("");
    setTitle("");
    setError("");
    onClose();
  };

  const save = async () => {
    setError("");
    if (!lessonId) return setError("Darsni tanlang");
    if (!id) return setError("YouTube havolasi noto'g'ri. Masalan: https://youtu.be/abc123XYZ_0");
    if (title.trim().length < 2) return setError("Video nomini yozing");
    setSaving(true);
    try {
      await api.post("/files/youtube", { group_id: guruh.id, lesson_id: Number(lessonId), url: url.trim(), title: title.trim() });
      onUploaded?.();
      setSaving(false);
      close();
    } catch (e) {
      setError(errText(e));
      setSaving(false);
    }
  };

  const input =
    "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-[#1f39a1] focus:ring-2 focus:ring-[#f0f4ff]";

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/45 px-4 py-6" onClick={close}>
      <div className="w-full max-w-xl rounded-xl border border-gray-100 bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-800">
            <YouTubeIcon sx={{ color: "#ff0000" }} /> Video qo'shish
          </h3>
          <button type="button" onClick={close} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100" aria-label="Yopish">
            <CloseIcon sx={{ fontSize: 20 }} />
          </button>
        </div>

        <div className="space-y-4 px-6 pb-2">
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700"><span className="text-red-500">*</span> Dars</label>
            <select value={lessonId} onChange={(e) => setLessonId(e.target.value)} className={input}>
              <option value="">Darsni tanlang</option>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>{l.topic || `Dars #${l.id}`}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700"><span className="text-red-500">*</span> YouTube havolasi</label>
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://youtu.be/..." className={input} />
            {url && !id && <p className="mt-1 text-xs text-red-500">Bu YouTube havolasiga o'xshamaydi</p>}
          </div>
          {id && (
            <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-2">
              <img src={youtubeThumb(id)} alt="" className="h-16 w-28 rounded object-cover" />
              <span className="text-xs text-green-700">✓ Havola to'g'ri. Video platformaning ichida ochiladi.</span>
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700"><span className="text-red-500">*</span> Video nomi</label>
            <input value={title} maxLength={150} onChange={(e) => setTitle(e.target.value)} placeholder="Masalan: 5-dars. Meroslik" className={input} />
          </div>

          <div className="rounded-lg border border-blue-100 bg-[#f0f4ff]/60 px-4 py-3 text-xs text-gray-700">
            <button type="button" onClick={() => setShowHelp((v) => !v)} className="font-semibold text-[#1f39a1]">
              {showHelp ? "▾" : "▸"} Videoni YouTube'ga qanday yuklash kerak?
            </button>
            {showHelp && (
              <ol className="mt-2 list-decimal space-y-1 pl-4">
                <li>Telefonda <b>YouTube</b> ilovasini oching, pastdagi <b>"+"</b> → <b>"Video yuklash"</b>.</li>
                <li>Videoni tanlang, nom yozing.</li>
                <li>Ko'rinish: <b>"Ro'yxatda yo'q" (Unlisted)</b> ni tanlang — qidiruvda chiqmaydi.</li>
                <li>"Bolalar uchun emas" ni belgilang va yuklang.</li>
                <li>Video ostidagi <b>"Ulashish" → "Nusxalash"</b> — havolani shu yerga qo'ying.</li>
              </ol>
            )}
          </div>
        </div>

        {error && <div className="px-6 pt-2 text-sm font-semibold text-red-500">{error}</div>}

        <div className="mt-2 flex items-center justify-end gap-3 border-t border-gray-50 px-6 py-4">
          <button type="button" onClick={close} disabled={saving} className="h-10 rounded-lg border border-gray-100 bg-white px-5 text-sm font-semibold text-[#4a5568] hover:bg-gray-50 disabled:opacity-50">
            Bekor qilish
          </button>
          <button type="button" onClick={save} disabled={saving} className="h-10 rounded-lg bg-[#1f39a1] px-5 text-sm font-semibold text-white hover:bg-[#162870] disabled:opacity-60">
            {saving ? "Saqlanmoqda..." : "Qo'shish"}
          </button>
        </div>
      </div>
    </div>
  );
}
