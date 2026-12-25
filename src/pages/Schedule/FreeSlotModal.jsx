// "Bo'sh vaqt topish": tanlangan kun/vaqtda qaysi ustozlar bo'sh
import { useMemo, useState } from "react";
import api from "../../services/axios";
import CloseIcon from "@mui/icons-material/Close";
import { DAYS, errText } from "./scheduleUtils";

const DURATIONS = [30, 45, 60, 90, 120];

export default function FreeSlotModal({ teachers, onClose, onPick }) {
  const courses = useMemo(() => {
    const m = new Map();
    teachers.forEach((t) => (t.course_items || []).forEach((c) => m.set(c.id, c.name)));
    return [...m.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [teachers]);

  const [form, setForm] = useState({ day: "MONDAY", start: "17:00", duration: 60, course_id: "" });
  const [res, setRes] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const search = () => {
    setLoading(true);
    setError("");
    const q = new URLSearchParams({ day: form.day, start: form.start, duration: String(form.duration) });
    if (form.course_id) q.set("course_id", form.course_id);
    api.get(`/schedule/free?${q}`)
      .then((r) => setRes(r.data.data))
      .catch((e) => setError(errText(e)))
      .finally(() => setLoading(false));
  };

  const dayLabel = DAYS.find((d) => d.id === res?.day)?.label;
  const input = "w-full border border-gray-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 dark:text-slate-100";

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-2xl max-h-[90vh] overflow-auto rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-slate-100">Bo'sh vaqt topish</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><CloseIcon /></button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
          <div>
            <label className="block text-xs text-gray-600 dark:text-slate-300 mb-1">Kun</label>
            <select value={form.day} onChange={(e) => set("day", e.target.value)} className={input}>
              {DAYS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-600 dark:text-slate-300 mb-1">Vaqt</label>
            <input type="time" value={form.start} onChange={(e) => set("start", e.target.value)} className={input} />
          </div>
          <div>
            <label className="block text-xs text-gray-600 dark:text-slate-300 mb-1">Davomiyligi</label>
            <select value={form.duration} onChange={(e) => set("duration", Number(e.target.value))} className={input}>
              {DURATIONS.map((d) => <option key={d} value={d}>{d} daqiqa</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-600 dark:text-slate-300 mb-1">Kurs</label>
            <select value={form.course_id} onChange={(e) => set("course_id", e.target.value)} className={input}>
              <option value="">Hammasi</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <button
          onClick={search}
          disabled={loading}
          className="w-full sm:w-auto px-5 py-2 rounded-lg bg-[#1f39a1] text-white font-medium disabled:opacity-60 mb-4"
        >
          {loading ? "Qidirilmoqda..." : "Qidirish"}
        </button>
        {error && <div className="text-sm text-red-600 mb-3">{error}</div>}

        {res && (
          <div className="space-y-4">
            <div className="text-sm text-gray-600 dark:text-slate-300">
              {dayLabel}, <b>{res.start}–{res.end}</b>
            </div>
            <div>
              <div className="text-sm font-semibold text-green-700 mb-2">Bo'sh ({res.free.length})</div>
              {res.free.length === 0 && <div className="text-sm text-gray-500">Bu vaqtda bo'sh ustoz yo'q</div>}
              <div className="space-y-2">
                {res.free.map((t) => (
                  <button key={t.id} type="button" onClick={() => onPick(t.id)}
                    className="w-full text-left rounded-xl border border-green-200 bg-green-50 dark:bg-slate-800 dark:border-slate-700 px-3 py-2 hover:shadow">
                    <div className="font-medium text-gray-800 dark:text-slate-100">{t.full_name}</div>
                    <div className="text-xs text-gray-500">
                      {t.courses.map((c) => c.name).join(", ") || "guruhi yo'q"} · shu kuni {t.lessons_that_day} ta dars
                    </div>
                  </button>
                ))}
              </div>
            </div>
            {res.busy.length > 0 && (
              <div>
                <div className="text-sm font-semibold text-red-600 mb-2">Band ({res.busy.length})</div>
                <div className="space-y-2">
                  {res.busy.map((t) => (
                    <button key={t.id} type="button" onClick={() => onPick(t.id)}
                      className="w-full text-left rounded-xl border border-gray-200 dark:border-slate-700 px-3 py-2 hover:shadow">
                      <div className="font-medium text-gray-800 dark:text-slate-100">{t.full_name}</div>
                      <div className="text-xs text-red-600">
                        {t.conflicts.map((c) => `${c.start}–${c.end} ${c.title}`).join(" · ")}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
