// Uyga vazifa muddati va YouTube videolar uchun umumiy yordamchilar

const HOUR = 3600e3;
/** Eski vazifalar (muddati saqlanmagan): berilgan vaqt + 48 soat — backend bilan bir xil */
export const LEGACY_HOURS = 48;

export function deadlineOf(hw) {
  if (!hw) return null;
  if (hw.deadline) return new Date(hw.deadline);
  if (hw.created_at) return new Date(new Date(hw.created_at).getTime() + LEGACY_HOURS * HOUR);
  return null;
}

const MON = ["Yan", "Fev", "Mar", "Apr", "May", "Iyun", "Iyul", "Avg", "Sen", "Okt", "Noy", "Dek"];
/** 27 Dek, 18:00 */
export function formatDeadline(d) {
  if (!d) return "—";
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return "—";
  return `${x.getDate()} ${MON[x.getMonth()]}, ${String(x.getHours()).padStart(2, "0")}:${String(x.getMinutes()).padStart(2, "0")}`;
}

/** { text, tone }: "14 soat qoldi" / "2 kun qoldi" / "Muddati o'tdi" */
export function timeLeft(d, now = Date.now()) {
  if (!d) return { text: "", tone: "gray" };
  const ms = new Date(d).getTime() - now;
  if (ms <= 0) return { text: "Muddati o'tdi", tone: "red" };
  const h = Math.floor(ms / HOUR);
  if (h < 1) return { text: `${Math.max(1, Math.floor(ms / 60e3))} daqiqa qoldi`, tone: "red" };
  if (h < 24) return { text: `${h} soat qoldi`, tone: h < 6 ? "red" : "amber" };
  const days = Math.floor(h / 24);
  const rest = h % 24;
  return { text: rest ? `${days} kun ${rest} soat qoldi` : `${days} kun qoldi`, tone: "green" };
}

export const TONE_CLS = {
  red: "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300",
  green: "bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-300",
  gray: "bg-gray-100 text-gray-600",
};

/** Javob necha daqiqa kech yuborilgan (backend late_minutes bo'lmasa hisoblaydi) */
export function lateMinutesOf(sentAt, deadline) {
  if (!sentAt || !deadline) return 0;
  const diff = new Date(sentAt).getTime() - new Date(deadline).getTime();
  return diff > 0 ? Math.ceil(diff / 60e3) : 0;
}

/** 5 daqiqa / 2 soat / 1 kun 6 soat (kechikdi so'zisiz) */
export function lateDuration(min) {
  if (!min) return "";
  if (min < 60) return `${min} daqiqa`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} soat`;
  const d = Math.floor(h / 24);
  return h % 24 ? `${d} kun ${h % 24} soat` : `${d} kun`;
}
export const lateText = (min) => (min ? `${lateDuration(min)} kechikdi` : "");

/** Kechikkan javob uchun jarima (backend bilan bir xil) */
export const LATE_PENALTY_PERCENT = 10;
export const penalizedGrade = (raw, lateMin) =>
  lateMin > 0 ? Math.round((Number(raw) * (100 - LATE_PENALTY_PERCENT)) / 100) : Number(raw);

/** YouTube havolasidan video ID (watch, youtu.be, shorts, embed, live) */
export function youtubeId(url) {
  const s = String(url || "").trim();
  const m =
    s.match(/(?:youtube\.com|youtube-nocookie\.com)\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/) ||
    s.match(/youtu\.be\/([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export const youtubeEmbed = (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
export const youtubeThumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

/** Ustoz uchun: tanlanadigan muddat variantlari */
export const DEADLINE_OPTIONS = [
  { id: "24h", label: "24 soat" },
  { id: "48h", label: "48 soat" },
  { id: "next_lesson", label: "Keyingi darsgacha" },
  { id: "custom", label: "Sana tanlash" },
];

/** <input type="datetime-local"> uchun qiymat (mahalliy vaqt) */
export function toLocalInput(d) {
  const x = new Date(d);
  const p = (n) => String(n).padStart(2, "0");
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`;
}
/** datetime-local qiymatini Toshkent vaqti sifatida ISO ga (+05:00) */
export const localInputToIso = (v) => (v ? `${v}:00+05:00` : "");

// ── Uyga vazifaga biriktiriladigan fayl (backend bilan bir xil qoida) ──
export const HOMEWORK_FILE_MAX_MB = 10;
export const HOMEWORK_FILE_ACCEPT = ".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx";
export const HOMEWORK_FILE_HINT = `Rasm, PDF yoki Word · ko'pi bilan ${HOMEWORK_FILE_MAX_MB} MB. Video uchun YouTube havolasini qo'ying`;
const OK_EXT = /\.(jpe?g|png|webp|gif|pdf|docx?)$/i;

/** Xato matni yoki null (fayl to'g'ri) */
export function checkHomeworkFile(file) {
  if (!file) return null;
  if ((file.type || "").startsWith("video/")) {
    return "Video biriktirib bo'lmaydi. Videoni YouTube'ga yuklab, havolasini vazifa matniga yoki \"Videolar\" bo'limiga qo'ying";
  }
  if (!OK_EXT.test(file.name || "")) return "Faqat rasm (JPG, PNG), PDF yoki Word fayl biriktiriladi";
  if (file.size > HOMEWORK_FILE_MAX_MB * 1024 * 1024) {
    return `Fayl juda katta: ${(file.size / 1024 / 1024).toFixed(1)} MB. Ko'pi bilan ${HOMEWORK_FILE_MAX_MB} MB`;
  }
  return null;
}
