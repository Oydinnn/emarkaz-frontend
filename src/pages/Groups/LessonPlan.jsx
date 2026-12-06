import { useCallback, useEffect, useState } from "react";
import api from "../../services/axios";

const WEEKDAY_UZ = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
const MONTH_UZ = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr"];

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function weekdayOf(iso) {
  return WEEKDAY_UZ[new Date(`${iso}T00:00:00Z`).getUTCDay()];
}

function monthTitle(m) {
  const [y, mo] = m.split("-").map(Number);
  return `${MONTH_UZ[mo - 1]} ${y}`;
}

export default function LessonPlan({ guruh }) {
  const [month, setMonth] = useState(currentMonth());
  const [rows, setRows] = useState([]); // { date, topic, description, scheduled }
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [extraDate, setExtraDate] = useState("");

  const load = useCallback(async () => {
    if (!guruh?.id) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await api.get(`/groups/${guruh.id}/plan`, { params: { month } });
      const data = res.data?.data;
      const saved = new Map((data?.items || []).map((i) => [i.date, i]));
      const dates = new Set([...(data?.days || []), ...saved.keys()]);
      const scheduled = new Set(data?.days || []);
      setRows(
        [...dates].sort().map((date) => ({
          date,
          topic: saved.get(date)?.topic || "",
          description: saved.get(date)?.description || "",
          scheduled: scheduled.has(date),
        }))
      );
    } catch (error) {
      setRows([]);
      setMessage({ type: "err", text: error.response?.data?.message || "Rejani yuklab bo'lmadi" });
    } finally {
      setLoading(false);
    }
  }, [guruh?.id, month]);

  useEffect(() => {
    load();
  }, [load]);

  function updateRow(date, field, value) {
    setRows((prev) => prev.map((r) => (r.date === date ? { ...r, [field]: value } : r)));
  }

  function addExtra() {
    if (!extraDate) return;
    if (!extraDate.startsWith(month)) {
      setMessage({ type: "err", text: `Sana ${monthTitle(month)} oyiga kirishi kerak` });
      return;
    }
    if (rows.some((r) => r.date === extraDate)) {
      setMessage({ type: "err", text: "Bu sana ro'yxatda bor" });
      return;
    }
    setMessage(null);
    setRows((prev) =>
      [...prev, { date: extraDate, topic: "", description: "", scheduled: false }].sort((a, b) =>
        a.date.localeCompare(b.date)
      )
    );
    setExtraDate("");
  }

  function removeRow(date) {
    setRows((prev) => prev.filter((r) => r.date !== date));
  }

  async function handleSave() {
    const scheduled = rows.filter((r) => r.scheduled);
    const empty = scheduled.filter((r) => !r.topic.trim()).length;
    if (scheduled.length > 0 && empty > 0) {
      const ok = window.confirm(
        `${scheduled.length} ta darsdan ${empty} tasiga mavzu kiritilmagan. Baribir saqlansinmi?`
      );
      if (!ok) return;
    }

    setSaving(true);
    setMessage(null);
    try {
      await api.put(`/groups/${guruh.id}/plan`, {
        month,
        items: rows
          .filter((r) => r.topic.trim())
          .map((r) => ({
            date: r.date,
            topic: r.topic.trim(),
            description: r.description.trim() || undefined,
          })),
      });
      setMessage({ type: "ok", text: "Dars rejasi saqlandi" });
      await load();
    } catch (error) {
      const msg = error.response?.data?.message;
      setMessage({
        type: "err",
        text: Array.isArray(msg) ? msg.join(", ") : msg || "Xatolik yuz berdi",
      });
    } finally {
      setSaving(false);
    }
  }

  const filled = rows.filter((r) => r.topic.trim()).length;
  const inputCls =
    "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1f39a1]";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
        <div className="flex items-end gap-3">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Oy</label>
            <input
              type="month"
              value={month}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <p className="text-sm text-gray-500 pb-2">
            {monthTitle(month)}: {filled} / {rows.length} dars rejalashtirilgan
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || loading}
          className="px-4 py-2 text-sm font-semibold text-white bg-[#1f39a1] rounded-lg shadow-md hover:bg-[#162870] disabled:opacity-50 transition"
        >
          {saving ? "Saqlanmoqda..." : "Rejani saqlash"}
        </button>
      </div>

      {message && (
        <div
          className={`mb-4 rounded-lg px-3 py-2 text-sm border ${
            message.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-red-50 border-red-200 text-red-600"
          }`}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1f39a1]" />
        </div>
      ) : rows.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-400">
          Bu oyda guruh dars kunlari yo'q. Quyidagi tugma bilan sana qo'shishingiz mumkin.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="flex items-center px-4 py-3 bg-[#f0f4ff]/60 border-b border-gray-100 text-xs font-semibold text-[#1f39a1]/60 uppercase tracking-wide">
              <div className="w-40">Sana</div>
              <div className="flex-1 px-1">Mavzu</div>
              <div className="flex-1 px-1">Izoh (ixtiyoriy)</div>
              <div className="w-10" />
            </div>
            {rows.map((r) => (
              <div key={r.date} className="flex items-center gap-2 px-4 py-2.5 border-b border-gray-50">
                <div className="w-40 text-sm text-[#4a5568]">
                  <span className="font-semibold">{r.date.slice(8)}.{r.date.slice(5, 7)}</span>{" "}
                  <span className="text-gray-400">{weekdayOf(r.date)}</span>
                  {!r.scheduled && (
                    <span className="ml-1 text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">
                      qo'shimcha
                    </span>
                  )}
                </div>
                <div className="flex-1 px-1">
                  <input
                    value={r.topic}
                    maxLength={200}
                    onChange={(e) => updateRow(r.date, "topic", e.target.value)}
                    placeholder="Mavzu"
                    className={inputCls}
                  />
                </div>
                <div className="flex-1 px-1">
                  <input
                    value={r.description}
                    maxLength={1000}
                    onChange={(e) => updateRow(r.date, "description", e.target.value)}
                    placeholder="Izoh"
                    className={inputCls}
                  />
                </div>
                <div className="w-10 text-center">
                  {!r.scheduled && (
                    <button
                      onClick={() => removeRow(r.date)}
                      className="text-gray-400 hover:text-red-500"
                      title="Olib tashlash"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 flex items-end gap-2">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Qo'shimcha dars sanasi</label>
          <input
            type="date"
            value={extraDate}
            min={`${month}-01`}
            onChange={(e) => setExtraDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <button
          onClick={addExtra}
          className="px-3 py-2 text-sm border border-[#1f39a1] text-[#1f39a1] rounded-lg hover:bg-[#eef2ff]"
        >
          Qo'shish
        </button>
      </div>
    </div>
  );
}