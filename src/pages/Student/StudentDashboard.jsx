import { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useLanguage } from "../../contexts/LanguageContext";
import api from "../../services/axios";
import { Link, useNavigate } from "react-router-dom";
import { dateText, dayLabel, timeText } from "./scheduleUtils";
import { BADGES, fmtBonus, useBonus } from "./bonusUtils";
import TopFive from "../Rating/TopFive";
import WinnerBadges from "../Rating/WinnerBadges";

// MUI Icons
import LayersIcon from "@mui/icons-material/Layers";
import SchoolIcon from "@mui/icons-material/School";
import AssignmentIcon from "@mui/icons-material/Assignment";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";

function StatCard({ icon, label, value, bg, color }) {
  const Icon = icon;
  return (
    <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm p-6 hover:shadow-md hover:border-[#e8903e]/20 dark:hover:border-orange-500/30 transition-all duration-300 group flex-1 min-w-[200px]">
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

// Bonus so'm kartasi: balans, ketma-ketlik va keyingi nishongacha qancha qolgani
function BonusCard() {
  const { data } = useBonus("/bonus/my");
  if (!data) return null;
  const st = data.streak || {};
  const badge = st.badge ? BADGES[st.badge] : null;
  const next = st.next || 5;
  const prevMark = [0, 5, 10, 20].filter((n) => n <= (st.current || 0)).pop() ?? 0;
  const base = next > 20 ? next - 20 : prevMark;
  const pct = Math.max(4, Math.min(100, Math.round((((st.current || 0) - base) / (next - base)) * 100)));
  return (
    <Link
      to="/student/shop"
      className="block mb-6 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-white p-4 sm:p-5 shadow-md hover:shadow-lg transition-all"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-white/80">Bonus so'm</p>
          <p className="text-2xl sm:text-3xl font-bold mt-0.5">💰 {fmtBonus(data.balance)}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold">🔥 {st.current || 0} dars ketma-ket</p>
          {badge ? (
            <p className="text-xs text-white/90">
              {badge.icon} {badge.label} nishon
            </p>
          ) : (
            <p className="text-xs text-white/80">5 ta dars ketma-ket kelsangiz — 🥉 nishon</p>
          )}
          {data.place && (
            <p className="text-xs text-white/90 mt-0.5">
              🏆 Guruhingizda {data.place.rank}-o'rin ({data.place.total} ta talaba)
            </p>
          )}
        </div>
      </div>
      {data.badges?.length > 0 && (
        <div className="mt-2">
          <WinnerBadges badges={data.badges} light />
        </div>
      )}
      <div className="mt-3">
        <div className="h-2 rounded-full bg-white/30 overflow-hidden">
          <div className="h-full rounded-full bg-white" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-[11px] text-white/85 mt-1">
          Keyingi bonusgacha: {Math.max(0, next - (st.current || 0))} ta dars · Do'kon va tarix →
        </p>
      </div>
    </Link>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [schedule, setSchedule] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
    api
      .get("/students/my/schedule")
      .then((r) => setSchedule(r.data.data))
      .catch(() => setSchedule(null));
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await api.get("/students/my/groups");
      if (response.data.success) {
        setGroups(response.data.data || []);
      }
    } catch (error) {
      console.error("Ma'lumotlarni yuklashda xatolik:", error);
    } finally {
      setLoading(false);
    }
  };

  const activeGroups = groups.filter((g) => g.status !== "completed");
  const completedGroups = groups.filter((g) => g.status === "completed");

  // "2026-10-01T..." -> "01.10.2026" (Toshkent vaqti bilan)
  const formatDate = (iso) => {
    if (!iso) return "—";
    const [y, m, d] = new Date(iso)
      .toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })
      .split("-");
    return `${d}.${m}.${y}`;
  };

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-slate-950 transition-colors duration-300">
      <div className="p-4 sm:p-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-[#4a5568] dark:text-white">
            {t("student_home") || "Bosh sahifa"}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {t("student_dashboard_subtitle") || "Sizning shaxsiy kabinetingiz"}
          </p>
        </div>

        {/* Keyingi dars */}
        {schedule?.next && (
          <Link
            to="/student/schedule"
            className="block mb-6 rounded-xl bg-gradient-to-r from-[#1f39a1] to-[#3b5bdb] text-white p-4 sm:p-5 shadow-md hover:shadow-lg transition-all"
          >
            <p className="text-xs uppercase tracking-wide text-white/70">Keyingi dars</p>
            <p className="text-lg sm:text-xl font-bold mt-1">
              {dayLabel(schedule.next, schedule.today)}, {timeText(schedule.next)}
            </p>
            <p className="text-sm text-white/90 mt-0.5 break-words">
              {schedule.next.course || schedule.next.group.name} · {schedule.next.group.name}
              {schedule.next.room ? ` · xona ${schedule.next.room}` : ""}
            </p>
            <p className="text-[11px] text-white/70 mt-1">
              {dateText(schedule.next.date)} · To'liq jadval →
            </p>
          </Link>
        )}

        {/* Bonus so'm */}
        <BonusCard />

        {/* Oyning top-5 talabasi */}
        <TopFive ratingLink="/student/rating" highlightId={user?.id} />

        {/* Statistika kartochkalari */}
        <div className="flex flex-wrap gap-3 sm:gap-4 mb-6">
          <StatCard
            icon={LayersIcon}
            bg="bg-orange-50 dark:bg-orange-900/20"
            color="text-[#e8903e] dark:text-orange-400"
            label={t("student_active_groups") || "Faol guruhlar"}
            value={loading ? "..." : activeGroups.length}
          />
          <StatCard
            icon={SchoolIcon}
            bg="bg-blue-50 dark:bg-blue-900/20"
            color="text-[#1f39a1] dark:text-blue-400"
            label={t("student_completed_groups") || "Tugatilgan guruhlar"}
            value={loading ? "..." : completedGroups.length}
          />
          <StatCard
            icon={AssignmentIcon}
            bg="bg-green-50 dark:bg-green-900/20"
            color="text-green-600 dark:text-green-400"
            label={t("student_total_groups") || "Jami guruhlar"}
            value={loading ? "..." : groups.length}
          />
        </div>

        {/* Faol guruhlar ro'yxati */}
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800">
            <h2 className="text-lg font-semibold text-[#4a5568] dark:text-white">
              {t("student_my_groups") || "Mening guruhlarim"}
            </h2>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="w-8 h-8 border-4 border-[#e8903e] dark:border-orange-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : activeGroups.length === 0 ? (
              <div className="text-center py-20">
                <LayersIcon className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400 text-lg">
                  {t("groups_not_found") || "Guruhlar topilmadi"}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50 dark:divide-slate-800/50">
                {activeGroups.map((guruh, index) => (
                  <div
                    key={guruh.groupId}
                    onClick={() => navigate(`/student/groups/${guruh.groupId}`, { state: { group: guruh } })}
                    className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 hover:bg-gray-50/50 dark:hover:bg-slate-800/20 transition-all duration-300 cursor-pointer"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-10 h-10 shrink-0 bg-gradient-to-br from-[#e8903e] to-[#d4782e] rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm">
                        {index + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#4a5568] dark:text-gray-200 truncate">
                          {guruh.groupName || "—"}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">
                          {guruh.courseName || "—"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                      {guruh.teachers?.length > 0 && (
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-[#1f39a1] rounded-full flex items-center justify-center text-white font-bold text-xs">
                            {guruh.teachers[0].full_name?.charAt(0).toUpperCase() || "T"}
                          </div>
                          <span className="text-xs text-gray-500 dark:text-gray-400 hidden sm:inline">
                            {guruh.teachers.map((t) => t.full_name).join(", ")}
                          </span>
                        </div>
                      )}
                      <span className="text-xs text-gray-400 dark:text-gray-500 hidden sm:inline">
                        {formatDate(guruh.startDate)}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 text-xs font-medium">
                        {guruh.status?.toUpperCase() || "ACTIVE"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
