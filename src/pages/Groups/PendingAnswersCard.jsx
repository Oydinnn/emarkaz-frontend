// Tekshirilmagan uy vazifa javoblari: ustoz — o'z guruhlari, admin — hammasi
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/axios";

function ago(iso, now) {
  const h = Math.floor((now - new Date(iso).getTime()) / 3600e3);
  if (h < 1) return "1 soatdan kam";
  if (h < 24) return `${h} soat oldin`;
  return `${Math.floor(h / 24)} kun oldin`;
}

export default function PendingAnswersCard({ base = "/teacher/groups" }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let alive = true;
    api.get("/homework/pending-summary")
      .then((r) => alive && setData({ ...r.data?.data, now: Date.now() }))
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!data || !data.total) return null;
  return (
    <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold text-gray-800 dark:text-slate-100">
          📥 Tekshirilmagan javoblar: <span className="text-amber-700 dark:text-amber-400">{data.total} ta</span>
        </h2>
      </div>
      <div className="flex flex-wrap gap-2">
        {data.groups.map((g) => (
          <Link
            key={g.group_id}
            to={`${base}/${g.group_id}?tab=lessons&sub=homework`}
            className="rounded-xl border border-amber-100 bg-white px-3 py-2 text-sm hover:shadow dark:border-slate-700 dark:bg-slate-800"
          >
            <span className="font-medium text-gray-800 dark:text-slate-100">{g.group}</span>
            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{g.count} ta</span>
            <span className={`ml-2 text-xs ${data.now - new Date(g.oldest_at).getTime() > 48 * 3600e3 ? "font-semibold text-red-600" : "text-gray-500"}`}>
              eng eskisi {ago(g.oldest_at, data.now)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
