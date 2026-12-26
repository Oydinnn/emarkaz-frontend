// Uyga vazifani tahrirlash (matn, fayl, muddat) va o'chirishni tasdiqlash oynalari
import { useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import api from "../../services/axios";
import DeadlinePicker from "./DeadlinePicker";
import RichTextEditor from "../../components/RichTextEditor";
import { htmlToPlain, looksLikeHtml } from "../../components/richTextUtils";
import { HOMEWORK_FILE_ACCEPT, HOMEWORK_FILE_HINT, checkHomeworkFile, deadlineOf, formatDeadline, localInputToIso } from "../../utils/homeworkDeadline";

const errText = (e) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || "Xatolik yuz berdi";
};

function Shell({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><CloseIcon /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function HomeworkEditModal({ homework, onClose, onSaved }) {
  // Eski oddiy matn: qator ko'chishlari saqlansin
  const [title, setTitle] = useState(() => {
    const t = homework.title || "";
    if (looksLikeHtml(t)) return t;
    return t.split("\n").map((line) => `<p>${line.replace(/&/g, "&amp;").replace(/</g, "&lt;") || "<br>"}</p>`).join("");
  });
  const [mode, setMode] = useState("");
  const [custom, setCustom] = useState("");
  const [file, setFile] = useState(null);
  const [removeFile, setRemoveFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = () => {
    setError("");
    if (!htmlToPlain(title)) return setError("Vazifa matnini yozing");
    if (mode === "custom" && !custom) return setError("Muddat sanasini tanlang");
    const fd = new FormData();
    if (title !== (homework.title || "")) fd.append("title", title);
    if (mode) fd.append("deadline_mode", mode);
    if (mode === "custom") fd.append("deadline", localInputToIso(custom));
    if (file) fd.append("file", file);
    else if (removeFile) fd.append("remove_file", "true");
    setSaving(true);
    api.patch(`/homework/${homework.id}`, fd, { headers: { "Content-Type": "multipart/form-data" } })
      .then((r) => onSaved(r.data?.message))
      .catch((e) => setError(errText(e)))
      .finally(() => setSaving(false));
  };

  return (
    <Shell title="Uyga vazifani tahrirlash" onClose={onClose}>
      <label className="mb-1 block text-[13px] font-bold text-gray-800 dark:text-white">Vazifa matni</label>
      <div className="mb-4">
        <RichTextEditor value={title} onChange={setTitle} minHeight={110} />
      </div>
      <label className="mb-1 block text-[13px] font-bold text-gray-800 dark:text-white">
        Muddat <span className="font-normal text-gray-500">(hozir: {formatDeadline(deadlineOf(homework))})</span>
      </label>
      <div className="mb-4">
        <DeadlinePicker mode={mode} custom={custom} onMode={setMode} onCustom={setCustom} allowKeep />
        {mode && mode !== "custom" && (
          <p className="mt-1 text-[12px] text-gray-500">Yangi muddat hozirgi vaqtdan hisoblanadi.</p>
        )}
      </div>
      <label className="mb-1 block text-[13px] font-bold text-gray-800 dark:text-white">Fayl</label>
      <div className="mb-2 flex flex-wrap items-center gap-3 text-[13px]">
        <label className="cursor-pointer rounded-md border border-dashed border-gray-300 px-3 py-1.5 text-[#1f39a1] hover:bg-[#f0f4ff]">
          {file ? file.name : homework.file ? "Faylni almashtirish" : "Fayl biriktirish"}
          <input
            type="file"
            accept={HOMEWORK_FILE_ACCEPT}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              const err = checkHomeworkFile(f);
              setError(err || "");
              setFile(err ? null : f);
              setRemoveFile(false);
              e.target.value = "";
            }}
          />
        </label>
        {homework.file && !file && (
          <label className="flex items-center gap-1 text-gray-600">
            <input type="checkbox" checked={removeFile} onChange={(e) => setRemoveFile(e.target.checked)} />
            Joriy faylni olib tashlash
          </label>
        )}
      </div>
      <p className="text-[12px] text-gray-500">{HOMEWORK_FILE_HINT}</p>
      {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onClose} className="rounded-md border border-gray-200 px-4 py-2 text-[13px] text-gray-700 dark:border-slate-700 dark:text-gray-200">Bekor</button>
        <button disabled={saving} onClick={save} className="rounded-md bg-[#1f39a1] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-60">
          {saving ? "Saqlanmoqda..." : "Saqlash"}
        </button>
      </div>
    </Shell>
  );
}

export function HomeworkDeleteModal({ homework, onClose, onDeleted }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const del = () => {
    setSaving(true);
    setError("");
    api.delete(`/homework/${homework.id}`)
      .then((r) => onDeleted(r.data?.message))
      .catch((e) => setError(errText(e)))
      .finally(() => setSaving(false));
  };
  return (
    <Shell title="Uyga vazifani o'chirish" onClose={onClose}>
      <p className="text-sm text-gray-700 dark:text-gray-300">
        <b>{homework.topic || homework.title}</b> uchun berilgan vazifa o'chiriladi. Bu amalni qaytarib bo'lmaydi.
      </p>
      {error && <div className="mt-3 text-sm text-red-600">{error}</div>}
      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onClose} className="rounded-md border border-gray-200 px-4 py-2 text-[13px] text-gray-700 dark:border-slate-700 dark:text-gray-200">Bekor</button>
        <button disabled={saving} onClick={del} className="rounded-md bg-red-600 px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-60">
          {saving ? "O'chirilmoqda..." : "O'chirish"}
        </button>
      </div>
    </Shell>
  );
}
