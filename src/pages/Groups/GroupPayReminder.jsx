// Guruh: to'lov eslatmasini Telegram guruhiga yuborish (faqat admin). Oldindan ko'rish + o'quvchilarni tanlash
import { useCallback, useEffect, useState } from "react";
import api from "../../services/axios";
import { useAuth } from "../../contexts/AuthContext";

const MONTHS = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
const fmt = (n) => `${Math.round(n || 0).toLocaleString("ru-RU").replace(/,/g, " ")} so'm`;
const monthLabel = (m) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const shift = (m, d) => {
  const [y, mo] = m.split("-").map(Number);
  const t = new Date(Date.UTC(y, mo - 1 + d, 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`;
};
const thisMonth = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }).slice(0, 7);
const errText = (e, f) => {
  const m = e?.response?.data?.message;
  return (Array.isArray(m) ? m.join(", ") : m) || f;
};
const sentAt = (iso) => {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Telegram HTML (<b>) ni oddiy ko'rinishga */
function TgPreview({ text }) {
  const parts = text.split(/(<b>.*?<\/b>)/g);
  const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  return (
    <div className="whitespace-pre-wrap rounded-xl bg-[#eef7ff] border border-sky-100 p-3 text-sm text-gray-800 leading-relaxed">
      {parts.map((p, i) =>
        p.startsWith("<b>") ? <b key={i}>{unesc(p.slice(3, -4))}</b> : <span key={i}>{unesc(p)}</span>,
      )}
    </div>
  );
}

export default function GroupPayReminder({ guruh }) {
  const { role } = useAuth();
  const isStaff = ["ADMIN", "SUPERADMIN"].includes(String(role || "").toUpperCase());
  const isPackage = guruh?.course?.billing_type === "PACKAGE";

  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [checked, setChecked] = useState(new Set());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const gid = guruh?.id;
  // Faqat ma'lumot oladi (holat callback ichida yangilanadi)
  const load = useCallback(
    () =>
      api
        .get("/finance/group-reminder", { params: { group_id: gid, month } })
        .then((r) => {
          setData(r.data.data);
          setChecked(new Set(r.data.data.items.map((i) => i.student_id)));
        })
        .catch((e) => setMsg({ ok: false, text: errText(e, "Ma'lumotni olib bo'lmadi") })),
    [gid, month],
  );

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const changeMonth = (m) => {
    setData(null);
    setMsg(null);
    setMonth(m);
  };

  if (!isStaff) return null;

  const items = data?.items ?? [];
  const chosen = items.filter((i) => checked.has(i.student_id));
  // Tanlanganlar bo'yicha matn (server ham aynan shunday tuzadi)
  const previewText =
    data?.text && chosen.length
      ? (() => {
          const lines = data.text.split("\n");
          const start = lines.findIndex((l) => /^1\. /.test(l));
          const end = start + items.length;
          const list = chosen.map((it, i) => {
            const name = it.full_name.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
            return `${i + 1}. ${name}: <b>${fmt(it.amount)}</b>`;
          });
          return [...lines.slice(0, start), ...list, ...lines.slice(end)].join("\n");
        })()
      : null;

  const toggle = (id) => {
    const s = new Set(checked);
    s.has(id) ? s.delete(id) : s.add(id);
    setChecked(s);
  };

  const send = async () => {
    if (!chosen.length) return;
    if (!window.confirm(`${chosen.length} ta o'quvchi bo'yicha eslatma guruhga yuborilsinmi?`)) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.post("/finance/group-reminder", {
        group_id: guruh.id,
        month,
        student_ids: chosen.map((c) => c.student_id),
      });
      await load();
      setMsg({ ok: true, text: r.data.message });
    } catch (e) {
      setMsg({ ok: false, text: errText(e, "Yuborib bo'lmadi") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl mb-4 overflow-hidden bg-white border border-gray-200 shadow-sm">
      <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-gray-800">💳 To'lov eslatmasi</p>
          <p className="text-xs text-gray-500 mt-0.5">
            To'lamagan o'quvchilar ro'yxatini summasi bilan Telegram guruhiga yuborish
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-medium text-white hover:bg-[#182e85]"
        >
          {open ? "Yopish" : "📨 To'lov eslatmasini guruhga yuborish"}
        </button>
      </div>

      {open && (
        <div className="border-t border-gray-100 px-5 py-4 space-y-4">
          {!isPackage && (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => changeMonth(shift(month, -1))} className="rounded-lg border border-gray-200 px-2.5 py-1 text-sm hover:bg-gray-50">
                ‹
              </button>
              <span className="min-w-[130px] text-center text-sm font-semibold text-gray-800">{monthLabel(month)}</span>
              <button
                type="button"
                disabled={month >= thisMonth()}
                onClick={() => changeMonth(shift(month, 1))}
                className="rounded-lg border border-gray-200 px-2.5 py-1 text-sm hover:bg-gray-50 disabled:opacity-40"
              >
                ›
              </button>
            </div>
          )}
          {isPackage && <p className="text-xs text-gray-500">Paket kurs: har bir o'quvchining to'lanmagan paketlari bo'yicha.</p>}

          {!data && !msg ? (
            <p className="text-sm text-gray-400">Yuklanmoqda...</p>
          ) : data && !items.length ? (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              Hamma to'lagan 🎉 {isPackage ? "" : `(${monthLabel(month)})`}
            </p>
          ) : data ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-gray-500">
                    To'lamaganlar: {items.length} ta · tanlangan: {chosen.length}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setChecked(chosen.length === items.length ? new Set() : new Set(items.map((i) => i.student_id)))
                    }
                    className="text-xs text-[#1f39a1] hover:underline"
                  >
                    {chosen.length === items.length ? "Hech birini" : "Hammasini"}
                  </button>
                </div>
                <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100">
                  {items.map((it) => (
                    <li key={it.student_id}>
                      <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-gray-50">
                        <input type="checkbox" checked={checked.has(it.student_id)} onChange={() => toggle(it.student_id)} />
                        <span className="flex-1 text-sm text-gray-800">{it.full_name}</span>
                        <span className="text-sm font-semibold text-gray-700">{fmt(it.amount)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[11px] text-gray-400">
                  Summalar — aniq qolgan qarz. Belgini olib tashlasangiz, o'quvchi xabarga kirmaydi.
                </p>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold text-gray-500">
                  Telegramga boradigan matn{data.tg_chat_title ? ` → "${data.tg_chat_title}"` : ""}
                </p>
                {previewText ? <TgPreview text={previewText} /> : <p className="text-sm text-gray-400">O'quvchi tanlanmagan</p>}
              </div>
            </div>
          ) : null}

          {msg && <p className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.text}</p>}

          {data && items.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy || !chosen.length || !data.tg_connected || !data.tg_enabled}
                onClick={send}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {busy ? "..." : "Yuborish"}
              </button>
              {!data.tg_connected && <span className="text-xs text-red-500">Avval Telegram guruhini ulang (yuqoridagi "Telegram" kartasi)</span>}
              {data.last_sent_at && (
                <span className="text-xs text-gray-500">✓ {sentAt(data.last_sent_at)} da yuborilgan</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
