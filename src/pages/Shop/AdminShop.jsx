// Admin: Do'kon — buyurtmalar va mahsulotlar (narxi bonus so'mda)
import { useCallback, useEffect, useState } from "react";
import api from "../../services/axios";
import { ORDER_STATUS, errText, fmtNum, shopDate, shopPhotoUrl, AUDIENCE, buyerOf } from "../shopUtils";

const EMPTY = { id: null, name: "", description: "", price: "", stock: "", is_active: true, audience: "STUDENT", file: null, photo: null };

function ItemModal({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const preview = form.file ? URL.createObjectURL(form.file) : shopPhotoUrl(form.photo);

  const save = async () => {
    if (form.name.trim().length < 2) return setErr("Nomini yozing");
    if (!(parseInt(form.price, 10) > 0)) return setErr("Narxni kiriting");
    setSaving(true);
    setErr(null);
    const fd = new FormData();
    fd.append("name", form.name.trim());
    fd.append("description", form.description || "");
    fd.append("price", String(parseInt(form.price, 10)));
    fd.append("stock", form.stock === "" ? "" : String(parseInt(form.stock, 10)));
    fd.append("is_active", form.is_active ? "true" : "false");
    fd.append("audience", form.audience || "STUDENT");
    if (form.file) fd.append("photo", form.file);
    try {
      if (form.id) await api.patch(`/shop/admin/items/${form.id}`, fd);
      else await api.post("/shop/admin/items", fd);
      onSaved();
    } catch (e) {
      setErr(errText(e));
    } finally {
      setSaving(false);
    }
  };

  const input = "w-full rounded-lg border border-gray-200 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-sm";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-base font-semibold text-gray-800 dark:text-white">
          {form.id ? "Mahsulotni tahrirlash" : "Yangi mahsulot"}
        </h3>
        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-50 dark:bg-slate-800 flex items-center justify-center text-2xl">
              {preview ? <img src={preview} alt="" className="h-full w-full object-contain" /> : "🎁"}
            </div>
            <label className="cursor-pointer rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-600 hover:bg-gray-50">
              Rasm tanlash
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })}
              />
            </label>
          </div>
          <input className={input} placeholder="Nomi, masalan: Ruchka" value={form.name} maxLength={80}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <textarea className={input} rows={2} placeholder="Tavsif (ixtiyoriy)" value={form.description || ""} maxLength={300}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-gray-500">
              Narxi (bonus so'm)
              <input type="number" min="1" className={`${input} mt-1`} value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </label>
            <label className="text-xs text-gray-500">
              Soni (bo'sh — cheklanmagan)
              <input type="number" min="0" className={`${input} mt-1`} value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            </label>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Kimlar uchun</p>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(AUDIENCE).map(([k, a]) => (
                <button key={k} type="button" onClick={() => setForm({ ...form, audience: k })}
                  className={`rounded-lg border px-2 py-2 text-sm ${form.audience === k ? "border-[#1f39a1] bg-blue-50 text-[#1f39a1] font-medium" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                  {a.icon} {a.label}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            Sotuvda (tanlanganlarga ko'rinadi)
          </label>
        </div>
        {err && <p className="mt-3 text-xs text-red-500">{err}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600">
            Bekor
          </button>
          <button type="button" disabled={saving} onClick={save}
            className="rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60">
            {saving ? "Saqlanmoqda..." : "Saqlash"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Orders() {
  const [status, setStatus] = useState("PENDING");
  const [rows, setRows] = useState(null);
  const [pending, setPending] = useState(0);
  const [msg, setMsg] = useState(null);
  const [cancelFor, setCancelFor] = useState(null);
  const [reason, setReason] = useState("");

  const load = useCallback(() => {
    return api
      .get(`/shop/admin/orders${status ? `?status=${status}` : ""}`)
      .then((r) => {
        setRows(r.data.data || []);
        setPending(r.data.pending || 0);
        window.dispatchEvent(new Event("shop:changed"));
      })
      .catch((e) => setMsg({ ok: false, text: errText(e) }));
  }, [status]);
  useEffect(() => {
    load();
  }, [load]);

  const deliver = async (o) => {
    if (!window.confirm(`${buyerOf(o).full_name}ga "${o.item.name}" berildimi?`)) return;
    try {
      const r = await api.patch(`/shop/admin/orders/${o.id}/deliver`);
      setMsg({ ok: true, text: r.data.message });
      load();
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
    }
  };
  const cancel = async () => {
    try {
      const r = await api.patch(`/shop/admin/orders/${cancelFor.id}/cancel`, { reason });
      setMsg({ ok: true, text: r.data.message });
      setCancelFor(null);
      setReason("");
      load();
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
    }
  };

  const tabs = [
    ["PENDING", `Kutilmoqda${pending ? ` (${pending})` : ""}`],
    ["DELIVERED", "Berilgan"],
    ["CANCELLED", "Bekor qilingan"],
    ["", "Hammasi"],
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        {tabs.map(([k, label]) => (
          <button key={k || "all"} type="button" onClick={() => setStatus(k)}
            className={`rounded-lg px-3 py-1.5 text-sm ${status === k ? "bg-[#1f39a1] text-white" : "border border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
            {label}
          </button>
        ))}
      </div>
      {msg && <p className={`mb-3 text-sm ${msg.ok ? "text-emerald-600" : "text-red-500"}`}>{msg.text}</p>}
      {!rows ? (
        <p className="text-sm text-gray-400">Yuklanmoqda...</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-gray-400 py-8 text-center">Buyurtma yo'q</p>
      ) : (
        <div className="divide-y divide-gray-100 dark:divide-slate-800 rounded-xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900">
          {rows.map((o) => {
            const st = ORDER_STATUS[o.status];
            return (
              <div key={o.id} className="flex flex-wrap items-center gap-3 p-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-50 flex items-center justify-center">
                  {o.item.photo ? <img src={shopPhotoUrl(o.item.photo)} alt="" className="h-full w-full object-contain" /> : "🎁"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-800 dark:text-white">
                    {buyerOf(o).full_name}
                    {buyerOf(o).isTeacher && (
                      <span className="ml-2 rounded bg-purple-50 px-1.5 py-0.5 text-[11px] font-medium text-purple-700">Ustoz</span>
                    )}
                  </p>
                  <p className="text-xs text-gray-500">
                    {o.item.name} · {fmtNum(o.price)} bonus so'm · {shopDate(o.created_at)}
                  </p>
                  {o.cancel_reason && <p className="text-xs text-gray-400">Sabab: {o.cancel_reason}</p>}
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${st.cls}`}>
                  {st.icon} {st.label}
                </span>
                {o.status === "PENDING" && (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => deliver(o)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700">
                      ✅ Berildi
                    </button>
                    <button type="button" onClick={() => setCancelFor(o)}
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">
                      Bekor qilish
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {cancelFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setCancelFor(null)}>
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-gray-800">Buyurtmani bekor qilish</h3>
            <p className="mt-1 text-xs text-gray-500">
              {buyerOf(cancelFor).full_name} · {cancelFor.item.name}. {fmtNum(cancelFor.price)} bonus so'm{" "}
              {buyerOf(cancelFor).isTeacher ? "ustozga" : "talabaga"} qaytadi.
            </p>
            <input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200}
              placeholder="Sabab, masalan: mahsulot tugadi"
              className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setCancelFor(null)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600">
                Yopish
              </button>
              <button type="button" disabled={reason.trim().length < 3} onClick={cancel}
                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-50">
                Bekor qilish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Items() {
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState(null);
  const load = useCallback(() => {
    return api
      .get("/shop/admin/items")
      .then((r) => setRows(r.data.data || []))
      .catch((e) => setErr(errText(e)));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <button type="button" onClick={() => setEdit({ ...EMPTY })}
        className="mb-4 rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">
        + Mahsulot qo'shish
      </button>
      {err && <p className="text-sm text-red-500">{err}</p>}
      {!rows ? (
        <p className="text-sm text-gray-400">Yuklanmoqda...</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-gray-400 py-8 text-center">Hali mahsulot yo'q</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((i) => (
            <div key={i.id} className={`rounded-xl border bg-white dark:bg-slate-900 p-3 ${i.is_active ? "border-gray-100" : "border-dashed border-gray-300 opacity-60"}`}>
              <div className="aspect-square w-full overflow-hidden rounded-lg bg-gray-50 flex items-center justify-center text-4xl">
                {i.photo ? <img src={shopPhotoUrl(i.photo)} alt="" className="h-full w-full object-contain" /> : "🎁"}
              </div>
              <p className="mt-2 text-sm font-semibold text-gray-800 dark:text-white">{i.name}</p>
              <span className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-medium ${(AUDIENCE[i.audience] || AUDIENCE.STUDENT).cls}`}>
                {(AUDIENCE[i.audience] || AUDIENCE.STUDENT).icon} {(AUDIENCE[i.audience] || AUDIENCE.STUDENT).label}
              </span>
              <p className="text-sm font-bold text-amber-600">💰 {fmtNum(i.price)}</p>
              <p className="text-xs text-gray-500">
                {i.stock === null ? "Cheklanmagan" : `Qoldi: ${i.stock} ta`} · Sotilgan: {i.sold}
                {!i.is_active && " · yashirin"}
              </p>
              <button type="button"
                onClick={() => setEdit({ ...EMPTY, ...i, description: i.description || "", stock: i.stock === null ? "" : String(i.stock), price: String(i.price), file: null })}
                className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50">
                Tahrirlash
              </button>
            </div>
          ))}
        </div>
      )}
      {edit && (
        <ItemModal
          initial={edit}
          onClose={() => setEdit(null)}
          onSaved={() => {
            setEdit(null);
            load();
          }}
        />
      )}
    </div>
  );
}

export default function AdminShop() {
  const [tab, setTab] = useState("orders");
  return (
    <div className="p-4 sm:p-6">
      <h1 className="text-xl sm:text-2xl font-bold text-[#4a5568] dark:text-white">Do'kon</h1>
      <p className="text-sm text-gray-500 mt-1 mb-5">Talabalar va ustozlar bonus so'mga xarid qiladi. Bonus buyurtma paytida ayriladi.</p>
      <div className="mb-5 flex gap-6 border-b border-gray-200 dark:border-slate-700">
        {[
          ["orders", "Buyurtmalar"],
          ["items", "Mahsulotlar"],
        ].map(([k, label]) => (
          <button key={k} type="button" onClick={() => setTab(k)}
            className={`pb-2 text-sm font-medium ${tab === k ? "border-b-2 border-[#1f39a1] text-[#1f39a1]" : "text-gray-500"}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === "orders" ? <Orders /> : <Items />}
    </div>
  );
}
