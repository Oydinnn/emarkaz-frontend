// "Jamoamiz": ustozlar bir-birini ko'radi, tug'ilgan kunlar, "Rahmat" kartasi va devori
import { useCallback, useEffect, useState } from "react";
import api from "../../services/axios";
import { useAuth } from "../../contexts/AuthContext";
import { photoUrl } from "../Rating/ratingUtils";
import { REASONS, bdayWhen, errText, fmtPhone, reasonOf, wallDate } from "./teamUtils";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";

function Avatar({ photo, name, size = "w-12 h-12", text = "text-lg" }) {
  const img = photoUrl(photo);
  if (img) return <img src={img} alt="" className={`${size} rounded-full object-cover shrink-0`} />;
  return (
    <div className={`${size} ${text} rounded-full bg-[#1f39a1] text-white flex items-center justify-center font-semibold shrink-0`}>
      {(name || "?").trim().charAt(0).toUpperCase()}
    </div>
  );
}

function PhoneToggle({ value, onChange, busy }) {
  return (
    <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none">
      <button
        type="button"
        disabled={busy}
        onClick={() => onChange(!value)}
        className={`relative w-9 h-5 rounded-full transition-colors ${value ? "bg-green-500" : "bg-gray-300"} ${busy ? "opacity-60" : ""}`}
      >
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${value ? "left-[18px]" : "left-0.5"}`} />
      </button>
      Telefonim jamoaga ko'rinsin
    </label>
  );
}

function ThanksModal({ teacher, onClose, onDone }) {
  const [reason, setReason] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const send = async () => {
    if (!reason) return setErr("Sababni tanlang");
    setBusy(true);
    setErr(null);
    try {
      const r = await api.post("/team/thanks", { to_teacher_id: teacher.id, reason, text: text.trim() || undefined });
      onDone(r.data?.message || "Rahmat yuborildi 💐");
    } catch (e) {
      setErr(errText(e));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-4">
          <Avatar photo={teacher.photo} name={teacher.full_name} size="w-10 h-10" text="text-base" />
          <div>
            <div className="text-xs text-gray-500">Rahmat aytish</div>
            <div className="font-semibold text-gray-800 dark:text-white">{teacher.full_name}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          {REASONS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setReason(r.id)}
              className={`text-left text-sm rounded-lg border px-3 py-2 transition ${
                reason === r.id
                  ? "border-[#1f39a1] bg-blue-50 text-[#1f39a1] dark:bg-blue-900/30 dark:text-blue-300"
                  : "border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:border-[#1f39a1]"
              }`}
            >
              {r.icon} {r.label}
            </button>
          ))}
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 200))}
          rows={3}
          placeholder="Qisqa so'z (ixtiyoriy)"
          className="w-full rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm p-2.5 text-gray-800 dark:text-white outline-none focus:border-[#1f39a1]"
        />
        <div className="text-right text-[11px] text-gray-400">{text.length}/200</div>
        {err && <p className="text-sm text-red-600 mt-1">{err}</p>}
        <div className="flex justify-end gap-2 mt-3">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700">
            Bekor
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={send}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[#1f39a1] text-white hover:bg-[#182e85] disabled:opacity-60"
          >
            💐 Yuborish
          </button>
        </div>
      </div>
    </div>
  );
}

function BonusModal({ teacher, onClose, onDone }) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const QUICK = [500, 1000, 2000, 5000];

  const send = async () => {
    const n = parseInt(amount, 10);
    if (!(n > 0)) return setErr("Summani kiriting");
    if (note.trim().length < 3) return setErr("Izoh yozing (kamida 3 ta belgi)");
    setBusy(true);
    setErr(null);
    try {
      const r = await api.post("/team/bonus", { teacher_id: teacher.id, amount: n, note: note.trim() });
      onDone(r.data?.message || "Bonus berildi");
    } catch (e) {
      setErr(errText(e));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 mb-4">
          <Avatar photo={teacher.photo} name={teacher.full_name} size="w-10 h-10" text="text-base" />
          <div>
            <div className="text-xs text-gray-500">Bonus so'm berish</div>
            <div className="font-semibold text-gray-800 dark:text-white">{teacher.full_name}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mb-2">
          {QUICK.map((q) => (
            <button key={q} type="button" onClick={() => setAmount(String(q))}
              className={`rounded-lg border px-3 py-1.5 text-sm ${String(q) === amount ? "border-[#1f39a1] bg-blue-50 text-[#1f39a1]" : "border-gray-200 text-gray-600 hover:border-[#1f39a1]"}`}>
              +{q.toLocaleString("ru-RU").replace(/,/g, " ")}
            </button>
          ))}
        </div>
        <input type="number" min="1" max="100000" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Summa"
          className="w-full rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm p-2.5 mb-2 text-gray-800 dark:text-white outline-none focus:border-[#1f39a1]" />
        <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} placeholder="Nima uchun? Masalan: ochiq dars o'tkazgani uchun"
          className="w-full rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm p-2.5 text-gray-800 dark:text-white outline-none focus:border-[#1f39a1]" />
        {err && <p className="text-sm text-red-600 mt-2">{err}</p>}
        <div className="flex justify-end gap-2 mt-4">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700">
            Bekor
          </button>
          <button type="button" disabled={busy} onClick={send}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[#1f39a1] text-white hover:bg-[#182e85] disabled:opacity-60">
            ✍️ Berish
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TeamPage() {
  const { role } = useAuth();
  const isAdmin = role === "ADMIN" || role === "SUPERADMIN";
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [msg, setMsg] = useState(null);
  const [target, setTarget] = useState(null);
  const [bonusFor, setBonusFor] = useState(null);
  const [phoneBusy, setPhoneBusy] = useState(false);

  const load = useCallback(() => {
    return api
      .get("/team")
      .then((r) => {
        setData(r.data);
        setErr(null);
      })
      .catch((e) => setErr(errText(e)));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3500);
    return () => clearTimeout(t);
  }, [msg]);

  const setPhone = async (v) => {
    setPhoneBusy(true);
    try {
      await api.patch("/team/phone-visibility", { show_phone: v });
      await load();
      setMsg({ ok: true, text: v ? "Telefoningiz endi jamoaga ko'rinadi" : "Telefoningiz yashirildi" });
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
    } finally {
      setPhoneBusy(false);
    }
  };

  const removeThanks = async (id) => {
    if (!window.confirm("Bu yozuvni o'chirasizmi?")) return;
    try {
      await api.delete(`/team/thanks/${id}`);
      await load();
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
    }
  };

  if (err) return <p className="p-6 text-red-600">{err}</p>;
  if (!data) return <p className="p-6 text-gray-400">Yuklanmoqda...</p>;

  const thanked = new Set(data.thanked_today || []);
  // O'zim birinchi
  const list = [...data.data].sort((a, b) => (b.is_me ? 1 : 0) - (a.is_me ? 1 : 0));

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">👥 Jamoamiz</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Hamkasblaringiz bilan tanishing, rahmat ayting va bir-biringizni tabriklang
        </p>
      </div>

      {msg && (
        <div className={`mb-4 rounded-lg px-4 py-2.5 text-sm ${msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          {msg.text}
        </div>
      )}

      {/* Oyning ustozi */}
      {data.best && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-slate-800 dark:to-slate-800 dark:border-slate-700 p-4 flex items-center gap-3">
          <Avatar photo={data.best.photo} name={data.best.full_name} size="w-12 h-12" text="text-lg" />
          <div>
            <div className="text-xs text-amber-700 dark:text-amber-400 font-medium">🏆 {data.best.label} oyining ustozi</div>
            <div className="font-semibold text-gray-800 dark:text-white">{data.best.full_name}</div>
          </div>
        </div>
      )}

      {/* Tug'ilgan kunlar */}
      {data.birthdays?.length > 0 && (
        <div className="mb-6 rounded-xl border border-pink-200 bg-gradient-to-r from-pink-50 to-amber-50 dark:from-slate-800 dark:to-slate-800 dark:border-slate-700 p-4">
          <div className="font-semibold text-gray-800 dark:text-white mb-2">🎂 Ustozlarning tug'ilgan kunlari</div>
          <div className="flex flex-wrap gap-2">
            {data.birthdays.map((b) => (
              <div
                key={`${b.teacher_id}-${b.date}`}
                className={`flex items-center gap-2 rounded-full pl-1 pr-3 py-1 text-sm ${
                  b.in_days === 0 ? "bg-pink-500 text-white" : "bg-white dark:bg-slate-700 text-gray-700 dark:text-gray-200"
                }`}
              >
                <Avatar photo={b.photo} name={b.full_name} size="w-7 h-7" text="text-xs" />
                <span className="font-medium">{b.full_name}</span>
                <span className={b.in_days === 0 ? "text-pink-100" : "text-gray-400"}>· {bdayWhen(b.date, b.in_days)}</span>
              </div>
            ))}
          </div>
          {data.birthdays.some((b) => b.in_days === 0) && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Bugungi tug'ilgan kun egasini tabriklang — kartasidagi 💐 tugmasini bosing!
            </p>
          )}
        </div>
      )}

      {/* Ustozlar */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        {list.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl border bg-white dark:bg-slate-800 p-4 shadow-sm flex flex-col ${
              t.birthday_today ? "border-pink-300 ring-1 ring-pink-200" : "border-gray-100 dark:border-slate-700"
            }`}
          >
            <div className="flex items-center gap-3">
              <Avatar photo={t.photo} name={t.full_name} size="w-14 h-14" text="text-xl" />
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-gray-800 dark:text-white truncate">
                  {t.birthday_today && "🎂 "}
                  {t.full_name}
                  {t.is_me && <span className="ml-1.5 text-xs font-normal text-[#1f39a1]">(siz)</span>}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {t.courses.length ? t.courses.join(", ") : "Hozircha guruh yo'q"}
                </div>
                <div className="text-xs text-gray-400">{t.groups_count} ta guruh</div>
              </div>
            </div>

            <div className="mt-3 text-sm min-h-[20px]">
              {t.phone ? (
                <a href={`tel:${t.phone}`} className="text-[#1f39a1] dark:text-blue-400 hover:underline">
                  📞 {fmtPhone(t.phone)}
                </a>
              ) : (
                <span className="text-gray-400 text-xs">📞 Raqam yopiq</span>
              )}
              {isAdmin && t.show_phone === false && t.phone && (
                <span className="ml-2 text-[11px] text-gray-400">(faqat adminga ko'rinadi)</span>
              )}
            </div>

            {isAdmin && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-amber-50 dark:bg-slate-700/40 px-2.5 py-1.5">
                <span className="text-xs text-amber-700 dark:text-amber-300">
                  💰 {(t.bonus_balance ?? 0).toLocaleString("ru-RU").replace(/,/g, " ")} bonus so'm
                </span>
                <button type="button" onClick={() => setBonusFor(t)} className="text-xs font-medium text-[#1f39a1] hover:underline">
                  ✍️ Bonus berish
                </button>
              </div>
            )}

            {t.is_me && (
              <div className="mt-2">
                <PhoneToggle value={!!t.show_phone} busy={phoneBusy} onChange={setPhone} />
              </div>
            )}

            <div className="mt-auto pt-3 flex items-center justify-between">
              <span className="text-xs text-gray-500 dark:text-gray-400">💐 {t.thanks_count} ta rahmat</span>
              {!t.is_me &&
                (thanked.has(t.id) ? (
                  <span className="text-xs text-green-600">✓ Bugun rahmat aytdingiz</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setTarget(t)}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg bg-pink-50 text-pink-600 hover:bg-pink-100 dark:bg-pink-900/30 dark:text-pink-300"
                  >
                    💐 Rahmat aytish
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>

      {/* Rahmat devori */}
      <div className="rounded-xl border border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 sm:p-5 shadow-sm">
        <h3 className="font-semibold text-gray-800 dark:text-white mb-3">💐 Rahmat devori</h3>
        {!data.wall?.length ? (
          <p className="text-sm text-gray-400">Hali rahmat yozilmagan. Birinchi bo'lib hamkasbingizga rahmat ayting!</p>
        ) : (
          <ul className="space-y-3">
            {data.wall.map((w) => {
              const r = reasonOf(w.reason);
              return (
                <li key={w.id} className="flex items-start gap-3 rounded-lg bg-gray-50 dark:bg-slate-700/40 p-3">
                  <Avatar photo={w.from.photo} name={w.from.full_name} size="w-9 h-9" text="text-sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-gray-800 dark:text-white">
                      <b>{w.from.full_name}</b>
                      {w.from.type === "admin" && <span className="text-xs text-gray-400"> (administratsiya)</span>}
                      <span className="text-gray-400"> → </span>
                      <b>{w.to.full_name}</b>
                    </div>
                    <div className="text-sm text-gray-700 dark:text-gray-200 mt-0.5">
                      {r.icon} {r.label}
                      {w.text && <span className="text-gray-600 dark:text-gray-300">. {w.text}</span>}
                    </div>
                    <div className="text-[11px] text-gray-400 mt-1">{wallDate(w.created_at)}</div>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => removeThanks(w.id)}
                      title="O'chirish"
                      className="text-gray-400 hover:text-red-600"
                    >
                      <DeleteOutlineOutlinedIcon fontSize="small" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {bonusFor && (
        <BonusModal
          teacher={bonusFor}
          onClose={() => setBonusFor(null)}
          onDone={(m) => {
            setBonusFor(null);
            setMsg({ ok: true, text: m });
            load();
          }}
        />
      )}

      {target && (
        <ThanksModal
          teacher={target}
          onClose={() => setTarget(null)}
          onDone={(m) => {
            setTarget(null);
            setMsg({ ok: true, text: m });
            load();
          }}
        />
      )}
    </div>
  );
}
