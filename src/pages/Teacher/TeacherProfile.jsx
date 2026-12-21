import { useLanguage } from "../../contexts/LanguageContext";
import { useAuth } from "../../contexts/AuthContext";
import ChangePasswordCard from "../../components/ChangePasswordCard";
import PersonIcon from "@mui/icons-material/Person";
import BadgeIcon from "@mui/icons-material/Badge";
import PhoneIcon from "@mui/icons-material/Phone";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import SchoolIcon from "@mui/icons-material/School";
import PhotoCard from "../../components/PhotoCard";
import PhoneVisibilityCard from "../Team/PhoneVisibilityCard";

export default function TeacherProfile() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const getInitials = (name) => {
    if (!name) return "T";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name[0].toUpperCase();
  };

  const getPhotoUrl = (photo) => {
    if (!photo) return null;
    if (photo.startsWith("http")) return photo;
    const base = import.meta.env.VITE_API_URL?.replace("/api/v1", "") || "http://localhost:3000";
    if (photo.startsWith("/")) return `${base}${photo}`;
    return `${base}/uploads/${photo}`;
  };

  const fields = [
    { icon: PersonIcon, label: t("name") || "To'liq ism", value: user?.full_name },
    { icon: BadgeIcon, label: "Login", value: user?.username, mono: true },
    { icon: PhoneIcon, label: t("phone") || "Telefon", value: user?.phone },
    { icon: LocationOnIcon, label: t("address") || "Manzil", value: user?.address },
  ];

  return (
    <div className="min-h-screen max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white transition-colors duration-300">
          {t("teacher_profile") || "Profil"}
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1 transition-colors duration-300">
          {t("teacher_profile_subtitle") || "Shaxsiy ma'lumotlaringiz"}
        </p>
      </div>

      {/* Profil kartasi */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="h-32 bg-gradient-to-r from-[#1f39a1] to-[#3b5bdb] dark:from-blue-700 dark:to-indigo-800 relative">
          <div className="absolute -bottom-12 left-8">
            {user?.photo ? (
              <img
                src={getPhotoUrl(user.photo)}
                alt={user.full_name}
                className="w-24 h-24 rounded-2xl object-cover border-4 border-white dark:border-slate-900 shadow-lg"
              />
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-[#1f39a1] dark:bg-blue-600 flex items-center justify-center text-white text-2xl font-bold border-4 border-white dark:border-slate-900 shadow-lg">
                {getInitials(user?.full_name)}
              </div>
            )}
          </div>
        </div>

        <div className="pt-16 pb-8 px-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white transition-colors duration-300">
              {user?.full_name || "O'qituvchi"}
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <SchoolIcon className="w-4 h-4 text-[#1f39a1] dark:text-blue-400" />
              <span className="text-sm text-[#1f39a1] dark:text-blue-400 font-medium">
                O'qituvchi
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {fields.map(({ icon: Icon, label, value, mono }) => (
              <div key={label}>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                  <Icon className="w-4 h-4" />
                  {label}
                </label>
                <p
                  className={`text-gray-800 dark:text-white font-medium px-1 transition-colors duration-300 ${
                    mono ? "font-mono" : ""
                  }`}
                >
                  {value || "—"}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-8 text-sm text-gray-400">
            Ma'lumotlarni o'zgartirish uchun markaz administratoriga murojaat qiling.
          </p>
        </div>
      </div>

      {/* Rasm va parol */}
      <div className="mt-6 space-y-6">
        <PhotoCard />
        <PhoneVisibilityCard />
        <ChangePasswordCard />
      </div>
    </div>
  );
}