// Guruh talabalari va arxivi.
// Talaba guruhdan o'chirilmaydi, arxivga o'tkaziladi (qarzi va tarixi saqlanadi).
// Faqat ADMIN va SUPERADMIN ko'radi.
import { useEffect, useState } from "react";
import api from "../../services/axios";
import { useAuth } from "../../contexts/AuthContext";
import TransferModal from "./TransferModal";
import StudentContact from "./StudentContact";

const REASONS = [
  "Probniydan keyin kelmadi",
  "O'qishni to'xtatdi",
  "Boshqa guruhga o'tdi",
];
const OTHER = "__other__";

const errorText = (e, fallback) => {
  const m = e?.response?.data?.message;
  return (Array.isArray(m) ? m.join(", ") : m) || fallback;
};

const fmtDate = (v) => (v ? new Date(v).toLocaleDateString("ru-RU") : "—");
const MONTHS = [
  "Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun",
  "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr",
];
const monthLabel = (m) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const dayLabel = (d) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;

export default function GroupStudents({ guruh, onChanged }) {
  const { role } = useAuth();
  const isStaff = ["ADMIN", "SUPERADMIN"].includes(String(role || "").toUpperCase());

  const [archive, setArchive] = useState([]);
  const [showArchive, setShowArchive] = useState(false);
  const [archiveFor, setArchiveFor] = useState(null); // talaba
  const [transferFor, setTransferFor] = useState(null); // talaba
  const [reasonKey, setReasonKey] = useState(REASONS[0]);
  const [otherText, setOtherText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { ok, text }
  const [joinFor, setJoinFor] = useState(null); // talaba: qo'shilgan sanani o'zgartirish
  const [joinDate, setJoinDate] = useState("");

  const loadArchive = () =>
    api
      .get(`/groups/${guruh.id}/archive`)
      .then((res) => setArchive(res.data?.data ?? []))
      .catch(() => setArchive([]));

  useEffect(() => {
    if (isStaff && guruh?.id) loadArchive();
  }, [isStaff, guruh?.id]);

  if (!isStaff) return null;

  const students = [...(guruh.students || [])].sort((a, b) =>
    a.full_name.localeCompare(b.full_name),
  );

  const openArchive = (s) => {
    setArchiveFor(s);
    setReasonKey(REASONS[0]);
    setOtherText("");
    setMessage(null);
  };

  const reason = reasonKey === OTHER ? otherText.trim() : reasonKey;

  const doArchive = async () => {
    setBusy(true);
    try {
      await api.patch(`/groups/${guruh.id}/students/${archiveFor.id}/archive`, { reason });
      setMessage({ ok: true, text: `${archiveFor.full_name} arxivga o'tkazildi` });
      setArchiveFor(null);
      await loadArchive();
      onChanged?.();
    } catch (e) {
      setMessage({ ok: false, text: errorText(e, "Arxivlab bo'lmadi") });
      setArchiveFor(null);
    } finally {
      setBusy(false);
    }
  };

  // Haqiqiy qo'shilgan sana (masalan, talaba tizimga keyinroq kiritilgan bo'lsa)
  const doJoinDate = async () => {
    setBusy(true);
    try {
      const res = await api.patch(`/groups/${guruh.id}/students/${joinFor.id}/joined`, { date: joinDate });
      setMessage({ ok: true, text: `${joinFor.full_name}: ${res.data?.message || "saqlandi"}` });
      setJoinFor(null);
      onChanged?.();
    } catch (e) {
      setMessage({ ok: false, text: errorText(e, "Sanani o'zgartirib bo'lmadi") });
    } finally {
      setBusy(false);
    }
  };

  const doRestore = async (row) => {
    if (!window.confirm(`${row.student.full_name} guruhga qaytarilsinmi?`)) return;
    setBusy(true);
    setMessage(null);
    try {
      const url = `/groups/${guruh.id}/students/${row.student.id}/restore`;
      try {
        await api.patch(url, {});
      } catch (e) {
        // Ogohlantirish (masalan, xona sig'imi): admin tasdiqlasa force bilan qayta yuboriladi
        const data = e.response?.data;
        if (e.response?.status !== 409 || data?.code !== "GROUP_WARNING") throw e;
        if (!window.confirm(data.message + "\n\nBaribir qaytarilsinmi?")) return;
        await api.patch(url, { force: true });
      }
      setMessage({ ok: true, text: `${row.student.full_name} guruhga qaytarildi` });
      await loadArchive();
      onChanged?.();
    } catch (e) {
      setMessage({ ok: false, text: errorText(e, "Qaytarib bo'lmadi") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl mb-4 overflow-hidden bg-white border border-gray-200 shadow-sm">
      <div className="flex items-center justify-between px-5 py-3.5 bg-[#1f39a1]">
        <span className="text-sm font-semibold tracking-wide text-white">
          Talabalar ({students.length})
        </span>
        <button
          onClick={() => setShowArchive((v) => !v)}
          className="text-xs font-medium text-white/90 hover:text-white bg-white/15 hover:bg-white/25
            px-3 py-1 rounded-lg transition-colors"
        >
          {showArchive ? "Talabalar" : `Arxiv (${archive.length})`}
        </button>
      </div>

      {message && (
        <div
          className={`px-5 py-2 text-sm ${
            message.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Faol talabalar */}
      {!showArchive && (
        <div className="divide-y divide-gray-50">
          {students.length === 0 && (
            <p className="px-5 py-4 text-sm text-gray-400">Guruhda talaba yo'q</p>
          )}
          {students.map((s, i) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-3 px-5 py-2.5 hover:bg-[#f0f4ff]/30"
            >
              <span className="text-sm text-[#4a5568] min-w-0">
                <span className="text-gray-400 mr-2">{i + 1}.</span>
                <StudentContact student={s} />
                {s.joined_at && (
                  <span className="block sm:inline sm:ml-2 text-[11px] text-gray-400">
                    {s.transferred_from ? (
                      <>{dayLabel(s.joined_at)} dan</>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setMessage(null);
                          setJoinFor(s);
                          setJoinDate(s.joined_at);
                        }}
                        className="underline decoration-dotted hover:text-[#1f39a1]"
                        title="Guruhga haqiqiy qo'shilgan sanani o'zgartirish"
                      >
                        {dayLabel(s.joined_at)} dan ✎
                      </button>
                    )}
                    {s.transferred_from && (
                      <span className="text-blue-600"> · "{s.transferred_from}" dan o'tkazilgan</span>
                    )}
                    {s.billing_from && <span> · hisob {monthLabel(s.billing_from)} dan</span>}
                  </span>
                )}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    setMessage(null);
                    setTransferFor(s);
                  }}
                  disabled={busy}
                  className="text-xs font-medium text-[#1f39a1] border border-[#1f39a1]/30 rounded-lg px-3 py-1
                    hover:bg-[#f0f4ff] transition-colors disabled:opacity-40"
                >
                  O'tkazish
                </button>
                <button
                  onClick={() => openArchive(s)}
                  disabled={busy}
                  className="text-xs font-medium text-gray-500 border border-gray-200 rounded-lg px-3 py-1
                    hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors disabled:opacity-40"
                >
                  Arxivlash
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Arxiv */}
      {showArchive && (
        <div className="overflow-x-auto">
          {archive.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-400">Arxiv bo'sh</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                  <th className="px-5 py-2 font-medium">Talaba</th>
                  <th className="px-3 py-2 font-medium">Qo'shilgan</th>
                  <th className="px-3 py-2 font-medium">Chiqarilgan</th>
                  <th className="px-3 py-2 font-medium">Sabab</th>
                  <th className="px-5 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {archive.map((row) => (
                  <tr key={row.student.id} className="text-[#4a5568]">
                    <td className="px-5 py-2.5">{row.student.full_name}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{fmtDate(row.joined_at)}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{fmtDate(row.left_at)}</td>
                    <td className="px-3 py-2.5 text-gray-500">{row.left_reason || "—"}</td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        onClick={() => doRestore(row)}
                        disabled={busy}
                        className="text-xs font-medium text-[#1f39a1] border border-[#1f39a1]/30 rounded-lg px-3 py-1
                          hover:bg-[#f0f4ff] transition-colors disabled:opacity-40"
                      >
                        Qaytarish
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Qo'shilgan sana oynasi */}
      {joinFor && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => !busy && setJoinFor(null)} />
          <div className="fixed left-1/2 top-1/2 z-50 w-[380px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-5 shadow-2xl">
            <h3 className="text-base font-semibold text-gray-800">Guruhga qo'shilgan sana</h3>
            <p className="mt-1 text-xs text-gray-500">
              {joinFor.full_name} guruhga haqiqatda qaysi kundan qatnay boshlagan. Jurnalda shu kundan oldingi
              kunlar "hali guruhda emas" bo'ladi; oldingi "kelmadi" belgilari o'chiriladi.
            </p>
            <input
              type="date"
              value={joinDate}
              min={(guruh.start_date || "").slice(0, 10) || undefined}
              max={new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })}
              onChange={(e) => setJoinDate(e.target.value)}
              className="mt-4 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-[#1f39a1] focus:outline-none focus:ring-2 focus:ring-[#1f39a1]/20"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setJoinFor(null)}
                disabled={busy}
                className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
              >
                Yopish
              </button>
              <button
                type="button"
                onClick={doJoinDate}
                disabled={busy || !joinDate || joinDate === joinFor.joined_at}
                className="rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-medium text-white hover:bg-[#162d80] disabled:opacity-40"
              >
                {busy ? "Saqlanmoqda..." : "Saqlash"}
              </button>
            </div>
          </div>
        </>
      )}

      {/* O'tkazish oynasi */}
      {transferFor && (
        <TransferModal
          guruh={guruh}
          student={transferFor}
          onClose={() => setTransferFor(null)}
          onDone={async (text) => {
            setTransferFor(null);
            setMessage({ ok: true, text });
            await loadArchive();
            onChanged?.();
          }}
        />
      )}

      {/* Arxivlash oynasi */}
      {archiveFor && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 px-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-semibold text-gray-800 mb-1">Arxivga o'tkazish</h3>
            <p className="text-xs text-gray-500 mb-4">
              <b>{archiveFor.full_name}</b> guruhdan chiqariladi, lekin o'chirilmaydi. Qarzi va
              tarixi saqlanadi, keyin "Qaytarish" mumkin.
            </p>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Sabab</label>
            <select
              value={reasonKey}
              onChange={(e) => setReasonKey(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-[#4a5568] bg-white"
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
              <option value={OTHER}>Boshqa</option>
            </select>
            {reasonKey === OTHER && (
              <input
                type="text"
                maxLength={300}
                value={otherText}
                onChange={(e) => setOtherText(e.target.value)}
                placeholder="Sababni yozing"
                className="w-full mt-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                autoFocus
              />
            )}
            <div className="flex justify-end gap-3 mt-5">
              <button
                onClick={() => setArchiveFor(null)}
                className="px-4 py-2 text-sm text-gray-600 font-medium rounded-lg hover:bg-gray-100"
              >
                Yopish
              </button>
              <button
                onClick={doArchive}
                disabled={!reason || busy}
                className="px-5 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg
                  disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {busy ? "..." : "Arxivlash"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
