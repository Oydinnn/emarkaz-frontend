// GroupLessons.jsx — Guruh darsliklari tab kontenti
import { useEffect, useState } from "react";
import PersonIcon from "@mui/icons-material/Person";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import api from "../../services/axios";
import { useNavigate, useLocation } from "react-router-dom";
import VideoLessons from "./videoLessons";
import Examination from "./Examination";
import LessonPlan from "./LessonPlan";
import GroupLessonDay from "./GroupLessonDay";
import JournalTab, { monthKeyOf } from "./JournalTab";
import { HomeworkDeleteModal, HomeworkEditModal } from "./HomeworkEditModal";
import { TONE_CLS, deadlineOf, timeLeft } from "../../utils/homeworkDeadline";

// ─── Sub-tablar ─────────────────────────────────────────────────
const SUB_TABS = [
  { key: "journal", label: "Jurnal" },
  { key: "plan", label: "Dars rejasi" },
  { key: "homework", label: "Uyga vazifa" },
  { key: "videos", label: "Videolar" },
  { key: "exams", label: "Imtihonlar" },
];

// ─── Sana formatlash ────────────────────────────────────────────
function formatDateTime(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, "0");
  const mon = [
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
  ][d.getMonth()];
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, "0");
  const mins = String(d.getMinutes()).padStart(2, "0");
  return `${day} ${mon}, ${year}\n${hours}:${mins}`;
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, "0");
  const mon = [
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
  ][d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${mon}, ${year}`;
}


function getStudentCount(summary) {
  return summary.studentsInGroup ?? summary.existStudentInGroup ?? 0;
}

function getHomeworkCount(lesson) {
  return Array.isArray(lesson.homework) ? lesson.homework.length : 0;
}

function getTimeValue(dateStr) {
  const date = new Date(dateStr);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function mapLessonsToHomeworkRows(groupLessons) {
  return groupLessons
    .flatMap((lesson) =>
      (lesson.homework || []).map((homework, homeworkIdx) => ({
        ...homework,
        row_id: homework.id || `${lesson.id}-${homework.created_at}-${homeworkIdx}`,
        lesson_id: lesson.id,
        lesson_created_at: lesson.created_at,
        topic: lesson.topic,
        homework: [homework],
      })),
    )
    .sort((a, b) => getTimeValue(b.created_at) - getTimeValue(a.created_at));
}

// ─── Darsliklar jadvali ─────────────────────────────────────────
function LessonsTable({ lessons, loading, summary, groupId, groupsBase, onEdit, onDelete }) {
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1f39a1]" />
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto border-t border-gray-100">
      <div className="min-w-[980px]">
        {/* Table header */}
        <div className="flex items-center px-3 py-3.5 border-b border-gray-100 bg-white">
          <div className="w-12 text-xs font-bold text-gray-500">#</div>
          <div className="flex-1 text-xs font-bold text-gray-500">Mavzu</div>
          <div className="w-12 text-center">
            <PersonIcon style={{ fontSize: 17, color: "#6b7280" }} />
          </div>
          <div className="w-12 text-center">
            <AccessTimeIcon style={{ fontSize: 16, color: "#f59e0b" }} />
          </div>
          <div className="w-12 text-center">
            <CheckCircleIcon style={{ fontSize: 16, color: "#14b8a6" }} />
          </div>
          <div className="w-36 text-xs font-bold text-gray-500 text-center">
            Berilgan vaqt
          </div>
          <div className="w-36 text-xs font-bold text-gray-500 text-center">
            Tugash vaqti
          </div>
          <div className="w-28 text-xs font-bold text-gray-500 text-center">
            Dars sanasi
          </div>
          <div className="w-36 text-xs font-bold text-gray-500 text-center">
            Amallar
          </div>
        </div>

        {/* Table rows */}
        <div className="bg-white divide-y divide-gray-50">
          {lessons.length > 0 ? (
            lessons.map((lesson, idx) => {
              return (
                <div
                  key={lesson.row_id || lesson.id || idx}
                  onClick={() =>
                    navigate(`${groupsBase}/${groupId}/homework/${lesson.id}/checking`, {
                      state: { homework: lesson },
                    })
                  }
                  className="flex cursor-pointer items-center px-3 py-3.5 even:bg-gray-50/70 hover:bg-[#f0f4ff]/40 transition-colors"
                >
                  <div className="w-12 text-sm text-gray-500 font-medium">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    {(lesson.homeworkPending ?? 0) > 0 ? (
                      <span className="inline-flex items-center w-[90%] px-4 py-1.5 bg-[#ff7654] text-white text-sm font-semibold rounded-full shadow-sm truncate">
                        {lesson.topic || lesson.name || "—"}
                      </span>
                    ) : (
                      <span className="text-sm font-semibold text-gray-800 leading-5">
                        {lesson.topic || lesson.name || "—"}
                      </span>
                    )}
                  </div>
                  <div className="w-12 text-center text-sm font-semibold text-gray-600">
                    {lesson.student_count ?? getStudentCount(summary)}
                  </div>
                  <div className="w-12 text-center text-sm font-semibold text-gray-600">
                    {lesson.homeworkPending ?? summary.homeworkPending ?? 0}
                  </div>
                  <div className="w-12 text-center text-sm font-semibold text-gray-600">
                    {lesson.homeworkAccepted ??
                      summary.homeworkAccepted ??
                      getHomeworkCount(lesson)}
                  </div>
                  <div className="w-36 text-center text-xs text-gray-500 whitespace-pre-line leading-tight">
                    {formatDateTime(lesson.created_at)}
                  </div>
                  <div className="w-36 text-center text-xs text-gray-500 whitespace-pre-line leading-tight">
                    {formatDateTime(deadlineOf(lesson))}
                    {(() => {
                      const left = timeLeft(deadlineOf(lesson));
                      return left.text ? (
                        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${TONE_CLS[left.tone]}`}>
                          {left.text}
                        </span>
                      ) : null;
                    })()}
                  </div>
                  <div className="w-28 text-center text-xs text-gray-500">
                    {formatDate(lesson.lesson_created_at)}
                  </div>
                  <div className="w-36 flex items-center justify-center gap-4">
                    <button
                      type="button"
                      aria-label="Ko'rish"
                      title="Ko'rish"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`${groupsBase}/${groupId}/homework/${lesson.id}/checking`, {
                          state: { homework: lesson },
                        });
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-[#f0f4ff] hover:text-[#1f39a1]"
                    >
                      <VisibilityIcon style={{ fontSize: 20 }} />
                    </button>
                    <button
                      type="button"
                      aria-label="Tahrirlash"
                      title="Tahrirlash"
                      onClick={(e) => { e.stopPropagation(); onEdit(lesson); }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-[#f0f4ff] hover:text-[#1f39a1]"
                    >
                      <EditIcon style={{ fontSize: 20 }} />
                    </button>
                    <button
                      type="button"
                      aria-label="O'chirish"
                      title={(lesson.answers_count ?? 0) > 0 ? "Javob yuborilgan — o'chirib bo'lmaydi, tahrirlash mumkin" : "O'chirish"}
                      disabled={(lesson.answers_count ?? 0) > 0}
                      onClick={(e) => { e.stopPropagation(); onDelete(lesson); }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400"
                    >
                      <DeleteIcon style={{ fontSize: 20 }} />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="px-5 py-12 text-center text-sm text-gray-400">
              Hozircha uy vazifalari mavjud emas
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// ASOSIY KOMPONENT
// ════════════════════════════════════════════════════════════════
export default function GroupLessons({ guruh }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isTeacherPanel = location.pathname.startsWith("/teacher");
  const groupsBase = isTeacherPanel ? "/teacher/groups" : "/groups";
  // ?sub=homework kabi havola bilan kelinsa — o'sha bo'lim ochiladi
  const [activeSubTab, setActiveSubTab] = useState(() => {
    const sub = new URLSearchParams(window.location.search).get("sub");
    return SUB_TABS.some((t) => t.key === sub) ? sub : "journal";
  });
  const [lessons, setLessons] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [editHw, setEditHw] = useState(null);
  const [deleteHw, setDeleteHw] = useState(null);
  const [hwReload, setHwReload] = useState(0);
  const [hwToast, setHwToast] = useState("");
  const [journalMonth, setJournalMonth] = useState(() => monthKeyOf());
  // Dashboard jadvalidan kelganda (?day=YYYY-MM-DD) o'sha kungi dars darhol ochiladi
  const [openDay, setOpenDay] = useState(() => {
    const key = new URLSearchParams(location.search).get("day");
    if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
  });

  // ── Uy vazifalarni yuklash ──
  useEffect(() => {
    if (!guruh?.id) return;
    setLoading(true);
    api
      .get(`/homework/group/${guruh.id}`)
      .then((res) => {
        const data = res.data?.data ?? res.data ?? {};
        const groupLessons = Array.isArray(data.groupFormated)
          ? data.groupFormated
          : [];
        setLessons(mapLessonsToHomeworkRows(groupLessons));
        setSummary({
          homeworkPending: data.homeworkPending ?? 0,
          homeworkAccepted: data.homeworkAccepted ?? 0,
          existStudentInGroup: data.existStudentInGroup ?? 0,
          studentsInGroup: data.studentsInGroup,
        });
      })
      .catch(() => {
        setLessons([]);
        setSummary({});
      })
      .finally(() => setLoading(false));
  }, [guruh?.id, hwReload]);

  useEffect(() => {
    if (!hwToast) return;
    const t = setTimeout(() => setHwToast(""), 3000);
    return () => clearTimeout(t);
  }, [hwToast]);
  const afterHwChange = (msg) => {
    setEditHw(null);
    setDeleteHw(null);
    setHwToast(msg || "Saqlandi");
    setHwReload((x) => x + 1);
  };

  // Jurnaldan sana bosilganda: o'sha kunning dars sahifasi (yo'qlama shu yerda tahrirlanadi)
  if (openDay) {
    return (
      <GroupLessonDay
        key={String(openDay)}
        date={openDay}
        guruh={guruh}
        onBack={() => setOpenDay(null)}
        onSelectDate={setOpenDay}
      />
    );
  }

  return (
    <div>
      {/* Section title + inner small tabs */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-bold text-gray-800">Guruh darsliklari</h3>
          <div className="flex items-center gap-2">
            {SUB_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveSubTab(tab.key)}
                className={`text-sm px-3 py-1.5 rounded-md transition-all ${activeSubTab === tab.key
                    ? "bg-[#f0f6ff] text-[#1f39a1] font-semibold border border-[#e6f0ff]"
                    : "bg-white text-gray-500 border border-gray-100 hover:bg-gray-50"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Uyga vazifa qo'shish button */}
        {activeSubTab === "homework" || activeSubTab === "lessons" ? (
          <div>
            <button
              onClick={() => navigate(`${groupsBase}/${guruh.id}/homework/create`)}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#1f39a1] rounded-lg shadow-md shadow-blue-200 hover:bg-[#162870] transition-all duration-200"
            >
              Uyga vazifa qo'shish
            </button>
          </div>
        ) : null}
      </div>

      {/* ── Kontent ── */}
      {activeSubTab === "lessons" && (
        <LessonsTable
          lessons={lessons}
          loading={loading}
          summary={summary}
          groupId={guruh.id}
          groupsBase={groupsBase}
          onEdit={setEditHw}
          onDelete={setDeleteHw}
        />
      )}
      {activeSubTab === "plan" && <LessonPlan guruh={guruh} />}
      {activeSubTab === "homework" && (
        <LessonsTable
          lessons={lessons}
          loading={loading}
          summary={summary}
          groupId={guruh.id}
          groupsBase={groupsBase}
          onEdit={setEditHw}
          onDelete={setDeleteHw}
        />
      )}
      {activeSubTab === "videos" && <VideoLessons guruh={guruh} />}
      {editHw && <HomeworkEditModal homework={editHw} onClose={() => setEditHw(null)} onSaved={afterHwChange} />}
      {deleteHw && <HomeworkDeleteModal homework={deleteHw} onClose={() => setDeleteHw(null)} onDeleted={afterHwChange} />}
      {hwToast && (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-gray-900 px-4 py-2 text-sm text-white shadow-lg">{hwToast}</div>
      )}
      {activeSubTab === "exams" && <Examination guruh={guruh} />}
      {activeSubTab === "journal" && (
        <JournalTab
          guruh={guruh}
          month={journalMonth}
          onMonthChange={setJournalMonth}
          onOpenDay={setOpenDay}
        />
      )}
    </div>
  );
}