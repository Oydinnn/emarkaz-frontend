import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSidebar } from "../../contexts/SidebarContext";

import GroupIcon from "@mui/icons-material/Group";
import SchoolIcon from "@mui/icons-material/School";
import PersonIcon from "@mui/icons-material/Person";
import AddIcon from "@mui/icons-material/Add";
import ArchiveIcon from "@mui/icons-material/Archive";
import SearchIcon from "@mui/icons-material/Search";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import CloseIcon from "@mui/icons-material/Close";
import RefreshIcon from "@mui/icons-material/Refresh";
import ToggleOnIcon from "@mui/icons-material/ToggleOn";
import ToggleOffIcon from "@mui/icons-material/ToggleOff";
import api from "../../services/axios";
import { DayTimesEditor, cleanDayTimes, scheduleText, sortDays } from "./dayTimes";

// Talabani qidirib tanlash (ism, login yoki telefon bo'yicha)
function StudentPicker({ students, selected, onPick, className }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const text = q.trim().toLowerCase();
  // Telefon bo'yicha faqat raqam (va + - ( ) bo'shliq) yozilganda qidiriladi
  const isPhoneQuery = /^[\d\s+()-]+$/.test(q.trim());
  const digits = isPhoneQuery ? q.replace(/\D/g, "") : "";
  const list = students
    .filter((s) => !selected.includes(s.id))
    .filter(
      (s) =>
        !text ||
        s.full_name?.toLowerCase().includes(text) ||
        s.username?.toLowerCase().includes(text) ||
        (digits.length > 0 && (s.phone || "").replace(/\D/g, "").includes(digits))
    )
    .slice(0, 50);

  return (
    <div className="relative">
      <input
        type="text"
        className={className}
        value={q}
        placeholder="Ism, login yoki telefon bo'yicha qidiring..."
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      />
      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg">
          {list.length === 0 ? (
            <div className="px-3 py-2 text-sm text-gray-400">Topilmadi</div>
          ) : (
            list.map((s) => (
              <button
                key={s.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onPick(s.id);
                  setQ("");
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-[#f0f4ff] flex justify-between gap-2"
              >
                <span className="text-gray-700">{s.full_name}</span>
                <span className="text-xs text-gray-400">{s.phone}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================
// JADVAL USTUNLARI — header va row uchun bir xil kenglik
// ============================================================
// Backend ogohlantirish (409 GROUP_WARNING) qaytarsa, admin tasdiqlasa force bilan qayta yuboriladi
async function withWarningConfirm(send) {
  try {
    return await send(false);
  } catch (error) {
    const data = error.response?.data;
    if (error.response?.status === 409 && data?.code === "GROUP_WARNING") {
      if (!confirm(data.message + "\n\nBaribir saqlansinmi?")) return null;
      return await send(true);
    }
    throw error;
  }
}

const COLS = [
  { label: "Status", cls: "flex-1" },
  { label: "Guruh", cls: "flex-1" },
  { label: "Kurs", cls: "flex-1" },
  { label: "Davomiyligi", cls: "flex-1" },
  { label: "Dars vaqti", cls: "flex-1" },
  { label: "Xona", cls: "flex-1" },
  { label: "O'qituvchi", cls: "flex-1" },
  { label: "Talabalar", cls: "flex-1" },
  { label: "Amallar", cls: "flex-1" },
];

function StatCard({ icon, label, value, bg, color }) {
  const Icon = icon;
  return (
    <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm p-6 hover:shadow-md hover:border-[#1f39a1]/20 dark:hover:border-blue-500/30 transition-all duration-300 group flex-1 min-w-[130px]">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm text-[#4a5568] dark:text-gray-400 font-medium">{label}</p>
          <div className="text-3xl font-bold mt-2 text-gray-800 dark:text-white">{value}</div>
        </div>
        <div className={`w-12 h-12 ${bg} rounded-full flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-md`}>
          {Icon ? <Icon className={`${color} w-6 h-6`} /> : null}
        </div>
      </div>
    </div>
  );
}

// Maksimal o'quvchilar: xona sig'imi bilan solishtirib ko'rsatadi
function MaxStudentField({ forma, setForma, rooms, inputCls, onTouch }) {
  const room = rooms.find((r) => r.id === forma.room_id);
  const capacity = room?.capacity || null;
  const value = Number(forma.max_student) || 0;
  const over = capacity && value > capacity;
  return (
    <div>
      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
        Maksimal o'quvchilar
      </label>
      <input
        type="number"
        min={1}
        className={`${inputCls} mt-1`}
        value={forma.max_student}
        onChange={(e) => {
          onTouch();
          setForma((f) => ({ ...f, max_student: e.target.value === "" ? "" : Number(e.target.value) }));
        }}
      />
      {capacity ? (
        <p className={`text-xs mt-1 ${over ? "text-amber-600" : "text-gray-400"}`}>
          "{room.name}" xonasi sig'imi: {capacity} kishi
          {over && " — limit sig'imdan katta"}
        </p>
      ) : (
        <p className="text-xs mt-1 text-gray-400">Guruhga qo'shish mumkin bo'lgan eng ko'p o'quvchi soni</p>
      )}
    </div>
  );
}

// Xona tanlanganda: limit qo'lda o'zgartirilmagan bo'lsa, xona sig'imi qo'yiladi
function pickRoom(setForma, rooms, roomId, touched) {
  const room = rooms.find((r) => r.id === roomId);
  setForma((f) => ({
    ...f,
    room_id: roomId,
    ...(!touched && room?.capacity ? { max_student: room.capacity } : {}),
  }));
}

function GuruhQoshishModal({ onClose, onSave, options  }) {
  // --- 1. FORM STATE (Backend kutgan formatda) ---
  const [maxTouched, setMaxTouched] = useState(false);
  const [forma, setForma] = useState({
    name: "",
    description: "",
    course_id: 0,
    room_id: 0,
    start_date: "",
    week_day: [], // ["MONDAY", "TUESDAY"]
    start_time: "09:00",
    day_times: null, // { SUNDAY: "15:00" } — kunlarga qarab boshqa vaqt
    max_student: 20,
    teachers: [], // [2, 5] kabi ID'lar massivi
    students: [], // [1, 2] kabi ID'lar massivi
  });

  // --- 2. BACKENDDAN KELGAN RO'YXATLAR ---
  // const [options, setOptions] = useState({
  //   courses: [],
  //   rooms: [],
  //   allTeachers: [],
  //   allStudents: [],
  // });

  // --- 3. MA'LUMOTLARNI YUKLASH ---
  // useEffect(() => {
  //   const fetchData = async () => {
  //     try {
  //       const [c, r, t, s] = await Promise.all([
  //         api.get("/courses"),
  //         api.get("/rooms"),
  //         api.get("/teachers"),
  //         api.get("/students"),
  //       ]);
  //       setOptions({
  //         courses: c.data?.data || c.data,
  //         rooms: r.data?.data || r.data,
  //         allTeachers: t.data?.data || t.data,
  //         allStudents: s.data?.data || s.data,
  //       });
  //     } catch (err) {
  //       console.error("Yuklashda xato:", err);
  //     }
  //   };
  //   fetchData();
  // }, []);

  // --- 4. YORDAMCHI FUNKSIYALAR ---
  const toggleSelection = (type, id) => {
    const numericId = Number(id);
    if (!numericId) return;
    setForma((prev) => ({
      ...prev,
      [type]: prev[type].includes(numericId)
        ? prev[type].filter((item) => item !== numericId)
        : [...prev[type], numericId],
    }));
  };

  const handleDayClick = (day) => {
    setForma((f) => ({
      ...f,
      week_day: f.week_day.includes(day)
        ? f.week_day.filter((d) => d !== day)
        : [...f.week_day, day],
    }));
  };

  const inputCls =
    "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-[#1f39a1] outline-none transition-all";

  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex justify-end "
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 w-full sm:w-[450px] h-full overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-lg font-bold text-gray-800">Yangi guruh</h2>
          <CloseIcon
            className="cursor-pointer text-gray-400 hover:text-red-500"
            onClick={onClose}
          />
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-5 flex-1">
          {/* Asosiy ma'lumotlar */}
          <div className="space-y-3">
            <input
              placeholder="Guruh nomi *"
              className={inputCls}
              onChange={(e) => setForma({ ...forma, name: e.target.value })}
            />
            <textarea
              placeholder="Tavsif"
              className={inputCls}
              onChange={(e) =>
                setForma({ ...forma, description: e.target.value })
              }
            />
          </div>

          {/* Kurs va Xona */}
          <div className="grid grid-cols-2 gap-3">
            <select
              className={inputCls}
              onChange={(e) =>
                setForma({ ...forma, course_id: Number(e.target.value) })
              }
            >
              <option value="">Kursni tanlang</option>
              {options.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              className={inputCls}
              onChange={(e) => pickRoom(setForma, options.rooms, Number(e.target.value), maxTouched)}
            >
              <option value="">Xonani tanlang</option>
              {options.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}{r.capacity ? ` (${r.capacity} kishi)` : ""}
                </option>
              ))}
            </select>
          </div>

          <MaxStudentField
            forma={forma}
            setForma={setForma}
            rooms={options.rooms}
            inputCls={inputCls}
            onTouch={() => setMaxTouched(true)}
          />

          {/* Haftalik kunlar */}
          <div>
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Dars kunlari
            </label>
            <div className="flex flex-wrap gap-2 mt-2">
              {[
                "MONDAY",
                "TUESDAY",
                "WEDNESDAY",
                "THURSDAY",
                "FRIDAY",
                "SATURDAY",
                "SUNDAY",
              ].map((day) => (
                <button
                  key={day}
                  onClick={() => handleDayClick(day)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-all 
                    ${forma.week_day.includes(day) ? "bg-[#1f39a1] text-white border-[#1f39a1]" : "bg-white text-gray-500 border-gray-200 hover:border-[#1f39a1]"}`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          {/* Vaqt va Sana */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-gray-400">
                Boshlanish vaqti
              </label>
              <input
                type="time"
                className={inputCls}
                value={forma.start_time}
                onChange={(e) =>
                  setForma({ ...forma, start_time: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-gray-400">
                Boshlanish sanasi
              </label>
              <input
                type="date"
                className={inputCls}
                onChange={(e) =>
                  setForma({ ...forma, start_date: e.target.value })
                }
              />
            </div>
          </div>

          <DayTimesEditor
            weekDays={forma.week_day}
            startTime={forma.start_time}
            value={forma.day_times}
            onChange={(v) => setForma((f) => ({ ...f, day_times: v }))}
            inputCls={inputCls}
          />

          {/* O'qituvchilar tanlovi */}
          <div>
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              O'qituvchilar
            </label>
            <select
              className={`${inputCls} mt-1`}
              onChange={(e) => toggleSelection("teachers", e.target.value)}
              value=""
            >
              <option value="">O'qituvchi tanlang...</option>
              {options.allTeachers.map((t) => (
                <option
                  key={t.id}
                  value={t.id}
                  disabled={forma.teachers.includes(t.id)}
                >
                  {t.full_name}
                </option>
              ))}
            </select>
            {/* Tanlangan o'qituvchilar ro'yxati (Chips) */}
            <div className="flex flex-wrap gap-2 mt-2">
              {forma.teachers.map((id) => {
                const teacher = options.allTeachers.find((t) => t.id === id);
                return (
                  <div
                    key={id}
                    className="flex items-center gap-2 bg-blue-50 border border-blue-100 px-2 py-1 rounded-lg"
                  >
                    <span className="text-xs font-medium text-[#1f39a1]">
                      {teacher?.full_name}
                    </span>
                    <CloseIcon
                      style={{ fontSize: 14 }}
                      className="cursor-pointer text-blue-400 hover:text-red-500"
                      onClick={() => toggleSelection("teachers", id)}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* TALABALAR TANLOVI */}
          <div>
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
              Talabalar
            </label>
            <StudentPicker
              className={inputCls}
              students={options.allStudents}
              selected={forma.students}
              onPick={(id) => toggleSelection("students", id)}
            />

            {/* Tanlangan talabalarni ko'rsatish (Chips) */}
            <div className="flex flex-wrap gap-2 mt-2">
              {forma.students.map((id) => {
                const student = options.allStudents.find((s) => s.id === id);
                return (
                  <div
                    key={id}
                    className="flex items-center gap-2 bg-gray-100 border border-gray-200 px-2 py-1 rounded-lg"
                  >
                    <span className="text-xs font-medium text-gray-700">
                      {student?.full_name}
                    </span>
                    <CloseIcon
                      style={{ fontSize: 14 }}
                      className="cursor-pointer text-gray-400 hover:text-red-500"
                      onClick={() => toggleSelection("students", id)}
                    />
                  </div>
                );
              })}
            </div>
            {forma.students.length === 0 && (
              <p className="text-[10px] text-gray-400 mt-1 italic">
                Hozircha hech kim qo'shilmadi
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t flex gap-3 bg-gray-50">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-100"
          >
            Bekor qilish
          </button>
          <button
            onClick={() => onSave(forma)}
            className="flex-1 py-2.5 text-sm font-medium text-white bg-[#1f39a1] rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-800 transition-all"
          >
            Saqlash
          </button>
        </div>
      </div>
    </div>
  );
}

function GuruhTahrirlashModal({ guruh, onClose, onSave, options  }) {
  // console.log("Guruh students:", guruh);
  // console.log("Guruh studentGroups:", guruh.studentGroups);
  const [maxTouched, setMaxTouched] = useState(false);
  const [forma, setForma] = useState({
    name: guruh.name || "",
    description: guruh.description || "",
    course_id: guruh.course_id || 0,
    room_id: guruh.room_id || 0,
    start_date: guruh.start_date?.slice(0, 10) || "",
    week_day: guruh.weekDay || [],
    start_time: /^\d{2}:\d{2}/.test(guruh.start_time ?? "")
      ? guruh.start_time.slice(0, 5)
      : "09:00",
    day_times: guruh.day_times || null,
    max_student: guruh.max_student || 20,
    teachers: guruh.teachers?.map((t) => t.id).filter((id) => id) || [],
    students: guruh.students?.map((s) => s.id).filter((id) => id) || [],
  });

  // const [options, setOptions] = useState({
  //   courses: [],
  //   rooms: [],
  //   allTeachers: [],
  //   allStudents: [],
  // });

  // // Options yuklash
  // useEffect(() => {
  //   const fetchData = async () => {
  //     try {
  //       const [c, r, t, s] = await Promise.all([
  //         api.get("/courses"),
  //         api.get("/rooms"),
  //         api.get("/teachers"),
  //         api.get("/students"),
  //       ]);
  //       setOptions({
  //         courses: c.data?.data || c.data,
  //         rooms: r.data?.data || r.data,
  //         allTeachers: t.data?.data || t.data,
  //         allStudents: s.data?.data || s.data,
  //       });
  //     } catch (err) {
  //       console.error(err);
  //     }
  //   };
  //   fetchData();
  // }, []);

  const toggleSelection = (type, id) => {
    const numericId = Number(id);
    if (!numericId) return;
    setForma((prev) => ({
      ...prev,
      [type]: prev[type].includes(numericId)
        ? prev[type].filter((item) => item !== numericId)
        : [...prev[type], numericId],
    }));
  };

  const inputCls =
    "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-[#1f39a1] outline-none transition-all";

  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex justify-end"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 w-full sm:w-[450px] h-full overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-lg font-bold text-gray-800">
            Guruhni tahrirlash
          </h2>
          <CloseIcon
            className="cursor-pointer text-gray-400 hover:text-red-500"
            onClick={onClose}
          />
        </div>

        {/* Form */}
        <div className="p-6 space-y-5 flex-1">
          {/* Nom va tavsif */}
          <input
            placeholder="Guruh nomi *"
            className={inputCls}
            value={forma.name}
            onChange={(e) => setForma({ ...forma, name: e.target.value })}
          />
          <textarea
            placeholder="Tavsif"
            className={inputCls}
            value={forma.description}
            onChange={(e) =>
              setForma({ ...forma, description: e.target.value })
            }
          />

          {/* Kurs va Xona */}
          <div className="grid grid-cols-2 gap-3">
            <select
              className={inputCls}
              value={forma.course_id}
              onChange={(e) =>
                setForma({ ...forma, course_id: Number(e.target.value) })
              }
            >
              <option value="">Kursni tanlang</option>
              {options.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              className={inputCls}
              value={forma.room_id}
              onChange={(e) => pickRoom(setForma, options.rooms, Number(e.target.value), maxTouched)}
            >
              <option value="">Xonani tanlang</option>
              {options.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}{r.capacity ? ` (${r.capacity} kishi)` : ""}
                </option>
              ))}
            </select>
          </div>

          <MaxStudentField
            forma={forma}
            setForma={setForma}
            rooms={options.rooms}
            inputCls={inputCls}
            onTouch={() => setMaxTouched(true)}
          />

          {/* Dars kunlari */}
          <div>
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Dars kunlari
            </label>
            <div className="flex flex-wrap gap-2 mt-2">
              {[
                "MONDAY",
                "TUESDAY",
                "WEDNESDAY",
                "THURSDAY",
                "FRIDAY",
                "SATURDAY",
                "SUNDAY",
              ].map((day) => (
                <button
                  key={day}
                  onClick={() =>
                    setForma((f) => ({
                      ...f,
                      week_day: f.week_day.includes(day)
                        ? f.week_day.filter((d) => d !== day)
                        : [...f.week_day, day],
                    }))
                  }
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-all
                    ${forma.week_day.includes(day) ? "bg-[#1f39a1] text-white border-[#1f39a1]" : "bg-white text-gray-500 border-gray-200"}`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          {/* Vaqt va sana */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-gray-400">
                Boshlanish vaqti
              </label>
              <input
                type="time"
                className={inputCls}
                value={forma.start_time}
                onChange={(e) =>
                  setForma({ ...forma, start_time: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-gray-400">
                Boshlanish sanasi
              </label>
              <input
                type="date"
                className={inputCls}
                value={forma.start_date}
                onChange={(e) =>
                  setForma({ ...forma, start_date: e.target.value })
                }
              />
            </div>
          </div>

          <DayTimesEditor
            weekDays={forma.week_day}
            startTime={forma.start_time}
            value={forma.day_times}
            onChange={(v) => setForma((f) => ({ ...f, day_times: v }))}
            inputCls={inputCls}
          />

          {/* O'qituvchilar */}
          <div>
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              O'qituvchilar
            </label>
            <select
              className={`${inputCls} mt-1`}
              value=""
              onChange={(e) => toggleSelection("teachers", e.target.value)}
            >
              <option value="">O'qituvchi tanlang...</option>
              {options.allTeachers.map((t) => (
                <option
                  key={t.id}
                  value={t.id}
                  disabled={forma.teachers.includes(t.id)}
                >
                  {t.full_name}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-2 mt-2">
              {forma.teachers.map((id) => {
                const t = options.allTeachers.find((t) => t.id === id);
                return (
                  <div
                    key={id}
                    className="flex items-center gap-2 bg-blue-50 border border-blue-100 px-2 py-1 rounded-lg"
                  >
                    <span className="text-xs font-medium text-[#1f39a1]">
                      {t?.full_name}
                    </span>
                    <CloseIcon
                      style={{ fontSize: 14 }}
                      className="cursor-pointer text-blue-400 hover:text-red-500"
                      onClick={() => toggleSelection("teachers", id)}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Talabalar */}
          <div>
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
              Talabalar
            </label>

            <StudentPicker
              className={inputCls}
              students={options.allStudents}
              selected={forma.students}
              onPick={(id) => toggleSelection("students", id)}
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {forma.students.map((id) => {
                const s = options.allStudents.find((s) => s.id === id);
                return (
                  <div
                    key={id}
                    className="flex items-center gap-2 bg-gray-100 border border-gray-200 px-2 py-1 rounded-lg"
                  >
                    <span className="text-xs font-medium text-gray-700">
                      {s?.full_name}
                    </span>
                    <CloseIcon
                      style={{ fontSize: 14 }}
                      className="cursor-pointer text-gray-400 hover:text-red-500"
                      onClick={() => toggleSelection("students", id)}
                    />
                  </div>
                );
              })}
            </div>
            {forma.students.length === 0 && (
              <p className="text-[10px] text-gray-400 mt-1 italic">
                Hozircha hech kim qo'shilmadi
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t flex gap-3 bg-gray-50">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-100"
          >
            Bekor qilish
          </button>
          <button
            onClick={() => onSave(guruh.id, forma)}
            className="flex-1 py-2.5 text-sm font-medium text-white bg-[#1f39a1] rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-800 transition-all"
          >
            Saqlash
          </button>
        </div>
      </div>
    </div>
  );
}

function GuruhKorishModal({ guruh, onClose }) {
  if (!guruh) return null;

  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden border border-gray-100 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b">
          <div>
            <h2 className="text-2xl font-bold text-[#1f39a1]">{guruh.name}</h2>

            <p className="text-sm text-gray-400 mt-1">{guruh.course}</p>
          </div>

          <button onClick={onClose}>
            <CloseIcon className="text-gray-400 hover:text-red-500" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Info cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-400 mb-1">Xona</p>

              <p className="font-semibold text-[#4a5568]">{guruh.room}</p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-400 mb-1">Status</p>

              <p
                className={`font-semibold ${
                  guruh.status === "active" ? "text-green-500" : "text-gray-500"
                }`}
              >
                {guruh.status}
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-400 mb-1">Boshlanish sanasi</p>

              <p className="font-semibold text-[#4a5568]">
                {new Date(guruh.start_date).toLocaleDateString("ru-RU")}
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-400 mb-1">Dars vaqti</p>

              <p className="font-semibold text-[#4a5568]">{scheduleText(guruh)}</p>
            </div>
          </div>

          {/* Dars kunlari */}
          <div>
            <p className="text-sm font-semibold text-gray-500 mb-2">
              Dars kunlari
            </p>

            <div className="flex flex-wrap gap-2">
              {sortDays(guruh.weekDay ?? []).map((day, i) => (
                <span
                  key={i}
                  className="px-3 py-1 rounded-full bg-[#1f39a1] text-white text-xs"
                >
                  {day}
                </span>
              ))}
            </div>
          </div>

          {/* Teachers */}
          <div>
            <p className="text-sm font-semibold text-gray-500 mb-2">
              O'qituvchilar
            </p>

            <div className="flex flex-wrap gap-2">
              {guruh.teachers?.map((t) => (
                <span
                  key={t.id}
                  className="px-3 py-1 rounded-full bg-blue-100 text-[#1f39a1] text-sm"
                >
                  {t.full_name}
                </span>
              ))}
            </div>
          </div>

          {/* Students */}
          <div>
            <p className="text-sm font-semibold text-gray-500 mb-2">
              Talabalar
            </p>

            <div className="flex flex-wrap gap-2">
              {guruh.students?.length > 0 ? (
                guruh.students.map((s) => (
                  <span
                    key={s.id}
                    className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-sm"
                  >
                    {s.full_name}
                  </span>
                ))
              ) : (
                <p className="text-sm text-gray-400">Talabalar mavjud emas</p>
              )}
            </div>
          </div>

          {/* Description */}
          {guruh.description && (
            <div>
              <p className="text-sm font-semibold text-gray-500 mb-2">Tavsif</p>

              <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-600">
                {guruh.description}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Groups() {
  // isCollapsed Layout da ml ni boshqaradi — bu yerda ishlatilmaydi
  const [modalOchiq, setModalOchiq] = useState(false);
  const [aktifTab, setAktifTab] = useState("guruhlar");
  const [guruhlar, setGuruhlar] = useState([]);
  // Qidiruv: guruh nomi, kurs, ustoz yoki xona bo'yicha; kurs filtri
  const [qidiruv, setQidiruv] = useState("");
  const [kursFiltr, setKursFiltr] = useState("");
  const [ochiqMenu, setOchiqMenu] = useState(null);
  const [tahrirlashModal, setTahrirlashModal] = useState(false);
  const [tanlangan, setTanlangan] = useState(null); // tahrirlash uchun guruh
  const [korishModal, setKorishModal] = useState(false);


  // ✅ Groups() component boshiga QO'SHING:
  const [options, setOptions] = useState({
    courses: [], rooms: [], allTeachers: [], allStudents: []
  });

  useEffect(() => {
    const fetchOptions = async () => {
      // Server talabalarni 10 tadan beradi — hamma faol talabalarni (100 tadan) yig'amiz
      const fetchAllStudents = async () => {
        const all = [];
        let page = 1;
        let totalPages = 1;
        do {
          const res = await api.get(`/students?status=active&limit=100&page=${page}`);
          all.push(...(res.data?.data || []));
          totalPages = res.data?.meta?.totalPages || 1;
          page += 1;
        } while (page <= totalPages);
        return all;
      };
      const [c, r, t, s] = await Promise.all([
        api.get("/courses"),
        api.get("/rooms"),
        api.get("/teachers"),
        fetchAllStudents(),
      ]);
      setOptions({
        courses: c.data?.data || [],
        rooms: r.data?.data || [],
        allTeachers: t.data?.data || [],
        allStudents: s,
      });
    };
    fetchOptions();
  }, []);


  // Groups() ichida getGroups funksiyasini o'zgartiring:
  const getGroups = async (status = "active") => {
    console.time(`getGroups-${status}`);
    try {
      // status parametrini query ga qo'shamiz
      const res = await api.get(`/groups/all?status=${status}`);
      console.timeEnd(`getGroups-${status}`);
      const list = res.data?.data ?? res.data;
      setGuruhlar(Array.isArray(list) ? list : []);
    } catch (error) {
      console.timeEnd(`getGroups-${status}`);
      console.error("Xato:", error);
    }
  };


  const kurslar = [...new Set(guruhlar.map((g) => g.course).filter(Boolean))].sort((x, y) => x.localeCompare(y));
  const soz = qidiruv.trim().toLowerCase();
  const korinadigan = guruhlar.filter((g) => {
    if (kursFiltr && g.course !== kursFiltr) return false;
    if (!soz) return true;
    const matn = [g.name, g.course, g.room, ...(g.teachers ?? []).map((t) => t.full_name)]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return matn.includes(soz);
  });

  // Tab o'zgarganda — mos statusdagi guruhlarni yuklaymiz
  useEffect(() => {
    if (aktifTab === "guruhlar") {
      getGroups("active");
    } else {
      getGroups("completed"); // arxiv = completed
    }
  }, [aktifTab]); // ← aktifTab o'zgarganda ishga tushadi

  // Toggle — backend bilan
  const toggleFaol = async (id, joriyStatus) => {
    // active → completed (arxiv), completed → active
    const yangiStatus = joriyStatus === "active" ? "completed" : "active";

    // UI ni darhol yangilaymiz
    setGuruhlar((prev) => prev.filter((g) => g.id !== id));

    try {
      const res = await withWarningConfirm((force) =>
        api.patch(
          `/groups/${id}/status`,
          force ? { status: yangiStatus, force: true } : { status: yangiStatus },
        ),
      );
      if (!res) getGroups(aktifTab === "guruhlar" ? "active" : "completed");
    } catch (error) {
      getGroups(aktifTab === "guruhlar" ? "active" : "completed");
      alert(error.response?.data?.message || "Status o'zgartirib bo'lmadi!");
    }
  };

  // Modal saqlash
  const guruhSaqlash = async (formaData) => {
    // Oddiy validatsiya
    if (
      !formaData.name ||
      !formaData.course_id ||
      !formaData.room_id ||
      formaData.week_day.length === 0
    ) {
      alert("Iltimos, yulduzcha bilan belgilangan maydonlarni to'ldiring!");
      return;
    }

    try {
      // SIZ TAQDIM ETGAN PAYLOAD FORMATIDA:
      const finalPayload = {
        name: formaData.name,
        description: formaData.description || "",
        course_id: formaData.course_id,
        room_id: formaData.room_id,
        start_date: formaData.start_date,
        week_day: formaData.week_day, // ["MONDAY", "TUESDAY"]
        start_time: formaData.start_time,
        day_times: cleanDayTimes(formaData.day_times, formaData.week_day, formaData.start_time),
        max_student: Number(formaData.max_student) || 20,
        teachers: formaData.teachers, // [2, 5]
        students: formaData.students, // [1, 2]
      };

      const res = await withWarningConfirm((force) =>
        api.post("/groups", force ? { ...finalPayload, force: true } : finalPayload),
      );
      if (!res) return;

      if (res.status === 200 || res.status === 201) {
        await getGroups();
        // setGuruhlar((prev) => [res.data?.data || res.data, ...prev]);
        setModalOchiq(false);
        alert("Guruh muvaffaqiyatli saqlandi!");
      }
    } catch (error) {
      console.error("To'liq xato obyekti:", error); // Hammasini ko'rish uchun
      if (error.response) {
        // Server javob qaytardi, lekin status 2xx emas
        alert(error.response.data?.message || "Serverda xatolik");
      } else if (error.request) {
        // So'rov yuborildi, lekin javob kelmadi
        alert("Server bilan aloqa yo'q (Network Error)");
      } else {
        // So'rovni shakllantirishda xato
        alert("Xatolik: " + error.message);
      }
    }
  };

  // Groups() return dan oldin:
  useEffect(() => {
    const handler = () => setOchiqMenu(null);
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  return (
    // Layout ml ni boshqaradi — bu yerda faqat bg
    <div className="min-h-screen bg-gray-50/50  dark:bg-slate-950">
      <div className="p-4 sm:p-6">
        {/* ── Sarlavha + tugma ── */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-[#4a5568]  dark:text-blue-400">
            Guruhlar
          </h1>
          <button
            onClick={() => setModalOchiq(true)}
            className="bg-[#1f39a1] hover:bg-[#162870] text-white font-normal py-2 px-3 sm:px-4
              rounded-lg transition-all duration-300 shadow-md hover:shadow-lg
              flex items-center gap-2 text-sm"
          >
            <AddIcon style={{ fontSize: 18 }} />
            <span className="hidden sm:inline">Guruh qo'shish</span>
            <span className="sm:hidden">Qo'shish</span>
          </button>
        </div>

        {/* ── Tablar ── */}
        <div className="flex gap-1 border-b border-gray-200 mb-6">
          {[
            { key: "guruhlar", label: "Guruhlar", icon: null },
            {
              key: "arxiv",
              label: "Arxiv",
              icon: <ArchiveIcon style={{ fontSize: 16 }} />,
            },
          ].map(({ key, label, icon }) => (
            <button
              key={key}
              onClick={() => setAktifTab(key)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium
                border-b-2 transition-all duration-300 -mb-px
                ${
                  aktifTab === key
                    ? "border-[#1f39a1] text-[#1f39a1]"
                    : "border-transparent text-[#4a5568] hover:text-[#1f39a1] hover:bg-[#f0f4ff] rounded-t-lg"
                }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        {/* ── Statistika kartochkalari ── */}
        {/* flex-wrap: kichik ekranda ostiga tushadi, min-w: haddan kichik bo'lmaydi */}
        <div className="flex flex-wrap gap-3 sm:gap-4 mb-6">
          <StatCard
            icon={GroupIcon}
            bg="bg-[#f0f4ff] dark:bg-slate-700/50"
            color="text-[#1f39a1] dark:text-blue-400"
            label="Jami guruhlar"
            value={guruhlar.length}
          />
          <StatCard
            icon={SchoolIcon}
            bg="bg-[#f0f4ff] dark:bg-slate-700/50"
            color="text-[#1f39a1] dark:text-blue-400"
            label="O'qituvchilar"
            value={new Set(guruhlar.flatMap((g) => (g.teachers ?? []).map((t) => t.id))).size}
          />
          <StatCard
            icon={PersonIcon}
            bg="bg-[#f0f4ff] dark:bg-slate-700/50"
            color="text-[#1f39a1] dark:text-blue-400"
            label="O'quvchilar"
            value={new Set(guruhlar.flatMap((g) => (g.students ?? []).map((st) => st.id))).size}
          />
        </div>

        {/* ── Qidiruv va kurs filtri ── */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" style={{ fontSize: 20 }} />
            <input
              type="text"
              value={qidiruv}
              onChange={(e) => setQidiruv(e.target.value)}
              placeholder="Guruh, kurs, ustoz yoki xona bo'yicha qidirish..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1f39a1]/30"
            />
            {qidiruv && (
              <button
                type="button"
                onClick={() => setQidiruv("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                title="Tozalash"
              >
                ✕
              </button>
            )}
          </div>
          <select
            value={kursFiltr}
            onChange={(e) => setKursFiltr(e.target.value)}
            className="sm:w-56 px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1f39a1]/30"
          >
            <option value="">Barcha kurslar</option>
            {kurslar.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>

        {/* ── Jadval ── */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            {/* Header */}
            <div className="flex items-center px-4 py-3.5 bg-[#f0f4ff]/60 border-b border-gray-100 min-w-max">
              {COLS.map((col, i) => (
                <div key={i} className={`${col.cls} px-1`}>
                  <span className="text-xs font-semibold text-[#1f39a1]/60 uppercase tracking-wide">
                    {col.icon ? (
                      <span
                        className="flex justify-center items-center gap-1 cursor-pointer"
                        onClick={() =>
                          getGroups(
                            aktifTab === "guruhlar" ? "active" : "completed",
                          )
                        }
                      >
                        {col.label} <RefreshIcon style={{ fontSize: 15 }} />
                      </span>
                    ) : (
                      col.label
                    )}
                  </span>
                </div>
              ))}
            </div>

            {/* Ma'lumotlarni filtrlash va chiqarish */}
            {korinadigan.length === 0 && (qidiruv || kursFiltr) && (
              <div className="px-4 py-10 text-center text-sm text-gray-500">
                Hech narsa topilmadi.{" "}
                <button
                  type="button"
                  onClick={() => {
                    setQidiruv("");
                    setKursFiltr("");
                  }}
                  className="text-[#1f39a1] underline"
                >
                  Filtrni tozalash
                </button>
              </div>
            )}
            {korinadigan.map((guruh) => (
              <div
                key={guruh.id}
                className="flex items-center px-4 py-3.5 border-b border-gray-50
                hover:bg-[#f0f4ff]/30 transition-all duration-300 min-w-max"
              >
                {/* Status Toggle */}
                <div className="flex-1 px-1 flex items-center gap-1">
                  <button
                    onClick={() => toggleFaol(guruh.id, guruh.status)}
                    className="transition-transform active:scale-95"
                  >
                    {guruh.status === "active" ? (
                      <ToggleOnIcon
                        style={{ fontSize: 34, color: "#1f39a1" }}
                      />
                    ) : (
                      <ToggleOffIcon
                        style={{ fontSize: 34, color: "#d1d5db" }}
                      />
                    )}
                  </button>
                  <span
                    className={`text-[10px] font-bold ${guruh.status === "active" ? "text-green-500" : "text-gray-400"}`}
                  >
                    {guruh.status === "active" ? "ACTIVE" : "OFF"}
                  </span>
                </div>

                {/* Guruh nomi */}
                <div className="flex-1 px-1">
                  <Link
                    to={`/groups/${guruh.id}`}
                    className="text-sm font-semibold text-[#1f39a1] hover:underline"
                  >
                    {guruh.name}
                  </Link>
                </div>

                {/* Kurs badge */}
                <div className="flex-1 px-1">
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#6366f118] text-[#6366f1]">
                    {guruh.course}
                  </span>
                </div>

                {/* Davomiyligi */}
                <div className="flex-1 px-1">
                  <p className="text-sm text-[#4a5568]">
                    {guruh.course_duration_hours} minut
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(guruh.start_date).toLocaleDateString("ru-RU")} dan
                    / {guruh.course_duration_month} oy
                  </p>
                </div>

                {/* Dars vaqti */}
                <div className="flex-1 px-1">
                  <p className="text-sm font-medium text-[#4a5568]">
                    {scheduleText(guruh)}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {sortDays(guruh.weekDay ?? []).join(", ")}
                  </p>
                </div>

                {/* Xona */}
                <div className="flex-1 px-1">
                  <span className="text-sm text-[#4a5568]">{guruh.room}</span>
                </div>

                {/* O'qituvchilar */}
                <div className="flex-1 px-1 flex flex-wrap gap-1 items-center">
                  {guruh.teachers?.slice(0, 2).map((t, i) => (
                    <span
                      key={i}
                      className="text-[10px] bg-[#1f39a1] text-white px-2 py-0.5 rounded-full truncate 
                    max-w-[120px]"
                    >
                      {t.full_name}
                    </span>
                  ))}
                  {guruh.teachers?.length > 2 && (
                    <span className="text-[10px] bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                      +{guruh.teachers.length - 2}
                    </span>
                  )}
                </div>

                {/* Talabalar soni */}
                <div className="flex-1 px-1">
                  <span className="text-sm font-bold text-[#4a5568]">
                    {guruh.student_count}
                  </span>
                </div>

                {/* Amallar */}
                <div className="flex-1 px-1 flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setTanlangan(guruh);
                      setKorishModal(true);
                    }}
                    className="p-1.5 rounded-lg text-gray-400 hover:bg-[#f0f4ff] hover:text-[#1f39a1] transition-colors"
                  >
                    <VisibilityIcon style={{ fontSize: 18 }} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setTanlangan(guruh);
                      setTahrirlashModal(true);
                    }}
                    className="p-1.5 rounded-lg text-gray-400 hover:bg-[#f0f4ff] hover:text-[#1f39a1] transition-colors"
                  >
                    <EditIcon style={{ fontSize: 18 }} />
                  </button>
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (!confirm("Guruhni o'chirmoqchimisiz?")) return;
                      try {
                        await api.delete(`/groups/${guruh.id}`);
                        setGuruhlar((prev) =>
                          prev.filter((g) => g.id !== guruh.id),
                        );
                        alert("Guruh muvaffaqiyatli o'chirildi! ✅");
                      } catch {
                        alert("O'chirishda xato!");
                      }
                    }}
                    className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                  >
                    <DeleteIcon style={{ fontSize: 18 }} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {modalOchiq && (
        <GuruhQoshishModal
          options={options}
          onClose={() => setModalOchiq(false)}
          onSave={guruhSaqlash}
        />
      )}

      {tahrirlashModal && tanlangan && (
        <GuruhTahrirlashModal
          guruh={tanlangan}
          options={options}
          onClose={() => {
            setTahrirlashModal(false);
            setTanlangan(null);
          }}
          onSave={async (id, formaData) => {
            try {
              const original = tanlangan;
              const payload = {};

              if (formaData.name && formaData.name !== original.name)
                payload.name = formaData.name;

              if (
                formaData.course_id &&
                formaData.course_id !== original.course_id
              )
                payload.course_id = Number(formaData.course_id);

              if (formaData.room_id && formaData.room_id !== original.room_id)
                payload.room_id = Number(formaData.room_id);

              if (
                formaData.start_time &&
                formaData.start_time !== original.start_time?.slice(0, 5)
              )
                payload.start_time = formaData.start_time;

              // Kunlarga qarab vaqt: o'zgargan bo'lsa yuboramiz (null = hamma kun asosiy vaqtda)
              const nextDayTimes = cleanDayTimes(
                formaData.day_times, formaData.week_day, formaData.start_time,
              );
              if (JSON.stringify(nextDayTimes) !== JSON.stringify(original.day_times ?? null))
                payload.day_times = nextDayTimes;

              // start_date — har doim yuboramiz (bo'sh bo'lmasa)
              if (formaData.start_date)
                payload.start_date = formaData.start_date;

              if (
                formaData.week_day?.length > 0 &&
                JSON.stringify(formaData.week_day) !==
                  JSON.stringify(original.weekDay)
              )
                payload.week_day = formaData.week_day;

              if (
                formaData.max_student &&
                formaData.max_student !== original.max_student
              )
                payload.max_student = Number(formaData.max_student);

              // Teachers — har doim yuboramiz (bo'sh bo'lsa ham)
              payload.teachers = formaData.teachers
                .map((id) => Number(id))
                .filter((id) => !isNaN(id) && id > 0);

              // Students — qo'shilgan bo'lsa yuboramiz
              if (formaData.students?.length > 0)
                payload.students = formaData.students
                  .map((id) => Number(id))
                  .filter((id) => !isNaN(id) && id > 0);

              if (Object.keys(payload).length === 0) {
                alert("Hech narsa o'zgartirilmadi!");
                return;
              }

              const res = await withWarningConfirm((force) =>
                api.patch(`/groups/${id}`, force ? { ...payload, force: true } : payload),
              );
              if (!res) return;
              await getGroups();
              setTahrirlashModal(false);
              setTanlangan(null);
              alert("Guruh muvaffaqiyatli yangilandi! ✅");
            } catch (e) {
              const msg = e.response?.data?.message;
              alert(
                Array.isArray(msg)
                  ? msg.join("\n")
                  : msg || "Yangilashda xato!",
              );
            }
          }}
        />
      )}

      {korishModal && tanlangan && (
        <GuruhKorishModal
          guruh={tanlangan}
          onClose={() => {
            setKorishModal(false);
            setTanlangan(null);
          }}
        />
      )}
    </div>
  );
}
