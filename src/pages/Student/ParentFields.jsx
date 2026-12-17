import { useState } from "react";

const RELATIONS = [
  ["father", "Ota"],
  ["mother", "Ona"],
  ["guardian", "Vasiy"],
  ["other", "Boshqa"],
];

const labelCls = "text-sm font-medium text-gray-700 mb-1 block";

// 1-ota-ona blokiga qo'shiladigan Telegram maydoni
export function ParentTelegramField({ form, setForm, inputCls, field = "parent_telegram" }) {
  return (
    <div>
      <label className={labelCls}>Telegram</label>
      <input
        type="text"
        value={form[field] || ""}
        onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
        autoCapitalize="none"
        placeholder="@username"
        className={inputCls}
      />
    </div>
  );
}

// Ikkinchi ota-ona (ixtiyoriy). Bo'sh bo'lsa tugma bilan ochiladi
export function SecondParentBlock({ form, setForm, inputCls }) {
  const filled = !!(form.parent2_full_name || form.parent2_phone || form.parent2_relation || form.parent2_telegram);
  const [open, setOpen] = useState(filled);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (!open && !filled) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-xl border border-dashed border-gray-200 py-2.5 text-sm text-[#1f39a1] hover:bg-[#f0f4ff]"
      >
        + Ikkinchi ota-ona qo'shish
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4 space-y-4">
      <div>
        <p className="text-sm font-semibold text-gray-700">Ikkinchi ota-ona</p>
        <p className="text-xs mt-0.5 text-gray-400">Ixtiyoriy. Masalan, birinchisi ota bo'lsa, bu yerga ona.</p>
      </div>
      <div>
        <label className={labelCls}>F.I.O.</label>
        <input
          type="text"
          value={form.parent2_full_name || ""}
          onChange={set("parent2_full_name")}
          placeholder="F.I.O."
          className={inputCls}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Telefon</label>
          <input
            type="tel"
            value={form.parent2_phone || ""}
            onChange={set("parent2_phone")}
            placeholder="+998901234567"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Kim bo'ladi</label>
          <select value={form.parent2_relation || ""} onChange={set("parent2_relation")} className={inputCls}>
            <option value="">Tanlang</option>
            {RELATIONS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>
      <ParentTelegramField form={form} setForm={setForm} inputCls={inputCls} field="parent2_telegram" />
    </div>
  );
}
