// Arizalar: qo'shish/tahrirlash, probniyga yozish va "Qolmadi" oynalari
import { useEffect, useMemo, useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import api from "../../services/axios";
import { LEAD_SOURCES, LOST_REASONS, errText, prettyPhone, statusOf, todayIso } from "./leadUtils";

const input =
  "w-full border border-gray-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 dark:text-slate-100 outline-none focus:ring-1 focus:ring-[#1f39a1]";
const label = "block text-xs font-medium text-gray-600 dark:text-slate-300 mb-1";

function Shell({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className={`w-full ${wide ? "max-w-xl" : "max-w-md"} max-h-[92vh] overflow-auto rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-slate-100">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><CloseIcon /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Footer({ onClose, onSave, saving, saveText = "Saqlash", danger }) {
  return (
    <div className="flex justify-end gap-2 mt-4">
      <button onClick={onClose} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-slate-200 text-sm">
        Bekor
      </button>
      <button
        disabled={saving}
        onClick={onSave}
        className={`px-4 py-2 rounded-lg text-white text-sm font-medium disabled:opacity-60 ${danger ? "bg-red-600" : "bg-[#1f39a1]"}`}
      >
        {saving ? "Saqlanmoqda..." : saveText}
      </button>
    </div>
  );
}

/** Ariza qo'shish / tahrirlash */
export function LeadFormModal({ lead, courses, onClose, onSaved }) {
  const [form, setForm] = useState({
    full_name: lead?.full_name ?? "",
    phone: lead?.phone ?? "+998",
    age: lead?.age ?? "",
    course_id: lead?.course_id ?? "",
    wish: lead?.wish ?? "",
    source: lead?.source ?? "INSTAGRAM",
    note: lead?.note ?? "",
  });
  const [dup, setDup] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const checkPhone = () => {
    const q = new URLSearchParams({ phone: form.phone });
    if (lead?.id) q.set("except", String(lead.id));
    api.get(`/leads/check-phone?${q}`).then((r) => setDup(r.data.data)).catch(() => setDup(null));
  };

  const save = () => {
    setSaving(true);
    setError("");
    const body = {
      full_name: form.full_name,
      phone: form.phone,
      age: form.age === "" ? null : Number(form.age),
      course_id: form.course_id === "" ? null : Number(form.course_id),
      wish: form.wish || null,
      source: form.source,
      note: form.note || null,
    };
    const req = lead ? api.patch(`/leads/${lead.id}`, body) : api.post("/leads", body);
    req.then((r) => onSaved(r.data.data))
      .catch((e) => setError(errText(e)))
      .finally(() => setSaving(false));
  };

  const hasDup = dup && (dup.leads.length > 0 || dup.student);

  return (
    <Shell title={lead ? "Arizani tahrirlash" : "Yangi ariza"} onClose={onClose} wide>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className={label}>Ism familiya *</label>
          <input className={input} value={form.full_name} onChange={(e) => set("full_name", e.target.value)} placeholder="Karimova Yulduzxon" />
        </div>
        <div>
          <label className={label}>Telefon *</label>
          <input className={input} type="tel" value={form.phone} onChange={(e) => { set("phone", e.target.value); setDup(null); }}
            onBlur={checkPhone} placeholder="+998901234567" />
        </div>
        <div>
          <label className={label}>Yoshi</label>
          <input className={input} type="number" min={3} max={99} value={form.age} onChange={(e) => set("age", e.target.value)} />
        </div>
        <div>
          <label className={label}>Kurs</label>
          <select className={input} value={form.course_id} onChange={(e) => set("course_id", e.target.value)}>
            <option value="">Tanlanmagan</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className={label}>Qayerdan keldi</label>
          <select className={input} value={form.source} onChange={(e) => set("source", e.target.value)}>
            {LEAD_SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Vaqt yoki ustoz istagi</label>
          <input className={input} value={form.wish} maxLength={120} onChange={(e) => set("wish", e.target.value)} placeholder="Masalan: Chorshanba 11:00, ayol ustoz" />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Izoh</label>
          <textarea className={input} rows={2} maxLength={300} value={form.note} onChange={(e) => set("note", e.target.value)} />
        </div>
      </div>

      {hasDup && (
        <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 space-y-1">
          <div className="font-semibold">Bu raqam tizimda bor:</div>
          {dup.student && (
            <div>
              O'quvchi: <b>{dup.student.full_name}</b>
              {dup.student.status !== "active" && " (arxivda)"}
              {dup.student.groups.length > 0 && ` · ${dup.student.groups.map((g) => g.name).join(", ")}`}
            </div>
          )}
          {dup.leads.map((l) => (
            <div key={l.id}>Ariza: <b>{l.full_name}</b> · {statusOf(l.status).label}{l.course ? ` · ${l.course.name}` : ""}</div>
          ))}
        </div>
      )}
      {error && <div className="mt-3 text-sm text-red-600">{error}</div>}
      <Footer onClose={onClose} onSave={save} saving={saving} />
    </Shell>
  );
}

/** Probniyga yozish: 1) guruh va sana, 2) o'quvchi (bor bo'lsa — o'sha, bo'lmasa yangi yaratiladi) */
export function TrialModal({ lead, groups, onClose, onNeedStudent, onDone }) {
  const [groupId, setGroupId] = useState(lead.trial_group_id ?? "");
  const [date, setDate] = useState(lead.trial_date ?? todayIso());
  const [q, setQ] = useState("");
  const [existing, setExisting] = useState(undefined); // undefined: tekshirilmagan; null: yo'q
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const filtered = groups.filter((g) => g.status === "active" && (!s ||
      g.name.toLowerCase().includes(s) || (g.course || "").toLowerCase().includes(s) ||
      (g.teachers || []).some((t) => t.full_name.toLowerCase().includes(s))));
    // Arizadagi kurs guruhlari tepada
    return filtered.sort((a, b) => (b.course_id === lead.course_id) - (a.course_id === lead.course_id));
  }, [groups, q, lead.course_id]);

  useEffect(() => {
    let alive = true;
    api.get(`/leads/check-phone?${new URLSearchParams({ phone: lead.phone, except: String(lead.id) })}`)
      .then((r) => alive && setExisting(r.data.data.student))
      .catch(() => alive && setExisting(null));
    return () => { alive = false; };
  }, [lead.phone, lead.id]);

  const submit = () => {
    setError("");
    if (!groupId) return setError("Guruhni tanlang");
    if (!date) return setError("Sanani tanlang");
    if (existing === undefined) return;
    if (!existing) return onNeedStudent({ group_id: Number(groupId), trial_date: date });
    if (existing.status !== "active") return setError("Bu raqamdagi o'quvchi arxivda. Avval uni arxivdan qaytaring");
    setSaving(true);
    api.post(`/leads/${lead.id}/trial`, { group_id: Number(groupId), trial_date: date, student_id: existing.id })
      .then((r) => onDone(r.data))
      .catch((e) => setError(errText(e)))
      .finally(() => setSaving(false));
  };

  const timeOf = (g) => {
    const days = (g.weekDay || []).map((d) => ({ MONDAY: "Dush", TUESDAY: "Sesh", WEDNESDAY: "Chor", THURSDAY: "Pay", FRIDAY: "Juma", SATURDAY: "Shan", SUNDAY: "Yak" })[d]).join("/");
    return `${days} ${g.start_time}`;
  };

  return (
    <Shell title={`Probniyga yozish: ${lead.full_name}`} onClose={onClose} wide>
      <label className={label}>Guruh *</label>
      <input className={`${input} mb-2`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Guruh, kurs yoki ustoz bo'yicha qidiring" />
      <div className="max-h-56 overflow-auto rounded-lg border border-gray-200 dark:border-slate-700 mb-3">
        {list.length === 0 && <div className="px-3 py-2 text-sm text-gray-500">Topilmadi</div>}
        {list.map((g) => (
          <label key={g.id} className={`flex items-start gap-2 px-3 py-2 cursor-pointer border-b last:border-b-0 border-gray-100 dark:border-slate-800 ${Number(groupId) === g.id ? "bg-[#f0f4ff] dark:bg-slate-800" : ""}`}>
            <input type="radio" name="grp" checked={Number(groupId) === g.id} onChange={() => setGroupId(g.id)} className="mt-1" />
            <span>
              <span className="block text-sm font-medium text-gray-800 dark:text-slate-100">{g.name} · {g.course}</span>
              <span className="block text-xs text-gray-500">
                {timeOf(g)} · {(g.teachers || []).map((t) => t.full_name).join(", ") || "ustoz yo'q"}
              </span>
            </span>
          </label>
        ))}
      </div>
      <label className={label}>Probniy sanasi *</label>
      <input className={input} type="date" value={date} onChange={(e) => setDate(e.target.value)} />

      <div className="mt-3 rounded-lg bg-gray-50 dark:bg-slate-800 px-3 py-2 text-xs text-gray-600 dark:text-slate-300">
        {existing === undefined && "Tekshirilmoqda..."}
        {existing === null && "Bu raqamda o'quvchi yo'q: keyingi qadamda o'quvchi qo'shish oynasi ism va telefon bilan ochiladi."}
        {existing && (
          <>
            Tizimda bor: <b>{existing.full_name}</b> ({prettyPhone(lead.phone)})
            {existing.groups.length > 0 && ` · ${existing.groups.map((g) => g.name).join(", ")}`}. Shu o'quvchi guruhga qo'shiladi.
          </>
        )}
        <div className="mt-1">Guruhga qo'shilgach ustoz uni jurnalda ko'radi. Haqiqiy darsga kelmaguncha to'lov chiqmaydi.</div>
      </div>
      {error && <div className="mt-3 text-sm text-red-600">{error}</div>}
      <Footer onClose={onClose} onSave={submit} saving={saving} saveText={existing === null ? "Davom etish" : "Probniyga yozish"} />
    </Shell>
  );
}

/** Qolmadi: sababi majburiy, probniy guruhidan arxivlash ixtiyoriy */
export function LostModal({ lead, onClose, onDone }) {
  const [reason, setReason] = useState("");
  const [archive, setArchive] = useState(!!lead.in_group);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const save = () => {
    setSaving(true);
    setError("");
    api.post(`/leads/${lead.id}/lost`, { reason, archive_from_group: archive })
      .then((r) => onDone(r.data))
      .catch((e) => setError(errText(e)))
      .finally(() => setSaving(false));
  };
  return (
    <Shell title={`Qolmadi: ${lead.full_name}`} onClose={onClose}>
      <label className={label}>Sababi *</label>
      <input className={input} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="Masalan: Narxi qimmat" />
      <div className="flex flex-wrap gap-2 mt-2">
        {LOST_REASONS.map((r) => (
          <button key={r} type="button" onClick={() => setReason(r)}
            className="text-xs px-2.5 py-1 rounded-full border border-gray-300 text-gray-700 dark:text-slate-200 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100">
            {r}
          </button>
        ))}
      </div>
      {lead.in_group && (
        <label className="flex items-start gap-2 mt-4 text-sm text-gray-700 dark:text-slate-200">
          <input type="checkbox" checked={archive} onChange={(e) => setArchive(e.target.checked)} className="mt-0.5" />
          <span>
            "{lead.trialGroup?.name}" guruhidan arxivlash
            <span className="block text-xs text-gray-500">Sabab: "Probniydan keyin qolmadi". Qarz chiqmaydi.</span>
          </span>
        </label>
      )}
      {error && <div className="mt-3 text-sm text-red-600">{error}</div>}
      <Footer onClose={onClose} onSave={save} saving={saving} saveText="Qolmadi" danger />
    </Shell>
  );
}
