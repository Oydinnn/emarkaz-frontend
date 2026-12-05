import { useEffect, useState } from "react";
import BusinessIcon from "@mui/icons-material/Business";
import api from "../services/axios";
import { useAuth } from "../contexts/AuthContext";

export default function BranchSelector() {
  const { role } = useAuth();
  const isSuperAdmin = (role || localStorage.getItem("role")) === "SUPERADMIN";

  const [branches, setBranches] = useState([]);
  const [selected, setSelected] = useState(localStorage.getItem("branch_id") || "");

  useEffect(() => {
    if (!isSuperAdmin) return;
    (async () => {
      try {
        const res = await api.get("/branches");
        if (res?.data?.success) {
          setBranches(res.data.data);
          // Saqlangan filial o'chirilgan bo'lsa, tozalaymiz
          const saved = localStorage.getItem("branch_id");
          if (saved && !res.data.data.some((b) => String(b.id) === saved)) {
            localStorage.removeItem("branch_id");
            setSelected("");
          }
        }
      } catch (error) {
        console.log(error);
      }
    })();
  }, [isSuperAdmin]);

  if (!isSuperAdmin) return null;

  function handleChange(e) {
    const value = e.target.value;
    if (value) localStorage.setItem("branch_id", value);
    else localStorage.removeItem("branch_id");
    setSelected(value);
    window.location.reload();
  }

  return (
    <div className="flex items-center gap-1 px-2 py-1 rounded-xl hover:bg-[#f0f4ff] dark:hover:bg-slate-800 transition-colors">
      <BusinessIcon style={{ fontSize: 20 }} className="text-[#4a5568] dark:text-gray-300" />
      <select
        value={selected}
        onChange={handleChange}
        className="bg-transparent text-sm font-semibold text-[#4a5568] dark:text-gray-300 focus:outline-none cursor-pointer max-w-[150px]"
      >
        <option value="" className="text-gray-800">Barcha filiallar</option>
        {branches.map((b) => (
          <option key={b.id} value={b.id} className="text-gray-800">
            {b.name}
          </option>
        ))}
      </select>
    </div>
  );
}