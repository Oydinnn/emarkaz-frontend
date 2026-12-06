import { useLanguage } from "../../contexts/LanguageContext";
import ChangePasswordCard from "../../components/ChangePasswordCard";

export default function StudentSettings() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-slate-950 transition-colors duration-300">
      <div className="p-4 sm:p-6">
        <h1 className="text-xl sm:text-2xl font-bold text-[#4a5568] dark:text-white mb-6">
          {t("student_settings") || "Sozlamalar"}
        </h1>
        <ChangePasswordCard />
      </div>
    </div>
  );
}