// Do'kon: mahsulot sahifasi (katta rasm, tavsif, narx). Talaba va ustoz uchun umumiy
import { fmtNum, shopPhotoUrl } from "../shopUtils";

export default function ShopItemModal({ item, balance, ready, onBuy, onClose }) {
  const soldOut = item.stock !== null && item.stock <= 0;
  const need = item.price - balance;
  const canBuy = ready && !soldOut && need <= 0;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6" onClick={onClose}>
      <div
        className="relative w-full max-w-2xl max-h-[95vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 h-9 w-9 rounded-full bg-white/90 dark:bg-slate-800 text-gray-500 shadow hover:text-gray-800 text-xl leading-none"
          aria-label="Yopish"
        >
          ×
        </button>
        <div className="flex items-center justify-center bg-white dark:bg-slate-800 rounded-t-2xl p-4 h-[45vh] sm:h-[55vh] text-7xl">
          {item.photo ? <img src={shopPhotoUrl(item.photo)} alt={item.name} className="h-full w-full object-contain" /> : "🎁"}
        </div>
        <div className="p-5 sm:p-6 space-y-3">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">{item.name}</h2>
          {item.description && (
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 whitespace-pre-line">{item.description}</p>
          )}
          <p className="text-lg font-bold text-amber-600">Narxi: 💰 {fmtNum(item.price)} bonus so'm</p>
          {item.stock !== null && <p className="text-sm text-gray-500">{soldOut ? "Tugagan" : `Qoldi: ${item.stock} ta`}</p>}
          {ready && !soldOut && (
            <span
              className={`inline-block rounded-lg px-3 py-1.5 text-sm font-medium ${
                need <= 0 ? "bg-emerald-500 text-white" : "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-300"
              }`}
            >
              {need <= 0 ? "✓ Bonusingiz yetarli" : `Yana ${fmtNum(need)} bonus so'm kerak`}
            </span>
          )}
          <div className="pt-1">
            <button
              type="button"
              disabled={!canBuy}
              onClick={() => onBuy(item)}
              className="rounded-lg bg-[#1f39a1] px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:bg-gray-200 disabled:text-gray-500"
            >
              {soldOut ? "Tugagan" : "Sotib olish"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
