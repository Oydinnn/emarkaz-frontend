// Talabani boshqa guruhga o'tkazish oynasi.
// Oylik kurslar: joriy oy eski guruhda qoladi, yangi guruhda hisob keyingi oydan;
// kelgusi oylarga oldindan to'langan pul yangi guruhga ko'chadi.
import { useEffect, useState } from "react";
import api from "../../services/axios";

const MONTHS = [
  "Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun",
  "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr",
];
const pkgLabel = (k) => `${Number(String(k).slice(1))}-paket`;

const monthLabel = (m) => {
  const [y, mm] = m.split("-").map(Number);
  return `${MONTHS[mm - 1]} ${y}`;
};
const fmt = (n) => `${Math.round(Number(n) || 0).toLocaleString("ru-RU")} so'm`;
const errorText = (e, fallback) => {
  const m = e?.response?.data?.message;
  return (Array.isArray(m) ? m.join(", ") : m) || fallback;
};

export default function TransferModal({ guruh, student, onClose, onDone }) {
  const [groups, setGroups] = useState(null);
  const [toId, setToId] = useState("");
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  // Faqat bir xil turdagi (oylik/paket), faol, boshqa guruhlar
  useEffect(() => {
    api
      .get("/groups/all")
      .then((res) => {
        const all = res.data?.data ?? [];
        const me = all.find((g) => g.id === guruh.id);
        const type = me?.course_billing_type ?? "MONTHLY";
        setGroups(
          all
            .filter(
              (g) =>
                g.id !== guruh.id &&
                g.status === "active" &&
                (g.course_billing_type ?? "MONTHLY") === type &&
                // Talaba allaqachon o'qiyotgan guruhlar ko'rsatilmaydi
                !(g.students ?? []).some((st) => st.id === student.id),
            )
            .sort((a, b) => a.name.localeCompare(b.name)),
        );
      })
      .catch(() => setGroups([]));
  }, [guruh.id, student.id]);

  useEffect(() => {
    setPlan(null);
    setError(null);
    if (!toId) return;
    api
      .get(`/groups/${guruh.id}/students/${student.id}/transfer-preview`, { params: { to_group_id: toId } })
      .then((res) => setPlan(res.data?.data ?? null))
      .catch((e) => setError(errorText(e, "Rejani olib bo'lmadi")));
  }, [toId, guruh.id, student.id]);

  const submit = async () => {
    setBusy(true);
    setError(null);
    const url = `/groups/${guruh.id}/students/${student.id}/transfer`;
    try {
      let res;
      try {
        res = await api.post(url, { to_group_id: Number(toId) });
      } catch (e) {
        // Ogohlantirish (masalan, xona sig'imi): admin tasdiqlasa force bilan qayta yuboriladi
        const data = e.response?.data;
        if (e.response?.status !== 409 || data?.code !== "GROUP_WARNING") throw e;
        if (!window.confirm(data.message + "\n\nBaribir o'tkazilsinmi?")) return;
        res = await api.post(url, { to_group_id: Number(toId), force: true });
      }
      onDone?.(res.data?.message ?? "Talaba o'tkazildi");
    } catch (e) {
      setError(errorText(e, "O'tkazib bo'lmadi"));
    } finally {
      setBusy(false);
    }
  };

  const blocked = !plan || plan.problems?.length > 0;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="font-semibold text-gray-800 mb-1">Boshqa guruhga o'tkazish</h3>
        <p className="text-xs text-gray-500 mb-4">
          <b>{student.full_name}</b> — "{guruh.name}" guruhidan
        </p>

        <label className="block text-sm font-medium text-gray-700 mb-1.5">Yangi guruh</label>
        <select
          value={toId}
          onChange={(e) => setToId(e.target.value)}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-[#4a5568] bg-white"
          disabled={!groups}
        >
          <option value="">{groups ? "Guruhni tanlang" : "Yuklanmoqda..."}</option>
          {(groups ?? []).map((g) => (
            <option key={g.id} value={g.id}>
              {g.name} — {g.course}
            </option>
          ))}
        </select>
        {groups && groups.length === 0 && (
          <p className="text-xs text-gray-400 mt-1">Shu turdagi boshqa faol guruh yo'q</p>
        )}

        {plan && (
          <div className="mt-4 rounded-xl bg-[#f0f4ff] px-4 py-3 text-sm text-[#4a5568] space-y-1.5">
            <p className="font-semibold text-[#1f39a1]">Nima bo'ladi:</p>
            <p>• "{plan.from.name}" guruhida talaba arxivga o'tadi.</p>
            {plan.package ? (
              <>
                {plan.package.carry > 0 ? (
                  <>
                    <p>
                      • Joriy {plan.package.current_no}-paketdan {plan.package.used} dars o'tilgan.
                      Qolgan <b>{plan.package.carry} dars</b> "{plan.to.name}" guruhida davom etadi.
                    </p>
                    <p>
                      • {plan.package.current_no}-paket to'lovi va qarzi "{plan.from.name}" guruhida qoladi.
                    </p>
                    <p>• Yangi paket {plan.package.carry} dars tugagach boshlanadi.</p>
                  </>
                ) : (
                  <p>• "{plan.to.name}" guruhida 1-paketdan boshlanadi.</p>
                )}
              </>
            ) : (
              <>
                <p>
                  • <b>{monthLabel(plan.stays_month)}</b> to'lovi va qarzi "{plan.from.name}" guruhida qoladi.
                </p>
                <p>
                  • "{plan.to.name}" guruhida hisob <b>{monthLabel(plan.billing_from)}</b> dan boshlanadi.
                </p>
              </>
            )}
            {plan.moves.length > 0 ? (
              plan.moves.map((m) => (
                <p key={m.month}>
                  {plan.package ? (
                    <>
                      • {pkgLabel(m.month)} uchun oldindan to'langan <b>{fmt(m.amount)}</b> yangi
                      guruhda {pkgLabel(m.target)} ga ko'chadi.
                    </>
                  ) : (
                    <>
                      • {monthLabel(m.month)} uchun oldindan to'langan <b>{fmt(m.amount)}</b> yangi guruhga ko'chadi.
                    </>
                  )}
                </p>
              ))
            ) : (
              <p>• Ko'chiriladigan oldindan to'lov yo'q.</p>
            )}
          </div>
        )}

        {plan?.problems?.length > 0 && (
          <div className="mt-3 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
            {plan.problems.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        )}
        {error && <div className="mt-3 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">{error}</div>}

        <div className="flex justify-end gap-3 mt-5">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 font-medium rounded-lg hover:bg-gray-100"
          >
            Yopish
          </button>
          <button
            onClick={submit}
            disabled={blocked || busy}
            className="px-5 py-2 text-sm font-medium text-white bg-[#1f39a1] hover:opacity-90 rounded-lg
              disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {busy ? "..." : "Tasdiqlash"}
          </button>
        </div>
      </div>
    </div>
  );
}
