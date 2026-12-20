import { useLanguage } from "../../contexts/LanguageContext";
import StorefrontIcon from "@mui/icons-material/Storefront";
import { BonusHistory } from "./BonusPanel";
import { BADGES, fmtBonus, useBonus } from "./bonusUtils";

export default function StudentShop() {
  const { t } = useLanguage();
  const { data, error } = useBonus("/bonus/my");
  const st = data?.streak || {};
  const badge = st.badge ? BADGES[st.badge] : null;

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-slate-950 transition-colors duration-300">
      <div className="p-4 sm:p-6 space-y-5">
        <h1 className="text-xl sm:text-2xl font-bold text-[#4a5568] dark:text-white">
          {t("student_shop") || "Do`kon"}
        </h1>

        {/* Balans */}
        <div className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-white p-5 shadow-md">
          <p className="text-xs uppercase tracking-wide text-white/80">Mening bonus so'mlarim</p>
          <p className="text-3xl font-bold mt-1">💰 {data ? fmtBonus(data.balance) : "…"}</p>
          <p className="text-sm text-white/90 mt-1">
            🔥 {st.current || 0} dars ketma-ket
            {badge ? ` · ${badge.icon} ${badge.label} nishon` : ""}
            {st.best > (st.current || 0) ? ` · rekord: ${st.best}` : ""}
          </p>
          <p className="text-[11px] text-white/80 mt-2">
            Bonus so'm faqat do'konda ishlaydi, oylik to'lovga o'tmaydi.
          </p>
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Qoidalar */}
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm p-5">
            <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-3">Qanday yig'iladi?</h2>
            <ul className="space-y-2">
              {(data?.rules || []).map((r) => (
                <li key={r.text} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-gray-600 dark:text-gray-300">{r.text}</span>
                  <span className="shrink-0 font-semibold text-emerald-600">+{fmtBonus(r.amount)}</span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-gray-400 mt-3">
              Sababli kelmaslik ketma-ketlikni buzmaydi. Probniy darsga bonus berilmaydi.
            </p>
          </div>

          {/* Tarix */}
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm p-5">
            <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-1">Tarix</h2>
            <div className="max-h-96 overflow-y-auto">
              <BonusHistory history={data?.history} />
            </div>
          </div>
        </div>

        {/* Mahsulotlar — keyingi bosqich */}
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm p-10 text-center">
          <StorefrontIcon className="text-gray-300 dark:text-gray-600 mx-auto mb-3" style={{ fontSize: 56 }} />
          <p className="text-gray-500 dark:text-gray-400">
            Mahsulotlar tez orada qo'shiladi. Hozircha bonus so'm yig'ishda davom eting!
          </p>
        </div>
      </div>
    </div>
  );
}
