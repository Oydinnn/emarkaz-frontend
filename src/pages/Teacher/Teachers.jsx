import { useEffect, useState, useRef } from "react";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import CloseIcon from "@mui/icons-material/Close";
import VisibilityIcon from "@mui/icons-material/Visibility";
import api from "../../services/axios";
import TeacherShowModal from "./TeacherShowModal";

const MIN_AGE = 16; // o'qituvchining eng kichik yoshi
const USERNAME_REGEX = /^[a-z0-9._]{3,30}$/;

function getPhotoUrl(photo) {
  if (!photo) return null;
  if (photo.startsWith("http")) return photo;
  const base = import.meta.env.VITE_API_URL?.replace("/api/v1", "");
  return `${base}${photo}`;
}

// Telefonni +998... ko'rinishiga keltiradi
function normalizePhone(value) {
  const v = (value || "").trim().replace(/\s+/g, "");
  if (!v) return v;
  return v.startsWith("+") ? v : `+${v}`;
}

// Loginni saqlash shakliga keltiradi
function normalizeUsername(value) {
  return (value || "").trim().toLowerCase();
}

// FIO'dan login taklifi: kichik lotin, bo'shliq -> _
function suggestUsername(fullName) {
  const map = { "o'": "o", "g'": "g", "ʻ": "", "ʼ": "", "'": "", "`": "" };
  let s = (fullName || "").toLowerCase();
  Object.entries(map).forEach(([k, v]) => {
    s = s.split(k).join(v);
  });
  s = s
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9._]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
  return s.slice(0, 30);
}

// Tug'ilgan sanadan yosh
function calcAge(birthDate) {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  if (isNaN(b.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age >= 0 ? age : null;
}

// Bugungi sana (YYYY-MM-DD), mahalliy vaqt bo'yicha
function todayString() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

// Tug'ilgan sanani tekshiradi. Xato bo'lsa matn, to'g'ri bo'lsa null
function validateBirthDate(value) {
  if (!value) return null; // majburiy emas
  if (value > todayString()) return "Tug'ilgan sana kelajakda bo'lishi mumkin emas";
  if (value < "1900-01-01") return "Tug'ilgan sana noto'g'ri";
  const age = calcAge(value);
  if (age === null || age < MIN_AGE) {
    return `O'qituvchi kamida ${MIN_AGE} yoshda bo'lishi kerak`;
  }
  return null;
}

const USERNAME_RULE =
  "Login 3-30 ta belgi bo'lishi kerak: kichik lotin harf, raqam, _ va .";

const emptyForm = {
  full_name: "",
  username: "",
  birth_date: "",
  password: "",
  phone: "",
  address: "",
  photo: null,
};

export default function TeachersPage() {
  const isSuperAdmin = localStorage.getItem("role") === "SUPERADMIN";

  const [isOpen, setIsOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState(null);
  const [showTeacher, setShowTeacher] = useState(null);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [teachers, setTeachers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [branches, setBranches] = useState([]);
  const [formBranchId, setFormBranchId] = useState("");
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [tempSelectedGroups, setTempSelectedGroups] = useState([]);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  // Login qo'lda tahrirlangan bo'lsa, FIO'dan avtomatik taklif qilinmaydi
  const [usernameTouched, setUsernameTouched] = useState(false);
  const fileRef = useRef();

  const [form, setForm] = useState(emptyForm);

  const itemsPerPage = 10;

  const filteredTeachers = teachers.filter((t) =>
    `${t.full_name || ""} ${t.username || ""} ${t.phone || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const totalPages = Math.ceil(filteredTeachers.length / itemsPerPage);

  const currentData = filteredTeachers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const filteredGroups = groups.filter((g) =>
    g.name?.toLowerCase().includes(groupSearch.toLowerCase()),
  );

  async function getTeacher() {
    try {
      const res = await api.get("/teachers");
      if (res?.data?.success) setTeachers(res.data.data);
    } catch (error) {
      console.log(error);
    }
  }

  // branchId berilsa, SUPERADMIN shu filial guruhlarini oladi
  async function getGroups(branchId) {
    try {
      const config = branchId ? { headers: { "X-Branch-Id": branchId } } : undefined;
      const res = await api.get("/groups/all", config);
      if (res?.data?.success) setGroups(res.data.data);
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

  // 🗑️ DELETE TEACHER
  async function deleteTeacher(id) {
    if (!window.confirm("Rostanham bu o'qituvchini o'chirasizmi?")) return;

    try {
      await api.delete(`/teachers/${id}`);
      await getTeacher();
      alert("O'qituvchi muvaffaqiyatli o'chirildi");
    } catch (error) {
      const msg = error.response?.data?.message || "Xatolik yuz berdi";
      alert("Xato: " + (Array.isArray(msg) ? msg.join("\n") : msg));
    }
  }

  // ➕ YANGI O'QITUVCHI
  function openCreateDrawer() {
    resetForm();
    if (isSuperAdmin) {
      // Navbar'da filial tanlangan bo'lsa, shu oldindan belgilanadi
      const preset = localStorage.getItem("branch_id") || "";
      setFormBranchId(preset);
      getGroups(preset || undefined);
    }
    setIsOpen(true);
  }

  // ✏️ EDIT TEACHER
  function openEditDrawer(teacher) {
    setIsEditMode(true);
    setEditingTeacherId(teacher.id);
    setUsernameTouched(true); // tahrirlashda mavjud login o'zgarib ketmasin
    setForm({
      full_name: teacher.full_name || "",
      username: teacher.username || "",
      birth_date: teacher.birth_date ? teacher.birth_date.slice(0, 10) : "",
      password: "",
      phone: teacher.phone || "",
      address: teacher.address || "",
      photo: null,
    });
    if (teacher.photo) {
      setPhotoPreview(getPhotoUrl(teacher.photo));
    } else {
      setPhotoPreview(null);
    }
    setSelectedGroups(teacher.groups?.map((g) => g.id) || []);
    setIsOpen(true);
  }

  // Formani yopish: tozalaydi va guruhlar ro'yxatini asl holiga qaytaradi
  function closeDrawer() {
    setIsOpen(false);
    resetForm();
    if (isSuperAdmin) getGroups();
  }

  function handleBranchChange(e) {
    const value = e.target.value;
    setFormBranchId(value);
    setSelectedGroups([]);
    setGroups([]);
    if (value) getGroups(value);
  }

  async function handleUpdate() {
    const username = normalizeUsername(form.username);
    if (!form.full_name || !form.phone || !username) {
      alert("Iltimos, majburiy maydonlarni to'ldiring");
      return;
    }
    if (!USERNAME_REGEX.test(username)) {
      alert(USERNAME_RULE);
      return;
    }
    const birthError = validateBirthDate(form.birth_date);
    if (birthError) {
      alert(birthError);
      return;
    }
    if (form.password && form.password.length < 6) {
      alert("Parol kamida 6 belgidan iborat bo'lishi kerak");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("full_name", form.full_name);
      formData.append("username", username);
      formData.append("phone", normalizePhone(form.phone));
      formData.append("address", form.address);
      if (form.birth_date) formData.append("birth_date", form.birth_date);
      if (form.password) formData.append("password", form.password);
      if (form.photo instanceof File) formData.append("photo", form.photo);

      if (selectedGroups.length > 0) {
        formData.append("groups", JSON.stringify(selectedGroups));
      }

      const res = await api.patch(`/teachers/${editingTeacherId}`, formData);

      if (res?.data?.success || res?.data?.data) {
        await getTeacher();
        closeDrawer();
        alert("O'qituvchi muvaffaqiyatli yangilandi");
      }
    } catch (error) {
      console.error("Update error:", error);
      const msg = error.response?.data?.message;
      const errorMsg = msg
        ? Array.isArray(msg)
          ? msg.join("\n")
          : msg
        : error.response?.status === 409
          ? "Bu telefon raqam yoki login allaqachon ro'yxatda bor"
          : "Xatolik yuz berdi";
      alert(errorMsg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    getTeacher();
    getGroups();
    if (isSuperAdmin) getBranches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleFormChange(e) {
    const { name, value } = e.target;
    if (name === "username") {
      setUsernameTouched(true);
      setForm((prev) => ({ ...prev, username: value.toLowerCase() }));
      return;
    }
    if (name === "full_name") {
      setForm((prev) => ({
        ...prev,
        full_name: value,
        ...(usernameTouched ? {} : { username: suggestUsername(value) }),
      }));
      return;
    }
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handlePhotoChange(e) {
    const file = e.target.files[0];
    if (!file) return;

    const canvas = document.createElement("canvas");
    const img = new Image();
    img.onload = () => {
      const MAX = 400;
      let w = img.width,
        h = img.height;
      if (w > h) {
        h = (h / w) * MAX;
        w = MAX;
      } else {
        w = (w / h) * MAX;
        h = MAX;
      }

      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);

      canvas.toBlob(
        (blob) => {
          const compressed = new File([blob], file.name, { type: "image/jpeg" });
          setForm((prev) => ({ ...prev, photo: compressed }));
          setPhotoPreview(URL.createObjectURL(compressed));
        },
        "image/jpeg",
        0.8,
      );
    };
    img.src = URL.createObjectURL(file);
  }

  function openGroupModal() {
    setTempSelectedGroups([...selectedGroups]);
    setGroupSearch("");
    setIsGroupModalOpen(true);
  }

  function toggleTempGroup(groupId) {
    setTempSelectedGroups((prev) =>
      prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId],
    );
  }

  function confirmGroups() {
    setSelectedGroups([...tempSelectedGroups]);
    setIsGroupModalOpen(false);
  }

  function removeGroup(groupId) {
    setSelectedGroups((prev) => prev.filter((id) => id !== groupId));
  }

  function resetForm() {
    setForm(emptyForm);
    setFormBranchId("");
    setSelectedGroups([]);
    setPhotoPreview(null);
    setIsEditMode(false);
    setEditingTeacherId(null);
    setUsernameTouched(false);
  }

  async function handleSubmit() {
    if (isSuperAdmin && !formBranchId) {
      alert("Avval filialni tanlang");
      return;
    }
    const username = normalizeUsername(form.username);
    if (!form.full_name || !form.phone || !username || !form.password || form.password.length < 6) {
      alert("Ism, login, telefon va parol (kamida 6 belgi) majburiy");
      return;
    }
    if (!USERNAME_REGEX.test(username)) {
      alert(USERNAME_RULE);
      return;
    }
    const birthError = validateBirthDate(form.birth_date);
    if (birthError) {
      alert(birthError);
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("full_name", form.full_name);
      formData.append("username", username);
      formData.append("phone", normalizePhone(form.phone));
      formData.append("password", form.password);
      formData.append("address", form.address);
      if (form.birth_date) formData.append("birth_date", form.birth_date);
      if (form.photo) formData.append("photo", form.photo);
      selectedGroups.forEach((id) => formData.append("groups[]", id));

      // SUPERADMIN formada tanlangan filial nomidan yaratadi
      const config = isSuperAdmin
        ? { headers: { "X-Branch-Id": formBranchId } }
        : undefined;

      const res = await api.post("/teachers", formData, config);

      if (res?.data?.success) {
        await getTeacher();
        closeDrawer();
        alert("O'qituvchi muvaffaqiyatli yaratildi");
      }
    } catch (error) {
      const msg = error.response?.data?.message;
      const errorMsg = msg
        ? Array.isArray(msg)
          ? msg.join("\n")
          : msg
        : error.response?.status === 409
          ? "Bu telefon raqam yoki login allaqachon ro'yxatda bor"
          : "Xatolik yuz berdi";
      alert(errorMsg);
    } finally {
      setLoading(false);
    }
  }

  const inputCls =
    "w-full border border-gray-300 p-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1f39a1]";

  return (
    <div className="p-6 bg-gray-50 min-h-screen  dark:bg-slate-950">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800  dark:text-blue-400">O'qituvchilar</h1>
          <p className="text-gray-500 text-sm">
            O'qituvchilar ro'yxati va ma'lumotlari
          </p>
        </div>
        <button
          onClick={openCreateDrawer}
          className="bg-[#1f39a1] hover:bg-[#162870] text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow"
        >
          <AddIcon />
          O'qituvchi qo'shish
        </button>
      </div>

      {/* Search */}
      <div className="mb-4">
        <div className="relative w-80">
          <SearchIcon className="absolute top-2.5 left-3 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Qidirish..."
            className="w-full pl-10 pr-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9ba4c9]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          {/* Header */}
          <div className="flex items-center px-4 py-3.5 bg-[#f0f4ff]/60 border-b border-gray-100 min-w-[1100px]">
            {["Nomi", "Login", "Guruh", "Telefon raqam", "Yosh", "Manzil", "Amallar"].map((label, i) => (
              <div key={i} className="flex-1 px-1">
                <span className="text-xs font-semibold text-[#1f39a1]/60 uppercase tracking-wide">
                  {label}
                </span>
              </div>
            ))}
          </div>

          {/* Rows */}
          {currentData.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm">
              O'qituvchilar topilmadi
            </div>
          ) : (
            currentData.map((t, i) => {
              const age = calcAge(t.birth_date);
              return (
                <div
                  key={t.id ?? i}
                  className="flex items-center px-4 py-3.5 border-b border-gray-50
                hover:bg-[#f0f4ff]/30 transition-all duration-300 min-w-[1100px]"
                >
                  {/* 1. Nomi */}
                  <div className="flex-1 px-1 flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-[#1f39a1] flex items-center justify-center text-white text-xs font-semibold shrink-0">
                      {t.photo ? (
                        <img
                          src={getPhotoUrl(t.photo)}
                          alt={t.full_name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = "none";
                          }}
                        />
                      ) : (
                        <span className="uppercase">{t.full_name?.charAt(0) || "?"}</span>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#4a5568] leading-tight">{t.full_name}</p>
                      <p className="text-[11px] text-gray-400 leading-tight">Teacher</p>
                    </div>
                  </div>

                  {/* 2. Login */}
                  <div className="flex-1 px-1">
                    <span className="text-sm font-mono text-[#4a5568]">{t.username || "—"}</span>
                  </div>

                  {/* 3. Guruh */}
                  <div className="flex-1 px-1 flex flex-wrap gap-1 items-center">
                    {t.groups?.slice(0, 2).map((g) => (
                      <span
                        key={g.id}
                        className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-[#6366f118] text-[#6366f1]"
                      >
                        {g.name}
                      </span>
                    ))}
                    {t.groups?.length > 2 && (
                      <span className="text-[10px] bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                        +{t.groups.length - 2}
                      </span>
                    )}
                    {(!t.groups || t.groups.length === 0) && (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </div>

                  {/* 4. Telefon */}
                  <div className="flex-1 px-1">
                    <span className="text-sm text-[#4a5568]">{t.phone || "—"}</span>
                  </div>

                  {/* 5. Yosh */}
                  <div className="flex-1 px-1">
                    <span className="text-sm text-[#4a5568]">{age !== null ? age : "—"}</span>
                  </div>

                  {/* 6. Manzil */}
                  <div className="flex-1 px-1">
                    <span className="text-sm text-[#4a5568]">{t.address || "—"}</span>
                  </div>

                  {/* 7. Amallar */}
                  <div className="flex-1 px-1 flex items-center gap-1">
                    <button
                      onClick={() => setShowTeacher(t)}
                      className="p-1.5 rounded-lg text-gray-400 hover:bg-[#f0f4ff] hover:text-[#1f39a1] transition-colors"
                    >
                      <VisibilityIcon style={{ fontSize: 18 }} />
                    </button>
                    <button
                      onClick={() => openEditDrawer(t)}
                      className="p-1.5 rounded-lg text-gray-400 hover:bg-[#f0f4ff] hover:text-[#1f39a1] transition-colors"
                    >
                      <EditIcon style={{ fontSize: 18 }} />
                    </button>
                    <button
                      onClick={() => deleteTeacher(t.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                      <DeleteIcon style={{ fontSize: 18 }} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-6 py-5 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800">
        <button
          onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
          disabled={currentPage === 1}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          ← Previous
        </button>
        <div className="flex items-center gap-2">
          {(() => {
            const pages = [];
            for (let i = 1; i <= totalPages; i++) {
              if (
                i === 1 ||
                i === totalPages ||
                (i >= currentPage - 1 && i <= currentPage + 1)
              ) {
                pages.push(i);
              } else if (i === currentPage - 2 || i === currentPage + 2) {
                pages.push("...");
              }
            }
            return [...new Set(pages)].map((item, index) =>
              item === "..." ? (
                <span
                  key={index}
                  className="w-9 h-9 flex items-center justify-center text-gray-400"
                >
                  ...
                </span>
              ) : (
                <button
                  key={index}
                  onClick={() => setCurrentPage(item)}
                  className={`w-9 h-9 rounded-lg text-sm font-medium transition ${
                    currentPage === item
                      ? "bg-[#1f39a1] text-white shadow-md"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {item}
                </button>
              ),
            );
          })()}
        </div>
        <button
          onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
          disabled={currentPage === totalPages}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          Next →
        </button>
      </div>

      {/* ============ ADD/EDIT TEACHER DRAWER ============ */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/30 z-40" onClick={closeDrawer} />
      )}

      <div
        className={`fixed top-0 right-0 h-full w-[420px] bg-white dark:bg-slate-900 shadow-2xl z-50 transform transition-all duration-300 flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Drawer Header */}
        <div className="flex justify-between items-center p-5 border-b">
          <div>
            <h2 className="font-semibold text-lg text-gray-800">
              {isEditMode ? "O'qituvchini tahrirlash" : "O'qituvchi qo'shish"}
            </h2>
            <p className="text-sm text-gray-400">
              {isEditMode
                ? "O'qituvchi ma'lumotlarini yangilang"
                : "Bu yerda siz yangi o'qituvchi qo'shishingiz mumkin."}
            </p>
          </div>
          <button onClick={closeDrawer} className="text-gray-400 hover:text-gray-600">
            <CloseIcon />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Filial (faqat SUPERADMIN, yaratishda) */}
          {isSuperAdmin && !isEditMode && (
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">
                Filial *
              </label>
              <select
                value={formBranchId}
                onChange={handleBranchChange}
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

          {/* FIO */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              O'qituvchi FIO *
            </label>
            <input
              type="text"
              name="full_name"
              value={form.full_name}
              onChange={handleFormChange}
              placeholder="Ma'lumotni kiriting"
              className={inputCls}
            />
          </div>

          {/* Login */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Login *
            </label>
            <input
              type="text"
              name="username"
              value={form.username}
              onChange={handleFormChange}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="masalan: ali_valiyev"
              className={inputCls}
            />
            <p className="text-xs text-gray-400 mt-1">
              3-30 belgi: kichik lotin harf, raqam, _ va . Tizimga shu login bilan kiriladi.
            </p>
          </div>

          {/* Telefon */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Telefon raqam *
            </label>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleFormChange}
              placeholder="+998901234567"
              className={inputCls}
            />
          </div>

          {/* Parol */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              {isEditMode ? "Yangi parol (ixtiyoriy)" : "Parol *"}
            </label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleFormChange}
              autoComplete="new-password"
              placeholder={isEditMode ? "O'zgartirmoqchi bo'lsangiz kiriting" : "Kamida 6 belgi"}
              className={inputCls}
            />
          </div>

          {/* Tug'ilgan sana */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Tug'ilgan sana
            </label>
            <input
              type="date"
              name="birth_date"
              value={form.birth_date}
              onChange={handleFormChange}
              min="1900-01-01"
              max={todayString()}
              className={inputCls}
            />
            <p className="text-xs text-gray-400 mt-1">
              Kamida {MIN_AGE} yosh. Kelajak sana qabul qilinmaydi.
            </p>
          </div>

          {/* Guruh */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Guruh
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {selectedGroups.map((gId) => {
                const g = groups.find((gr) => gr.id === gId);
                return g ? (
                  <span
                    key={gId}
                    className="flex items-center gap-1 px-3 py-1 bg-[#eef2ff] text-[#1f39a1] text-xs rounded-full"
                  >
                    {g.name}
                    <button
                      onClick={() => removeGroup(gId)}
                      className="ml-1 hover:text-red-500"
                    >
                      ×
                    </button>
                  </span>
                ) : null;
              })}
            </div>
            <button
              type="button"
              onClick={openGroupModal}
              disabled={isSuperAdmin && !isEditMode && !formBranchId}
              className="flex items-center gap-1 text-sm text-[#1f39a1] border border-[#1f39a1] px-3 py-1.5 rounded-lg hover:bg-[#eef2ff] transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <AddIcon fontSize="small" />
              Qo'shish
            </button>
            {isSuperAdmin && !isEditMode && !formBranchId && (
              <p className="text-xs text-gray-400 mt-1">Guruh tanlash uchun avval filialni tanlang</p>
            )}
          </div>

          {/* Manzil */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Manzil
            </label>
            <input
              type="text"
              name="address"
              value={form.address}
              onChange={handleFormChange}
              placeholder="Manzilni kiriting"
              className={inputCls}
            />
          </div>

          {/* Surat */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Surati
            </label>
            <div
              onClick={() => fileRef.current.click()}
              className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition ${
                photoPreview
                  ? "border-green-400 bg-green-50 hover:bg-green-100"
                  : "border-[#9ba4c9] hover:bg-gray-50"
              }`}
            >
              {photoPreview ? (
                <div className="space-y-2">
                  <img
                    src={photoPreview}
                    alt="preview"
                    className="w-20 h-20 rounded-lg object-cover mx-auto border-2 border-green-400"
                  />
                  <div className="flex items-center justify-center gap-1 text-green-600">
                    <span className="text-lg">✓</span>
                    <p className="text-sm font-medium">Fayl yuklandi</p>
                  </div>
                  <p className="text-xs text-gray-500">{form.photo?.name}</p>
                </div>
              ) : (
                <>
                  <p className="text-gray-500 text-sm">
                    Click to upload or drag & drop
                  </p>
                  <p className="text-xs text-gray-400">
                    JPG or PNG (max. 800x800px)
                  </p>
                </>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoChange}
              />
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-5 border-t flex justify-end gap-3">
          <button
            onClick={closeDrawer}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
          >
            Bekor qilish
          </button>
          <button
            onClick={isEditMode ? handleUpdate : handleSubmit}
            disabled={loading}
            className="px-4 py-2 bg-[#1f39a1] text-white rounded-lg text-sm hover:bg-[#162870] disabled:opacity-50 transition"
          >
            {loading ? "Saqlanmoqda..." : isEditMode ? "Yangilash" : "Saqlash"}
          </button>
        </div>
      </div>

      {/* ============ GROUP SELECTION MODAL ============ */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setIsGroupModalOpen(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl w-[420px] max-h-[500px] flex flex-col z-10">
            {/* Modal Header */}
            <div className="p-5 border-b">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-gray-800 text-lg">
                    Guruhga biriktirish
                  </h3>
                  <p className="text-sm text-gray-400">
                    Bir yoki bir nechta guruhni tanlang
                  </p>
                </div>
                <button
                  onClick={() => setIsGroupModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <CloseIcon fontSize="small" />
                </button>
              </div>
              {/* Group Search */}
              <div className="mt-3 relative">
                <SearchIcon
                  className="absolute top-2.5 left-3 text-gray-400"
                  fontSize="small"
                />
                <input
                  type="text"
                  value={groupSearch}
                  onChange={(e) => setGroupSearch(e.target.value)}
                  placeholder="Guruh qidirish..."
                  className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1f39a1]"
                />
              </div>
            </div>

            {/* Group List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {filteredGroups.length === 0 ? (
                <p className="text-center text-gray-400 text-sm py-6">
                  Guruh topilmadi
                </p>
              ) : (
                filteredGroups.map((g) => (
                  <label
                    key={g.id}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition"
                  >
                    <input
                      type="checkbox"
                      checked={tempSelectedGroups.includes(g.id)}
                      onChange={() => toggleTempGroup(g.id)}
                      className="w-4 h-4 accent-[#1f39a1] rounded"
                    />
                    <span className="text-sm text-gray-700 font-medium">
                      {g.name}
                    </span>
                  </label>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t flex justify-end gap-3">
              <button
                onClick={() => setIsGroupModalOpen(false)}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
              >
                Bekor qilish
              </button>
              <button
                onClick={confirmGroups}
                className="px-4 py-2 text-sm bg-[#1f39a1] text-white rounded-lg hover:bg-[#162870] transition"
              >
                Qo'shish
              </button>
            </div>
          </div>
        </div>
      )}

      <TeacherShowModal
        teacher={showTeacher}
        onClose={() => setShowTeacher(null)}
        onEdit={(t) => {
          setShowTeacher(null);
          openEditDrawer(t);
        }}
      />
    </div>
  );
}