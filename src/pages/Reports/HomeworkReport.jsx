// Uy vazifa hisoboti: oyda berilgan vazifalar — guruh va ustoz kesimida
import { useEffect, useState } from "react";
import api from "../../services/axios";

const currentMonth = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }).slice(0, 7);
const errText = (e) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || "Hisobotni yuklashda xatolik";
};
const boxCls = "bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 sm:p-6";

function Pct({ value, good = 80, bad = 50, invert = false }) {
  if (value === null || value === undefined) return <span className="text-gray-400">—</span>;
  const ok = invert ? value <= 100 - good : value >= good;
  const poor = invert ? value >= 100 - bad : value < bad;
  return <span className={`font-semibold ${ok ? "text-green-600" : poor ? "text-red-600" : "text-amber-600"}`}>{value}%</span>;
}

const hours = (h) => (h === null || h === undefined ? "—" : h < 24 ? `${h} soat` : `${Math.round((h / 24) * 10) / 10} kun`);

function Table({ title, rows, sub }) {
  return (
    <div className={boxCls}>
      <h3 className="mb-3 font-semibold text-gray-800 dark:text-slate-100">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">Bu oyda uy vazifa berilmagan</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-slate-800/60">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Nomi</th>
                <th className="px-2 py-2 font-medium">Berilgan</th>
                <th className="px-2 py-2 font-medium" title="Javob yuborganlar / kutilgan javoblar">Topshirildi</th>
                <th className="px-2 py-2 font-medium" title="Javoblarning necha foizi muddatdan keyin">Kechikdi</th>
                <th className="px-2 py-2 font-medium">O'rtacha ball</th>
                <th className="px-2 py-2 font-medium" title="Javob kelgandan baho qo'yilgunicha o'rtacha">Tekshirish vaqti</th>
                <th className="px-3 py-2 font-medium">Kutyapti</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-gray-100 text-center dark:border-slate-800">
                  <td className="px-3 py-2 text-left">
                    <div className="font-medium text-gray-800 dark:text-slate-100">{r.name}</div>
                    <div className="text-xs text-gray-500">{sub(r)}</div>
                  </td>
                  <td className="px-2 py-2">{r.given}</td>
                  <td className="px-2 py-2">
                    <Pct value={r.submit_rate} /> <span className="text-xs text-gray-400">({r.submitted}/{r.expected})</span>
                  </td>
                  <td className="px-2 py-2">
                    <Pct value={r.late_rate} invert good={80} bad={50} /> <span className="text-xs text-gray-400">({r.late})</span>
                  </td>
                  <td className="px-2 py-2">{r.avg_grade ?? "—"}</td>
                  <td className={`px-2 py-2 ${r.avg_check_hours > 48 ? "font-semibold text-red-600" : ""}`}>{hours(r.avg_check_hours)}</td>
                  <td className={`px-3 py-2 ${r.pending ? "font-semibold text-amber-600" : "text-gray-400"}`}>{r.pending}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function HomeworkReport() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api.get("/homework/report", { params: { month } })
      .then((r) => { if (alive) { setData(r.data?.data ?? null); setError(""); } })
      .catch((e) => alive && setError(errText(e)));
    return () => { alive = false; };
  }, [month]);

  const t = data?.total;
  return (
    <div className="space-y-4">
      <div className={boxCls}>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-slate-100">Uy vazifalar</h2>
          <input type="month" value={month} max={currentMonth()} onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-50" />
        </div>
        {error && <p className="mb-3 text-sm text-red-500">{error}</p>}
        {t && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {[
              { l: "📝 Berilgan vazifa", v: t.given },
              { l: "📤 Topshirildi", v: <Pct value={t.submit_rate} />, s: `${t.submitted} / ${t.expected} javob` },
              { l: "⏰ Kechikdi", v: <Pct value={t.late_rate} invert />, s: `${t.late} ta javob` },
              { l: "⭐ O'rtacha ball", v: t.avg_grade ?? "—" },
              { l: "⌛ Tekshirish vaqti", v: hours(t.avg_check_hours), s: `kutyapti: ${t.pending} ta` },
            ].map((c) => (
              <div key={c.l} className="rounded-xl bg-[#f0f4ff] p-3 dark:bg-slate-800">
                <p className="text-xs text-gray-500">{c.l}</p>
                <p className="text-xl font-semibold text-gray-800 dark:text-slate-100">{c.v}</p>
                {c.s && <p className="mt-0.5 text-[11px] text-gray-400">{c.s}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
      {data && (
        <>
          <Table title="Guruhlar bo'yicha" rows={data.groups} sub={(r) => r.teachers.join(", ") || "ustoz yo'q"} />
          <Table title="Ustozlar bo'yicha" rows={data.teachers} sub={(r) => r.groups.join(", ")} />
        </>
      )}
    </div>
  );
}
