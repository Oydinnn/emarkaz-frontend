// dars jadvalidagi dars kunlarini ustiga bosgandagi sahifa, o'sha kungi dars ma'lumotlari va yo'qlama jadvali chiqadi

import { useState, useEffect } from "react";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PersonIcon from "@mui/icons-material/Person";
import Alert from "@mui/material/Alert";
import Snackbar from "@mui/material/Snackbar";
import api from "../../services/axios";
import { useAuth } from "../../contexts/AuthContext";
import { timeForDay, weekDayOf } from "./dayTimes";
import { BonusMini, TeacherBonusButton, TeacherPenaltyButton } from "./GroupBonus";
import { useGroupBonus } from "./groupBonusUtils";
import StudentContact from "./StudentContact";

// Hafta kunlari va oylar (GroupInner.jsx bilan bir xil)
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
const OY_QISQA = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEK_DAY_MAP_INDEX = {
  SUNDAY: 0,
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
};

function computeLessonDays(weekDays, year, month) {
  if (!weekDays?.length) return [];
  const targets = weekDays
    .map((d) => WEEK_DAY_MAP_INDEX[d])
    .filter((d) => d !== undefined);
  const result = [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    if (targets.includes(date.getDay())) result.push(date);
  }
  return result;
}

// ─── Teacher uchun dars vaqti oynasi (backend bilan bir xil qoida, Toshkent vaqti) ───
const TZ = "Asia/Tashkent";

function tashkentNow() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return {
    weekDay: p.weekday.toUpperCase(),
    minutes: Number(p.hour) * 60 + Number(p.minute),
  };
}

// Diqqat: bazadagi duration_hours ustunida DAQIQA saqlanadi (masalan 90 = 90 min)
function getLessonDurationMinutes(guruh) {
  const v = guruh?.course_duration_hours ?? guruh?.course?.duration_hours;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function minutesToHHMM(total) {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// "ok" | "before" | "after" | "notday" | "unknown"
function getLessonWindowStatus(guruh) {
  const duration = getLessonDurationMinutes(guruh);
  if (!guruh?.start_time || !duration) return "unknown"; // ma'lumot yo'q: backend baribir tekshiradi
  const now = tashkentNow();
  if (Array.isArray(guruh.week_day) && !guruh.week_day.includes(now.weekDay)) {
    return "notday";
  }
  // Bugungi kun vaqti (kunlarga qarab boshqa vaqt bo'lishi mumkin)
  const [h, m] = timeForDay(guruh, now.weekDay).split(":").map(Number);
  const start = h * 60 + m;
  const end = start + duration;
  if (now.minutes < start) return "before";
  if (now.minutes > end) return "after";
  return "ok";
}

export default function GroupLessonDay({ date, guruh, onBack, onSelectDate }) {
  const { role, user } = useAuth();
  const isTeacher = String(role || "").toUpperCase() === "TEACHER";
  const [photoFailed, setPhotoFailed] = useState(false);
  const { bonus, teacherMax, reloadBonus } = useGroupBonus(guruh?.id);

  const [activeTab, setActiveTab] = useState("Teacher");
  const [themeMode, setThemeMode] = useState(null); // null | "plan" | "other"
  const [plan, setPlan] = useState(null); // shu kunning dars rejasi
  const [themeText, setThemeText] = useState("");

  const [students, setStudents] = useState([]);
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(false);
  const [description, setDescription] = useState("");
  // Jadvaldan tashqari (qo'shimcha) dars kunining izohi
  const [note, setNote] = useState("");
  // Paket kurs: qo'shimcha dars bepulmi (paketdan ayrilmaydi)
  const [extraFree, setExtraFree] = useState(false);
  // Oyning haqiqiy dars kunlari (jadval + qo'shimcha kunlar + bekor qilinganlar) — jurnaldan
  const [journalDates, setJournalDates] = useState(null);
  const [successOpen, setSuccessOpen] = useState(false);
  const [tgStatus, setTgStatus] = useState(null); // { status: sent|edited|failed|off, error }
  const [, setTick] = useState(0);

  // Dars vaqti o'tib ketganda sahifa o'zi yangilansin (har 30 soniyada qayta hisoblash)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(id);
  }, []);

  // Guruh o'quvchilarini API dan yuklash
  useEffect(() => {
    if (!guruh?.id) return;

    // Avval guruh prop ichidagi students ni ishlatamiz
    if (guruh.students?.length > 0) {
      // default: yangi dars uchun hamma qatnashmagan deb belgilaymiz
      setStudents(guruh.students.map((s) => ({ ...s, attended: false })));
      // lekin keyin API dan dars bor-yo'qligini tekshiramiz
    }

    // Agar students bo'sh bo'lsa, API dan qayta yuklash
    api
      .get(`/groups/${guruh.id}`)
      .then((res) => {
        const data = res.data?.data ?? res.data;
        const studentList = data?.students || [];
        // if we didn't already set students from prop, set defaults
        setStudents((prev) =>
          prev.length
            ? prev
            : studentList.map((s) => ({ ...s, attended: false })),
        );
      })
      .catch(() => setStudents((prev) => (prev.length ? prev : [])));
  }, [guruh?.id, guruh?.students]);

  // Shu kunning rejasini oylik dars rejasidan olish
  useEffect(() => {
    if (!guruh?.id || !date) return;
    const isoDate = new Date(date).toLocaleDateString("en-CA");
    let cancelled = false;
    setPlan(null);
    api
      .get(`/groups/${guruh.id}/plan?month=${isoDate.slice(0, 7)}`)
      .then((res) => {
        const items = res.data?.data?.items || [];
        if (!cancelled) setPlan(items.find((i) => i.date === isoDate) || null);
      })
      .catch((err) => console.error(err));
    return () => {
      cancelled = true;
    };
  }, [guruh?.id, date]);

  // Saqlangan mavzu rejadan farq qilsa "Boshqa", aks holda reja tanlanadi
  const isOtherTheme = themeMode
    ? themeMode === "other"
    : !plan || (!!lesson && lesson.topic !== plan.topic);
  const usePlan = !isOtherTheme && !!plan;
  const shownTopic = usePlan ? plan.topic : themeText;

  // Sanalar qatori uchun: shu oyning haqiqiy dars kunlari (qo'shimcha kunlar ham)
  useEffect(() => {
    if (!guruh?.id || !date) return;
    const month = new Date(date).toLocaleDateString("en-CA").slice(0, 7);
    let off = false;
    api
      .get(`/groups/${guruh.id}/journal?month=${month}`)
      .then((res) => {
        const days = res.data?.data?.days ?? [];
        if (!off) setJournalDates(days.map((x) => x.date));
      })
      .catch(() => !off && setJournalDates(null));
    return () => {
      off = true;
    };
  }, [guruh?.id, date]);

  // yuklash: dars va yo'qlama uchun API chaqiruvi (date param ga mos)
  useEffect(() => {
    if (!guruh?.id || !date) return;
    const isoDate = new Date(date).toLocaleDateString("en-CA");
    setLoading(true);
    api
      .get(`/groups/${guruh.id}/lessons?date=${isoDate}`)
      .then((res) => {
        const data = res.data?.data ?? res.data;
        if (data?.lesson) {
          setLesson(data.lesson);
          setThemeText(data.lesson.topic || "");
          setDescription(data.lesson.description || "");
          setNote(data.lesson.note || "");
          setExtraFree(!!data.lesson.is_extra);
          // map attendance
          if (Array.isArray(data.attendance)) {
            setStudents((prevStudents) => {
              // ensure we have students list
              const base = prevStudents.length
                ? prevStudents
                : data.attendance.map((a) => ({
                    id: a.student_id,
                    full_name: a.full_name,
                    photo: a.photo,
                  }));
              return base.map((s) => {
                const att = data.attendance.find((a) => a.student_id === s.id);
                return { ...s, attended: !!att?.isPresent, late: att?.late_minutes ?? "" };
              });
            });
          }
        } else {
          setLesson(null);
          setExtraFree(false);
        }
      })
      .catch((err) => {
        // 404 means no lesson on that date — treat as new lesson (don't overwrite students)
        if (err?.response?.status === 404) {
          setLesson(null);
          setExtraFree(false);
        } else {
          console.error(err);
        }
      })
      .finally(() => setLoading(false));
  }, [guruh?.id, date]);

  const saveLesson = async () => {
    if (!canEdit || !guruh?.id) return;
    if (extraDay && note.trim().length < 3) {
      alert("Jadvaldan tashqari dars kuni: izoh yozing (nega shu kuni dars bo'ldi)");
      return;
    }
    const isoDate = new Date(date).toLocaleDateString("en-CA");
    const payload = {
      topic: shownTopic,
      ...(extraDay ? { note: note.trim() } : {}),
      ...(extraDay && isPackage ? { extra_free: extraFree } : {}),
      description:
        usePlan && (!lesson || themeMode === "plan")
          ? plan.description || ""
          : description || "",
      attendances: students.map((s) => ({
        student_id: s.id,
        isPresent: !!s.attended,
        // Kech kelgan daqiqalar (faqat kelganda)
        late_minutes: s.attended && Number(s.late) > 0 ? Number(s.late) : null,
      })),
    };
    try {
      setLoading(true);
      const res = await api.post(
        `/groups/${guruh.id}/lessons?date=${isoDate}`,
        payload,
      );
      const data = res.data?.data ?? res.data;
      setTgStatus(res.data?.telegram ?? null);
      reloadBonus(); // yo'qlama o'zgardi — bonus va ketma-ketlik yangilanadi
      if (data) {
        setLesson(data);
        // refresh attendance from server to ensure we have the same representation
        try {
          const ref = await api.get(
            `/groups/${guruh.id}/lessons?date=${isoDate}`,
          );
          const refData = ref.data?.data ?? ref.data;
          if (refData?.lesson) {
            setLesson(refData.lesson);
            setThemeText(refData.lesson.topic || "");
            setDescription(refData.lesson.description || "");
            setNote(refData.lesson.note || "");
          }
          if (Array.isArray(refData?.attendance)) {
            setStudents((prevStudents) => {
              const base = prevStudents.length
                ? prevStudents
                : refData.attendance.map((a) => ({
                    id: a.student_id,
                    full_name: a.full_name,
                    photo: a.photo,
                  }));
              return base.map((s) => {
                const att = refData.attendance.find(
                  (a) => a.student_id === s.id,
                );
                return { ...s, attended: !!att?.isPresent, late: att?.late_minutes ?? "" };
              });
            });
          }
        } catch (e) {
          console.error("refresh after save failed", e);
        }
      }
      setSuccessOpen(true);
    } catch (e) {
      console.error(e);
      const status = e?.response?.status;
      if (status === 409) {
        // Lesson already exists for this date — fetch it and update UI
        try {
          const ref = await api.get(
            `/groups/${guruh.id}/lessons?date=${isoDate}`,
          );
          const refData = ref.data?.data ?? ref.data;
          if (refData?.lesson) {
            setLesson(refData.lesson);
            setThemeText(refData.lesson.topic || "");
            setDescription(refData.lesson.description || "");
            setNote(refData.lesson.note || "");
          }
          if (Array.isArray(refData?.attendance)) {
            setStudents((prevStudents) => {
              const base = prevStudents.length
                ? prevStudents
                : refData.attendance.map((a) => ({
                    id: a.student_id,
                    full_name: a.full_name,
                    photo: a.photo,
                  }));
              return base.map((s) => {
                const att = refData.attendance.find(
                  (a) => a.student_id === s.id,
                );
                return { ...s, attended: !!att?.isPresent, late: att?.late_minutes ?? "" };
              });
            });
          }
          alert("Bu sanada dars allaqachon mavjud. Mavjud dars yuklandi.");
        } catch (re) {
          console.error("refresh after conflict failed", re);
          alert(e?.response?.data?.message || "Xatolik: dars saqlanmadi");
        }
      } else {
        // 403 (dars vaqti tugagan va h.k.) xabari ham shu yerda ko'rsatiladi
        alert(e?.response?.data?.message || "Xatolik: dars saqlanmadi");
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleStudent = (id) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, attended: !s.attended } : s)),
    );
  };

  const setLate = (id, value) => {
    const v = value.replace(/\D/g, "").slice(0, 3);
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, late: v } : s)));
  };

  const d = new Date(date);
  // sanalar solishtirish uchun startOfDay
  const startOfDay = (dt) =>
    new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const today = startOfDay(new Date());
  const current = startOfDay(d);
  const isToday = today.getTime() === current.getTime();
  const isPast = current.getTime() < today.getTime();
  const isFuture = current.getTime() > today.getTime();

  // ── Tahrirlash huquqi ──
  // Admin/SuperAdmin: kelajakdan boshqa istalgan kunni tahrirlay oladi.
  // Teacher: faqat bugun va faqat dars vaqti ichida.
  // Jadvaldan tashqari kun: faqat paket kurslarda (izoh bilan). Ustoz — faqat bugun, istalgan vaqtda.
  // Kartada ko'rsatiladigan ustoz: ustoz panelida — tizimga kirgan ustozning o'zi
  const groupTeachers = guruh.teachers || [];
  const cardTeacher =
    (isTeacher && groupTeachers.find((t) => user?.id && t.id === user.id)) || groupTeachers[0] || null;
  const photoUrl = (photo) => {
    if (!photo) return null;
    if (photo.startsWith("http")) return photo;
    const base = import.meta.env.VITE_API_URL?.replace("/api/v1", "") || "http://localhost:3000";
    return photo.startsWith("/") ? `${base}${photo}` : `${base}/uploads/${photo}`;
  };
  const cardPhoto = photoUrl(cardTeacher?.photo);
  const isPackage = guruh.course?.billing_type === "PACKAGE";
  // Oylik kursda qo'shimcha (bepul) darsga ruxsat bo'lsa, jadvaldan tashqari kun ham ochiladi
  const freeExtra = !isPackage && !!guruh.course?.allow_extra_lessons;
  const extraAllowed = isPackage || freeExtra;
  const extraDay = !(guruh.week_day || []).includes(weekDayOf(d));
  const windowStatus = isTeacher && isToday && !extraDay ? getLessonWindowStatus(guruh) : null;
  const canEdit = isFuture || (extraDay && !extraAllowed)
    ? false
    : isTeacher
      ? isToday && (extraDay || windowStatus === "ok" || windowStatus === "unknown")
      : true;

  let lockMessage = null;
  if (!isFuture && extraDay && !extraAllowed) {
    lockMessage =
      "Bu kun guruh jadvalida yo'q. Oylik kursda dars faqat jadvaldagi kunlarda bo'ladi (qo'shimcha darslar uchun kurs sozlamasida ruxsat bering).";
  } else if (!isFuture && !canEdit) {
    if (isPast) {
      lockMessage = "Bu dars kuni o'tib ketgan. Faqat admin o'zgartira oladi.";
    } else if (windowStatus === "after") {
      lockMessage = "Dars vaqti tugagan. Faqat admin yo'qlamani o'zgartira oladi.";
    } else if (windowStatus === "before") {
      lockMessage = "Dars hali boshlanmadi. Yo'qlama dars vaqtida qilinadi.";
    } else if (windowStatus === "notday") {
      lockMessage =
        "Bugun bu guruhning dars kuni emas. Faqat admin o'zgartira oladi.";
    }
  }

  const durationMinutes = getLessonDurationMinutes(guruh);
  // Shu dars sanasining vaqti (kunlarga qarab boshqa vaqt bo'lishi mumkin)
  const lessonStart = timeForDay(guruh, weekDayOf(d)) || "09:30";
  let endTimeText = guruh.end_time || "12:30";
  if (guruh.start_time && durationMinutes) {
    const [sh, sm] = lessonStart.split(":").map(Number);
    endTimeText = minutesToHHMM(sh * 60 + sm + Math.round(durationMinutes));
  }

  const formattedDate = `${d.getDate()} ${OY_NOMLARI[d.getMonth()]}, ${d.getFullYear()}`;
  const formattedDateDot = `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;

  // Sanalar qatori: jadval kunlari + jurnaldagi haqiqiy kunlar (qo'shimcha/ko'chirilgan) + tanlangan kun
  const keyOf = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const dayKeys = new Set(computeLessonDays(guruh.week_day || [], d.getFullYear(), d.getMonth()).map(keyOf));
  (journalDates || []).forEach((k) => dayKeys.add(k));
  dayKeys.add(keyOf(d));
  const monthDays = [...dayKeys].sort().map((k) => {
    const [yy, mm, dd] = k.split("-").map(Number);
    return new Date(yy, mm - 1, dd);
  });

  return (
    <div className="min-h-screen bg-white">
      <Snackbar
        open={successOpen}
        autoHideDuration={2500}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        onClose={() => setSuccessOpen(false)}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setSuccessOpen(false)}
          sx={{ width: "100%" }}
        >
          Dars va yo'qlama saqlandi!
          {tgStatus?.status === "sent" && " Telegramga yuborildi."}
          {tgStatus?.status === "edited" && " Telegramdagi xabar yangilandi."}
        </Alert>
      </Snackbar>

      <Snackbar
        open={tgStatus?.status === "failed"}
        autoHideDuration={6000}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        onClose={() => setTgStatus(null)}
        sx={{ mt: 8 }}
      >
        <Alert severity="warning" variant="filled" onClose={() => setTgStatus(null)} sx={{ width: "100%" }}>
          Yo'qlama saqlandi, lekin Telegramga yuborilmadi: {tgStatus?.error}
        </Alert>
      </Snackbar>

      <div className="p-4 sm:p-8 max-w-7xl mx-auto">
        {/* Header / Back button */}
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={onBack}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors"
          >
            <ArrowBackIcon />
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">
            Dars tafsilotlari
          </h1>
        </div>

        {/* Top section: Month timeline */}
        <div className="mb-8 mt-2">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">
            O'quv oyi kunlari
          </h3>
          <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
            {monthDays.map((md, idx) => {
              const isSelected =
                md.getDate() === d.getDate() && md.getMonth() === d.getMonth();
              return (
                <button
                  type="button"
                  key={idx}
                  onClick={() => !isSelected && onSelectDate?.(md)}
                  title={`${md.getDate()} ${OY_NOMLARI[md.getMonth()]} darsini ochish`}
                  className={`flex flex-col items-center justify-center min-w-[56px] h-14 rounded-lg transition-colors ${isSelected ? "bg-[#10b981] text-white shadow-md cursor-default" : "bg-gray-100 text-gray-500 hover:bg-gray-200 cursor-pointer"}`}
                >
                  <span
                    className={`text-[10px] uppercase font-semibold ${isSelected ? "text-white" : "text-gray-400"}`}
                  >
                    {OY_QISQA[md.getMonth()]}
                  </span>
                  <span className="text-sm font-bold leading-tight mt-0.5">
                    {String(md.getDate()).padStart(2, "0")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-6 border-b border-gray-200 mb-6">
          {["Assistant", "Teacher"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-2 text-sm font-semibold transition-colors relative ${activeTab === tab ? "text-[#10b981]" : "text-gray-400 hover:text-gray-600"}`}
            >
              {tab}
              {activeTab === tab && (
                <div className="absolute bottom-0 left-0 w-full h-[2px] bg-[#10b981] rounded-t-full" />
              )}
            </button>
          ))}
        </div>

        {/* Teacher Card */}
        <div className="bg-[#f8fafc] rounded-xl p-5 mb-8 border border-gray-100 w-full sm:w-2/3 md:w-1/2 lg:w-1/3">
          <h4 className="text-sm font-bold text-gray-800 mb-4">Ma'lumot</h4>
          <div className="flex items-center gap-3 mb-6">
            {cardPhoto && !photoFailed ? (
              <img
                src={cardPhoto}
                alt={cardTeacher?.full_name || ""}
                onError={() => setPhotoFailed(true)}
                className="w-12 h-12 rounded-full object-cover border border-[#1f39a1]/20 shadow-sm"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-[#eef2ff] flex items-center justify-center text-[#1f39a1] text-lg font-bold shadow-sm">
                {cardTeacher?.full_name?.charAt(0)?.toUpperCase() || <PersonIcon />}
              </div>
            )}
            <div>
              <p className="text-sm font-bold text-gray-800">
                {cardTeacher?.full_name || "—"}
              </p>
              <p className="text-xs text-[#10b981] font-medium mt-0.5">
                Teacher
              </p>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-4">
            <div>
              <p className="text-[10px] text-gray-400 mb-1 font-medium">
                Dars kuni
              </p>
              <p className="text-xs font-bold text-gray-700 leading-tight">
                {formattedDate}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-gray-400 mb-1 font-medium">
                Dars vaqti
              </p>
              <p className="text-xs font-bold text-gray-700 leading-tight">
                {lessonStart} - {endTimeText}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-gray-400 mb-1 font-medium">
                Filial
              </p>
              <p className="text-xs font-bold text-gray-700 leading-tight">
                {guruh.branch || "—"}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-gray-400 mb-1 font-medium">Xona</p>
              <p className="text-xs font-bold text-gray-700 leading-tight">
                {guruh.room || "—"}
              </p>
            </div>
          </div>
        </div>

        {/* Group Info */}
        <h2 className="text-lg font-extrabold text-gray-800 mb-8">
          {guruh.name || ""} {formattedDateDot}
        </h2>

        <div className="mb-4">
          <h3 className="text-base font-bold text-gray-800 mb-4">
            Yo'qlama va mavzu kiritish
          </h3>

          {lockMessage && (
            <div className="mb-5 w-full sm:w-2/3 lg:w-1/2">
              <Alert severity="warning" variant="outlined">
                {lockMessage}
              </Alert>
            </div>
          )}

          {extraDay && extraAllowed && !isFuture && (
            <div className="mb-5 w-full sm:w-2/3 lg:w-1/2 rounded-xl border border-purple-200 bg-purple-50/60 p-4">
              <p className="text-sm font-semibold text-purple-700">
                {freeExtra ? "Qo'shimcha (bepul) dars" : "Jadvaldan tashqari dars kuni"}
              </p>
              <p className="text-xs text-purple-600/80 mt-0.5">
                Bu kun guruh jadvalida yo'q. Nega shu kuni dars bo'lganini aniq yozing.
                {freeExtra && " Talaba to'lovi va ustoz haqiga ta'sir qilmaydi."}
              </p>
              <label className="mt-3 block text-xs font-medium text-gray-700">
                Izoh <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={note}
                disabled={!canEdit}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Masalan: Sitora ishdan keyin keldi, seshanba o'rniga"
                className="mt-1 w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 disabled:bg-gray-50"
              />
              {isPackage && (
                <div className="mt-3">
                  <p className="text-xs font-medium text-gray-700">Bu dars:</p>
                  <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { v: false, t: "To'lovli", d: "paketdan 1 dars ayriladi" },
                      { v: true, t: "Bepul", d: "paketdan ayrilmaydi, ustozga haq yo'q" },
                    ].map((o) => (
                      <button
                        key={o.t}
                        type="button"
                        disabled={!canEdit}
                        onClick={() => setExtraFree(o.v)}
                        className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                          extraFree === o.v
                            ? "border-purple-500 bg-white text-purple-700 ring-2 ring-purple-200"
                            : "border-purple-200 bg-white/60 text-gray-600 hover:border-purple-400"
                        } disabled:opacity-60`}
                      >
                        <span className="font-semibold">{o.t}</span>
                        <span className="block text-[11px] text-gray-500">{o.d}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-6 mb-5 pl-1">
            <label className="flex items-center gap-2.5 cursor-pointer group">
              <div
                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${!isOtherTheme ? "border-[#10b981]" : "border-gray-300 group-hover:border-gray-400"}`}
              >
                {!isOtherTheme && (
                  <div className="w-2 h-2 rounded-full bg-[#10b981]" />
                )}
              </div>
              <input
                type="radio"
                className="hidden"
                checked={!isOtherTheme}
                onChange={() => canEdit && plan && setThemeMode("plan")}
              />
              <span
                className={`text-sm ${!isOtherTheme ? "text-[#10b981] font-semibold" : "text-gray-500 font-medium"}`}
              >
                O'quv reja bo'yicha
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer group">
              <div
                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${isOtherTheme ? "border-[#10b981]" : "border-gray-300 group-hover:border-gray-400"}`}
              >
                {isOtherTheme && (
                  <div className="w-2 h-2 rounded-full bg-[#10b981]" />
                )}
              </div>
              <input
                type="radio"
                className="hidden"
                checked={isOtherTheme}
                onChange={() => {
                  if (!canEdit) return;
                  setThemeText(shownTopic);
                  setThemeMode("other");
                }}
              />
              <span
                className={`text-sm ${isOtherTheme ? "text-[#10b981] font-semibold" : "text-gray-500 font-medium"}`}
              >
                Boshqa
              </span>
            </label>
          </div>

          <div className="mb-8">
            <label className="block text-xs font-bold text-gray-600 mb-1.5 ml-1">
              <span className="text-red-500 mr-1">*</span>Mavzu
            </label>
            <input
              type="text"
              value={shownTopic}
              onChange={(e) => canEdit && setThemeText(e.target.value)}
              readOnly={!canEdit || usePlan}
              className="w-full sm:w-1/2 lg:w-1/3 p-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#10b981]/30 focus:border-[#10b981] transition-all"
              placeholder="Mavzuni kiriting..."
            />
            {!plan && (
              <p className="text-xs text-gray-400 mt-1.5 ml-1">
                Bu kun uchun dars rejasi kiritilmagan.
              </p>
            )}
          </div>

          {/* Attendance Table */}
          {isFuture ? (
            <div className="w-full mt-4 border border-gray-100 rounded-xl overflow-hidden p-8 text-center">
              <p className="text-lg font-semibold text-gray-700">
                Bu dars hali kelmagan
              </p>
              <p className="text-sm text-gray-500 mt-2">
                Kelajakdagi darslarni ochish mumkin emas.
              </p>
            </div>
          ) : (
            <div className="w-full mt-4 border border-gray-100 rounded-xl overflow-hidden">
              <div className="flex px-5 py-3 border-b border-gray-100 bg-gray-50/80">
                <div className="w-12 text-xs font-bold text-gray-500">#</div>
                <div className="flex-1 text-xs font-bold text-gray-500">
                  O'quvchi ismi
                </div>
                <div className="w-24 text-xs font-bold text-gray-500 text-center">
                  Vaqti
                </div>
                <div className="w-20 text-xs font-bold text-gray-500 text-center pr-2">
                  Keldi
                </div>
                <div className="w-24 text-xs font-bold text-gray-500 text-center">
                  Kech (daq.)
                </div>
              </div>

              <div className="bg-white">
                {students.length > 0 ? (
                  students.map((s, idx) => (
                    <div
                      key={s.id || idx}
                      className="flex px-5 py-4 border-b border-gray-50 items-center hover:bg-gray-50/50 transition-colors"
                    >
                      <div className="w-12 text-sm text-gray-500 font-medium">
                        {idx + 1}
                      </div>
                      <div className="flex-1 text-sm font-semibold text-gray-800">
                        <StudentContact student={s} absent={!!lesson && !s.attended} />
                        <div className="mt-0.5 flex items-center gap-2">
                          <BonusMini info={bonus[s.id]} />
                          {isTeacher && bonus[s.id] && (
                            <TeacherBonusButton
                              groupId={guruh.id}
                              studentId={s.id}
                              studentName={s.full_name}
                              info={bonus[s.id]}
                              max={teacherMax}
                              onDone={reloadBonus}
                            />
                          )}
                          {isTeacher && bonus[s.id] && (
                            <TeacherPenaltyButton
                              groupId={guruh.id}
                              studentId={s.id}
                              studentName={s.full_name}
                              info={bonus[s.id]}
                              max={teacherMax}
                              onDone={reloadBonus}
                            />
                          )}
                        </div>
                      </div>
                      <div className="w-24 text-sm font-semibold text-gray-600 text-center">
                        {lessonStart}
                      </div>
                      <div className="w-20 flex justify-center">
                        <button
                          onClick={() => canEdit && toggleStudent(s.id)}
                          className={`w-10 h-5 rounded-full relative transition-colors ${s.attended ? "bg-[#10b981]" : "bg-gray-200"} ${!canEdit ? "opacity-60 cursor-not-allowed" : ""}`}
                          aria-disabled={!canEdit}
                          disabled={!canEdit}
                        >
                          <div
                            className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all shadow-sm ${s.attended ? "left-5" : "left-0.5"}`}
                          />
                        </button>
                      </div>
                      <div className="w-24 flex justify-center">
                        {s.attended ? (
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="—"
                            value={s.late ?? ""}
                            onChange={(e) => setLate(s.id, e.target.value)}
                            disabled={!canEdit}
                            title="Kech kelgan bo'lsa necha daqiqa (bo'sh = o'z vaqtida)"
                            className="w-14 text-center text-sm border border-gray-200 rounded-lg py-1 focus:outline-none focus:border-[#1f39a1] disabled:bg-gray-50"
                          />
                        ) : (
                          <span className="text-gray-300 text-sm">—</span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-sm text-gray-400 text-center border-b border-gray-50">
                    Talabalar topilmadi
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action buttons */}
          {!isFuture && (
            <div className="mt-8 flex justify-end gap-3 pb-10">
              <button
                onClick={onBack}
                className="px-6 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors font-semibold text-sm"
              >
                Bekor qilish
              </button>
              <button
                onClick={saveLesson}
                disabled={!canEdit || loading}
                className={`px-8 py-2.5 rounded-xl text-white shadow-md transition-all font-semibold text-sm ${canEdit ? "bg-[#10b981] shadow-emerald-200 hover:bg-[#059669]" : "bg-gray-300 cursor-not-allowed"}`}
              >
                {loading ? "Saqlanmoqda..." : "Saqlash"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}