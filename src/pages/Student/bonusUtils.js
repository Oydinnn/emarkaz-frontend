// Bonus so'm: umumiy yordamchilar
import { useCallback, useEffect, useState } from "react";
import api from "../../services/axios";

export const fmtBonus = (n) => `${Number(n || 0).toLocaleString("ru-RU").replace(/,/g, " ")}`;

export const BADGES = {
  bronze: { icon: "🥉", label: "Bronza", hint: "5 ta dars ketma-ket" },
  silver: { icon: "🥈", label: "Kumush", hint: "10 ta dars ketma-ket" },
  gold: { icon: "🥇", label: "Oltin", hint: "20 ta dars ketma-ket" },
};

export const KIND_LABEL = {
  ATTENDANCE: "Dars",
  STREAK: "Ketma-ketlik",
  MONTH_PERFECT: "Oy bonusi",
  MONTH_PUNCTUAL: "Oy bonusi",
  MANUAL: "Qo'lda",
  PURCHASE: "Do'kon",
  EXAM: "Imtihon",
  HOMEWORK: "Uy ishi",
};

export const bonusDate = (iso) => {
  const [y, m, d] = new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }).split("-");
  return `${d}.${m}.${y}`;
};

export function useBonus(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(() => {
    return api
      .get(url)
      .then((r) => {
        setData(r.data?.data ?? null);
        setError(null);
      })
      .catch((e) => setError(e.response?.data?.message || "Bonusni yuklab bo'lmadi"));
  }, [url]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, error, reload: load };
}

