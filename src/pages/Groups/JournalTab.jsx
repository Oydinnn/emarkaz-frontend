// JournalTab.jsx — Guruh jurnali: talabalar × dars kunlari.
// Asosiy admin: darsni bekor qilish/tiklash va kelmaganni "sababli" qilish.
// Admin va ustoz: kelmagan talaba katagiga izoh (kim, qachon yozgani bilan).
import { useEffect, useRef, useState } from "react";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import EventRepeatIcon from "@mui/icons-material/EventRepeat";
import AddIcon from "@mui/icons-material/Add";
import { BonusMini } from "./GroupBonus";
import { useGroupBonus } from "./groupBonusUtils";
import { useAuth } from "../../contexts/AuthContext";
import api from "../../services/axios";

const OY_NOMLARI = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "Iyun",
  "Iyul",
  "Avgust",
  "Sentabr",
  "Oktabr",
  "Noyabr",
  "Dekabr",
];
const HAFTA_QISQA = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];

export function monthKeyOf(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(key, delta) {
  const [y, m] = key.split("-").map(Number);
  return monthKeyOf(new Date(y, m - 1 + delta, 1));
}

function dateFromKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d); // mahalliy yarim tun (UTC emas)
}

function percentColor(p) {
  if (p >= 80) return "text-emerald-600";
  if (p >= 60) return "text-amber-500";
  return "text-red-500";
}

const DAY_STYLE = {
  held: "text-gray-700 hover:bg-white cursor-pointer",
  today: "bg-[#1f39a1] text-white cursor-pointer",
  missed: "text-amber-600 hover:bg-white cursor-pointer",
  upcoming: "text-gray-300 cursor-default",
  cancelled: "bg-gray-100 text-gray-400 line-through cursor-default",
};

function dayTitle(day) {
  if (day.status === "held" && day.extra) {
    return `Qo'shimcha dars kuni (jadvaldan tashqari)\nMavzu: ${day.topic || "—"}\nIzoh: ${day.note || "—"}`;
  }
  if (day.status === "held") return day.topic || "Dars o'tilgan";
  if (day.status === "today") return "Bugun";
  if (day.status === "missed") return "Yo'qlama kiritilmagan";
  if (day.status === "cancelled") return `Bekor qilingan: ${day.reason || ""}`;
  return "Hali boshlanmagan";
}

function Cell({ value, excused, cancelled, trial, late }) {
  if (cancelled) return <span className="text-gray-300">·</span>;
  if (value === true && trial) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-purple-100 text-purple-600 text-xs font-bold">
        P
      </span>
    );
  }
  if (value === false && excused) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-600 text-xs font-bold">
        S
      </span>
    );
  }
  if (value === true) {
    return (
      <span className="relative inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <CheckIcon style={{ fontSize: 16 }} />
        {late > 0 && (
          <span className="absolute -bottom-2 -right-3 min-w-[18px] rounded-full bg-orange-500 px-1 text-[9px] font-bold leading-[14px] text-white">
            {late}
          </span>
        )}
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-red-100 text-red-500">
        <CloseIcon style={{ fontSize: 16 }} />
      </span>
    );
  }
  return <span className="text-gray-300">–</span>;
}

const ROLE_LABEL = { ADMIN: "Admin", SUPERADMIN: "Superadmin", TEACHER: "Ustoz" };

function fmtDateTime(iso) {
  return new Date(iso).toLocaleString("ru-RU", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function commentsTitle(list) {
  return list
    .map((c) => `${c.author_name} (${ROLE_LABEL[c.author_role] || c.author_role}), ${fmtDateTime(c.created_at)}:\n${c.text}`)
    .join("\n\n");
}

function Stat({ stat }) {
  if (!stat || !stat.total) return <span className="text-gray-300">—</span>;
  return (
    <div className="leading-tight">
      <div className="text-xs text-gray-500">
        {stat.present}/{stat.total}
      </div>
      <div className={`text-sm font-bold ${percentColor(stat.percent)}`}>
        {stat.percent}%
      </div>
      {stat.extra?.total > 0 && (
        <div className="text-[10px] font-medium text-purple-600" title="Qo'shimcha (bepul) darslar davomati">
          qo'sh: {stat.extra.present}/{stat.extra.total}
        </div>
      )}
      {stat.late > 0 && (
        <div className="text-[10px] font-medium text-orange-500" title="Shu oyda kech kelgan kunlar soni">
          kech: {stat.late}
        </div>
      )}
    </div>
  );
}

export default function JournalTab({ guruh, month, onMonthChange, onOpenDay }) {
  const { bonus } = useGroupBonus(guruh?.id);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  // Asosiy admin (bekor qilish va "sababli" tugmalari). Ustoz/oddiy admin uchun false.
  const [isOwner, setIsOwner] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancelDay, setCancelDay] = useState(null); // bekor qilinadigan kun
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState(null); // { text, type }
  const [cellFor, setCellFor] = useState(null); // { studentId, date } — ochilgan katak
  const [commentText, setCommentText] = useState("");

  // Paket kurslar: jadvaldan tashqari dars kuni qo'shish va kunni ko'chirish
  const { role } = useAuth();
  const isTeacher = String(role || "").toUpperCase() === "TEACHER";
  const isPackage = guruh?.course?.billing_type === "PACKAGE";
  // Oylik kursda qo'shimcha (bepul) darslarga ruxsat (kurs sozlamasi)
  const freeExtra = !isPackage && !!guruh?.course?.allow_extra_lessons;
  const canAddDay = isPackage || freeExtra;
  const todayKey = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const startKey = (guruh?.start_date || "").slice(0, 10);
  const [addOpen, setAddOpen] = useState(false);
  const [addDate, setAddDate] = useState("");
  const [moveDay, setMoveDay] = useState(null); // ko'chiriladigan jadvaldagi kun
  const [moveTo, setMoveTo] = useState("");

  useEffect(() => {
    let off = false;
    api
      .get("/finance/access")
      .then((res) => {
        if (!off) setIsOwner(!!res.data?.data?.is_owner);
      })
      .catch(() => {
        if (!off) setIsOwner(false);
      });
    return () => {
      off = true;
    };
  }, []);

  const showNotice = (text, type = "success") => {
    setNotice({ text, type });
    setTimeout(() => setNotice(null), 3000);
  };
  const errText = (e, fallback) => {
    const m = e?.response?.data?.message;
    return Array.isArray(m) ? m.join(", ") : m || fallback;
  };

  const submitCancel = async () => {
    if (!reason.trim()) return;
    setBusy(true);
    try {
      await api.post("/finance/lesson-cancels", {
        group_id: guruh.id,
        date: cancelDay.date,
        reason: reason.trim(),
      });
      showNotice("Dars bekor qilindi");
      setCancelDay(null);
      setReason("");
      setReload((r) => r + 1);
    } catch (e) {
      showNotice(errText(e, "Darsni bekor qilishda xatolik"), "error");
    } finally {
      setBusy(false);
    }
  };

  // Qo'shimcha kun: o'sha kunning dars sahifasi ochiladi (yo'qlama + majburiy izoh shu yerda)
  // Paket kurs: qo'shimcha darsni bepul / to'lovli qilish (ustoz va admin; audit yoziladi)
  const toggleExtraFree = async (day) => {
    if (!isPackage || !day.lesson_id || busy) return;
    const free = !day.free;
    const ask = free
      ? "Bu qo'shimcha dars BEPUL qilinsinmi?\nPaketdan dars ayrilmaydi, ustozga bu dars uchun haq yozilmaydi."
      : "Bu qo'shimcha dars TO'LOVLI qilinsinmi?\nPaketdan 1 dars ayriladi.";
    if (!window.confirm(ask)) return;
    setBusy(true);
    try {
      const res = await api.patch(`/groups/${guruh.id}/lessons/${day.lesson_id}/extra-free`, { free });
      showNotice(res.data?.message || "Saqlandi");
      setReload((x) => x + 1);
    } catch (e) {
      showNotice(e?.response?.data?.message || "Saqlab bo'lmadi", "error");
    } finally {
      setBusy(false);
    }
  };

  const openAddedDay = () => {
    if (!addDate) return;
    setAddOpen(false);
    onOpenDay(dateFromKey(addDate));
  };

  // Ko'chirish: jadvaldagi kun "X ga ko'chirildi" sababi bilan bekor qilinadi, yangi kun ochiladi
  const submitMove = async () => {
    if (!moveTo || !moveDay) return;
    const [, mm, dd] = moveTo.split("-");
    setBusy(true);
    try {
      await api.post("/finance/lesson-cancels", {
        group_id: guruh.id,
        date: moveDay.date,
        reason: `${dd}.${mm} ga ko'chirildi`,
      });
      setMoveDay(null);
      onOpenDay(dateFromKey(moveTo));
    } catch (e) {
      showNotice(errText(e, "Ko'chirishda xatolik"), "error");
    } finally {
      setBusy(false);
    }
  };

  const restoreDay = async (day) => {
    if (!window.confirm(`${day.date} kuni darsi qayta tiklansinmi?`)) return;
    setBusy(true);
    try {
      await api.delete(`/finance/lesson-cancels/${day.cancel_id}`);
      showNotice("Dars qayta tiklandi");
      setReload((r) => r + 1);
    } catch (e) {
      showNotice(errText(e, "Tiklashda xatolik"), "error");
    } finally {
      setBusy(false);
    }
  };

  const addComment = async () => {
    if (!commentText.trim()) return;
    setBusy(true);
    try {
      await api.post("/attendance/comments", {
        group_id: guruh.id,
        student_id: cellFor.studentId,
        date: cellFor.date,
        text: commentText.trim(),
      });
      showNotice("Izoh saqlandi");
      setCommentText("");
      setReload((r) => r + 1);
    } catch (e) {
      showNotice(errText(e, "Izohni saqlashda xatolik"), "error");
    } finally {
      setBusy(false);
    }
  };

  const toggleTrial = async (student, date, isTrial) => {
    setBusy(true);
    try {
      await api.patch("/finance/attendance/trial", {
        group_id: guruh.id,
        student_id: student.id,
        date,
        is_trial: isTrial,
      });
      showNotice(isTrial ? "Probniy dars deb belgilandi" : "Oddiy dars qilindi");
      setReload((r) => r + 1);
    } catch (e) {
      showNotice(errText(e, "Saqlashda xatolik"), "error");
    } finally {
      setBusy(false);
    }
  };

  const toggleExcused = async (student, date, excused) => {
    setBusy(true);
    try {
      await api.patch("/finance/attendance/excused", {
        group_id: guruh.id,
        student_id: student.id,
        date,
        excused,
      });
      showNotice(excused ? "Sababli deb belgilandi" : "Sababsiz deb belgilandi");
      setReload((r) => r + 1);
    } catch (e) {
      showNotice(errText(e, "Saqlashda xatolik"), "error");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!guruh?.id) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .get(`/groups/${guruh.id}/journal`, { params: { month } })
      .then((res) => {
        if (!cancelled) setData(res.data?.data ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        setData(null);
        setError(err?.response?.data?.message || "Jurnalni yuklashda xatolik");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [guruh?.id, month, reload]);

  const [y, m] = month.split("-").map(Number);
  const days = data?.days ?? [];

  // Joriy oyda jadval bugungi (yoki eng yaqin o'tgan) dars kuniga suriladi
  const scrollRef = useRef(null);
  const scrolledFor = useRef(null);
  useEffect(() => {
    const box = scrollRef.current;
    if (!box || !days.length || month !== todayKey.slice(0, 7)) return;
    const key = `${guruh?.id}:${month}`;
    if (scrolledFor.current === key) return; // faqat birinchi ochilganda
    const past = days.filter((d) => d.date <= todayKey);
    const target = past.length ? past[past.length - 1].date : null;
    if (!target) return;
    const th = box.querySelector(`th[data-date="${target}"]`);
    if (!th) return;
    const sticky = box.querySelector("th")?.offsetWidth ?? 0;
    const visible = box.clientWidth - sticky;
    box.scrollLeft = Math.max(0, th.offsetLeft - sticky - visible / 2 + th.offsetWidth / 2);
    scrolledFor.current = key;
  }, [days, month, todayKey, guruh?.id]);
  const students = data?.students ?? [];
  const canPrev = !data?.range || month > data.range.from;
  const canNext = !data?.range || month < data.range.to;

  const cellStudent = cellFor ? students.find((x) => x.id === cellFor.studentId) : null;
  const cellExcused = !!cellStudent?.excused?.[cellFor?.date];
  const cellPresent = cellStudent?.records?.[cellFor?.date] === true;
  const cellTrial = !!cellStudent?.trial?.[cellFor?.date];
  const cellLate = cellStudent?.late?.[cellFor?.date] || 0;
  const cellComments = cellStudent?.comments?.[cellFor?.date] ?? [];

  return (
    <div>
      {notice && (
        <div
          className={`fixed top-5 right-5 z-[100] px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium ${
            notice.type === "success" ? "bg-green-600" : "bg-red-600"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Oy tanlagich */}
      <div className="mb-4 flex items-center gap-2">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onMonthChange(shiftMonth(month, -1))}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-100 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Oldingi oy"
        >
          <ChevronLeftIcon style={{ fontSize: 20 }} />
        </button>
        <div className="min-w-[140px] text-center text-sm font-bold text-gray-800">
          {OY_NOMLARI[m - 1]} {y}
        </div>
        <button
          type="button"
          disabled={!canNext}
          onClick={() => onMonthChange(shiftMonth(month, 1))}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-100 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Keyingi oy"
        >
          <ChevronRightIcon style={{ fontSize: 20 }} />
        </button>
        {canAddDay && (
          <button
            type="button"
            onClick={() => {
              setAddDate(todayKey);
              setAddOpen(true);
            }}
            className={`ml-auto inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              freeExtra
                ? "border-purple-300 text-purple-700 hover:bg-purple-50"
                : "border-[#1f39a1]/30 text-[#1f39a1] hover:bg-[#f0f4ff]"
            }`}
            title={
              freeExtra
                ? "Qo'shimcha (bepul) dars: to'lov va ustoz haqiga ta'sir qilmaydi"
                : "Jadvaldan tashqari kunda bo'lgan dars (paket kurs)"
            }
          >
            <AddIcon style={{ fontSize: 16 }} />
            {freeExtra
              ? isTeacher
                ? "Bugungi qo'shimcha dars"
                : "Qo'shimcha dars"
              : isTeacher
                ? "Bugungi dars (jadvaldan tashqari)"
                : "Dars kuni qo'shish"}
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1f39a1]" />
        </div>
      ) : error ? (
        <div className="py-12 text-center text-sm text-red-500">{error}</div>
      ) : days.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-400">
          Bu oyda dars kunlari yo'q
        </div>
      ) : students.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-400">
          Guruhda faol talabalar yo'q
        </div>
      ) : (
        <>
          <div ref={scrollRef} className="w-full overflow-x-auto rounded-xl border border-gray-100 bg-white">
            <table className="min-w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#eef3ff]">
                  <th className="sticky left-0 z-10 min-w-[220px] bg-[#eef3ff] px-4 py-3 text-left text-xs font-bold text-[#1f39a1]">
                    O'quvchi
                  </th>
                  {days.map((day) => {
                    const dt = dateFromKey(day.date);
                    return (
                      <th
                        key={day.date}
                        data-date={day.date}
                        className="min-w-[56px] px-1 py-2 text-center"
                      >
                        <button
                          type="button"
                          disabled={day.status === "upcoming" || day.status === "cancelled"}
                          title={dayTitle(day)}
                          onClick={() => onOpenDay(dt)}
                          className={`w-full rounded-lg px-1 py-1.5 transition-colors ${DAY_STYLE[day.status]}`}
                        >
                          <span className="block text-[10px] font-semibold uppercase opacity-70">
                            {HAFTA_QISQA[dt.getDay()]}
                          </span>
                          <span className="block text-sm font-bold leading-tight">
                            {String(dt.getDate()).padStart(2, "0")}
                          </span>
                        </button>
                        {day.extra && isPackage && day.lesson_id ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => toggleExtraFree(day)}
                            className="block w-full text-[9px] font-semibold text-purple-600 hover:underline"
                            title={`${dayTitle(day)}\n\nBosing: ${day.free ? "to'lovli qilish" : "bepul qilish"}`}
                          >
                            {day.free ? "qo'shimcha · bepul" : "qo'shimcha · to'lovli"}
                            {!isTeacher && day.extra_by_teacher && (
                              <span className="block font-normal text-amber-600">ustoz belgiladi</span>
                            )}
                          </button>
                        ) : day.extra ? (
                          <span
                            className="block text-[9px] font-semibold text-purple-600"
                            title={dayTitle(day)}
                          >
                            {day.free ? "qo'shimcha · bepul" : "qo'shimcha"}
                          </span>
                        ) : null}
                        {day.status === "cancelled" && (
                          <span className="block text-[9px] font-semibold text-gray-400" title={day.reason}>
                            Bekor
                          </span>
                        )}
                        {isOwner && day.status === "cancelled" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => restoreDay(day)}
                            className="mt-0.5 text-[9px] font-semibold text-[#1f39a1] hover:underline disabled:opacity-40"
                          >
                            Tiklash
                          </button>
                        )}
                        {isOwner && day.status !== "held" && day.status !== "cancelled" && (
                          <button
                            type="button"
                            disabled={busy}
                            title="Darsni bekor qilish"
                            onClick={() => {
                              setCancelDay(day);
                              setReason("");
                            }}
                            className="mt-0.5 inline-flex text-gray-300 hover:text-red-500 disabled:opacity-40"
                          >
                            <EventBusyIcon style={{ fontSize: 14 }} />
                          </button>
                        )}
                        {isOwner && isPackage && day.status !== "held" && day.status !== "cancelled" && (
                          <button
                            type="button"
                            disabled={busy}
                            title="Boshqa kunga ko'chirish"
                            onClick={() => {
                              setMoveDay(day);
                              setMoveTo("");
                            }}
                            className="mt-0.5 ml-1 inline-flex text-gray-300 hover:text-[#1f39a1] disabled:opacity-40"
                          >
                            <EventRepeatIcon style={{ fontSize: 14 }} />
                          </button>
                        )}
                      </th>
                    );
                  })}
                  <th className="sticky right-[72px] z-10 w-[72px] min-w-[72px] bg-[#eef3ff] px-3 py-3 text-center text-xs font-bold text-[#1f39a1]">
                    Oy
                  </th>
                  <th className="sticky right-0 z-10 w-[72px] min-w-[72px] bg-[#eef3ff] px-3 py-3 text-center text-xs font-bold text-[#1f39a1]">
                    Kurs
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr
                    key={s.id}
                    className="group border-t border-gray-50 hover:bg-[#f9faff]"
                  >
                    <td
                      className={`sticky left-0 z-10 bg-white px-4 py-3 font-semibold group-hover:bg-[#f9faff] ${
                        s.archived ? "text-gray-400" : "text-gray-800"
                      }`}
                    >
                      {s.full_name}
                      {!s.archived && bonus[s.id] && (
                        <span className="block">
                          <BonusMini info={bonus[s.id]} />
                        </span>
                      )}
                      {s.archived && (
                        <span
                          className="ml-1.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-100 text-gray-500"
                          title="Talaba guruhdan chiqarilgan (arxiv). Faqat belgisi bor oylarda ko'rinadi."
                        >
                          arxiv
                        </span>
                      )}
                      {s.trial_planned !== null && s.trial_planned !== undefined && !s.archived && (
                        <span
                          className="block text-[11px] font-medium text-purple-700"
                          title="Arizadan probniyga yozilgan. Dars kuni unga P belgisini qo'ying"
                        >
                          Probniy{s.trial_planned ? ` · ${s.trial_planned.slice(8, 10)}.${s.trial_planned.slice(5, 7)}` : ""}
                        </span>
                      )}
                      {/* Shu oyda qo'shilgan bo'lsa: qachondan va qayerdan */}
                      {s.joined_at && s.joined_at.slice(0, 7) === month && (
                        <span className="block text-[11px] font-normal text-blue-600">
                          {s.joined_at.slice(8, 10)}.{s.joined_at.slice(5, 7)} dan
                          {s.transferred_from && ` · "${s.transferred_from}" dan o'tkazilgan`}
                        </span>
                      )}
                    </td>
                    {days.map((day) => {
                      const value = s.records[day.date];
                      const excused = !!s.excused?.[day.date];
                      const cancelled = day.status === "cancelled";
                      const comments = s.comments?.[day.date] ?? [];
                      const trial = !!s.trial?.[day.date];
                      const late = s.late?.[day.date] || 0;
                      const canOpen = !cancelled && (value === false || value === true);
                      // Guruhga qo'shilishdan oldingi kun (belgisi yo'q bo'lsa): "hali guruhda emas"
                      if (s.joined_at && day.date < s.joined_at && value === undefined && !cancelled) {
                        return (
                          <td key={day.date} className="px-1 py-3 text-center" title="Hali guruhda emas">
                            <span className="inline-block w-9 h-9 rounded-full bg-gray-100/70" />
                          </td>
                        );
                      }
                      return (
                        <td
                          key={day.date}
                          className={`px-1 py-3 text-center ${cancelled ? "bg-gray-50" : ""}`}
                        >
                          {canOpen ? (
                            <button
                              type="button"
                              title={
                                value === true
                                  ? (late ? `${late} daqiqa kech keldi\n` : "") +
                                    (trial
                                      ? "Probniy dars (bepul). Bosing: oddiy darsga qaytarish"
                                      : "Bosing: probniy dars qilish")
                                  : comments.length
                                    ? commentsTitle(comments)
                                    : "Bosing: izoh yozish" + (isOwner ? " / sababli qilish" : "")
                              }
                              onClick={() => {
                                setCellFor({ studentId: s.id, date: day.date });
                                setCommentText("");
                              }}
                              className="relative rounded-full hover:ring-2 hover:ring-amber-300"
                            >
                              <Cell value={value} excused={excused} trial={trial} late={late} />
                              {comments.length > 0 && (
                                <span className="absolute -top-1 -right-1 h-0 w-0 border-l-[7px] border-t-[7px] border-l-transparent border-t-red-500" />
                              )}
                            </button>
                          ) : (
                            <Cell value={value} excused={excused} cancelled={cancelled} />
                          )}
                        </td>
                      );
                    })}
                    <td className="sticky right-[72px] z-10 w-[72px] min-w-[72px] bg-white px-3 py-3 text-center group-hover:bg-[#f9faff]">
                      <Stat stat={s.month} />
                    </td>
                    <td className="sticky right-0 z-10 w-[72px] min-w-[72px] bg-white px-3 py-3 text-center group-hover:bg-[#f9faff]">
                      <Stat stat={s.course} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1.5">
              <Cell value={true} /> Keldi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cell value={false} /> Kelmadi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cell value={false} excused /> Sababli
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cell value trial /> Probniy (bepul)
            </span>
            <span className="inline-flex items-center gap-2.5">
              <Cell value late={15} /> Kech keldi (daqiqa)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cell value={null} /> Ma'lumot yo'q
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-5 h-5 rounded-full bg-gray-100" /> Hali guruhda emas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="rounded bg-gray-100 px-1.5 text-gray-400 line-through">12</span> Bekor qilingan kun
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="relative inline-block h-3 w-3">
                <span className="absolute top-0 right-0 h-0 w-0 border-l-[7px] border-t-[7px] border-l-transparent border-t-red-500" />
              </span>
              Izoh bor
            </span>
            <span className="text-amber-600">
              To'q sariq sana: dars kuni o'tgan, yo'qlama kiritilmagan
            </span>
          </div>
          <p className="mt-2 text-xs text-gray-400">
            Kelmagan talaba belgisini (✗ yoki S) bosib izoh yozish mumkin; izohni ko'rish uchun
            sichqonchani belgi ustiga olib boring. Kelgan talaba belgisini (✓) bosib darsni probniy
            (bepul) qilish mumkin.
            {isOwner && " Asosiy admin: kun ostidagi belgini bosib darsni bekor qiladi, oynada esa kelmaganlikni \"sababli\" (dars saqlanadi) qiladi."}
          </p>
        </>
      )}

      {/* Kelmagan talaba katagi: izohlar va (asosiy admin) sababli/sababsiz */}
      {cellFor && cellStudent && cellPresent && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => !busy && setCellFor(null)} />
          <div className="fixed left-1/2 top-1/2 z-50 w-[380px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-gray-800">{cellStudent.full_name}</h3>
                <p className="mt-0.5 text-xs text-gray-500">
                  {cellFor.date} · darsga kelgan ·{" "}
                  <span className={cellTrial ? "font-semibold text-purple-600" : "font-semibold text-green-600"}>
                    {cellTrial ? "probniy dars" : "oddiy dars"}
                  </span>
                </p>
                {cellLate > 0 && (
                  <p className="mt-1 inline-block rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-600">
                    {cellLate} daqiqa kech kelgan
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setCellFor(null)}
                className="text-gray-400 hover:text-[#1f39a1]"
                aria-label="Yopish"
              >
                <CloseIcon style={{ fontSize: 20 }} />
              </button>
            </div>
            <div className="mt-4 rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500">
                {cellTrial ? (
                  <>
                    <b className="text-purple-600">Probniy dars:</b> bepul, ustozga pul yozilmaydi, paketdan
                    ayrilmaydi.
                  </>
                ) : (
                  <>
                    <b className="text-green-600">Oddiy dars:</b> ustozga haq yoziladi, paket kursda paketdan
                    ayriladi.
                  </>
                )}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => toggleTrial(cellStudent, cellFor.date, !cellTrial)}
                className={`mt-2 rounded-lg px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40 ${
                  cellTrial ? "bg-green-600 hover:bg-green-700" : "bg-purple-600 hover:bg-purple-700"
                }`}
              >
                {cellTrial ? "Oddiy darsga qaytarish" : "Probniy dars qilish"}
              </button>
            </div>
          </div>
        </>
      )}

      {cellFor && cellStudent && !cellPresent && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => !busy && setCellFor(null)} />
          <div className="fixed left-1/2 top-1/2 z-50 w-[420px] max-w-[92vw] max-h-[85vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-gray-800">{cellStudent.full_name}</h3>
                <p className="mt-0.5 text-xs text-gray-500">
                  {cellFor.date} · darsga kelmagan ·{" "}
                  <span className={cellExcused ? "font-semibold text-amber-600" : "font-semibold text-red-500"}>
                    {cellExcused ? "sababli" : "sababsiz"}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCellFor(null)}
                className="text-gray-400 hover:text-[#1f39a1]"
                aria-label="Yopish"
              >
                <CloseIcon style={{ fontSize: 20 }} />
              </button>
            </div>

            {isOwner && (
              <div className="mt-4 rounded-lg bg-gray-50 p-3">
                <p className="text-xs text-gray-500">
                  {cellExcused ? (
                    <>
                      <b className="text-amber-600">Dars saqlanadi:</b> bu dars uchun to'langan pul talabaga
                      qoladi va keyingi darslar uchun hisobga olinadi.
                    </>
                  ) : (
                    <>
                      <b className="text-red-500">Dars kuyadi:</b> bu dars uchun to'langan pul o'quv
                      markazida qoladi.
                    </>
                  )}
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggleExcused(cellStudent, cellFor.date, !cellExcused)}
                  className={`mt-2 rounded-lg px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40 ${
                    cellExcused ? "bg-red-500 hover:bg-red-600" : "bg-amber-500 hover:bg-amber-600"
                  }`}
                >
                  {cellExcused ? "Sababsiz qilish" : "Sababli qilish"}
                </button>
              </div>
            )}

            <div className="mt-4">
              <p className="text-sm font-medium text-gray-700">Izohlar</p>
              {cellComments.length === 0 ? (
                <p className="mt-1 text-xs text-gray-400">Hali izoh yo'q</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {cellComments.map((c) => (
                    <li key={c.id} className="rounded-lg border border-gray-100 bg-[#f9faff] px-3 py-2">
                      <div className="text-[11px] text-gray-500">
                        <span className="font-semibold text-gray-700">{c.author_name}</span> (
                        {ROLE_LABEL[c.author_role] || c.author_role}) · {fmtDateTime(c.created_at)}
                      </div>
                      <div className="mt-0.5 whitespace-pre-wrap text-sm text-gray-800">{c.text}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4">
              <textarea
                rows={3}
                maxLength={500}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Masalan: Telefon qildik, ko'tarmadi"
                className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-[#1f39a1] focus:outline-none focus:ring-2 focus:ring-[#1f39a1]/20"
              />
              <p className="mt-1 text-[11px] text-gray-400">Izoh saqlangach o'zgartirilmaydi va o'chirilmaydi.</p>
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={addComment}
                  disabled={busy || !commentText.trim()}
                  className="rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-medium text-white hover:bg-[#162870] disabled:opacity-40"
                >
                  {busy ? "Saqlanmoqda..." : "Izoh qo'shish"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Qo'shimcha dars kuni */}
      {addOpen && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setAddOpen(false)} />
          <div className="fixed left-1/2 top-1/2 z-50 w-[360px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-5 shadow-2xl">
            <h3 className="text-base font-semibold text-gray-800">
              {freeExtra ? "Qo'shimcha dars" : "Dars kuni qo'shish"}
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              Jadvaldan tashqari kunda bo'lgan dars. Keyingi oynada yo'qlama qilasiz va{" "}
              <b>izoh yozish majburiy</b> (nega shu kuni dars bo'lgani).
            </p>
            {freeExtra && (
              <p className="mt-2 rounded-lg bg-purple-50 px-3 py-2 text-xs text-purple-700">
                Bepul dars: talaba to'lovi va ustoz haqi o'zgarmaydi. Jadvaldagi kunni tanlasangiz, oddiy (asosiy)
                dars ochiladi.
              </p>
            )}
            <label className="mt-4 block text-sm font-medium text-gray-700">Sana</label>
            <input
              type="date"
              value={addDate}
              min={isTeacher ? todayKey : startKey || undefined}
              max={todayKey}
              disabled={isTeacher}
              onChange={(e) => setAddDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-[#1f39a1] focus:outline-none focus:ring-2 focus:ring-[#1f39a1]/20 disabled:bg-gray-50"
            />
            {isTeacher && (
              <p className="mt-1 text-[11px] text-gray-400">Ustoz faqat bugungi kun uchun qo'sha oladi.</p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
              >
                Yopish
              </button>
              <button
                type="button"
                onClick={openAddedDay}
                disabled={!addDate}
                className="rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-medium text-white hover:bg-[#162d80] disabled:opacity-40"
              >
                Davom etish
              </button>
            </div>
          </div>
        </>
      )}

      {/* Kunni ko'chirish */}
      {moveDay && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => !busy && setMoveDay(null)} />
          <div className="fixed left-1/2 top-1/2 z-50 w-[360px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-5 shadow-2xl">
            <h3 className="text-base font-semibold text-gray-800">Darsni boshqa kunga ko'chirish</h3>
            <p className="mt-1 text-xs text-gray-500">
              {moveDay.date.split("-").reverse().join(".")} kuni "ko'chirildi" deb belgilanadi, tanlangan kunning
              dars sahifasi ochiladi (yo'qlama va izoh).
            </p>
            <label className="mt-4 block text-sm font-medium text-gray-700">Yangi sana</label>
            <input
              type="date"
              value={moveTo}
              min={startKey || undefined}
              max={todayKey}
              onChange={(e) => setMoveTo(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-[#1f39a1] focus:outline-none focus:ring-2 focus:ring-[#1f39a1]/20"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMoveDay(null)}
                disabled={busy}
                className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
              >
                Yopish
              </button>
              <button
                type="button"
                onClick={submitMove}
                disabled={busy || !moveTo || moveTo === moveDay.date}
                className="rounded-lg bg-[#1f39a1] px-4 py-2 text-sm font-medium text-white hover:bg-[#162d80] disabled:opacity-40"
              >
                {busy ? "Saqlanmoqda..." : "Ko'chirish"}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Darsni bekor qilish oynasi */}
      {cancelDay && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => !busy && setCancelDay(null)} />
          <div className="fixed left-1/2 top-1/2 z-50 w-[360px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-5 shadow-2xl">
            <h3 className="text-base font-semibold text-gray-800">Darsni bekor qilish</h3>
            <p className="mt-1 text-xs text-gray-500">
              {cancelDay.date} kuni dars bo'lmaydi va yo'qlama qilib bo'lmaydi. Oylik kurslarda bu kun
              oydagi darslar sonidan chiqariladi.
            </p>
            <label className="mt-4 block text-sm font-medium text-gray-700">
              Sabab <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              maxLength={200}
              autoFocus
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Masalan: Yangi yil bayrami"
              className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-[#1f39a1] focus:outline-none focus:ring-2 focus:ring-[#1f39a1]/20"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelDay(null)}
                disabled={busy}
                className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
              >
                Yopish
              </button>
              <button
                type="button"
                onClick={submitCancel}
                disabled={busy || !reason.trim()}
                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-40"
              >
                {busy ? "Saqlanmoqda..." : "Bekor qilish"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}