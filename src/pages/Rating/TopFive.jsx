// "Oyning top-5 talabasi" kartasi — admin, ustoz va talaba bosh sahifalarida
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/axios";
import WinnerBadges from "./WinnerBadges";
import { MEDAL, fmtScore, photoUrl } from "./ratingUtils";

export default function TopFive({ ratingLink, highlightId }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let off = false;
    api
      .get("/bonus/top")
      .then((r) => !off && setData(r.data))
      .catch(() => !off && setData({ data: [] }));
    return () => {
      off = true;
    };
  }, []);
  if (!data) return null;

  return (
    <div className="mb-6 rounded-xl border border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h3 className="text-base font-semibold text-gray-800 dark:text-white">
          🏆 Oyning top-5 talabasi <span className="text-sm font-normal text-gray-400">· {data.label}</span>
        </h3>
        {ratingLink && (
          <Link to={ratingLink} className="text-xs font-medium text-[#1f39a1] dark:text-blue-400 hover:underline">
            To'liq reyting →
          </Link>
        )}
      </div>
      {!data.data?.length ? (
        <p className="text-sm text-gray-400">Bu oy hali ball yig'ilmagan. Birinchi bo'ling!</p>
      ) : (
        <ol className="space-y-2">
          {data.data.map((r) => (
            <li
              key={r.student_id}
              className={`flex items-center gap-3 rounded-lg px-2 py-1.5 ${
                r.student_id === highlightId ? "bg-amber-50 dark:bg-slate-700" : ""
              }`}
            >
              <span className="w-7 text-center text-lg">{MEDAL[r.rank] || <span className="text-sm text-gray-500">{r.rank}</span>}</span>
              {r.photo ? (
                <img src={photoUrl(r.photo)} alt="" className="h-8 w-8 rounded-full object-cover" />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eef2ff] text-sm font-bold text-[#1f39a1]">
                  {r.full_name?.charAt(0)?.toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-800 dark:text-white">{r.full_name}</p>
                <p className="truncate text-[11px] text-gray-400">{r.courses.join(", ")}</p>
                <WinnerBadges badges={r.badges} max={1} />
              </div>
              <span className="text-sm font-bold text-amber-600">{fmtScore(r.score)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
