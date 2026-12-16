// contexts/SidebarContext.jsx
import { createContext, useContext, useState } from "react";

const SidebarContext = createContext();

export function SidebarProvider({ children }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  // Telefonda menyu yopiq turadi, ☰ bosilganda chapdan chiqadi
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleSidebar = () => setIsCollapsed(!isCollapsed);

  return (
    <SidebarContext.Provider value={{
        isCollapsed, setIsCollapsed, isSettingsOpen, setIsSettingsOpen, toggleSidebar,
        mobileOpen, setMobileOpen,
      }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  return useContext(SidebarContext);
}