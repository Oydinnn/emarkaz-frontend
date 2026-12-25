// "Ustozlar grafigi": haftalik jadval — guruh darslari (avtomatik) + ustozning band vaqtlari
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../../services/axios";
import { useAuth } from "../../contexts/AuthContext";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import TravelExploreIcon from "@mui/icons-material/TravelExplore";
import FreeSlotModal from "./FreeSlotModal";
import {
  BUSY_COLOR, BUSY_PRESETS, DAYS, ROW_H, SLOT, courseColor, errText, gridRange, layoutDay, shortPhone, toMin, toTime,
} from "./scheduleUtils";

const isAdminRole = (r) => r === "ADMIN" || r === "SUPERADMIN";

function TeacherPicker({ teachers, value, onChange }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const current = teachers.find((t) => t.id === value);

  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const s = q.trim().toLowerCase();
  const list = teachers.filter(
    (t) => !s || t.full_name.toLowerCase().includes(s) || t.courses.some((c) => c.toLowerCase().includes(s)),
  );

  return (
    <div ref={box} className="relative w-full sm:w-80">
      <div className="flex items-center gap-2 border border-gray-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900">
        <SearchIcon className="text-gray-400" fontSize="small" />
        <input
          value={open ? q : current?.full_name ?? q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => { setQ(""); setOpen(true); }}
          placeholder="Ustoz yoki kurs bo'yicha qidiring"
          className="w-full bg-transparent outline-none text-sm text-gray-800 dark:text-slate-100"
        />
      </div>
      {open && (
        <div className="absolute z-30 mt-1 w-full max-h-72 overflow-auto rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg">
          {list.length === 0 && <div className="px-3 py-2 text-sm text-gray-500">Topilmadi</div>}
          {list.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { onChange(t.id); setOpen(false); setQ(""); }}
              className={`w-full text-left px-3 py-2 hover:bg-[#f0f4ff] dark:hover:bg-slate-800 ${t.id === value ? "bg-[#f0f4ff] dark:bg-slate-800" : ""}`}
            >
              <div className="text-sm font-medium text-gray-800 dark:text-slate-100">{t.full_name}</div>
              <div className="text-xs text-gray-500">{t.courses.length ? t.courses.join(", ") : "guruhi yo'q"}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AddBusyModal({ onClose, onSave, saving, error }) {
  const [form, setForm] = useState({ week_day: "MONDAY", start_time: "09:00", end_time: "13:00", title: "" });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-slate-100">Band vaqt qo'shish</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><CloseIcon /></button>
        </div>
        <label className="block text-sm text-gray-600 dark:text-slate-300 mb-1">Kun</label>
        <select
          value={form.week_day}
          onChange={(e) => set("week_day", e.target.value)}
          className="w-full mb-3 border border-gray-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 dark:text-slate-100"
        >
          {DAYS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
        </select>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="block text-sm text-gray-600 dark:text-slate-300 mb-1">Boshlanishi</label>
            <input type="time" value={form.start_time} onChange={(e) => set("start_time", e.target.value)}
              className="w-full border border-gray-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 dark:text-slate-100" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 dark:text-slate-300 mb-1">Tugashi</label>
            <input type="time" value={form.end_time} onChange={(e) => set("end_time", e.target.value)}
              className="w-full border border-gray-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 dark:text-slate-100" />
          </div>
        </div>
        <label className="block text-sm text-gray-600 dark:text-slate-300 mb-1">Izoh</label>
        <input
          value={form.title}
          maxLength={40}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Masalan: Boshqa ish"
          className="w-full mb-2 border border-gray-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 dark:text-slate-100"
        />
        <div className="flex flex-wrap gap-2 mb-4">
          {BUSY_PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => set("title", p)}
              className="text-xs px-2.5 py-1 rounded-full border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100">
              {p}
            </button>
          ))}
        </div>
        {error && <div className="text-sm text-red-600 mb-3">{error}</div>}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-slate-200">Bekor</button>
          <button
            disabled={saving}
            onClick={() => onSave(form)}
            className="px-4 py-2 rounded-lg bg-[#1f39a1] text-white disabled:opacity-60"
          >
            Saqlash
          </button>
        </div>
      </div>
    </div>
  );
}

function BusyInfoModal({ item, onClose, onDelete, saving, error }) {
  const day = DAYS.find((d) => d.id === item.day)?.label;
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-slate-100">{item.title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><CloseIcon /></button>
        </div>
        <p className="text-sm text-gray-600 dark:text-slate-300 mb-4">
          {day}, {item.start}–{item.end} · band vaqt
        </p>
        {error && <div className="text-sm text-red-600 mb-3">{error}</div>}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-slate-200">Yopish</button>
          <button disabled={saving} onClick={onDelete} className="px-4 py-2 rounded-lg bg-red-600 text-white disabled:opacity-60">O'chirish</button>
        </div>
      </div>
    </div>
  );
}

function StudentLine({ s, color }) {
  return (
    <div className="leading-tight truncate">
      <span className="font-medium">{s.full_name}</span>
      {s.age != null && <span className="opacity-70"> · {s.age}y</span>}
      {s.status === "trial" && <span className="ml-1 px-1 rounded bg-purple-600 text-white text-[10px]">P</span>}
      {s.status === "new" && <span className="ml-1 px-1 rounded bg-gray-500 text-white text-[10px]">yangi</span>}
      {s.phone && <span className="block text-[11px]" style={{ color }}>{shortPhone(s.phone)}</span>}
    </div>
  );
}

function LessonBlock({ item, top, height, color, onOpen }) {
  const many = item.students.length > 3;
  const title = [
    `${item.start}–${item.end} · ${item.group} (${item.course})`,
    item.room ? `Xona: ${item.room}` : null,
    ...item.students.map((s) => `${s.full_name}${s.phone ? ` · ${s.phone}` : ""}${s.status === "trial" ? " · probniy" : ""}`),
  ].filter(Boolean).join("\n");
  return (
    <button
      type="button"
      onClick={onOpen}
      title={title}
      className={`absolute rounded-lg border-l-4 px-1.5 py-1 text-left text-xs overflow-hidden shadow-sm hover:shadow-md hover:z-10 transition ${item.clash ? "ring-2 ring-red-500" : ""}`}
      style={{
        top, height,
        left: `calc(${(item.col / item.cols) * 100}% + 2px)`,
        width: `calc(${100 / item.cols}% - 4px)`,
        background: color.bg, borderColor: color.border, color: color.text,
      }}
    >
      <div className="font-semibold">{item.start}–{item.end}</div>
      <div className="truncate opacity-80">{item.group} · {item.course}</div>
      {many ? (
        <div className="truncate">{item.students.length} ta o'quvchi</div>
      ) : (
        item.students.map((s) => <StudentLine key={s.id} s={s} color={color.border} />)
      )}
      {item.students.length === 0 && <div className="italic opacity-70">o'quvchi yo'q</div>}
    </button>
  );
}

function BusyBlock({ item, top, height, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      title={`${item.start}–${item.end} · ${item.title}`}
      className={`absolute rounded-lg border-l-4 px-1.5 py-1 text-left text-xs overflow-hidden hover:z-10 ${item.clash ? "ring-2 ring-red-500" : ""}`}
      style={{
        top, height,
        left: `calc(${(item.col / item.cols) * 100}% + 2px)`,
        width: `calc(${100 / item.cols}% - 4px)`,
        background: `repeating-linear-gradient(45deg, ${BUSY_COLOR.bg}, ${BUSY_COLOR.bg} 8px, #fff1f2 8px, #fff1f2 16px)`,
        borderColor: BUSY_COLOR.border, color: BUSY_COLOR.text,
      }}
    >
      <div className="font-semibold">{item.title}</div>
      <div className="opacity-80">{item.start}–{item.end}</div>
    </button>
  );
}

export default function SchedulePage() {
  const { role } = useAuth();
  const admin = isAdminRole(role);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const teacherId = admin ? Number(params.get("teacher")) || null : null;

  const [teachers, setTeachers] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [finding, setFinding] = useState(false);
  const [busyOpen, setBusyOpen] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!admin) return;
    api.get("/schedule/teachers").then((r) => setTeachers(r.data.data || [])).catch(() => {});
  }, [admin]);

  useEffect(() => {
    if (admin && !teacherId) return;
    let alive = true;
    const q = admin ? `?teacher_id=${teacherId}` : "";
    api.get(`/schedule${q}`)
      .then((r) => { if (alive) { setData(r.data.data); setError(""); } })
      .catch((e) => { if (alive) setError(errText(e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [admin, teacherId, reload]);

  const pickTeacher = (id) => {
    setLoading(true);
    setParams({ teacher: String(id) });
  };

  const view = useMemo(() => {
    if (!data) return null;
    const courseIds = [...new Set(data.lessons.map((l) => l.course_id))].sort((a, b) => a - b);
    const range = gridRange(data.lessons, data.busy);
    const days = DAYS.map((d) => ({
      ...d,
      items: layoutDay([
        ...data.lessons.filter((l) => l.day === d.id).map((l) => ({ ...l, kind: "lesson" })),
        ...data.busy.filter((b) => b.day === d.id).map((b) => ({ ...b, kind: "busy" })),
      ]),
    }));
    const courses = courseIds.map((id) => ({ id, name: data.lessons.find((l) => l.course_id === id).course }));
    const clashes = days.reduce((n, d) => n + d.items.filter((i) => i.clash).length, 0);
    const lessonCount = data.lessons.length;
    const studentCount = new Set(data.lessons.flatMap((l) => l.students.map((s) => s.id))).size;
    return { courseIds, range, days, courses, clashes, lessonCount, studentCount };
  }, [data]);

  const saveBusy = (form) => {
    setSaving(true);
    setModalError("");
    api.post("/schedule/busy", { ...form, ...(admin ? { teacher_id: teacherId } : {}) })
      .then(() => { setAdding(false); setReload((x) => x + 1); })
      .catch((e) => setModalError(errText(e)))
      .finally(() => setSaving(false));
  };
  const deleteBusy = () => {
    setSaving(true);
    setModalError("");
    api.delete(`/schedule/busy/${busyOpen.id}`)
      .then(() => { setBusyOpen(null); setReload((x) => x + 1); })
      .catch((e) => setModalError(errText(e)))
      .finally(() => setSaving(false));
  };
  const openGroup = (id) => navigate(admin ? `/groups/${id}` : `/teacher/groups/${id}`);

  const pxPerMin = ROW_H / SLOT;
  const rows = view ? Array.from({ length: (view.range.to - view.range.from) / SLOT }, (_, i) => view.range.from + i * SLOT) : [];
  const gridH = rows.length * ROW_H;

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100">{admin ? "Ustozlar grafigi" : "Mening grafigim"}</h1>
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Darslar guruh jadvalidan avtomatik olinadi. Bo'sh joy — ustoz bo'sh vaqti.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          {admin && <TeacherPicker teachers={teachers} value={teacherId} onChange={pickTeacher} />}
          {admin && (
            <button
              onClick={() => setFinding(true)}
              className="flex items-center justify-center gap-1 px-4 py-2 rounded-xl border border-[#1f39a1] text-[#1f39a1] dark:text-blue-300 dark:border-blue-400 text-sm font-medium whitespace-nowrap"
            >
              <TravelExploreIcon fontSize="small" /> Bo'sh vaqt topish
            </button>
          )}
          {(!admin || teacherId) && (
            <button
              onClick={() => { setModalError(""); setAdding(true); }}
              className="flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-[#1f39a1] text-white text-sm font-medium whitespace-nowrap"
            >
              <AddIcon fontSize="small" /> Band vaqt
            </button>
          )}
        </div>
      </div>

      {admin && !teacherId && (
        <div className="rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 p-10 text-center text-gray-500">
          Grafikni ko'rish uchun ustozni tanlang
        </div>
      )}
      {error && <div className="rounded-xl bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}
      {loading && <div className="text-sm text-gray-500">Yuklanmoqda...</div>}

      {view && (!admin || teacherId) && (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-600 dark:text-slate-300">
            <span className="font-semibold text-gray-800 dark:text-slate-100">{data.teacher.full_name}</span>
            <span>{view.lessonCount} ta dars / hafta · {view.studentCount} ta o'quvchi</span>
            {view.courses.map((c) => {
              const col = courseColor(view.courseIds, c.id);
              return (
                <span key={c.id} className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded" style={{ background: col.bg, border: `2px solid ${col.border}` }} /> {c.name}
                </span>
              );
            })}
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded" style={{ background: BUSY_COLOR.bg, border: `2px solid ${BUSY_COLOR.border}` }} /> Band
            </span>
            <span className="flex items-center gap-1"><span className="px-1 rounded bg-purple-600 text-white text-[10px]">P</span> probniy</span>
            {view.clashes > 0 && (
              <span className="flex items-center gap-1 text-red-600 font-medium">
                <span className="w-3 h-3 rounded ring-2 ring-red-500" /> vaqt to'qnashuvi
              </span>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <div className="min-w-[980px]">
              <div className="grid sticky top-0 z-20" style={{ gridTemplateColumns: "64px repeat(7, 1fr)" }}>
                <div className="bg-[#1e3a5f] text-white text-xs font-semibold flex items-center justify-center py-3 rounded-tl-2xl">Vaqt</div>
                {DAYS.map((d, i) => (
                  <div key={d.id} className={`bg-[#1e3a5f] text-white text-sm font-semibold text-center py-3 border-l border-white/10 ${i === 6 ? "rounded-tr-2xl" : ""}`}>
                    {d.label}
                  </div>
                ))}
              </div>
              <div className="grid" style={{ gridTemplateColumns: "64px repeat(7, 1fr)" }}>
                <div className="relative" style={{ height: gridH }}>
                  {rows.map((m, i) => (
                    <div key={m} className="absolute left-0 right-0 text-[11px] font-semibold text-[#1e3a5f] dark:text-slate-300 text-center bg-gray-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800"
                      style={{ top: i * ROW_H, height: ROW_H, lineHeight: `${ROW_H}px` }}>
                      {m % 60 === 0 ? toTime(m) : <span className="opacity-50">{toTime(m)}</span>}
                    </div>
                  ))}
                </div>
                {view.days.map((d) => (
                  <div key={d.id} className="relative border-l border-gray-200 dark:border-slate-800" style={{ height: gridH }}>
                    {rows.map((m, i) => (
                      <div key={m} className={`absolute left-0 right-0 border-b ${m % 60 === 30 ? "border-gray-200 dark:border-slate-800" : "border-dashed border-gray-100 dark:border-slate-800/60"}`}
                        style={{ top: i * ROW_H, height: ROW_H }} />
                    ))}
                    {d.items.map((it, idx) => {
                      const top = (toMin(it.start) - view.range.from) * pxPerMin;
                      const height = Math.max(22, (toMin(it.end) - toMin(it.start)) * pxPerMin - 2);
                      return it.kind === "lesson" ? (
                        <LessonBlock key={`l${it.group_id}-${idx}`} item={it} top={top} height={height}
                          color={courseColor(view.courseIds, it.course_id)} onOpen={() => openGroup(it.group_id)} />
                      ) : (
                        <BusyBlock key={`b${it.id}`} item={it} top={top} height={height}
                          onOpen={() => { setModalError(""); setBusyOpen(it); }} />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {finding && (
        <FreeSlotModal teachers={teachers} onClose={() => setFinding(false)}
          onPick={(id) => { setFinding(false); pickTeacher(id); }} />
      )}
      {adding && <AddBusyModal onClose={() => setAdding(false)} onSave={saveBusy} saving={saving} error={modalError} />}
      {busyOpen && (
        <BusyInfoModal item={busyOpen} onClose={() => setBusyOpen(null)} onDelete={deleteBusy} saving={saving} error={modalError} />
      )}
    </div>
  );
}
