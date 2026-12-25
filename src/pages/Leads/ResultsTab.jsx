// Probniy natijalari: oy bo'yicha — kurs, ustoz, qo'ng'iroq ro'yxati
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/axios";
import { ddmm, errText, prettyPhone, sourceLabel, todayIso } from "./leadUtils";

const MONTHS = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
const monthLabel = (m) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const shift = (m, d) => {
  const [y, mm] = m.split("-").map(Number);
  const dt = new Date(Date.UTC(y, mm - 1 + d, 1));
  return dt.toISOString().slice(0, 7);
};

const OUTCOME = {
  joined: { text: "Qoldi", cls: "bg-green-100 text-green-700" },
  lost: { text: "Qolmadi", cls: "bg-gray-200 text-gray-600" },
  pending: { text: "Kutilmoqda", cls: "bg-amber-100 text-amber-700" },
};

function Rate({ value }) {
  if (value === null || value === undefined) return <span className="text-gray-400">—</span>;
  const cls = value >= 60 ? "text-green-600" : value >= 40 ? "text-amber-600" : "text-red-600";
  return <span className={`font-semibold ${cls}`}>{value}%</span>;
}

function SummaryTable({ title, rows }) {
  return (
    <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="px-4 py-3 font-semibold text-gray-800 dark:text-slate-100 border-b border-gray-100 dark:border-slate-800">{title}</div>
      {rows.length === 0 ? (
        <div className="px-4 py-4 text-sm text-gray-500">Ma'lumot yo'q</div>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-xs text-gray-500 bg-gray-50 dark:bg-slate-800/60">
            <tr>
              <th className="text-left px-4 py-2 font-medium">Nomi</th>
              <th className="px-2 py-2 font-medium">Probniy</th>
              <th className="px-2 py-2 font-medium">Qoldi</th>
              <th className="px-2 py-2 font-medium">Qolmadi</th>
              <th className="px-2 py-2 font-medium">Kutilmoqda</th>
              <th className="px-4 py-2 font-medium text-right">Natija</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-gray-100 dark:border-slate-800 text-center">
                <td className="text-left px-4 py-2 text-gray-800 dark:text-slate-100">{r.name}</td>
                <td className="px-2 py-2">{r.total}</td>
                <td className="px-2 py-2 text-green-700">{r.joined}</td>
                <td className="px-2 py-2 text-gray-500">{r.lost}</td>
                <td className="px-2 py-2 text-amber-600">{r.pending}</td>
                <td className="px-4 py-2 text-right"><Rate value={r.rate} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function ResultsTab() {
  const [month, setMonth] = useState(todayIso().slice(0, 7));
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api.get(`/leads/stats?month=${month}`)
      .then((r) => { if (alive) { setData(r.data.data); setError(""); } })
      .catch((e) => alive && setError(errText(e)));
    return () => { alive = false; };
  }, [month]);

  const t = data?.totals;
  const sources = {};
  (data?.leads_by_source || []).forEach((r) => {
    sources[r.source] = sources[r.source] || { total: 0, joined: 0 };
    sources[r.source].total += r.count;
    if (r.status === "JOINED") sources[r.source].joined += r.count;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={() => setMonth(shift(month, -1))} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700">‹</button>
        <div className="min-w-40 text-center font-semibold text-gray-800 dark:text-slate-100">{monthLabel(month)}</div>
        <button onClick={() => setMonth(shift(month, 1))} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700">›</button>
      </div>
      {error && <div className="rounded-xl bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: "Probniyga keldi", value: t.total, cls: "text-gray-800 dark:text-slate-100" },
              { label: "Qoldi", value: t.joined, cls: "text-green-600" },
              { label: "Qolmadi", value: t.lost, cls: "text-gray-500" },
              { label: "Kutilmoqda", value: t.pending, cls: "text-amber-600" },
            ].map((c) => (
              <div key={c.label} className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <div className="text-xs text-gray-500">{c.label}</div>
                <div className={`text-2xl font-bold ${c.cls}`}>{c.value}</div>
              </div>
            ))}
            <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-gray-500">Natija (qoldi / hal bo'lgan)</div>
              <div className="text-2xl"><Rate value={t.rate} /></div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <SummaryTable title="Kurslar bo'yicha" rows={data.by_course} />
            <SummaryTable title="Ustozlar bo'yicha" rows={data.by_teacher} />
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 dark:bg-slate-900 dark:border-slate-800 p-4">
            <div className="font-semibold text-gray-800 dark:text-slate-100 mb-1">Qo'ng'iroq qilish kerak ({data.call_list.length})</div>
            <div className="text-xs text-gray-500 mb-3">Probniydan 7 kundan ko'p o'tgan, lekin haqiqiy darsga kelmagan va hali hal qilinmagan</div>
            {data.call_list.length === 0 && <div className="text-sm text-gray-500">Hozircha yo'q</div>}
            <div className="space-y-2">
              {data.call_list.map((i) => (
                <div key={`${i.student?.id}-${i.group?.id}`} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-xl bg-white dark:bg-slate-800 px-3 py-2 border border-amber-100 dark:border-slate-700">
                  <div>
                    <div className="font-medium text-gray-800 dark:text-slate-100">{i.student?.full_name}</div>
                    <div className="text-xs text-gray-500">{i.course?.name} · {i.group?.name} · probniy {ddmm(i.trial_date)} ({i.days_since} kun oldin)</div>
                  </div>
                  <div className="text-sm sm:text-right">
                    {i.student?.phone && <a href={`tel:${i.student.phone}`} className="block text-[#1f39a1] dark:text-blue-300 font-medium">{prettyPhone(i.student.phone)}</a>}
                    {i.student?.parent_phone && <a href={`tel:${i.student.parent_phone}`} className="block text-xs text-gray-500">ota-ona: {prettyPhone(i.student.parent_phone)}</a>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <div className="px-4 py-3 font-semibold text-gray-800 dark:text-slate-100 border-b border-gray-100 dark:border-slate-800">Hamma probniylar</div>
            {data.items.length === 0 ? (
              <div className="px-4 py-4 text-sm text-gray-500">Bu oyda jurnalda "P" belgisi qo'yilmagan</div>
            ) : (
              <table className="w-full text-sm min-w-[700px]">
                <thead className="text-xs text-gray-500 bg-gray-50 dark:bg-slate-800/60">
                  <tr>
                    <th className="text-left px-4 py-2 font-medium">O'quvchi</th>
                    <th className="text-left px-2 py-2 font-medium">Guruh</th>
                    <th className="text-left px-2 py-2 font-medium">Ustoz</th>
                    <th className="px-2 py-2 font-medium">Probniy</th>
                    <th className="px-2 py-2 font-medium">Birinchi dars</th>
                    <th className="text-left px-4 py-2 font-medium">Natija</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((i) => (
                    <tr key={`${i.student?.id}-${i.group?.id}`} className="border-t border-gray-100 dark:border-slate-800">
                      <td className="px-4 py-2 text-gray-800 dark:text-slate-100">{i.student?.full_name}</td>
                      <td className="px-2 py-2">
                        {i.group ? <Link to={`/groups/${i.group.id}`} className="text-[#1f39a1] dark:text-blue-300">{i.group.name}</Link> : "—"}
                        <span className="block text-xs text-gray-500">{i.course?.name}</span>
                      </td>
                      <td className="px-2 py-2 text-gray-600 dark:text-slate-300">{i.teachers.map((x) => x.full_name).join(", ") || "—"}</td>
                      <td className="px-2 py-2 text-center">{ddmm(i.trial_date)}</td>
                      <td className="px-2 py-2 text-center">{i.first_real ? ddmm(i.first_real) : "—"}</td>
                      <td className="px-4 py-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${OUTCOME[i.outcome].cls}`}>{OUTCOME[i.outcome].text}</span>
                        {i.reason && <span className="block text-xs text-gray-500 mt-0.5">{i.reason}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {Object.keys(sources).length > 0 && (
            <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="font-semibold text-gray-800 dark:text-slate-100 mb-2">Shu oydagi arizalar qayerdan</div>
              <div className="flex flex-wrap gap-3 text-sm">
                {Object.entries(sources).map(([k, v]) => (
                  <span key={k} className="px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-800">
                    {sourceLabel(k)}: <b>{v.total}</b> <span className="text-green-600">({v.joined} qoldi)</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
