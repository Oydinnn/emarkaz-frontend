import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useRef, useEffect, useState } from "react";
import Logo from "../assets/imgs/logo.png";

// MUI Icons import
import HomeIcon from "@mui/icons-material/Home";
import CalendarViewWeekIcon from "@mui/icons-material/CalendarViewWeek";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import SchoolIcon from "@mui/icons-material/School";
import GroupIcon from "@mui/icons-material/Group";
import PersonIcon from "@mui/icons-material/Person";
import SettingsIcon from "@mui/icons-material/Settings";
import BookIcon from "@mui/icons-material/Book";
import MeetingRoomIcon from "@mui/icons-material/MeetingRoom";
import PeopleIcon from "@mui/icons-material/People";
import EmailIcon from "@mui/icons-material/Email";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useSidebar } from "../contexts/SidebarContext";
import { useLanguage } from "../contexts/LanguageContext";
import BusinessIcon from "@mui/icons-material/Business";
import PaymentsIcon from "@mui/icons-material/Payments";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import AssessmentIcon from "@mui/icons-material/Assessment";
import StorefrontIcon from "@mui/icons-material/Storefront";
import LeaderboardIcon from "@mui/icons-material/Leaderboard";
import Diversity3Icon from "@mui/icons-material/Diversity3";
import { useAuth } from "../contexts/AuthContext";
import api from "../services/axios";

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isCollapsed, setIsCollapsed, isSettingsOpen, setIsSettingsOpen, mobileOpen } = useSidebar();
  const { t } = useLanguage();
  const { role } = useAuth();
  const isSuperAdmin = (role || localStorage.getItem("role")) === "SUPERADMIN";

  // "Oyliklar" faqat filialning asosiy adminiga (va SUPERADMIN ga) ko'rinadi
  const [isOwner, setIsOwner] = useState(false);
  useEffect(() => {
    let off = false;
    api
      .get("/finance/access")
      .then((res) => !off && setIsOwner(!!res.data?.data?.is_owner))
      .catch(() => !off && setIsOwner(false));
    return () => {
      off = true;
    };
  }, []);

  // To'lovlar: to'lamagan o'quvchilar soni (har 5 daqiqada)
  const [debtCount, setDebtCount] = useState(0);
  useEffect(() => {
    let off = false;
    const load = () =>
      api
        .get("/finance/debtors")
        .then((r) => !off && setDebtCount((r.data?.data || []).filter((d) => d.status !== "soon").length))
        .catch(() => {});
    load();
    const id = setInterval(load, 300000);
    return () => {
      off = true;
      clearInterval(id);
    };
  }, []);

  // Do'kon: kutilayotgan buyurtmalar soni (har daqiqada yangilanadi)
  const [shopPending, setShopPending] = useState(0);
  useEffect(() => {
    let off = false;
    const load = () =>
      api
        .get("/shop/admin/pending-count")
        .then((r) => !off && setShopPending(r.data?.pending || 0))
        .catch(() => {});
    load();
    const id = setInterval(load, 60000);
    window.addEventListener("shop:changed", load); // Do'kon sahifasida berildi/bekor qilinganda
    return () => {
      off = true;
      clearInterval(id);
      window.removeEventListener("shop:changed", load);
    };
  }, [location.pathname]);

  const dropdownRef = useRef(null);
  const prevSettingsActive = useRef(false);

  const menuItems = [
    { id: "dashboard", name: t("main"), icon: HomeIcon, path: "/dashboard" },
    {
      id: "teachers",
      name: t("teachers"),
      icon: SchoolIcon,
      path: "/teachers",
    },
    { id: "groups", name: t("groups"), icon: GroupIcon, path: "/groups" },
    {
      id: "students",
      name: t("students"),
      icon: PersonIcon,
      path: "/students",
    },
    {
      id: "payments",
      name: "To'lovlar",
      icon: PaymentsIcon,
      path: "/payments",
      badge: debtCount,
    },
    { id: "shop", name: "Do'kon", icon: StorefrontIcon, path: "/shop", badge: shopPending },
    { id: "rating", name: "Reyting", icon: LeaderboardIcon, path: "/rating" },
    { id: "team", name: "Jamoamiz", icon: Diversity3Icon, path: "/team" },
    { id: "leads", name: "Arizalar", icon: PersonAddAlt1Icon, path: "/leads" },
    { id: "schedule", name: "Ustozlar grafigi", icon: CalendarViewWeekIcon, path: "/schedule" },
    ...(isOwner
      ? [
          { id: "payroll", name: "Oyliklar", icon: AccountBalanceWalletIcon, path: "/payroll" },
          { id: "reports", name: "Hisobot", icon: AssessmentIcon, path: "/reports" },
        ]
      : []),
      ...(isSuperAdmin
    ? [{ id: "branches", name: "Filiallar", icon: BusinessIcon, path: "/branches" }]
    : []),

  ];

  const settingsItems = [
    {
      id: "courses",
      name: t("courses"),
      icon: BookIcon,
      path: "/settings/courses",
    },
    {
      id: "rooms",
      name: t("rooms"),
      icon: MeetingRoomIcon,
      path: "/settings/rooms",
    },
    {
      id: "staff",
      name: t("staff"),
      icon: PeopleIcon,
      path: "/settings/staff",
    },
    {
      id: "messages",
      name: t("messages"),
      icon: EmailIcon,
      path: "/settings/messages",
    },
  ];

  const isSettingsActive = location.pathname.startsWith("/settings");

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [setIsSettingsOpen]);

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
    if (!isCollapsed) setIsSettingsOpen(false);
  };

  const handleBoshqarishClick = (e) => {
    e.preventDefault();

    // 1. Sidebar yopiq bo'lsa, ochamiz
    if (isCollapsed) setIsCollapsed(false);

    // 2. Dropdown holatini o'zgartiramiz (ochish/yopish)
    setIsSettingsOpen(!isSettingsOpen);
  };

  return (
    <div className="flex bg-gray-50/50 dark:bg-slate-900 transition-colors duration-300">
      <aside
        className={`bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-850 shadow-lg fixed h-screen top-0 left-0 flex flex-col justify-between transition-all duration-300 z-50 ${isCollapsed ? "w-20" : "w-64"} ${mobileOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
      >
        <div
          className={`${isCollapsed ? "p-3" : "p-6"} flex-1 overflow-y-auto no-scrollbar`}
        >
          <div
            className={`flex items-center mb-8 ${isCollapsed ? "flex-col gap-3" : "justify-between"}`}
          >
            <NavLink
              to="/dashboard"
              onClick={() => setIsSettingsOpen(false)}
              className="group flex items-center gap-2 p-2 hover:scale-110 transition-transform duration-300"
            >
              <img src={Logo} className="w-8 h-8 dark:filter dark:invert dark:brightness-125" alt="Logo" />
              {!isCollapsed && (
                <h1 className="text-xl font-bold text-[#4a5568] dark:text-white group-hover:text-[#1f39a1] dark:group-hover:text-[#1f39a1] transition-colors duration-300">
                  EduCRM
                </h1>
              )}
            </NavLink>
            <button
              onClick={toggleSidebar}
              className="w-8 h-8 hidden lg:flex items-center justify-center rounded-lg bg-[#1f39a1] dark:bg-blue-600 text-white cursor-pointer"
            >
              {isCollapsed ? (
                <ChevronRightIcon className="w-5 h-5" />
              ) : (
                <ChevronLeftIcon className="w-5 h-5" />
              )}
            </button>
          </div>

          <nav>
            <ul className="space-y-2">
              {/* Asosiy menyu elementlari */}
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  (item.path === "/dashboard" &&
                    (location.pathname === "/dashboard" ||
                      location.pathname === "/")) ||
                  location.pathname === item.path;

                return (
                  <li key={item.id}>
                    <NavLink
                      to={item.path}
                      onClick={() => setIsSettingsOpen(false)}
                      className={`w-full flex items-center rounded-lg transition-all duration-300 outline-none 
                      ${isCollapsed ? "justify-center px-2 py-3" : "gap-3 px-4 py-3"}
                     ${
                       isActive && !isSettingsOpen
                         ? "bg-[#1f39a1] dark:bg-blue-600 text-white shadow-md"
                         : "text-[#4a5568] dark:text-gray-300 hover:bg-[#f0f4ff] dark:hover:bg-slate-800 hover:text-[#1f39a1] dark:hover:text-blue-400"
                     }`}
                    >
                      <span className="relative inline-flex">
                        <Icon className="w-5 h-5" />
                        {isCollapsed && item.badge > 0 && (
                          <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-500" />
                        )}
                      </span>
                      {!isCollapsed && <span>{item.name}</span>}
                      {!isCollapsed && item.badge > 0 && (
                        <span className="ml-auto rounded-full bg-red-500 px-1.5 text-[11px] font-bold leading-5 text-white">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  </li>
                );
              })}

              {/* Boshqarish tugmasi va Dropdown */}
              <li ref={dropdownRef} className="relative">
                <button
                  onClick={handleBoshqarishClick}
                  className={`w-full flex items-center rounded-lg transition-all duration-500 outline-none ${isCollapsed ? "justify-center px-2 py-3" : "gap-3 px-4 py-3"} 
                  ${isSettingsActive || isSettingsOpen ? "bg-[#1f39a1] dark:bg-blue-600 text-white shadow-md" : "text-[#4a5568] dark:text-gray-300 hover:bg-[#f0f4ff] dark:hover:bg-slate-800 hover:text-[#1f39a1] dark:hover:text-blue-400"}`}
                >
                  <SettingsIcon
                    className={`w-5 h-5 transition-transform ${isSettingsOpen && !isCollapsed ? "rotate-90" : ""}`}
                  />
                  {!isCollapsed && (
                    <span className="flex-1 text-left">{t("management")}</span>
                  )}
                  {!isCollapsed && (
                    <span
                      className={`text-[10px] transition-transform ${isSettingsOpen ? "" : "rotate-90"}`}
                    >
                      ▶
                    </span>
                  )}
                </button>

                {/* Dropdown menyu */}
                {!isCollapsed && (
                  <div
                    className={`fixed left-64 top-0 w-64 h-full bg-white dark:bg-slate-900 border-l border-gray-150 dark:border-slate-800 shadow-2xl z-20 py-3 flex flex-col 
    transition-all duration-500 ease-in-out transform
    ${isSettingsOpen ? "translate-x-0 opacity-100 visible" : "-translate-x-4 opacity-0 invisible"}`}
                  >
                    {/* Sarlavha qismi */}
                    <div className="px-4 pb-3 border-b border-gray-100 dark:border-slate-800 font-semibold text-gray-800 dark:text-white flex justify-between items-center">
                      <span>Menu</span>
                      <button
                        className="text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                        onClick={() => setIsSettingsOpen(false)}
                      >
                        ✕
                      </button>
                    </div>

                    {/* Elementlar ro'yxati */}
                    <div className="mt-4 space-y-1">
                      {settingsItems.map((item) => (
                        <NavLink
                          key={item.id}
                          to={item.path}
                          onClick={() => setIsSettingsOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-3 mx-2 rounded-lg text-sm transition-all duration-300
                            ${isActive && !isSettingsOpen ? "bg-[#1f39a1] dark:bg-blue-600 text-white" : "text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-slate-850 hover:text-[#1f39a1] dark:hover:text-blue-400"}`
                          }
                        >
                          <item.icon className="w-4 h-4" />
                          {item.name}
                        </NavLink>
                      ))}
                    </div>
                  </div>
                )}
              </li>
            </ul>
          </nav>
        </div>

      </aside>
    </div>
  );
}
