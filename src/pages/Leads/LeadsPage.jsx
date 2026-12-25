// Arizalar (lidlar): qo'ng'iroq qilganlar → probniy → qoldi / qolmadi; "Natijalar" — probniy hisoboti
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import api from "../../services/axios";
import { LeadFormModal, LostModal, TrialModal } from "./LeadModals";
import ResultsTab from "./ResultsTab";
import { LEAD_STATUSES, ddmm, errText, prettyPhone, sourceLabel, statusOf, weekdayOf } from "./leadUtils";

const StudentAddModal = lazy(() => import("../Student/StudentAddModal"));

function Toast({ text, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [onClose]);
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] rounded-xl bg-gray-900 text-white text-sm px-4 py-2 shadow-lg">{text}</div>
  );
}

function LeadCard({ lead, onEdit, onTrial, onJoined, onLost, onReopen, busy }) {
  const st = statusOf(lead.status);
  const btn = "text-xs px-3 py-1.5 rounded-lg font-medium disabled:opacity-60";
  return (
    <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row lg:items-center gap-3">
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-gray-800 dark:text-slate-100">{lead.full_name}</span>
          {lead.age && <span className="text-xs text-gray-500">{lead.age} yosh</span>}
          <span className={`text-[11px] px-2 py-0.5 rounded-full ${st.cls}`}>{st.label}</span>
        </div>
        <div className="text-sm text-gray-600 dark:text-slate-300 mt-0.5">
          <a href={`tel:${lead.phone}`} className="text-[#1f39a1] dark:text-blue-300">{prettyPhone(lead.phone)}</a>
          {lead.course && <> · {lead.course.name}</>}
          {" · "}{sourceLabel(lead.source)}
          {" · "}{ddmm(lead.created_at.slice(0, 10))} da
        </div>
        {(lead.wish || lead.note) && (
          <div className="text-xs text-gray-500 mt-0.5">{[lead.wish, lead.note].filter(Boolean).join(" · ")}</div>
        )}
        {lead.status === "TRIAL" && lead.trialGroup && (
          <div className="text-xs mt-1 text-purple-700 dark:text-purple-300">
            Probniy: <Link to={`/groups/${lead.trialGroup.id}`} className="underline">{lead.trialGroup.name}</Link>
            {" · "}{ddmm(lead.trial_date)} {weekdayOf(lead.trial_date)}{lead.trial_time ? ` ${lead.trial_time}` : ""}
            {lead.real_started ? (
              <span className="ml-2 text-green-700 font-medium">✓ haqiqiy darsga keldi — "Qoldi" ni bosing</span>
            ) : lead.trial_marked ? (
              <span className="ml-2 text-gray-600">P belgisi qo'yildi</span>
            ) : null}
            {!lead.in_group && <span className="ml-2 text-red-600">guruhda emas</span>}
          </div>
        )}
        {lead.status === "LOST" && lead.lost_reason && (
          <div className="text-xs mt-1 text-gray-500">Sabab: {lead.lost_reason}</div>
        )}
        {lead.status === "JOINED" && lead.student && (
          <div className="text-xs mt-1 text-green-700">O'quvchi: {lead.student.full_name}{lead.trialGroup ? ` · ${lead.trialGroup.name}` : ""}</div>
        )}
      </div>
      <div className="flex flex-wrap gap-2 lg:justify-end">
        {(lead.status === "NEW" || lead.status === "TRIAL") && (
          <button disabled={busy} onClick={onTrial} className={`${btn} bg-purple-600 text-white`}>
            {lead.status === "TRIAL" ? "Qayta probniy" : "Probniyga yozish"}
          </button>
        )}
        {lead.status === "TRIAL" && (
          <button disabled={busy} onClick={onJoined} className={`${btn} bg-green-600 text-white`}>Qoldi</button>
        )}
        {(lead.status === "NEW" || lead.status === "TRIAL") && (
          <button disabled={busy} onClick={onLost} className={`${btn} border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-slate-200`}>Qolmadi</button>
        )}
        {(lead.status === "LOST" || lead.status === "JOINED") && (
          <button disabled={busy} onClick={onReopen} className={`${btn} border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-slate-200`}>Qayta ochish</button>
        )}
        <button disabled={busy} onClick={onEdit} className={`${btn} border border-[#1f39a1] text-[#1f39a1] dark:text-blue-300 dark:border-blue-400`}>Tahrirlash</button>
      </div>
    </div>
  );
}

export default function LeadsPage() {
  const [tab, setTab] = useState("leads");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [data, setData] = useState({ leads: [], counts: {} });
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [courses, setCourses] = useState([]);
  const [groups, setGroups] = useState([]);
  const [form, setForm] = useState(null); // {lead?}
  const [trialFor, setTrialFor] = useState(null);
  const [studentFor, setStudentFor] = useState(null); // {lead, group_id, trial_date}
  const [lostFor, setLostFor] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState("");
  const hideToast = useCallback(() => setToast(""), []);

  useEffect(() => {
    api.get("/courses").then((r) => setCourses((r.data.data || []).filter((c) => c.status === "active"))).catch(() => {});
    api.get("/groups/all").then((r) => setGroups(r.data?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setQuery(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let alive = true;
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (query.trim()) params.set("q", query.trim());
    api.get(`/leads?${params}`)
      .then((r) => { if (alive) { setData(r.data.data); setError(""); } })
      .catch((e) => alive && setError(errText(e)));
    return () => { alive = false; };
  }, [status, query, reload]);

  const refresh = (msg) => {
    if (msg) setToast(msg);
    setReload((x) => x + 1);
  };

  const act = (lead, path) => {
    setBusyId(lead.id);
    api.post(`/leads/${lead.id}/${path}`)
      .then((r) => refresh(r.data.message))
      .catch((e) => setToast(errText(e)))
      .finally(() => setBusyId(null));
  };

  // Yangi o'quvchi yaratib, keyin probniyga yozish
  const saveStudentAndTrial = async (form) => {
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (k === "groups") return;
      if (v !== null && v !== undefined && v !== "") fd.append(k, v);
    });
    (form.groups || []).filter((id) => id && !isNaN(id)).forEach((id) => fd.append("groups", id));
    let created;
    try {
      created = await api.post("/students", fd);
    } catch (err) {
      setToast(errText(err));
      throw err; // forma tozalanmasin
    }
    const studentId = created.data?.data?.id;
    try {
      const r = await api.post(`/leads/${studentFor.lead.id}/trial`, {
        group_id: studentFor.group_id, trial_date: studentFor.trial_date, student_id: studentId,
      });
      refresh(r.data.message);
    } catch (err) {
      refresh(`O'quvchi yaratildi, lekin arizaga bog'lanmadi: ${errText(err)}. "Probniyga yozish" ni qayta bosing.`);
    }
    setStudentFor(null);
  };

  const total = Object.values(data.counts).reduce((a, b) => a + b, 0);

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100">Arizalar</h1>
          <p className="text-sm text-gray-500 dark:text-slate-400">Qo'ng'iroq qilganlar → probniy → qoldi yoki qolmadi</p>
        </div>
        {tab === "leads" && (
          <button onClick={() => setForm({})} className="flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-[#1f39a1] text-white text-sm font-medium">
            <AddIcon fontSize="small" /> Ariza
          </button>
        )}
      </div>

      <div className="flex gap-1 border-b border-gray-200 dark:border-slate-800">
        {[{ k: "leads", t: "Arizalar" }, { k: "results", t: "Natijalar" }].map((x) => (
          <button key={x.k} onClick={() => setTab(x.k)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${tab === x.k ? "border-[#1f39a1] text-[#1f39a1] dark:text-blue-300" : "border-transparent text-gray-500"}`}>
            {x.t}
          </button>
        ))}
      </div>

      {tab === "results" ? (
        <ResultsTab />
      ) : (
        <>
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
            <div className="flex flex-wrap gap-2">
              {[{ id: "", label: "Hammasi", count: total }, ...LEAD_STATUSES.map((s) => ({ ...s, count: data.counts[s.id] || 0 }))].map((s) => (
                <button key={s.id || "all"} onClick={() => setStatus(s.id)}
                  className={`text-sm px-3 py-1.5 rounded-full border ${status === s.id ? "bg-[#1f39a1] text-white border-[#1f39a1]" : "border-gray-300 dark:border-slate-700 text-gray-700 dark:text-slate-200"}`}>
                  {s.label} <span className="opacity-70">{s.count}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 border border-gray-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 lg:w-72">
              <SearchIcon className="text-gray-400" fontSize="small" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ism yoki telefon"
                className="w-full bg-transparent outline-none text-sm text-gray-800 dark:text-slate-100" />
            </div>
          </div>

          {error && <div className="rounded-xl bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}
          {data.leads.length === 0 && !error && (
            <div className="rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 p-10 text-center text-gray-500">
              Ariza yo'q. "+ Ariza" tugmasi bilan qo'shing.
            </div>
          )}
          <div className="space-y-3">
            {data.leads.map((l) => (
              <LeadCard
                key={l.id}
                lead={l}
                busy={busyId === l.id}
                onEdit={() => setForm({ lead: l })}
                onTrial={() => setTrialFor(l)}
                onJoined={() => act(l, "joined")}
                onLost={() => setLostFor(l)}
                onReopen={() => act(l, "reopen")}
              />
            ))}
          </div>
        </>
      )}

      {form && (
        <LeadFormModal lead={form.lead} courses={courses} onClose={() => setForm(null)}
          onSaved={() => { setForm(null); refresh(form.lead ? "Ariza saqlandi" : "Ariza qo'shildi"); }} />
      )}
      {trialFor && (
        <TrialModal
          lead={trialFor}
          groups={groups}
          onClose={() => setTrialFor(null)}
          onNeedStudent={(t) => { setStudentFor({ lead: trialFor, ...t }); setTrialFor(null); }}
          onDone={(r) => { setTrialFor(null); refresh(r.message); }}
        />
      )}
      {lostFor && (
        <LostModal lead={lostFor} onClose={() => setLostFor(null)} onDone={(r) => { setLostFor(null); refresh(r.message); }} />
      )}
      <Suspense fallback={null}>
        {studentFor && (
          <StudentAddModal
            open
            initial={{
              form: { full_name: studentFor.lead.full_name, phone: studentFor.lead.phone, note: studentFor.lead.note || "" },
              groups: [studentFor.group_id],
            }}
            onClose={() => setStudentFor(null)}
            onSave={saveStudentAndTrial}
          />
        )}
      </Suspense>
      {toast && <Toast text={toast} onClose={hideToast} />}
    </div>
  );
}
