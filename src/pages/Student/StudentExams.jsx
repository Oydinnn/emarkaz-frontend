// Talaba: guruhdagi imtihonlar, onlayn javob yuborish va natijalar
import { useCallback, useEffect, useState } from "react";
import api from "../../services/axios";
import { EXAM_STATE, MODE, errText, fileUrl, fmtDateTime } from "../Groups/examUtils";

function SubmitForm({ exam, onDone }) {
  const [text, setText] = useState(exam.result?.answer_text || "");
  const [link, setLink] = useState(exam.result?.answer_link || "");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const send = async () => {
    if (!text.trim() && !link.trim() && !file && !exam.result?.file) return setErr("Javob yozing, havola yoki fayl yuklang");
    setBusy(true);
    setErr(null);
    const fd = new FormData();
    if (text.trim()) fd.append("answer_text", text.trim());
    if (link.trim()) fd.append("answer_link", link.trim());
    if (file) fd.append("file", file);
    try {
      const r = await api.post(`/exams/${exam.id}/submit`, fd);
      onDone(r.data.message);
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 space-y-2 rounded-lg border border-purple-200 bg-purple-50/40 p-3">
      <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Javobingiz (ixtiyoriy)"
        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm" />
      <input type="text" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Havola (Google Docs, Figma, GitHub...)"
        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm" />
      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
        <label className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-gray-600 hover:bg-gray-50">
          📎 Fayl tanlash
          <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)}
            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar,.png,.jpg,.jpeg,.webp" />
        </label>
        <span>{file ? file.name : exam.result?.file ? "Oldingi fayl saqlanadi" : "PDF, Word, rasm, ZIP — 20 MB gacha"}</span>
      </div>
      {err && <p className="text-xs text-red-500">{err}</p>}
      <button type="button" disabled={busy} onClick={send}
        className="rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
        {busy ? "Yuborilmoqda..." : exam.result ? "Qayta yuborish" : "Javobni yuborish"}
      </button>
    </div>
  );
}

export default function StudentExams({ groupId }) {
  const [list, setList] = useState(null);
  const [msg, setMsg] = useState(null);
  const load = useCallback(() => {
    return api
      .get(`/exams/my?group_id=${groupId}`)
      .then((r) => setList(r.data.data || []))
      .catch((e) => setMsg({ ok: false, text: errText(e) }));
  }, [groupId]);
  useEffect(() => {
    load();
  }, [load]);

  if (!list) return <p className="p-6 text-sm text-gray-400">{msg?.text || "Yuklanmoqda..."}</p>;
  return (
    <div className="space-y-4 p-6 sm:p-8">
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-500"}`}>{msg.text}</p>}
      {list.length === 0 && <p className="py-8 text-center text-sm text-gray-400">Hali imtihon yo'q</p>}
      {list.map((e) => {
        const r = e.result;
        const canSubmit = e.mode === "ONLINE" && e.state === "open" && r?.status !== "GRADED";
        return (
          <div key={e.id} className="rounded-xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-base font-semibold text-gray-800 dark:text-white">{e.title}</p>
                <p className="text-xs text-gray-500">
                  {fmtDateTime(e.start_at)} — {fmtDateTime(e.end_at)} · O'tish bali: {e.pass_score}
                </p>
              </div>
              <div className="flex gap-1.5">
                <span className={`rounded-md border px-2 py-0.5 text-[11px] ${MODE[e.mode].cls}`}>{MODE[e.mode].label}</span>
                <span className={`rounded-md px-2 py-0.5 text-[11px] ${EXAM_STATE[e.state].cls}`}>{EXAM_STATE[e.state].label}</span>
              </div>
            </div>
            {e.description && <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">{e.description}</p>}

            {r?.status === "GRADED" && (
              <div className={`mt-3 rounded-lg p-3 ${r.passed ? "bg-emerald-50" : "bg-red-50"}`}>
                <p className={`text-lg font-bold ${r.passed ? "text-emerald-700" : "text-red-600"}`}>
                  {r.score} / 100 · {r.passed ? "✅ O'tdingiz" : "❌ O'tmadingiz"}
                </p>
                {r.score >= 75 && <p className="text-xs font-medium text-amber-600">💰 +{r.score >= 90 ? 300 : 150} bonus so'm</p>}
                {r.comment && <p className="mt-1 text-sm text-gray-600">Ustoz: {r.comment}</p>}
              </div>
            )}
            {r?.status === "SUBMITTED" && <p className="mt-3 text-sm text-amber-600">⏳ Javobingiz yuborildi ({fmtDateTime(r.submitted_at)}). Ustoz tekshiryapti.</p>}
            {r?.status === "RETURNED" && <p className="mt-3 text-sm text-red-500">↩️ Qayta ishlashga qaytarildi: {r.comment}</p>}
            {r?.file && r.status !== "GRADED" && (
              <a href={fileUrl(r.file)} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-[#1f39a1] hover:underline">
                📎 Yuborgan faylingiz
              </a>
            )}
            {!r && e.mode === "OFFLINE" && e.state !== "upcoming" && (
              <p className="mt-3 text-sm text-gray-400">Natija hali kiritilmagan</p>
            )}
            {!r && e.mode === "ONLINE" && e.state === "closed" && <p className="mt-3 text-sm text-red-500">Javob yuborilmagan</p>}
            {e.mode === "ONLINE" && e.state === "upcoming" && (
              <p className="mt-3 text-sm text-gray-500">Imtihon {fmtDateTime(e.start_at)} da ochiladi</p>
            )}

            {canSubmit && (
              <SubmitForm
                exam={e}
                onDone={(text) => {
                  setMsg({ ok: true, text });
                  load();
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
