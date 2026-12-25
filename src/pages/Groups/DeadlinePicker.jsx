// Uyga vazifa muddatini tanlash: 24 soat (standart), 48 soat, keyingi darsgacha yoki aniq sana
import { useState } from "react";
import { DEADLINE_OPTIONS, toLocalInput } from "../../utils/homeworkDeadline";

export default function DeadlinePicker({ mode, custom, onMode, onCustom, allowKeep = false }) {
  const options = allowKeep ? [{ id: "", label: "O'zgartirmaslik" }, ...DEADLINE_OPTIONS] : DEADLINE_OPTIONS;
  const [min] = useState(() => toLocalInput(Date.now() + 15 * 60e3));
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.id || "keep"}
            type="button"
            onClick={() => onMode(o.id)}
            className={`h-8 rounded-md border px-3 text-[13px] font-medium transition-colors ${
              mode === o.id
                ? "border-[#1f39a1] bg-[#1f39a1] text-white"
                : "border-gray-200 bg-white text-[#4a5568] hover:bg-[#f0f4ff] dark:border-slate-700 dark:bg-slate-900 dark:text-gray-300"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {mode === "custom" && (
        <input
          type="datetime-local"
          value={custom}
          min={min}
          onChange={(e) => onCustom(e.target.value)}
          className="mt-2 h-9 w-full rounded-md border border-gray-200 bg-white px-3 text-[13px] text-gray-800 outline-none focus:border-[#1f39a1] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      )}
      {mode === "next_lesson" && (
        <p className="mt-1 text-[12px] text-gray-500">Muddat — guruhning keyingi darsi boshlanadigan vaqt.</p>
      )}
    </div>
  );
}
