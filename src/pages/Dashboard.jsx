import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import TopFive from "./Rating/TopFive";
import LastMonthWinners from "./Rating/LastMonthWinners";
import BirthdayCard from "./BirthdayCard";
import DebtorsCard from "./DebtorsCard";
import PendingAnswersCard from "./Groups/PendingAnswersCard";
import api from "../services/axios";
import GroupIcon from "@mui/icons-material/Group";
import SchoolIcon from "@mui/icons-material/School";
import PersonIcon from "@mui/icons-material/Person";
import BookIcon from "@mui/icons-material/Book";
import BusinessIcon from "@mui/icons-material/Business";
import { useLanguage } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";

const STATUS_STYLES = {
  active: "bg-green-100 text-green-600",
  inactive: "bg-gray-200 text-gray-600",
  freeze: "bg-blue-100 text-blue-600",
};

const WEEKDAYS_UZ = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
const MONTHS_UZ = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

const LESSON_STATUS = {
  upcoming: { label: "Kutilmoqda", icon: "⏳", cls: "bg-gray-100 text-gray-600" },
  ongoing: { label: "Davom etmoqda", icon: "🟢", cls: "bg-green-100 text-green-700" },
  done: { label: "Yo'qlama qilindi", icon: "✅", cls: "bg-blue-100 text-[#1f39a1]" },
  missed: { label: "Yo'qlama qilinmagan", icon: "⚠️", cls: "bg-red-100 text-red-600" },
  cancelled: { label: "Bekor qilingan", icon: "❌", cls: "bg-gray-100 text-gray-500" },
};

function keyAddDays(key, n) {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

function dayTitle(key, todayKey) {
  const [y, m, d] = key.split("-").map(Number);
  const wd = WEEKDAYS_UZ[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const text = `${d}-${MONTHS_UZ[m - 1]}, ${wd}`;
  if (key === todayKey) return `Bugun · ${text}`;
  if (key === keyAddDays(todayKey, 1)) return `Ertaga · ${text}`;
  if (key === keyAddDays(todayKey, -1)) return `Kecha · ${text}`;
  return text;
}

// Kunlik dars jadvali: vaqt bo'yicha, holati bilan. Qator bosilsa o'sha kungi dars ochiladi
function DaySchedule() {
  const navigate = useNavigate();
  const [date, setDate] = useState(null); // null = bugun (server aniqlaydi)
  const [data, setData] = useState({ date: null, today: null, items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    api
      .get(`/groups/day-schedule${date ? `?date=${date}` : ""}`)
      .then((res) => {
        if (!alive) return;
        setData({ date: res.data.date, today: res.data.today, items: res.data.data || [] });
      })
      .catch((err) => {
        if (!alive) return;
        setError(err.response?.data?.message || "Jadvalni yuklab bo'lmadi");
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [date]);

  // "Davom etmoqda" / "Kutilmoqda" holatini yangilab turish (har 2 daqiqada)
  useEffect(() => {
    if (date && date !== data.today) return;
    const id = setInterval(() => {
      api
        .get(`/groups/day-schedule${date ? `?date=${date}` : ""}`)
        .then((res) => setData({ date: res.data.date, today: res.data.today, items: res.data.data || [] }))
        .catch(() => {});
    }, 120000);
    return () => clearInterval(id);
  }, [date, data.today]);

  const current = data.date;
  const today = data.today;
  const go = (n) => current && setDate(keyAddDays(current, n));
  const counts = data.items.reduce((acc, x) => ({ ...acc, [x.status]: (acc[x.status] || 0) + 1 }), {});

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Dars jadvali</h3>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => go(-1)}
            className="w-8 h-8 rounded-lg border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-[#f0f4ff] dark:hover:bg-slate-700"
            title="Oldingi kun"
          >
            ◀
          </button>
          <span className="min-w-[210px] text-center text-sm font-semibold text-[#1f39a1] dark:text-blue-400">
            {current && today ? dayTitle(current, today) : "…"}
          </span>
          <button
            onClick={() => go(1)}
            className="w-8 h-8 rounded-lg border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-[#f0f4ff] dark:hover:bg-slate-700"
            title="Keyingi kun"
          >
            ▶
          </button>
          <button
            onClick={() => setDate(null)}
            className={`px-3 h-8 rounded-lg text-sm border ${
              current && current === today
                ? "bg-[#1f39a1] text-white border-[#1f39a1]"
                : "border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-[#f0f4ff] dark:hover:bg-slate-700"
            }`}
          >
            Bugun
          </button>
          <button
            onClick={() => today && setDate(keyAddDays(today, 1))}
            className={`px-3 h-8 rounded-lg text-sm border ${
              today && current === keyAddDays(today, 1)
                ? "bg-[#1f39a1] text-white border-[#1f39a1]"
                : "border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-[#f0f4ff] dark:hover:bg-slate-700"
            }`}
          >
            Ertaga
          </button>
        </div>
      </div>

      {/* Qisqa xulosa */}
      {!loading && !error && data.items.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4 text-xs">
          <span className="px-2 py-1 rounded-full bg-[#f0f4ff] text-[#1f39a1] font-medium">
            Jami: {data.items.length} ta dars
          </span>
          {Object.entries(LESSON_STATUS).map(([k, v]) =>
            counts[k] ? (
              <span key={k} className={`px-2 py-1 rounded-full font-medium ${v.cls}`}>
                {v.icon} {v.label}: {counts[k]}
              </span>
            ) : null
          )}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-[#f0f4ff] dark:bg-slate-700/50 border-b border-gray-200 dark:border-slate-700">
            <tr>
              {["Vaqt", "Guruh", "O'qituvchi", "Xona", "Talaba", "Holat"].map((h) => (
                <th
                  key={h}
                  className="text-left py-3 px-4 text-sm font-semibold text-[#1f39a1] dark:text-blue-400 whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="text-center py-8 text-gray-400 text-sm">
                  Yuklanmoqda...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="6" className="text-center py-8 text-red-500 text-sm">
                  {error}
                </td>
              </tr>
            ) : data.items.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-8 text-[#4a5568] dark:text-gray-400 text-sm">
                  Bu kunda dars yo'q
                </td>
              </tr>
            ) : (
              data.items.map((x) => {
                const st = LESSON_STATUS[x.status] || LESSON_STATUS.upcoming;
                return (
                  <tr
                    key={x.group_id}
                    onClick={() => navigate(`/groups/${x.group_id}?tab=lessons&day=${current}`)}
                    className={`border-b border-gray-100 dark:border-slate-700 cursor-pointer hover:bg-[#f0f4ff]/60 dark:hover:bg-slate-700/40 ${
                      x.status === "cancelled" ? "opacity-60" : ""
                    }`}
                    title="O'sha kungi darsni ochish"
                  >
                    <td className="py-3 px-4 text-sm font-semibold text-gray-800 dark:text-white whitespace-nowrap">
                      {x.start}–{x.end}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <div className="font-medium text-[#1f39a1] dark:text-blue-400">{x.group}</div>
                      <div className="text-xs text-gray-400">
                        {x.course}
                        {x.extra && (
                          <span className="ml-1 text-purple-600" title={x.note || ""}>
                            · qo'shimcha dars
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-700 dark:text-gray-300">
                      {x.teachers.length ? x.teachers.join(", ") : "—"}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-700 dark:text-gray-300">{x.room || "—"}</td>
                    <td className="py-3 px-4 text-sm text-gray-700 dark:text-gray-300">{x.students}</td>
                    <td className="py-3 px-4 text-sm">
                      <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${st.cls}`}>
                        {st.icon} {st.label}
                      </span>
                      {x.reason && <div className="text-xs text-gray-400 mt-1">{x.reason}</div>}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { t } = useLanguage();
  const { role } = useAuth();
  const isSuperAdmin = (role || localStorage.getItem("role")) === "SUPERADMIN";
  const selectedBranchId = localStorage.getItem("branch_id");

  const [statsData, setStatsData] = useState({
    groups: 0,
    courses: 0,
    students: 0,
    teachers: 0,
  });
  const [loading, setLoading] = useState(true);

  const [branches, setBranches] = useState([]);
  const [branchesLoading, setBranchesLoading] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.get("/users/dashboard-stats");
        if (response.data.success) {
          setStatsData(response.data.data);
        }
      } catch (error) {
        console.error("Error fetching dashboard statistics:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  useEffect(() => {
    // Filial tanlangan bo'lsa yoki SUPERADMIN bo'lmasa, blok kerak emas
    if (!isSuperAdmin || selectedBranchId) return;
    const fetchBranches = async () => {
      setBranchesLoading(true);
      try {
        const res = await api.get("/branches/stats");
        if (res.data.success) setBranches(res.data.data);
      } catch (error) {
        console.error("Error fetching branches stats:", error);
      } finally {
        setBranchesLoading(false);
      }
    };
    fetchBranches();
  }, [isSuperAdmin, selectedBranchId]);

  function selectBranch(id) {
    localStorage.setItem("branch_id", String(id));
    window.location.reload();
  }

  const stats = [
    {
      label: t("stats_groups"),
      to: "/groups",
      value: statsData.groups,
      icon: GroupIcon,
      bg: "bg-[#f0f4ff] dark:bg-slate-700/50",
      color: "text-[#1f39a1] dark:text-blue-400",
    },
    {
      label: t("stats_courses"),
      to: "/settings/courses",
      value: statsData.courses,
      icon: BookIcon,
      bg: "bg-[#f0f4ff] dark:bg-slate-700/50",
      color: "text-[#1f39a1] dark:text-blue-400",
    },
    {
      label: t("stats_students"),
      to: "/students",
      value: statsData.students,
      icon: PersonIcon,
      bg: "bg-[#f0f4ff] dark:bg-slate-700/50",
      color: "text-[#1f39a1] dark:text-blue-400",
    },
    {
      label: t("stats_teachers"),
      to: "/teachers",
      value: statsData.teachers,
      icon: SchoolIcon,
      bg: "bg-[#f0f4ff] dark:bg-slate-700/50",
      color: "text-[#1f39a1] dark:text-blue-400",
    },
  ];

  const branchMiniStats = (b) => [
    { label: t("stats_groups"), value: b.stats?.groups ?? 0, icon: GroupIcon },
    { label: t("stats_students"), value: b.stats?.students ?? 0, icon: PersonIcon },
    { label: t("stats_teachers"), value: b.stats?.teachers ?? 0, icon: SchoolIcon },
    { label: t("stats_courses"), value: b.stats?.courses ?? 0, icon: BookIcon },
  ];

  const showBranchesBlock = isSuperAdmin && !selectedBranchId;

  return (
    <main className="flex-1">
      <div className="p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Link
                key={stat.label}
                to={stat.to}
                className="block cursor-pointer bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm p-6 hover:shadow-md hover:border-[#1f39a1]/20 dark:hover:border-blue-500/30 transition-all duration-300 group"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[#4a5568] dark:text-gray-400 text-sm font-medium">
                      {stat.label}
                    </p>
                    <div className="text-3xl font-bold mt-2 text-gray-800 dark:text-white">
                      {loading ? (
                        <div className="h-8 w-16 bg-gray-200 dark:bg-slate-700 animate-pulse rounded mt-1"></div>
                      ) : (
                        stat.value
                      )}
                    </div>
                  </div>
                  <div
                    className={`w-12 h-12 ${stat.bg} rounded-full flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-md`}
                  >
                    <Icon className={`${stat.color} w-6 h-6`} />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Filiallar (faqat SUPERADMIN, filial tanlanmagan bo'lsa) */}
        {showBranchesBlock && (
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                {t("branches_overview")}
              </h3>
              <Link
                to="/branches"
                className="text-sm text-[#1f39a1] dark:text-blue-400 hover:underline"
              >
                {t("branches_view_all")}
              </Link>
            </div>

            {branchesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-40 bg-gray-100 dark:bg-slate-700 animate-pulse rounded-xl"
                  />
                ))}
              </div>
            ) : branches.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#4a5568] dark:text-gray-400">
                {t("branches_empty")}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {branches.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => selectBranch(b.id)}
                    className="rounded-xl border border-gray-100 dark:border-slate-700 p-4 cursor-pointer hover:shadow-md hover:border-[#1f39a1]/20 dark:hover:border-blue-500/30 transition-all duration-300"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#f0f4ff] dark:bg-slate-700/50 flex items-center justify-center text-[#1f39a1] dark:text-blue-400">
                          <BusinessIcon style={{ fontSize: 20 }} />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800 dark:text-white leading-tight">
                            {b.name}
                          </p>
                          <p className="text-[11px] text-gray-400">
                            {t("branch_code")}: {b.slug}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${
                          STATUS_STYLES[b.status] || STATUS_STYLES.inactive
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {branchMiniStats(b).map((s) => {
                        const Icon = s.icon;
                        return (
                          <div
                            key={s.label}
                            className="flex items-center gap-2 bg-gray-50 dark:bg-slate-700/40 rounded-lg px-3 py-2"
                          >
                            <Icon
                              style={{ fontSize: 18 }}
                              className="text-[#1f39a1] dark:text-blue-400"
                            />
                            <div>
                              <p className="text-base font-bold text-gray-800 dark:text-white leading-tight">
                                {s.value}
                              </p>
                              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-tight">
                                {s.label}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* To'lov kutilayotganlar */}
        <DebtorsCard />
        <PendingAnswersCard base="/groups" />

        {/* Tug'ilgan kunlar */}
        <BirthdayCard />

        {/* O'tgan oy g'oliblari va oyning top-5 talabasi */}
        <LastMonthWinners />
        <TopFive ratingLink="/rating" />

        {/* Dars Jadvali */}
        <DaySchedule />
      </div>
    </main>
  );
}