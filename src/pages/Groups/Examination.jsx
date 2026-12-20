// Guruh imtihonlari (ustoz va admin): yaratish, ball qo'yish, onlayn javoblarni tekshirish
import { useCallback, useEffect, useMemo, useState } from "react";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlineOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import api from "../../services/axios";
import { EXAM_STATE, MODE, errText, examBonus, fileUrl, fmtDateTime, fromLocalInput, toLocalInput } from "./examUtils";

function Empty({ text = "Ma'lumot topilmadi" }) {
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center text-center">
      <Inventory2OutlinedIcon className="text-gray-200" sx={{ fontSize: 54 }} />
      <p className="mt-4 text-sm font-medium text-gray-400">{text}</p>
    </div>
  );
}

// ───────── Yaratish / tahrirlash oynasi ─────────
function ExamForm({ initial, groupId, onClose, onSaved }) {
  const [f, setF] = useState(() =>
    initial
      ? {
          title: initial.title, description: initial.description || "", mode: initial.mode,
          start: toLocalInput(initial.start_at), end: toLocalInput(initial.end_at), pass: String(initial.pass_score),
        }
      : { title: "", description: "", mode: "OFFLINE", start: "", end: "", pass: "60" },
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);

  const save = async () => {
    if (f.title.trim().length < 2) return setErr("Imtihon nomini yozing");
    if (!f.start || !f.end) return setErr("Boshlanish va tugash vaqtini tanlang");
    setSaving(true);
    setErr(null);
    const body = {
      title: f.title.trim(), description: f.description.trim() || undefined, mode: f.mode,
      start_at: fromLocalInput(f.start), end_at: fromLocalInput(f.end), pass_score: parseInt(f.pass, 10) || 60,
    };
    try {
      if (initial) await api.patch(`/exams/${initial.id}`, body);
      else await api.post(`/exams/group/${groupId}`, body);
      onSaved();
    } catch (e) {
      setErr(errText(e));
    } finally {
      setSaving(false);
    }
  };

  const input = "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-[#1f39a1] outline-none";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-base font-semibold text-gray-800">{initial ? "Imtihonni tahrirlash" : "Yangi imtihon"}</h3>
        <div className="mt-4 space-y-3">
          <input className={input} placeholder="Nomi, masalan: 1-oy yakuniy imtihoni" maxLength={120} value={f.title}
            onChange={(e) => setF({ ...f, title: e.target.value })} />
          <textarea className={input} rows={3} placeholder="Tavsif yoki topshiriq matni (ixtiyoriy)" value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            {[
              ["OFFLINE", "🏫 Markazda", "Ustoz ball qo'yadi"],
              ["ONLINE", "💻 Onlayn", "Talaba fayl/havola yuboradi"],
            ].map(([k, l, d]) => (
              <button key={k} type="button" onClick={() => setF({ ...f, mode: k })}
                className={`rounded-lg border p-2.5 text-left ${f.mode === k ? "border-[#1f39a1] bg-[#f0f4ff]" : "border-gray-200"}`}>
                <p className="text-sm font-semibold text-gray-800">{l}</p>
                <p className="text-[11px] text-gray-500">{d}</p>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-gray-500">
              Boshlanishi
              <input type="datetime-local" className={`${input} mt-1`} value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
            </label>
            <label className="text-xs text-gray-500">
              Tugashi
              <input type="datetime-local" className={`${input} mt-1`} value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />
            </label>
          </div>
          <label className="block text-xs text-gray-500">
            O'tish bali (100 dan)
            <input type="number" min="1" max="100" className={`${input} mt-1 w-32`} value={f.pass} onChange={(e) => setF({ ...f, pass: e.target.value })} />
          </label>
          <p className="text-[11px] text-gray-400">Bonus so'm: 90+ ball → +300, 75–89 → +150 (avtomatik).</p>
        </div>
        {err && <p className="mt-3 text-xs text-red-500">{err}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600">Bekor</button>
          <button type="button" disabled={saving} onClick={save}
            className="rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60">
            {saving ? "Saqlanmoqda..." : "Saqlash"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ───────── Imtihon ichi: talabalar va ballar ─────────
const ONLINE_TABS = [
  ["waiting", "Tekshirish kutilmoqda"],
  ["returned", "Qaytarilganlar"],
  ["graded", "Baholanganlar"],
  ["none", "Topshirmaganlar"],
];

function ExamDetail({ examId, onBack }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("waiting");
  const [edits, setEdits] = useState({}); // student_id -> { score, comment }
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [returnFor, setReturnFor] = useState(null);
  const [returnText, setReturnText] = useState("");

  const load = useCallback(() => {
    return api
      .get(`/exams/${examId}`)
      .then((r) => {
        setData(r.data.data);
        setEdits({});
      })
      .catch((e) => setMsg({ ok: false, text: errText(e) }));
  }, [examId]);
  useEffect(() => {
    load();
  }, [load]);

  const online = data?.mode === "ONLINE";
  const rows = useMemo(() => {
    if (!data) return [];
    if (!online) return data.roster;
    return data.roster.filter((r) =>
      tab === "none" ? r.state === "no_score" || r.state === "not_done" : r.state === tab,
    );
  }, [data, online, tab]);
  const count = (k) =>
    data?.roster.filter((r) => (k === "none" ? r.state === "no_score" || r.state === "not_done" : r.state === k)).length ?? 0;

  const setEdit = (sid, patch, base) => setEdits((e) => ({ ...e, [sid]: { ...base, ...e[sid], ...patch } }));
  const dirty = Object.entries(edits).filter(([, v]) => v.score !== "" && v.score !== undefined && v.score !== null);

  const saveGrades = async () => {
    const grades = dirty.map(([sid, v]) => ({ student_id: Number(sid), score: Number(v.score), comment: v.comment || undefined }));
    if (grades.some((g) => Number.isNaN(g.score) || g.score < 0 || g.score > 100)) {
      return setMsg({ ok: false, text: "Ball 0 dan 100 gacha bo'lsin" });
    }
    setSaving(true);
    try {
      const r = await api.post(`/exams/${examId}/grades`, { grades });
      setMsg({ ok: true, text: r.data.message });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
    } finally {
      setSaving(false);
    }
  };

  const doReturn = async () => {
    try {
      const r = await api.patch(`/exams/${examId}/results/${returnFor.student.id}/return`, { comment: returnText });
      setMsg({ ok: true, text: r.data.message });
      setReturnFor(null);
      setReturnText("");
      await load();
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
    }
  };

  if (!data) return <p className="text-sm text-gray-400">{msg?.text || "Yuklanmoqda..."}</p>;
  const st = EXAM_STATE[data.state];

  return (
    <div>
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-[#1f39a1]">
        <ArrowBackIosNewIcon sx={{ fontSize: 14 }} /> Imtihonlar
      </button>
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-gray-800">{data.title}</h3>
            <p className="text-sm text-gray-500">
              {fmtDateTime(data.start_at)} — {fmtDateTime(data.end_at)} · O'tish bali: <b>{data.pass_score}</b>
            </p>
            {data.description && <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">{data.description}</p>}
          </div>
          <div className="flex gap-2">
            <span className={`rounded-md border px-2 py-1 text-xs font-medium ${MODE[data.mode].cls}`}>{MODE[data.mode].label}</span>
            <span className={`rounded-md px-2 py-1 text-xs font-medium ${st.cls}`}>{st.label}</span>
          </div>
        </div>
      </div>

      {online && (
        <div className="mt-4 flex flex-wrap gap-2">
          {ONLINE_TABS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => setTab(k)}
              className={`rounded-lg px-3 py-1.5 text-sm ${tab === k ? "bg-[#1f39a1] text-white" : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"}`}>
              {l} ({count(k)})
            </button>
          ))}
        </div>
      )}
      {msg && <p className={`mt-3 text-sm ${msg.ok ? "text-emerald-600" : "text-red-500"}`}>{msg.text}</p>}

      <div className="mt-4 overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
        {rows.length === 0 ? (
          <Empty />
        ) : (
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-[#f0f4ff] text-xs font-semibold text-[#1f39a1]">
              <tr>
                <th className="px-4 py-3">Talaba</th>
                {online && <th className="px-4 py-3">Javob</th>}
                <th className="px-4 py-3 w-28">Ball</th>
                <th className="px-4 py-3">Izoh</th>
                <th className="px-4 py-3">Natija</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const r = row.result;
                const base = { score: r?.score ?? "", comment: r?.comment ?? "" };
                const ed = { ...base, ...edits[row.student.id] };
                const score = ed.score === "" ? null : Number(ed.score);
                const bonus = score !== null && !Number.isNaN(score) ? examBonus(score) : 0;
                return (
                  <tr key={row.student.id} className="border-t border-gray-100 align-top">
                    <td className="px-4 py-3">
                      <p className="text-sm font-semibold text-gray-800">{row.student.full_name}</p>
                      {r?.submitted_at && <p className="text-[11px] text-gray-400">Yubordi: {fmtDateTime(r.submitted_at)}</p>}
                      {r?.graded_at && r.status === "GRADED" && <p className="text-[11px] text-gray-400">Baholandi: {fmtDateTime(r.graded_at)}</p>}
                    </td>
                    {online && (
                      <td className="px-4 py-3 text-sm max-w-xs">
                        {!r?.submitted_at ? (
                          <span className="text-xs text-gray-400">{row.state === "not_done" ? "Topshirmadi" : "Hali yubormagan"}</span>
                        ) : (
                          <div className="space-y-1">
                            {r.answer_text && <p className="whitespace-pre-wrap break-words text-gray-700">{r.answer_text}</p>}
                            {r.answer_link && (
                              <a href={r.answer_link.startsWith("http") ? r.answer_link : `https://${r.answer_link}`} target="_blank" rel="noreferrer"
                                className="block truncate text-[#1f39a1] hover:underline">{r.answer_link}</a>
                            )}
                            {r.file && (
                              <a href={fileUrl(r.file)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-[#1f39a1] hover:underline">
                                <AttachFileIcon sx={{ fontSize: 14 }} /> Faylni ochish
                              </a>
                            )}
                            {row.state === "waiting" && (
                              <button type="button" onClick={() => setReturnFor(row)} className="block text-xs text-red-500 hover:underline">
                                Qayta ishlashga qaytarish
                              </button>
                            )}
                            {row.state === "returned" && r.comment && <p className="text-xs text-red-500">Qaytarildi: {r.comment}</p>}
                          </div>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <input type="number" min="0" max="100" value={ed.score}
                        onChange={(e) => setEdit(row.student.id, { score: e.target.value }, base)}
                        className="w-20 rounded-lg border border-gray-200 px-2 py-1.5 text-sm" placeholder="0–100" />
                    </td>
                    <td className="px-4 py-3">
                      <input type="text" maxLength={1000} value={row.state === "returned" && !edits[row.student.id] ? "" : ed.comment}
                        onChange={(e) => setEdit(row.student.id, { comment: e.target.value }, base)}
                        className="w-full min-w-[160px] rounded-lg border border-gray-200 px-2 py-1.5 text-sm" placeholder="Izoh (ixtiyoriy)" />
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {score === null || Number.isNaN(score) ? (
                        <span className="text-gray-300">—</span>
                      ) : (
                        <div>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${score >= data.pass_score ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}>
                            {score >= data.pass_score ? "✅ O'tdi" : "❌ O'tmadi"}
                          </span>
                          {bonus > 0 && <p className="mt-1 text-[11px] font-medium text-amber-600">💰 +{bonus} bonus</p>}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {dirty.length > 0 && (
        <div className="sticky bottom-4 mt-4 flex justify-end">
          <button type="button" disabled={saving} onClick={saveGrades}
            className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-emerald-700 disabled:opacity-60">
            {saving ? "Saqlanmoqda..." : `Ballarni saqlash (${dirty.length})`}
          </button>
        </div>
      )}

      {returnFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setReturnFor(null)}>
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-gray-800">Qayta ishlashga qaytarish</h3>
            <p className="mt-1 text-xs text-gray-500">{returnFor.student.full_name} imtihon vaqti tugaguncha qayta yubora oladi.</p>
            <textarea autoFocus rows={3} value={returnText} onChange={(e) => setReturnText(e.target.value)}
              placeholder="Nimani tuzatish kerak?" className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setReturnFor(null)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600">Yopish</button>
              <button type="button" disabled={returnText.trim().length < 3} onClick={doReturn}
                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Qaytarish</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ───────── Ro'yxat ─────────
export default function Examination({ guruh }) {
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null); // null | "new" | exam
  const [openId, setOpenId] = useState(null);
  const [msg, setMsg] = useState(null);

  const gid = guruh?.id;
  const load = useCallback(() => {
    if (!gid) return Promise.resolve();
    return api
      .get(`/exams/group/${gid}`)
      .then((r) => setList(r.data.data || []))
      .catch((e) => setMsg({ ok: false, text: errText(e) }));
  }, [gid]);
  useEffect(() => {
    load();
  }, [load]);

  const remove = async (e) => {
    if (!window.confirm(`"${e.title}" imtihonini o'chirasizmi? Shu imtihon uchun berilgan bonuslar ham olinadi.`)) return;
    try {
      const r = await api.delete(`/exams/${e.id}`);
      setMsg({ ok: true, text: r.data.message });
      load();
    } catch (err) {
      setMsg({ ok: false, text: errText(err) });
    }
  };

  if (openId) {
    return (
      <ExamDetail
        examId={openId}
        onBack={() => {
          setOpenId(null);
          load();
        }}
      />
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-gray-500">100 ballik tizim. 90+ ball → +300, 75+ → +150 bonus so'm.</p>
        <button type="button" onClick={() => setForm("new")}
          className="inline-flex items-center gap-1 rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">
          <AddIcon sx={{ fontSize: 18 }} /> Imtihon yaratish
        </button>
      </div>
      {msg && <p className={`mb-3 text-sm ${msg.ok ? "text-emerald-600" : "text-red-500"}`}>{msg.text}</p>}

      <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
        {!list ? (
          <p className="p-6 text-sm text-gray-400">Yuklanmoqda...</p>
        ) : list.length === 0 ? (
          <Empty text="Hali imtihon yo'q" />
        ) : (
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-[#f0f4ff] text-sm font-semibold text-[#1f39a1]">
              <tr>
                <th className="px-5 py-3">Mavzu</th>
                <th className="px-5 py-3">Imtihon vaqti</th>
                <th className="px-5 py-3">Natija</th>
                <th className="px-5 py-3">Holat</th>
                <th className="px-5 py-3 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.id} className="cursor-pointer border-t border-gray-100 hover:bg-[#f8faff]" onClick={() => setOpenId(e.id)}>
                  <td className="px-5 py-4">
                    <p className="text-sm font-semibold text-gray-800">{e.title}</p>
                    <span className={`mt-1 inline-block rounded-md border px-1.5 py-0.5 text-[11px] ${MODE[e.mode].cls}`}>{MODE[e.mode].label}</span>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">
                    {fmtDateTime(e.start_at)}
                    <br />
                    {fmtDateTime(e.end_at)}
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">
                    Baholangan: <b>{e.counts.graded}/{e.counts.students}</b>
                    {e.counts.graded > 0 && <> · O'tdi: <b>{e.counts.passed}</b> · O'rtacha: <b>{e.avg}</b></>}
                    {e.counts.submitted > 0 && (
                      <p className="text-xs font-medium text-amber-600">⏳ {e.counts.submitted} ta javob tekshirilishi kerak</p>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded-md px-2 py-1 text-xs font-medium ${EXAM_STATE[e.state].cls}`}>{EXAM_STATE[e.state].label}</span>
                  </td>
                  <td className="px-5 py-4 text-right" onClick={(ev) => ev.stopPropagation()}>
                    <button type="button" title="Tahrirlash" onClick={() => setForm(e)} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100">
                      <EditIcon sx={{ fontSize: 18 }} />
                    </button>
                    <button type="button" title="O'chirish" onClick={() => remove(e)} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50">
                      <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {form && (
        <ExamForm
          initial={form === "new" ? null : form}
          groupId={guruh.id}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            setMsg({ ok: true, text: "Saqlandi" });
            load();
          }}
        />
      )}
    </div>
  );
}
