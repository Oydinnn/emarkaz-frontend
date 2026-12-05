import { useEffect, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import api from "../../services/axios";

const USERNAME_REGEX = /^[a-z0-9._]{3,30}$/;
const USERNAME_RULE =
  "Login 3-30 ta belgi bo'lishi kerak: kichik lotin harf, raqam, _ va .";

function suggestUsername(first, last) {
  let s = `${first || ""} ${last || ""}`.toLowerCase();
  [["o'", "o"], ["g'", "g"], ["ʻ", ""], ["ʼ", ""], ["'", ""], ["`", ""]].forEach(
    ([k, v]) => {
      s = s.split(k).join(v);
    }
  );
  s = s
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9._]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
  return s.slice(0, 30);
}

function normalizePhone(value) {
  const v = (value || "").trim().replace(/\s+/g, "");
  if (!v) return v;
  return v.startsWith("+") ? v : `+${v}`;
}

const emptyForm = {
  first_name: "",
  last_name: "",
  username: "",
  phone: "",
  address: "",
  password: "",
};

export default function Staff() {
  const isSuperAdmin = localStorage.getItem("role") === "SUPERADMIN";

  const [admins, setAdmins] = useState([]);
  const [branches, setBranches] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formBranchId, setFormBranchId] = useState("");
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [loading, setLoading] = useState(false);

  async function getAdmins() {
    if (!isSuperAdmin) return;
    try {
      const res = await api.get("/users/admin/all");
      if (res?.data?.success) setAdmins(res.data.data);
    } catch (error) {
      console.log(error);
    }
  }

  async function getBranches() {
    try {
      const res = await api.get("/branches");
      if (res?.data?.success) setBranches(res.data.data);
    } catch (error) {
      console.log(error);
    }
  }

  useEffect(() => {
    getAdmins();
    if (isSuperAdmin) getBranches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function branchName(id) {
    if (!id) return "—";
    return branches.find((b) => b.id === id)?.name || `#${id}`;
  }

  function openDrawer() {
    setForm(emptyForm);
    setUsernameTouched(false);
    setFormBranchId(isSuperAdmin ? localStorage.getItem("branch_id") || "" : "");
    setIsOpen(true);
  }

  function closeDrawer() {
    setIsOpen(false);
    setForm(emptyForm);
    setFormBranchId("");
    setUsernameTouched(false);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    if (name === "username") {
      setUsernameTouched(true);
      setForm((p) => ({ ...p, username: value.toLowerCase() }));
      return;
    }
    if (name === "first_name" || name === "last_name") {
      setForm((p) => {
        const next = { ...p, [name]: value };
        if (!usernameTouched) {
          next.username = suggestUsername(next.first_name, next.last_name);
        }
        return next;
      });
      return;
    }
    setForm((p) => ({ ...p, [name]: value }));
  }

  async function handleSubmit() {
    if (isSuperAdmin && !formBranchId) {
      alert("Avval filialni tanlang");
      return;
    }
    const username = form.username.trim().toLowerCase();
    if (
      !form.first_name.trim() ||
      !form.last_name.trim() ||
      !username ||
      !form.phone.trim() ||
      !form.address.trim() ||
      form.password.length < 6
    ) {
      alert("Barcha maydonlar majburiy, parol kamida 6 belgi");
      return;
    }
    if (!USERNAME_REGEX.test(username)) {
      alert(USERNAME_RULE);
      return;
    }

    setLoading(true);
    try {
      const config = isSuperAdmin
        ? { headers: { "X-Branch-Id": formBranchId } }
        : undefined;
      await api.post(
        "/users/admin",
        {
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          username,
          phone: normalizePhone(form.phone),
          address: form.address.trim(),
          password: form.password,
        },
        config
      );
      await getAdmins();
      closeDrawer();
      alert("Admin muvaffaqiyatli yaratildi");
    } catch (error) {
      const msg = error.response?.data?.message;
      alert(
        Array.isArray(msg) ? msg.join("\n") : msg || "Xatolik yuz berdi"
      );
    } finally {
      setLoading(false);
    }
  }

  const inputCls =
    "w-full border border-gray-300 p-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1f39a1]";
  const usernameInvalid =
    form.username.length > 0 && !USERNAME_REGEX.test(form.username.trim());

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Xodimlar (adminlar)</h2>
        <button
          onClick={openDrawer}
          className="bg-[#1f39a1] hover:bg-[#162870] text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow text-sm"
        >
          <AddIcon style={{ fontSize: 18 }} />
          Admin qo'shish
        </button>
      </div>

      {isSuperAdmin ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <div className="flex items-center px-4 py-3 bg-[#f0f4ff]/60 border-b border-gray-100 min-w-[700px]">
              {["F.I.O", "Login", "Telefon", "Filial"].map((label) => (
                <div key={label} className="flex-1 px-1">
                  <span className="text-xs font-semibold text-[#1f39a1]/60 uppercase tracking-wide">
                    {label}
                  </span>
                </div>
              ))}
            </div>
            {admins.length === 0 ? (
              <div className="py-10 text-center text-gray-400 text-sm">
                Adminlar topilmadi
              </div>
            ) : (
              admins.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center px-4 py-3 border-b border-gray-50 min-w-[700px]"
                >
                  <div className="flex-1 px-1 text-sm font-semibold text-[#4a5568]">
                    {a.first_name} {a.last_name}
                  </div>
                  <div className="flex-1 px-1 text-sm font-mono text-[#4a5568]">
                    {a.username || "—"}
                  </div>
                  <div className="flex-1 px-1 text-sm text-[#4a5568]">
                    {a.phone || "—"}
                  </div>
                  <div className="flex-1 px-1 text-sm text-[#4a5568]">
                    {branchName(a.branch_id)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <p className="text-sm text-gray-400">
          Adminlar ro'yxatini faqat bosh administrator ko'radi. Yangi admin
          qo'shishingiz mumkin.
        </p>
      )}

      {/* Drawer */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/30 z-40" onClick={closeDrawer} />
      )}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white dark:bg-slate-900 shadow-2xl z-50 transform transition-all duration-300 flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex justify-between items-center p-5 border-b">
          <div>
            <h2 className="font-semibold text-lg text-gray-800">Admin qo'shish</h2>
            <p className="text-sm text-gray-400">Filial admini hisobini yarating.</p>
          </div>
          <button onClick={closeDrawer} className="text-gray-400 hover:text-gray-600">
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isSuperAdmin && (
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">
                Filial *
              </label>
              <select
                value={formBranchId}
                onChange={(e) => setFormBranchId(e.target.value)}
                className={inputCls}
              >
                <option value="">Filialni tanlang</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                    {b.status !== "active" ? ` (${b.status})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Ism *</label>
            <input
              name="first_name"
              value={form.first_name}
              onChange={handleChange}
              placeholder="Ismni kiriting"
              className={inputCls}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Familiya *</label>
            <input
              name="last_name"
              value={form.last_name}
              onChange={handleChange}
              placeholder="Familiyani kiriting"
              className={inputCls}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Login *</label>
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="masalan: ali_admin"
              className={`${inputCls} ${usernameInvalid ? "border-red-400" : ""}`}
            />
            <p className={`text-xs mt-1 ${usernameInvalid ? "text-red-500" : "text-gray-400"}`}>
              3-30 belgi: kichik lotin harf, raqam, _ va .
            </p>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Telefon raqam *</label>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="+998901234567"
              className={inputCls}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Parol *</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              autoComplete="new-password"
              placeholder="Kamida 6 belgi"
              className={inputCls}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Manzil *</label>
            <input
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="Manzilni kiriting"
              className={inputCls}
            />
          </div>
        </div>

        <div className="p-5 border-t flex justify-end gap-3">
          <button
            onClick={closeDrawer}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
          >
            Bekor qilish
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-4 py-2 bg-[#1f39a1] text-white rounded-lg text-sm hover:bg-[#162870] disabled:opacity-50 transition"
          >
            {loading ? "Saqlanmoqda..." : "Saqlash"}
          </button>
        </div>
      </div>
    </div>
  );
}