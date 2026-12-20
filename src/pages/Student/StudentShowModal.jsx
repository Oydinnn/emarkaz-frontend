import { useEffect, useState } from "react";
import { Close, Edit } from "@mui/icons-material";
import api from "../../services/axios";
import { hasDayTimes, scheduleRangeText } from "../Groups/dayTimes";
import StudentBalance from "./StudentBalance";
import StudentTelegram from "./StudentTelegram";
import BonusPanel from "./BonusPanel";

function getPhotoUrl(photo) {
  if (!photo) return null;
  if (photo.startsWith("http")) return photo;
  const base =
    import.meta.env.VITE_API_URL?.replace("/api/v1", "") ||
    "http://localhost:3000";
  return `${base}/uploads/${photo}`;
}

const AVATAR_COLORS = [
  { bg: "#ede9fe", color: "#5b21b6" },
  { bg: "#ecfdf5", color: "#065f46" },
  { bg: "#fef3c7", color: "#92400e" },
  { bg: "#fee2e2", color: "#991b1b" },
  { bg: "#e0f2fe", color: "#0c4a6e" },
];

const WEEK_ORDER = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const WEEK_UZ = {
  MONDAY: "Dush",
  TUESDAY: "Sesh",
  WEDNESDAY: "Chor",
  THURSDAY: "Pay",
  FRIDAY: "Jum",
  SATURDAY: "Shan",
  SUNDAY: "Yak",
};
const RELATION_UZ = { father: "Ota", mother: "Ona", guardian: "Vasiy", other: "Boshqa" };

function getInitials(name = "") {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// "14:00" + 90 daqiqa -> "15:30"
function timeRange(start, minutes) {
  if (!start) return "—";
  if (!minutes) return start;
  const [h, m] = start.split(":").map(Number);
  const end = h * 60 + m + Number(minutes);
  const hh = String(Math.floor(end / 60) % 24).padStart(2, "0");
  const mm = String(end % 60).padStart(2, "0");
  return `${start} – ${hh}:${mm}`;
}

function percentColor(p) {
  if (p >= 80) return "text-emerald-600";
  if (p >= 60) return "text-amber-500";
  return "text-red-500";
}

function barColor(p) {
  if (p >= 80) return "bg-emerald-500";
  if (p >= 60) return "bg-amber-400";
  return "bg-red-500";
}

function PhoneLink({ value }) {
  if (!value) return <span>—</span>;
  return (
    <a
      href={`tel:${value.replace(/\s/g, "")}`}
      className="hover:text-[#1f39a1] hover:underline"
    >
      {value}
    </a>
  );
}

function TgLink({ value }) {
  return (
    <a
      href={`https://t.me/${value}`}
      target="_blank"
      rel="noreferrer"
      className="text-[#1f39a1] hover:underline"
    >
      @{value}
    </a>
  );
}

function Field({ label, children, className = "" }) {
  return (
    <div className={`bg-gray-50 dark:bg-slate-800 rounded-xl p-4 ${className}`}>
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <div className="font-semibold text-[#4a5568] dark:text-gray-200 break-words">
        {children}
      </div>
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-2">
      {children}
    </p>
  );
}

function AttendanceBar({ stat }) {
  if (!stat || !stat.total) {
    return <p className="text-xs text-gray-400">Hali yo'qlama kiritilmagan</p>;
  }
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className={`text-lg font-bold ${percentColor(stat.percent)}`}>
          {stat.percent}%
        </span>
        <span className="text-xs text-gray-500">
          {stat.present} / {stat.total} dars
        </span>
      </div>
      <div className="h-2 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden">
        <div
          className={`h-full rounded-full ${barColor(stat.percent)}`}
          style={{ width: `${stat.percent}%` }}
        />
      </div>
    </div>
  );
}

export default function StudentShowModal({ student, onClose, onEdit, self = false }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // Ro'yxatdagi ma'lumot darrov ko'rinadi, to'liq profil keyin yuklanadi
  useEffect(() => {
    if (!student?.id) return;
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    setDetail(null);
    api
      // Talaba o'zi ochsa — o'z profili manzili (admin manzili talabaga yopiq)
      .get(self ? "/students/my/profile" : `/students/${student.id}/profile`)
      .then((res) => {
        if (!cancelled) setDetail(res.data?.data ?? null);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [student?.id, self]);

  // Hide Edit button when onEdit is a no-op empty function or not provided
  const showEdit =
    typeof onEdit === "function" &&
    onEdit.toString().replace(/\s/g, "") !== "()=>{}";

  if (!student) return null;

  const data = { ...student, ...(detail || {}) };
  const av = AVATAR_COLORS[data.id % AVATAR_COLORS.length];
  const groups = detail?.groups ?? [];
  const hasParent = data.parent_full_name || data.parent_phone;
  const hasParent2 = data.parent2_full_name || data.parent2_phone || data.parent2_telegram;
  const minorWithoutParent =
    detail && detail.age < 18 && !(data.parent_full_name && data.parent_phone);

  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden border border-gray-100 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-4">
            {data.photo ? (
              <img
                src={getPhotoUrl(data.photo)}
                alt="Avatar"
                className="w-14 h-14 rounded-full object-cover"
              />
            ) : (
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center font-bold text-xl"
                style={{ backgroundColor: av.bg, color: av.color }}
              >
                {getInitials(data.full_name)}
              </div>
            )}
            <div>
              <h2 className="text-2xl font-bold text-[#1f39a1] dark:text-blue-400">
                {data.full_name || "—"}
              </h2>
              <p className="text-sm text-gray-400 mt-1">Talaba</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all cursor-pointer"
          >
            <Close />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Shaxsiy ma'lumotlar */}
          <div>
            <SectionTitle>Shaxsiy ma'lumotlar</SectionTitle>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Telefon">
                <PhoneLink value={data.phone} />
              </Field>

              <Field label="Qo'shimcha telefon">
                <PhoneLink value={data.extra_phone} />
              </Field>

              <Field label="Status">
                <span
                  className={
                    (data.status || "active").toLowerCase() === "active"
                      ? "text-[#22c55e]"
                      : "text-gray-500"
                  }
                >
                  {data.status || "active"}
                </span>
              </Field>

              <Field label="Telegram">
                {data.telegram ? (
                  <a
                    href={`https://t.me/${data.telegram}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#1f39a1] hover:underline"
                  >
                    @{data.telegram}
                  </a>
                ) : (
                  "—"
                )}
              </Field>

              <Field label="Tug'ilgan sana">
                {formatDate(data.birth_date)}
                {detail && (
                  <span className="ml-2 text-sm font-normal text-gray-400">
                    ({detail.age} yosh)
                  </span>
                )}
              </Field>

              <Field label="Ro'yxatga olingan">{formatDate(data.created_at)}</Field>

              {data.username && (
                <Field label="Login">
                  <span className="font-mono break-all">{data.username}</span>
                </Field>
              )}

              {data.address && <Field label="Manzil">{data.address}</Field>}
            </div>
          </div>

          {/* Ota-ona */}
          <div>
            <SectionTitle>Ota-ona haqida ma'lumot</SectionTitle>
            {hasParent || hasParent2 ? (
              <div className="grid grid-cols-2 gap-4">
                <Field label="F.I.O." className="col-span-2 sm:col-span-1">
                  {data.parent_full_name || "—"}
                  {data.parent_relation && (
                    <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-[#eef2ff] text-[#1f39a1]">
                      {RELATION_UZ[data.parent_relation] || data.parent_relation}
                    </span>
                  )}
                </Field>
                <Field label="Telefon" className="col-span-2 sm:col-span-1">
                  <PhoneLink value={data.parent_phone} />
                </Field>
                {data.parent_telegram && (
                  <Field label="Telegram" className="col-span-2 sm:col-span-1">
                    <TgLink value={data.parent_telegram} />
                  </Field>
                )}
                {hasParent2 && (
                  <>
                    <Field label="Ikkinchi ota-ona" className="col-span-2 sm:col-span-1">
                      {data.parent2_full_name || "—"}
                      {data.parent2_relation && (
                        <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-[#eef2ff] text-[#1f39a1]">
                          {RELATION_UZ[data.parent2_relation] || data.parent2_relation}
                        </span>
                      )}
                    </Field>
                    <Field label="Telefon" className="col-span-2 sm:col-span-1">
                      <PhoneLink value={data.parent2_phone} />
                    </Field>
                    {data.parent2_telegram && (
                      <Field label="Telegram" className="col-span-2 sm:col-span-1">
                        <TgLink value={data.parent2_telegram} />
                      </Field>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-200 dark:border-slate-700 p-4 text-sm text-gray-400">
                Ota-ona ma'lumoti kiritilmagan
              </div>
            )}
            {minorWithoutParent && (
              <p className="mt-2 text-xs text-amber-600">
                O'quvchi 18 yoshga to'lmagan: ota-ona F.I.O. va telefonini
                kiritish tavsiya etiladi.
              </p>
            )}
          </div>

          {/* Yuklanish holati */}
          {loading && (
            <p className="text-sm text-gray-400">Qo'shimcha ma'lumot yuklanmoqda...</p>
          )}
          {failed && (
            <p className="text-sm text-red-500">
              Davomat va guruh tafsilotlarini yuklab bo'lmadi.
            </p>
          )}

          {/* Davomat */}
          {detail && (
            <div>
              <SectionTitle>Umumiy davomat</SectionTitle>
              <div className="bg-gray-50 dark:bg-slate-800 rounded-xl p-4">
                <AttendanceBar stat={detail.attendance} />
              </div>
            </div>
          )}

          {/* Guruhlar */}
          {detail ? (
            groups.length > 0 && (
              <div>
                <SectionTitle>Guruhlar</SectionTitle>
                <div className="space-y-3">
                  {groups.map((g) => {
                    const days = WEEK_ORDER.filter((d) => g.week_day?.includes(d))
                      .map((d) => WEEK_UZ[d])
                      .join(", ");
                    return (
                      <div
                        key={g.id}
                        className="rounded-xl border border-gray-100 dark:border-slate-700 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="px-3 py-1 rounded-full bg-[#1f39a1] dark:bg-blue-600 text-white text-xs font-semibold">
                            {g.name}
                          </span>
                          <span className="text-xs text-gray-400">
                            {g.course || "—"}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                          <div>
                            <p className="text-xs text-gray-400">O'qituvchi</p>
                            <p className="font-medium text-[#4a5568] dark:text-gray-200">
                              {g.teachers?.length
                                ? g.teachers.map((t) => t.full_name).join(", ")
                                : "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400">Xona</p>
                            <p className="font-medium text-[#4a5568] dark:text-gray-200">
                              {g.room || "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400">Dars kunlari</p>
                            <p className="font-medium text-[#4a5568] dark:text-gray-200">
                              {days || "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400">Dars vaqti</p>
                            <p className="font-medium text-[#4a5568] dark:text-gray-200">
                              {hasDayTimes(g)
                                ? scheduleRangeText(g, g.week_day, g.duration_minutes)
                                : timeRange(g.start_time, g.duration_minutes)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400">Guruhga qo'shilgan</p>
                            <p className="font-medium text-[#4a5568] dark:text-gray-200">
                              {formatDate(g.joined_at)}
                            </p>
                            {g.transferred_from && (
                              <p className="text-xs text-blue-600">"{g.transferred_from}" dan o'tkazilgan</p>
                            )}
                          </div>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 mb-1">Davomat</p>
                          <AttendanceBar stat={g.attendance} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          ) : (
            // Profil yuklanmaguncha (yoki yuklanmasa) ro'yxatdagi guruhlar nomi
            data.groups?.length > 0 && (
              <div>
                <SectionTitle>Guruhlar</SectionTitle>
                <div className="flex flex-wrap gap-2">
                  {data.groups.map((g, i) => (
                    <span
                      key={g.id || i}
                      className="px-3 py-1 rounded-full bg-[#1f39a1] dark:bg-blue-600 text-white text-xs font-semibold"
                    >
                      {g.name || `Guruh ${i + 1}`}
                    </span>
                  ))}
                </div>
              </div>
            )
          )}

          {/* Telegram bot: kim ulangan (faqat admin) */}
          {!self && student?.id && (
            <div>
              <SectionTitle>Telegram bot</SectionTitle>
              <StudentTelegram studentId={student.id} />
            </div>
          )}

          {/* Moliya: barcha guruhlar bo'yicha hisob */}
          {student?.id && (
            <div>
              <SectionTitle>Moliya</SectionTitle>
              <StudentBalance
                url={self ? "/finance/my/balance" : `/finance/students/${student.id}/balance`}
                showAdmin={!self}
              />
            </div>
          )}

          {/* Bonus so'm */}
          {student?.id && (
            <div>
              <SectionTitle>Bonus so'm</SectionTitle>
              <BonusPanel
                url={self ? "/bonus/my" : `/bonus/students/${student.id}`}
                studentId={student.id}
                showAdmin={!self}
              />
            </div>
          )}

          {/* Izoh */}
          {data.note && (
            <div>
              <SectionTitle>Izoh</SectionTitle>
              <div className="bg-amber-50 dark:bg-slate-800 rounded-xl p-4 text-sm text-[#4a5568] dark:text-gray-200 whitespace-pre-wrap break-words">
                {data.note}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-gray-100 dark:border-slate-800 flex gap-3 bg-gray-50 dark:bg-slate-900/50">
          <button
            onClick={onClose}
            className={`py-2.5 text-sm font-medium text-gray-600 dark:text-gray-300 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors cursor-pointer ${
              showEdit ? "flex-1" : "w-full"
            }`}
          >
            Yopish
          </button>
          {showEdit && (
            <button
              onClick={() => onEdit({ ...data, groups: student.groups })}
              className="flex-1 py-2.5 text-sm font-medium text-white bg-[#1f39a1] rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-800 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Edit style={{ fontSize: 18 }} />
              Tahrirlash
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
