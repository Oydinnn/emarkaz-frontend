// Ustoz: bonus so'm balansi, do'kon, buyurtmalar va tarix
import { useCallback, useEffect, useState } from "react";
import api from "../../services/axios";
import { ORDER_STATUS, errText, fmtNum, shopDate, shopPhotoUrl } from "../shopUtils";
import ShopItemModal from "../Shop/ShopItemModal";

const KIND = {
  THANKS: "Rahmat",
  BIRTHDAY: "Tug'ilgan kun",
  MANUAL: "Administratsiya",
  ATTENDANCE: "Davomat",
  BEST: "Oyning ustozi",
  PURCHASE: "Do'kon",
};

export default function TeacherShop() {
  const [bonus, setBonus] = useState(null);
  const [items, setItems] = useState(null);
  const [orders, setOrders] = useState([]);
  const [view, setView] = useState(null);
  const [buy, setBuy] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = useCallback(() => {
    return Promise.all([
      api.get("/team/my-bonus").then((r) => setBonus(r.data.data)),
      api.get("/shop/items").then((r) => setItems(r.data.data || [])),
      api.get("/shop/my-orders").then((r) => setOrders(r.data.data || [])),
    ]).catch((e) => setMsg({ ok: false, text: errText(e, "Do'konni yuklab bo'lmadi") }));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const balance = bonus?.balance ?? 0;

  const confirmBuy = async () => {
    setBusy(true);
    try {
      const r = await api.post("/shop/orders", { item_id: buy.id });
      setMsg({ ok: true, text: r.data.message });
      setBuy(null);
      setView(null);
      await load();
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
      await load();
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Do'kon</h1>

      {/* Balans */}
      <div className="rounded-xl bg-gradient-to-r from-purple-500 to-[#1f39a1] text-white p-5 shadow-md">
        <p className="text-xs uppercase tracking-wide text-white/80">Mening bonus so'mlarim</p>
        <p className="text-3xl font-bold mt-1">💰 {bonus ? fmtNum(balance) : "…"}</p>
        <p className="text-[11px] text-white/80 mt-2">Bonus so'm faqat do'konda ishlaydi, oylikka qo'shilmaydi.</p>
      </div>
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-500"}`}>{msg.text}</p>}

      {/* Mahsulotlar */}
      <div>
        <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-3">Mahsulotlar</h2>
        {!items ? (
          <p className="text-sm text-gray-400">Yuklanmoqda...</p>
        ) : items.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-8 text-center text-gray-500">
            Ustozlar uchun mahsulotlar tez orada qo'shiladi.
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
                  className="flex flex-col cursor-pointer rounded-xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm transition hover:shadow-md hover:border-purple-300"
                >
                  <div className="aspect-square w-full overflow-hidden rounded-lg bg-gray-50 dark:bg-slate-800 flex items-center justify-center text-5xl">
                    {i.photo ? <img src={shopPhotoUrl(i.photo)} alt={i.name} className="h-full w-full object-contain" /> : "🎁"}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-gray-800 dark:text-white">{i.name}</p>
                  {i.description && <p className="text-xs text-gray-500 line-clamp-2">{i.description}</p>}
                  <p className="mt-1 text-base font-bold text-amber-600">💰 {fmtNum(i.price)}</p>
                  {i.stock !== null && <p className="text-[11px] text-gray-400">{soldOut ? "Tugagan" : `Qoldi: ${i.stock} ta`}</p>}
                  <div className="mt-auto pt-2">
                    <button
                      type="button"
                      disabled={soldOut || need > 0 || !bonus}
                      onClick={(e) => {
                        e.stopPropagation();
                        setBuy(i);
                      }}
                      className="w-full rounded-lg bg-[#1f39a1] px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:bg-gray-200 disabled:text-gray-500"
                    >
                      {soldOut ? "Tugagan" : need > 0 ? `Yana ${fmtNum(need)} kerak` : "Sotib olish"}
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
                      {fmtNum(o.price)} bonus so'm · {shopDate(o.created_at)}
                      {o.cancel_reason && o.cancelled_by !== "TEACHER" ? ` · ${o.cancel_reason}` : ""}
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
            {(bonus?.rules || []).map((r) => (
              <li key={r.text} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-gray-600 dark:text-gray-300">{r.text}</span>
                <span className="shrink-0 font-semibold text-emerald-600">+{fmtNum(r.amount)}</span>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 text-sm">
              <span className="text-gray-600 dark:text-gray-300">Administratsiyadan rag'bat</span>
              <span className="shrink-0 font-semibold text-emerald-600">istalgan</span>
            </li>
          </ul>
          <p className="text-[11px] text-gray-400 mt-3">
            Oylik bonuslar har oyning 1-kuni o'tgan oy uchun beriladi (kamida 8 ta dars o'tilgan bo'lsa).
          </p>
        </div>

        {/* Tarix */}
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm p-5">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-1">Tarix</h2>
          <div className="max-h-96 overflow-y-auto">
            {!bonus?.history?.length ? (
              <p className="text-sm text-gray-400 py-4 text-center">Hali bonus yo'q. Hamkasblaringiz rahmat aytsa, bonus tushadi!</p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-slate-800">
                {bonus.history.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm text-gray-700 dark:text-gray-200 break-words">{h.note || KIND[h.kind]}</p>
                      <p className="text-[11px] text-gray-400">
                        {KIND[h.kind]} · {shopDate(h.created_at).slice(0, 10)}
                      </p>
                    </div>
                    <span className={`shrink-0 text-sm font-bold ${h.amount >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                      {h.amount >= 0 ? "+" : "−"}
                      {fmtNum(Math.abs(h.amount))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {view && !buy && (
        <ShopItemModal item={view} balance={balance} ready={!!bonus} onBuy={setBuy} onClose={() => setView(null)} />
      )}

      {/* Tasdiqlash */}
      {buy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => !busy && setBuy(null)}>
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 p-5 shadow-xl text-center" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto h-40 w-40 overflow-hidden rounded-lg bg-gray-50 flex items-center justify-center text-4xl">
              {buy.photo ? <img src={shopPhotoUrl(buy.photo)} alt="" className="h-full w-full object-contain" /> : "🎁"}
            </div>
            <p className="mt-3 text-base font-semibold text-gray-800 dark:text-white">{buy.name}</p>
            <p className="text-sm text-gray-500">
              {fmtNum(buy.price)} bonus so'm. Qoladi: {fmtNum(balance - buy.price)}
            </p>
            <p className="mt-1 text-sm font-medium text-gray-700 dark:text-gray-300">Sotib olasizmi?</p>
            <div className="mt-4 flex gap-2">
              <button type="button" disabled={busy} onClick={() => setBuy(null)} className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600">
                Yo'q
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={confirmBuy}
                className="flex-1 rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {busy ? "..." : "Ha, sotib olaman"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
