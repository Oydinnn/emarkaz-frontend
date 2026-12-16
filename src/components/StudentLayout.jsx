import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useSidebar } from "../contexts/SidebarContext";
import StudentSidebar from "./StudentSidebar";
import Navbar from "./Navbar";

export default function StudentLayout({ children }) {
  const { isCollapsed, mobileOpen, setMobileOpen } = useSidebar();
  const { pathname } = useLocation();

  // Telefonda sahifa almashganda menyu yopiladi
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-slate-950 transition-colors duration-300">
      <StudentSidebar />

      {/* Telefonda menyu ochiq bo'lsa orqa fon (bosilsa yopiladi) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Asosiy maydon: telefonda to'liq kenglik, kompyuterda sidebar o'ng tomonida */}
      <div
        className={`flex flex-col min-h-screen min-w-0 transition-all duration-300 ${
          isCollapsed ? "lg:ml-20" : "lg:ml-64"
        }`}
      >
        <Navbar />

        <main className="flex-1 min-w-0 p-3 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
