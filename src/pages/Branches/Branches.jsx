import { useEffect, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import CloseIcon from "@mui/icons-material/Close";
import api from "../../services/axios";

const emptyForm = { name: "", slug: "", address: "", phone: "", status: "active" };

const STATUS_STYLES = {
  active: "bg-green-100 text-green-600",
  inactive: "bg-gray-200 text-gray-600",
  freeze: "bg-blue-100 text-blue-600",
};

export default function Branches() {
  const [branches, setBranches] = useState([]);
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);

  async function getBranches() {
    try {
      const res = await api.get("/branches");
      if (res?.data?.success) setBranches(res.data.data);
    } catch (error) {
      console.log(error);
    }
  }

  useEffect(() => {
    getBranches();
  }, []);

  const filtered = branches.filter((b) =>
    `${b.name || ""} ${b.slug || ""} ${b.phone || ""} ${b.address || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function closeDrawer() {
    setIsOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setIsOpen(true);
  }

  function openEdit(b) {
    setEditingId(b.id);
    setForm({
      name: b.name || "",
      slug: b.slug || "",
      address: b.address || "",
      phone: b.phone || "",
      status: b.status || "active",
    });
    setIsOpen(true);
  }

  async function handleSave() {
    const name = form.name.trim();
    const slug = form.slug.trim().toLowerCase().replace(/\s+/g, "");
    const phone = form.phone.trim();
    const address = form.address.trim();

    if (!name || !slug || !phone) {
      alert("Nomi, slug (markaz kodi) va telefon raqam majburiy");
      return;
    }

    setLoading(true);
    try {
      if (editingId) {
        await api.patch(`/branches/${editingId}`, {
          name,
          slug,
          address,
          phone,
          status: form.status,
        });
      } else {
        // CreateBranchDto da status yo'q, shuning uchun yubormaymiz
        await api.post("/branches", { name, slug, address, phone });
      }
      await getBranches();
      closeDrawer();
    } catch (error) {
      const msg = error.response?.data?.message;
      alert(Array.isArray(msg) ? msg.join("\n") : msg || "Xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Rostanham bu filialni o'chirasizmi?")) return;
    try {
      await api.delete(`/branches/${id}`);
      await getBranches();
    } catch (error) {
      const msg = error.response?.data?.message;
      alert(Array.isArray(msg) ? msg.join("\n") : msg || "Xatolik yuz berdi");
    }
  }

  const inputCls =
    "w-full border border-gray-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white p-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1f39a1]";

  return (
    <div className="p-6 bg-gray-50 min-h-screen dark:bg-slate-950">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-blue-400">Filiallar</h1>
          <p className="text-gray-500 text-sm">Barcha filiallar ro'yxati</p>
        </div>
        <button
          onClick={openCreate}
          className="bg-[#1f39a1] hover:bg-[#162870] text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow"
        >
          <AddIcon /> Filial qo'shish
        </button>
      </div>

      {/* Search */}
      <div className="mb-4 relative w-80">
        <SearchIcon className="absolute top-2.5 left-3 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Qidirish..."
          className="w-full pl-10 pr-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9ba4c9] dark:bg-slate-800 dark:text-white"
        />
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <div className="flex items-center px-4 py-3.5 bg-[#f0f4ff]/60 border-b border-gray-100 min-w-[800px]">
            {["Nomi", "Manzil", "Telefon raqam", "Holati", "Amallar"].map((label) => (
              <div key={label} className="flex-1 px-1">
                <span className="text-xs font-semibold text-[#1f39a1]/60 uppercase tracking-wide">
                  {label}
                </span>
              </div>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm">Filiallar topilmadi</div>
          ) : (
            filtered.map((b) => (
              <div
                key={b.id}
                className="flex items-center px-4 py-3.5 border-b border-gray-50 hover:bg-[#f0f4ff]/30 transition-all duration-300 min-w-[800px]"
              >
                <div className="flex-1 px-1 flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#1f39a1] flex items-center justify-center text-white text-xs font-semibold shrink-0 uppercase">
                    {b.name?.charAt(0) || "?"}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#4a5568] dark:text-gray-200 leading-tight">
                      {b.name}
                    </p>
                    <p className="text-[11px] text-gray-400 leading-tight">{b.slug}</p>
                  </div>
                </div>
                <div className="flex-1 px-1 text-sm text-[#4a5568] dark:text-gray-300">
                  {b.address || "—"}
                </div>
                <div className="flex-1 px-1 text-sm text-[#4a5568] dark:text-gray-300">
                  {b.phone || "—"}
                </div>
                <div className="flex-1 px-1">
                  <span
                    className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${
                      STATUS_STYLES[b.status] || STATUS_STYLES.inactive
                    }`}
                  >
                    {b.status}
                  </span>
                </div>
                <div className="flex-1 px-1 flex items-center gap-1">
                  <button
                    onClick={() => openEdit(b)}
                    className="p-1.5 rounded-lg text-gray-400 hover:bg-[#f0f4ff] hover:text-[#1f39a1] transition-colors"
                  >
                    <EditIcon style={{ fontSize: 18 }} />
                  </button>
                  <button
                    onClick={() => handleDelete(b.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                  >
                    <DeleteIcon style={{ fontSize: 18 }} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Drawer */}
      {isOpen && <div className="fixed inset-0 bg-black/30 z-40" onClick={closeDrawer} />}
      <div
        className={`fixed top-0 right-0 h-full w-[420px] bg-white dark:bg-slate-900 shadow-2xl z-50 transform transition-all duration-300 flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex justify-between items-center p-5 border-b dark:border-slate-800">
          <h2 className="font-semibold text-lg text-gray-800 dark:text-white">
            {editingId ? "Filialni tahrirlash" : "Filial qo'shish"}
          </h2>
          <button onClick={closeDrawer} className="text-gray-400 hover:text-gray-600">
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Nomi *
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Chilonzor filiali"
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Slug (markaz kodi) *
            </label>
            <input
              name="slug"
              value={form.slug}
              onChange={handleChange}
              placeholder="chilonzor"
              className={inputCls}
            />
            <p className="text-xs text-gray-400 mt-1">
              Login paytida ishlatiladi. Kichik harf, bo'sh joysiz.
            </p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Manzil
            </label>
            <input
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="Toshkent, Chilonzor"
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Telefon raqam *
            </label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="+998901234567"
              className={inputCls}
            />
          </div>
          {editingId && (
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Holati
              </label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className={inputCls}
              >
                <option value="active">active</option>
                <option value="inactive">inactive</option>
                <option value="freeze">freeze</option>
              </select>
            </div>
          )}
        </div>

        <div className="p-5 border-t dark:border-slate-800 flex justify-end gap-3">
          <button
            onClick={closeDrawer}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
          >
            Bekor qilish
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-4 py-2 bg-[#1f39a1] text-white rounded-lg text-sm hover:bg-[#162870] disabled:opacity-50 transition"
          >
            {loading ? "Saqlanmoqda..." : editingId ? "Yangilash" : "Saqlash"}
          </button>
        </div>
      </div>
    </div>
  );
}