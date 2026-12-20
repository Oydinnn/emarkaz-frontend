// Admin: o'tgan oy g'oliblari (har kursning 1-o'rni). Sovg'ani admin o'zi beradi
import { useEffect, useState } from "react";
import api from "../../services/axios";
import { fmtScore } from "./ratingUtils";

export default function LastMonthWinners() {
  const [data, setData] = useState(null);
  useEffect(() => {
    let off = false;
    api
      .get("/bonus/winners/last-month")
      .then((r) => !off && setData(r.data))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, []);
  if (!data?.data?.length) return null;
  return (
    <div className="mb-6 rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-slate-800 dark:to-slate-800 p-4 sm:p-5">
      <h3 className="text-base font-semibold text-gray-800 dark:text-white">🏆 {data.label} g'oliblari (har kurs bo'yicha)</h3>
      <ul className="mt-2 space-y-1">
        {data.data.map((w) => (
          <li key={`${w.course}-${w.student_id}`} className="text-sm text-gray-700 dark:text-gray-200">
            <b>{w.course}</b>: {w.full_name} — {fmtScore(w.score)} ball
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-gray-500">
        Xohlasangiz, talaba profilidagi "Bonus so'm → + Berish" orqali sovg'a qilishingiz mumkin.
      </p>
    </div>
  );
}
