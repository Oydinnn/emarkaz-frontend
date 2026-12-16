// Guruhni Telegram chatiga ulash: yo'qlama "Saqlash"dan keyin shu chatga yuboriladi.
// Faqat ADMIN va SUPERADMIN ko'radi.
import { useEffect, useState } from "react";
import api from "../../services/axios";
import { useAuth } from "../../contexts/AuthContext";

const errorText = (e, fallback) => {
  const m = e?.response?.data?.message;
  return (Array.isArray(m) ? m.join(", ") : m) || fallback;
};

export default function GroupTelegram({ guruh }) {
  const { role } = useAuth();
  const isStaff = ["ADMIN", "SUPERADMIN"].includes(String(role || "").toUpperCase());

  const [current, setCurrent] = useState(null); // { tg_chat_id, tg_chat_title }
  const [enabled, setEnabled] = useState(true);
  const [botUsername, setBotUsername] = useState(null);
  const [chats, setChats] = useState(null); // null = hali qidirilmagan
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { ok, text }

  const load = async (withChats) => {
    setBusy(true);
    try {
      const res = await api.get(`/groups/${guruh.id}/telegram/chats`);
      const d = res.data?.data ?? {};
      setCurrent(d.current ?? null);
      setEnabled(d.enabled !== false);
      setBotUsername(d.bot_username ?? null);
      if (withChats) setChats(d.chats ?? []);
    } catch (e) {
      if (withChats) setMessage({ ok: false, text: errorText(e, "Chatlarni olib bo'lmadi") });
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (isStaff && guruh?.id) load(false);
  }, [isStaff, guruh?.id]);

  if (!isStaff) return null;

  const connect = async (chat) => {
    setBusy(true);
    setMessage(null);
    try {
      await api.patch(`/groups/${guruh.id}/telegram`, { chat_id: chat.id, chat_title: chat.title });
      setCurrent({ tg_chat_id: chat.id, tg_chat_title: chat.title });
      setChats(null);
      setMessage({ ok: true, text: `"${chat.title}" ulandi. Endi yo'qlama saqlanganda shu chatga yuboriladi.` });
    } catch (e) {
      setMessage({ ok: false, text: errorText(e, "Ulab bo'lmadi") });
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    if (!window.confirm("Telegram chat uzilsinmi? Yo'qlama endi yuborilmaydi.")) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.patch(`/groups/${guruh.id}/telegram`, { chat_id: null });
      setCurrent({ tg_chat_id: null, tg_chat_title: null });
      setMessage({ ok: true, text: "Telegram chat uzildi" });
    } catch (e) {
      setMessage({ ok: false, text: errorText(e, "Uzib bo'lmadi") });
    } finally {
      setBusy(false);
    }
  };

  const connected = !!current?.tg_chat_id;

  return (
    <div className="rounded-xl mb-4 overflow-hidden bg-white border border-gray-200 shadow-sm">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#1f39a1]">Telegram</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Ustoz yo'qlamani "Saqlash" qilganda kim keldi / kelmadi shu chatga yuboriladi.
          </p>
        </div>
        {connected ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-green-50 text-green-700">
              {current.tg_chat_title || current.tg_chat_id}
            </span>
            <button
              onClick={disconnect}
              disabled={busy}
              className="text-xs font-medium text-gray-500 border border-gray-200 rounded-lg px-3 py-1
                hover:text-red-600 hover:border-red-200 hover:bg-red-50 disabled:opacity-40"
            >
              Uzish
            </button>
          </div>
        ) : (
          <span className="text-xs text-gray-400">Ulanmagan</span>
        )}
      </div>

      {message && (
        <div className={`px-5 py-2 text-sm ${message.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
          {message.text}
        </div>
      )}

      <div className="px-5 py-4 space-y-3">
        {!enabled ? (
          <p className="text-sm text-amber-700">
            Bot sozlanmagan: backenddagi <code>.env</code> fayliga <code>TELEGRAM_BOT_TOKEN</code> yozilishi kerak.
          </p>
        ) : (
          <>
            <ol className="text-xs text-gray-500 list-decimal ml-4 space-y-0.5">
              <li>Botni Telegram guruhiga qo'shing.</li>
              <li>
                Guruhda shuni yozing:{" "}
                <code className="px-1 py-0.5 rounded bg-gray-100 text-gray-700">
                  /start{botUsername ? `@${botUsername}` : "@bot_nomi"}
                </code>
              </li>
              <li>"Chatlarni topish" ni bosib, guruhni tanlang.</li>
            </ol>
            <button
              onClick={() => load(true)}
              disabled={busy}
              className="text-xs font-medium text-[#1f39a1] border border-[#1f39a1]/30 rounded-lg px-3 py-1.5
                hover:bg-[#f0f4ff] disabled:opacity-40"
            >
              {busy ? "..." : connected ? "Boshqa chatni tanlash" : "Chatlarni topish"}
            </button>

            {chats && (
              <div className="border border-gray-100 rounded-lg divide-y divide-gray-50">
                {chats.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-gray-400">
                    Chat topilmadi. Bot guruhga qo'shilganini tekshiring, guruhda{" "}
                    <code>/start{botUsername ? `@${botUsername}` : ""}</code> yozib, qayta urinib ko'ring.
                  </p>
                ) : (
                  chats.map((c) => (
                    <div key={c.id} className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-sm text-[#4a5568]">{c.title}</span>
                      {current?.tg_chat_id === c.id ? (
                        <span className="text-xs text-green-600">Ulangan</span>
                      ) : (
                        <button
                          onClick={() => connect(c)}
                          disabled={busy}
                          className="text-xs font-medium text-white bg-[#1f39a1] rounded-lg px-3 py-1 hover:opacity-90 disabled:opacity-40"
                        >
                          Ulash
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
