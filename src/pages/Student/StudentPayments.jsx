import { useLanguage } from "../../contexts/LanguageContext";
import StudentBalance from "./StudentBalance";

// Talaba o'z hisobini ko'radi: qarz, oylar/paketlar va to'lovlar tarixi
export default function StudentPayments() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-slate-950 transition-colors duration-300">
      <div className="p-4 sm:p-6 max-w-4xl">
        <h1 className="text-xl sm:text-2xl font-bold text-[#4a5568] dark:text-white mb-6">
          {t("student_payments") || "To'lovlarim"}
        </h1>
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-lg p-4 sm:p-6">
          <StudentBalance url="/finance/my/balance" />
        </div>
      </div>
    </div>
  );
}
