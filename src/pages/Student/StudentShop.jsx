import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "../../contexts/LanguageContext";
import api from "../../services/axios";
import { BonusHistory } from "./BonusPanel";
import { BADGES, fmtBonus, useBonus } from "./bonusUtils";
import { ORDER_STATUS, errText, shopDate, shopPhotoUrl } from "../shopUtils";

export default function StudentShop() {
  const { t } = useLanguage();
  const { data, error, reload } = useBonus("/bonus/my");
  const [items, setItems] = useState(null);
  const [orders, setOrders] = useState([]);
  const [buy, setBuy] = useState(null);
  const [view, setView] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const loadShop = useCallback(() => {
    return Promise.all([
      api.get("/shop/items").then((r) => setItems(r.data.data || [])),
      api.get("/shop/my-orders").then((r) => setOrders(r.data.data || [])),
    ]).catch((e) => setMsg({ ok: false, text: errText(e, "Do'konni yuklab bo'lmadi") }));
  }, []);
  useEffect(() => {
    loadShop();
  }, [loadShop]);

  const balance = data?.balance ?? 0;
  const st = data?.streak || {};
  const badge = st.badge ? BADGES[st.badge] : null;

  const confirmBuy = async () => {
    setBusy(true);
    try {
      const r = await api.post("/shop/orders", { item_id: buy.id });
      setMsg({ ok: true, text: r.data.message });
      setBuy(null);
      setView(null);
      await Promise.all([reload(), loadShop()]);
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
      setBuy(null);
    } finally {
      setBusy(false);
    }
  };

  const cancelOrder = async (o) => {
    if (!window.confirm(`"${o.item.name}" buyurtmasini bekor qilasizmi? Bonus qaytariladi.`)) return;
    try {
      const r = await api.patch(`/shop/my-orders/${o.id}/cancel`);
      setMsg({ ok: true, text: r.data.message });
      await Promise.all([reload(), loadShop()]);
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-slate-950 transition-colors duration-300">
      <div className="p-4 sm:p-6 space-y-5">
        <h1 className="text-xl sm:text-2xl font-bold text-[#4a5568] dark:text-white">{t("student_shop") || "Do`kon"}</h1>

        {/* Balans */}
        <div className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-white p-5 shadow-md">
          <p className="text-xs uppercase tracking-wide text-white/80">Mening bonus so'mlarim</p>
          <p className="text-3xl font-bold mt-1">💰 {data ? fmtBonus(balance) : "…"}</p>
          <p className="text-sm text-white/90 mt-1">
            🔥 {st.current || 0} dars ketma-ket
            {badge ? ` · ${badge.icon} ${badge.label} nishon` : ""}
            {st.best > (st.current || 0) ? ` · rekord: ${st.best}` : ""}
          </p>
          <p className="text-[11px] text-white/80 mt-2">Bonus so'm faqat do'konda ishlaydi, oylik to'lovga o'tmaydi.</p>
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
        {msg && <p className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-500"}`}>{msg.text}</p>}

        {/* Mahsulotlar */}
        <div>
          <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-3">Mahsulotlar</h2>
          {!items ? (
            <p className="text-sm text-gray-400">Yuklanmoqda...</p>
          ) : items.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-8 text-center text-gray-500">
              Mahsulotlar tez orada qo'shiladi. Hozircha bonus so'm yig'ishda davom eting!
            </div>
          ) : (
            <div className="grid gap-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {items.map((i) => {
                const soldOut = i.stock !== null && i.stock <= 0;
                const need = i.price - balance;
                return (
                  <div
                    key={i.id}
                    onClick={() => setView(i)}
                    className="flex flex-col cursor-pointer rounded-xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm transition hover:shadow-md hover:border-amber-300"
                  >
                    <div className="aspect-square w-full overflow-hidden rounded-lg bg-gray-50 dark:bg-slate-800 flex items-center justify-center text-5xl">
                      {i.photo ? <img src={shopPhotoUrl(i.photo)} alt={i.name} className="h-full w-full object-contain" /> : "🎁"}
                    </div>
                    <p className="mt-2 text-sm font-semibold text-gray-800 dark:text-white">{i.name}</p>
                    {i.description && <p className="text-xs text-gray-500 line-clamp-2">{i.description}</p>}
                    <p className="mt-1 text-base font-bold text-amber-600">💰 {fmtBonus(i.price)}</p>
                    {i.stock !== null && (
                      <p className="text-[11px] text-gray-400">{soldOut ? "Tugagan" : `Qoldi: ${i.stock} ta`}</p>
                    )}
                    <div className="mt-auto pt-2">
                      <button
                        type="button"
                        disabled={soldOut || need > 0 || !data}
                        onClick={(e) => {
                          e.stopPropagation();
                          setBuy(i);
                        }}
                        className="w-full rounded-lg bg-[#1f39a1] px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:bg-gray-200 disabled:text-gray-500"
                      >
                        {soldOut ? "Tugagan" : need > 0 ? `Yana ${fmtBonus(need)} kerak` : "Sotib olish"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Buyurtmalarim */}
        {orders.length > 0 && (
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm p-5">
            <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-2">Mening buyurtmalarim</h2>
            <ul className="divide-y divide-gray-100 dark:divide-slate-800">
              {orders.map((o) => {
                const s = ORDER_STATUS[o.status];
                return (
                  <li key={o.id} className="flex flex-wrap items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{o.item.name}</p>
                      <p className="text-[11px] text-gray-400">
                        {fmtBonus(o.price)} bonus so'm · {shopDate(o.created_at)}
                        {o.cancel_reason && o.cancelled_by !== "STUDENT" ? ` · ${o.cancel_reason}` : ""}
                      </p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.cls}`}>
                      {s.icon} {s.label}
                    </span>
                    {o.status === "PENDING" && (
                      <button type="button" onClick={() => cancelOrder(o)} className="text-xs text-red-500 hover:underline">
                        Bekor qilish
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-[11px] text-gray-400">Kutilayotgan mahsulotni markaz administratoridan olasiz.</p>
          </div>
        )}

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
            <p className="text-[11px] text-gray-400 mt-3">Sababli kelmaslik ketma-ketlikni buzmaydi. Probniy darsga bonus berilmaydi.</p>
          </div>

          {/* Tarix */}
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm p-5">
            <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-1">Tarix</h2>
            <div className="max-h-96 overflow-y-auto">
              <BonusHistory history={data?.history} />
            </div>
          </div>
        </div>
      </div>

      {/* Mahsulot sahifasi */}
      {view && !buy && (() => {
        const soldOut = view.stock !== null && view.stock <= 0;
        const need = view.price - balance;
        const canBuy = !!data && !soldOut && need <= 0;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6" onClick={() => setView(null)}>
            <div
              className="relative w-full max-w-2xl max-h-[95vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setView(null)}
                className="absolute right-3 top-3 z-10 h-9 w-9 rounded-full bg-white/90 dark:bg-slate-800 text-gray-500 shadow hover:text-gray-800 text-xl leading-none"
                aria-label="Yopish"
              >
                ×
              </button>
              <div className="flex items-center justify-center bg-white dark:bg-slate-800 rounded-t-2xl p-4 h-[45vh] sm:h-[55vh] text-7xl">
                {view.photo ? (
                  <img src={shopPhotoUrl(view.photo)} alt={view.name} className="h-full w-full object-contain" />
                ) : (
                  "🎁"
                )}
              </div>
              <div className="p-5 sm:p-6 space-y-3">
                <h2 className="text-xl font-bold text-gray-800 dark:text-white">{view.name}</h2>
                {view.description && (
                  <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 whitespace-pre-line">{view.description}</p>
                )}
                <p className="text-lg font-bold text-amber-600">Narxi: 💰 {fmtBonus(view.price)} bonus so'm</p>
                {view.stock !== null && (
                  <p className="text-sm text-gray-500">{soldOut ? "Tugagan" : `Qoldi: ${view.stock} ta`}</p>
                )}
                {data && !soldOut && (
                  <span
                    className={`inline-block rounded-lg px-3 py-1.5 text-sm font-medium ${
                      need <= 0 ? "bg-emerald-500 text-white" : "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-300"
                    }`}
                  >
                    {need <= 0 ? "✓ Bonusingiz yetarli" : `Yana ${fmtBonus(need)} bonus so'm kerak`}
                  </span>
                )}
                <div className="pt-1">
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => setBuy(view)}
                    className="rounded-lg bg-[#1f39a1] px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:bg-gray-200 disabled:text-gray-500"
                  >
                    {soldOut ? "Tugagan" : "Sotib olish"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Tasdiqlash */}
      {buy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => !busy && setBuy(null)}>
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 p-5 shadow-xl text-center" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto h-40 w-40 overflow-hidden rounded-lg bg-gray-50 flex items-center justify-center text-4xl">
              {buy.photo ? <img src={shopPhotoUrl(buy.photo)} alt="" className="h-full w-full object-contain" /> : "🎁"}
            </div>
            <p className="mt-3 text-base font-semibold text-gray-800 dark:text-white">{buy.name}</p>
            <p className="text-sm text-gray-500">
              {fmtBonus(buy.price)} bonus so'm. Qoladi: {fmtBonus(balance - buy.price)}
            </p>
            <p className="mt-1 text-sm font-medium text-gray-700 dark:text-gray-300">Sotib olasizmi?</p>
            <div className="mt-4 flex gap-2">
              <button type="button" disabled={busy} onClick={() => setBuy(null)} className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600">
                Yo'q
              </button>
              <button type="button" disabled={busy} onClick={confirmBuy}
                className="flex-1 rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
                {busy ? "..." : "Ha, sotib olaman"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
