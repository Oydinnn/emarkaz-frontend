// Reyting sahifasi: Guruhim / Kursim / Filial × Haftalik / Oylik / Umumiy
import { useEffect, useState } from "react";
import api from "../../services/axios";
import WinnerBadges from "./WinnerBadges";
import { MEDAL, fmtScore, photoUrl } from "./ratingUtils";

const SCOPES = [
  ["group", "Guruh bo'yicha"],
  ["course", "Kurs bo'yicha"],
  ["branch", "Filial bo'yicha"],
];
const PERIODS = [
  ["week", "Haftalik"],
  ["month", "Oylik"],
  ["all", "Umumiy"],
];

function Avatar({ r }) {
  return r.photo ? (
    <img src={photoUrl(r.photo)} alt="" className="h-9 w-9 rounded-full object-cover" />
  ) : (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#eef2ff] text-sm font-bold text-[#1f39a1]">
      {r.full_name?.charAt(0)?.toUpperCase()}
    </span>
  );
}

function Row({ r, me }) {
  return (
    <tr className={`border-t border-gray-100 dark:border-slate-800 ${me ? "bg-amber-50 dark:bg-slate-800" : ""}`}>
      <td className="px-4 py-3 text-center text-lg w-16">
        {(r.score > 0 && MEDAL[r.rank]) || <span className="text-sm font-semibold text-gray-500">{r.rank}</span>}
      </td>
      <td className="px-2 py-3">
        <div className="flex items-center gap-3">
          <Avatar r={r} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-800 dark:text-white">
              {r.full_name}
              {me && <span className="ml-1.5 text-xs font-medium text-amber-600">(siz)</span>}
            </p>
            <WinnerBadges badges={r.badges} />
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-xs text-gray-500 hidden sm:table-cell">{r.courses.join(", ")}</td>
      <td className="px-4 py-3 text-right text-sm font-bold text-amber-600 whitespace-nowrap">{fmtScore(r.score)}</td>
    </tr>
  );
}

export default function RatingView({ title = "Reyting" }) {
  const [scope, setScope] = useState("group");
  const [period, setPeriod] = useState("month");
  const [groupId, setGroupId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let off = false;
    const p = new URLSearchParams({ scope, period });
    if (scope === "group" && groupId) p.set("group_id", groupId);
    if (scope === "course" && courseId) p.set("course_id", courseId);
    api
      .get(`/bonus/rating?${p}`)
      .then((r) => {
        if (off) return;
        setData(r.data.data);
        setError(null);
      })
      .catch((e) => !off && setError(e.response?.data?.message || "Reytingni yuklab bo'lmadi"));
    return () => {
      off = true;
    };
  }, [scope, period, groupId, courseId]);

  const meInTop = data?.me && data.rows.some((r) => r.student_id === data.me.student_id);
  const btn = (active) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      active ? "bg-[#1f39a1] text-white" : "bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50"
    }`;

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-slate-950">
      <div className="p-4 sm:p-6 space-y-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#4a5568] dark:text-white">{title}</h1>
          <p className="text-sm text-gray-500 mt-1">
            Ball — davr ichida yig'ilgan bonus so'm. Do'kondagi xaridlar ballni kamaytirmaydi.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SCOPES.map(([k, l]) => (
            <button key={k} type="button" className={btn(scope === k)} onClick={() => setScope(k)}>
              {l}
            </button>
          ))}
          <span className="mx-1 hidden sm:inline-block w-px bg-gray-200" />
          {PERIODS.map(([k, l]) => (
            <button key={k} type="button" className={btn(period === k)} onClick={() => setPeriod(k)}>
              {l}
            </button>
          ))}
        </div>

        {scope === "group" && data?.options?.length > 1 && (
          <select
            value={data.group_id || ""}
            onChange={(e) => setGroupId(e.target.value)}
            className="rounded-lg border border-gray-200 dark:border-slate-700 dark:bg-slate-900 px-3 py-2 text-sm"
          >
            {data.options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} · {o.course}
              </option>
            ))}
          </select>
        )}
        {scope === "course" && data?.courses?.length > 1 && (
          <select
            value={data.course_id || ""}
            onChange={(e) => setCourseId(e.target.value)}
            className="rounded-lg border border-gray-200 dark:border-slate-700 dark:bg-slate-900 px-3 py-2 text-sm"
          >
            {data.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="overflow-hidden rounded-xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between px-4 py-3 bg-[#f0f4ff] dark:bg-slate-800">
            <p className="text-sm font-semibold text-[#1f39a1] dark:text-blue-400">{data?.label || "…"}</p>
            {data && <p className="text-xs text-gray-500">{data.total} ta talaba</p>}
          </div>
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs text-gray-500">
                <th className="px-4 py-2 text-center">O'rin</th>
                <th className="px-2 py-2">Ism-familiya</th>
                <th className="px-4 py-2 hidden sm:table-cell">Kurs</th>
                <th className="px-4 py-2 text-right">Ball</th>
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-sm text-gray-400">Yuklanmoqda...</td>
                </tr>
              ) : data.rows.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-sm text-gray-400">Hali ma'lumot yo'q</td>
                </tr>
              ) : (
                data.rows.map((r) => <Row key={r.student_id} r={r} me={data.me?.student_id === r.student_id} />)
              )}
            </tbody>
          </table>
          {data?.me && !meInTop && (
            <table className="w-full border-t-2 border-dashed border-amber-200">
              <tbody>
                <Row r={data.me} me />
              </tbody>
            </table>
          )}
        </div>
        {data?.me && (
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Siz: <b>{data.me.rank}-o'rin</b> · {fmtScore(data.me.score)} ball ({data.total} ta talaba orasida)
          </p>
        )}
      </div>
    </div>
  );
}
