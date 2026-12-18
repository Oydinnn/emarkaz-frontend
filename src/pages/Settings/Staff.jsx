import { useEffect, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";
import ChangePasswordCard from "../../components/ChangePasswordCard";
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
  const [editingId, setEditingId] = useState(null); // null = yaratish
  const [form, setForm] = useState(emptyForm);
  const [formBranchId, setFormBranchId] = useState("");
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  // Joriy foydalanuvchi (id, is_branch_owner): bazadan /users/me orqali
  const [me, setMe] = useState(null);

  const isEdit = editingId !== null;

  async function getAdmins() {
    try {
      const res = await api.get("/users/admin/all");
      if (res?.data?.success) setAdmins(res.data.data);
    } catch (error) {
      console.log(error);
    }
  }

  async function getMe() {
    try {
      const res = await api.get("/users/me");
      if (res?.data?.success) setMe(res.data.data);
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
    getMe();
    if (isSuperAdmin) getBranches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ruxsatlar (backend bilan bir xil qoida):
  // SUPERADMIN va asosiy admin boshqa adminlarni boshqaradi, oddiy admin faqat o'zini tahrirlaydi.
  const meLoaded = me !== null;
  const isOwner = !!me?.is_branch_owner;
  const canManageOthers = isSuperAdmin || (meLoaded && isOwner);

  function canEdit(a) {
    if (!meLoaded && !isSuperAdmin) return false;
    if (isSuperAdmin) return true;
    if (a.id === me.id) return true;
    // Asosiy adminni faqat o'zi o'zgartiradi
    return isOwner && !a.is_branch_owner;
  }

  function canToggleStatus(a) {
    if (isSuperAdmin) return true;
    if (!meLoaded || a.id === me.id) return false; // o'zini nofaol qila olmaydi
    return isOwner && !a.is_branch_owner;
  }

  function branchName(id) {
    if (!id) return "—";
    return branches.find((b) => b.id === id)?.name || `#${id}`;
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setUsernameTouched(false);
    setFormBranchId(isSuperAdmin ? localStorage.getItem("branch_id") || "" : "");
    setIsOpen(true);
  }

  function openEdit(a) {
    setEditingId(a.id);
    setForm({
      first_name: a.first_name || "",
      last_name: a.last_name || "",
      username: a.username || "",
      phone: a.phone || "",
      address: a.address || "",
      password: "",
    });
    setUsernameTouched(true);
    setIsOpen(true);
  }

  function closeDrawer() {
    setIsOpen(false);
    setEditingId(null);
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
    if (!isEdit && (name === "first_name" || name === "last_name")) {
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

  function showError(error) {
    const msg = error.response?.data?.message;
    alert(Array.isArray(msg) ? msg.join("\n") : msg || "Xatolik yuz berdi");
  }

  async function handleSubmit() {
    if (!isEdit && isSuperAdmin && !formBranchId) {
      alert("Avval filialni tanlang");
      return;
    }
    const username = form.username.trim().toLowerCase();
    if (
      !form.first_name.trim() ||
      !form.last_name.trim() ||
      !username ||
      !form.phone.trim() ||
      !form.address.trim()
    ) {
      alert("Barcha maydonlar majburiy");
      return;
    }
    if (!isEdit && form.password.length < 6) {
      alert("Parol kamida 6 belgi bo'lishi kerak");
      return;
    }
    if (isEdit && form.password && form.password.length < 6) {
      alert("Yangi parol kamida 6 belgi bo'lishi kerak");
      return;
    }
    if (!USERNAME_REGEX.test(username)) {
      alert(USERNAME_RULE);
      return;
    }

    const body = {
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      username,
      phone: normalizePhone(form.phone),
      address: form.address.trim(),
    };
    if (form.password) body.password = form.password;

    setLoading(true);
    try {
      if (isEdit) {
        await api.patch(`/users/admin/${editingId}`, body);
      } else {
        const config = isSuperAdmin
          ? { headers: { "X-Branch-Id": formBranchId } }
          : undefined;
        await api.post("/users/admin", { ...body, password: form.password }, config);
      }
      await getAdmins();
      closeDrawer();
      alert(isEdit ? "Admin yangilandi" : "Admin muvaffaqiyatli yaratildi");
    } catch (error) {
      showError(error);
    } finally {
      setLoading(false);
    }
  }

  async function toggleStatus(a) {
    const next = a.status === "active" ? "inactive" : "active";
    const text =
      next === "inactive"
        ? `${a.first_name} ${a.last_name} nofaol qilinsinmi? U tizimga kira olmaydi.`
        : `${a.first_name} ${a.last_name} qayta faollashtirilsinmi?`;
    if (!window.confirm(text)) return;
    try {
      await api.patch(`/users/admin/${a.id}`, { status: next });
      await getAdmins();
    } catch (error) {
      showError(error);
    }
  }

  // Filialning asosiy admini (faqat SUPERADMIN): Oyliklar, Hisobot, Sababli va boshqa egalik huquqlari.
  // Filialda bitta asosiy admin bo'ladi: yangisi belgilansa, eskisidan olinadi.
  async function toggleOwner(a) {
    const next = !a.is_branch_owner;
    const name = `${a.first_name} ${a.last_name}`;
    const text = next
      ? `${name} "${branchName(a.branch_id)}" filialining asosiy admini qilinsinmi?\n\nU Oyliklar, Hisobot, Sababli belgilash va boshqa adminlarni boshqarish huquqini oladi. Filialda avval asosiy admin bo'lsa, undan olinadi.`
      : `${name} asosiy adminlikdan olinsinmi?`;
    if (!window.confirm(text)) return;
    try {
      await api.patch(`/users/admin/${a.id}/branch-owner`, { value: next });
      await getAdmins();
    } catch (error) {
      showError(error);
    }
  }

  const inputCls =
    "w-full border border-gray-300 p-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1f39a1]";
  const usernameInvalid =
    form.username.length > 0 && !USERNAME_REGEX.test(form.username.trim());

  const headers = isSuperAdmin
    ? ["F.I.O", "Login", "Telefon", "Filial", "Holat", "Amallar"]
    : ["F.I.O", "Login", "Telefon", "Holat", "Amallar"];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Xodimlar (adminlar)</h2>
        {canManageOthers && (
          <button
            onClick={openCreate}
            className="bg-[#1f39a1] hover:bg-[#162870] text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow text-sm"
          >
            <AddIcon style={{ fontSize: 18 }} />
            Admin qo'shish
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <div className="flex items-center px-4 py-3 bg-[#f0f4ff]/60 border-b border-gray-100 min-w-[800px]">
            {headers.map((label) => (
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
            admins.map((a) => {
              const active = a.status === "active";
              return (
                <div
                  key={a.id}
                  className="flex items-center px-4 py-3 border-b border-gray-50 min-w-[800px]"
                >
                  <div className="flex-1 px-1 text-sm font-semibold text-[#4a5568] flex items-center gap-2">
                    <span>
                      {a.first_name} {a.last_name}
                    </span>
                    {a.is_branch_owner && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#f0f4ff] text-[#1f39a1]">
                        Asosiy
                      </span>
                    )}
                  </div>
                  <div className="flex-1 px-1 text-sm font-mono text-[#4a5568]">
                    {a.username || "—"}
                  </div>
                  <div className="flex-1 px-1 text-sm text-[#4a5568]">
                    {a.phone || "—"}
                  </div>
                  {isSuperAdmin && (
                    <div className="flex-1 px-1 text-sm text-[#4a5568]">
                      {branchName(a.branch_id)}
                    </div>
                  )}
                  <div className="flex-1 px-1">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                        active
                          ? "bg-green-100 text-green-600"
                          : "bg-gray-200 text-gray-500"
                      }`}
                    >
                      {active ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </div>
                  <div className="flex-1 px-1 flex items-center gap-2">
                    {canEdit(a) && (
                      <button
                        onClick={() => openEdit(a)}
                        className="p-1.5 rounded-lg text-gray-400 hover:bg-[#f0f4ff] hover:text-[#1f39a1] transition-colors"
                        title="Tahrirlash"
                      >
                        <EditIcon style={{ fontSize: 18 }} />
                      </button>
                    )}
                    {canToggleStatus(a) && (
                      <button
                        onClick={() => toggleStatus(a)}
                        className={`text-xs px-2.5 py-1 rounded-lg border transition ${
                          active
                            ? "border-red-200 text-red-500 hover:bg-red-50"
                            : "border-green-200 text-green-600 hover:bg-green-50"
                        }`}
                      >
                        {active ? "Nofaol qilish" : "Faollashtirish"}
                      </button>
                    )}
                    {isSuperAdmin && a.branch_id && (active || a.is_branch_owner) && (
                      <button
                        onClick={() => toggleOwner(a)}
                        className={`text-xs px-2.5 py-1 rounded-lg border transition whitespace-nowrap ${
                          a.is_branch_owner
                            ? "border-gray-200 text-gray-500 hover:bg-gray-50"
                            : "border-[#1f39a1]/30 text-[#1f39a1] hover:bg-[#f0f4ff]"
                        }`}
                        title="Filialning asosiy admini: Oyliklar, Hisobot, Sababli"
                      >
                        {a.is_branch_owner ? "Asosiylikni olish" : "Asosiy qilish"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* O'z parolini o'zgartirish */}
      <div className="mt-8">
        <ChangePasswordCard />
      </div>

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
            <h2 className="font-semibold text-lg text-gray-800">
              {isEdit ? "Adminni tahrirlash" : "Admin qo'shish"}
            </h2>
            <p className="text-sm text-gray-400">
              {isEdit
                ? "Ma'lumotlarni yangilang yoki yangi parol bering."
                : "Filial admini hisobini yarating."}
            </p>
          </div>
          <button onClick={closeDrawer} className="text-gray-400 hover:text-gray-600">
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isSuperAdmin && !isEdit && (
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
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              {isEdit ? "Yangi parol (ixtiyoriy)" : "Parol *"}
            </label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              autoComplete="new-password"
              placeholder={isEdit ? "O'zgartirmoqchi bo'lsangiz kiriting" : "Kamida 6 belgi"}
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
            {loading ? "Saqlanmoqda..." : isEdit ? "Yangilash" : "Saqlash"}
          </button>
        </div>
      </div>
    </div>
  );
}