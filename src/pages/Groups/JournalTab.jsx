// JournalTab.jsx — Guruh jurnali: talabalar × dars kunlari (faqat ko'rish)
import { useEffect, useState } from "react";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import api from "../../services/axios";

const OY_NOMLARI = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "Iyun",
  "Iyul",
  "Avgust",
  "Sentabr",
  "Oktabr",
  "Noyabr",
  "Dekabr",
];
const HAFTA_QISQA = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];

export function monthKeyOf(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(key, delta) {
  const [y, m] = key.split("-").map(Number);
  return monthKeyOf(new Date(y, m - 1 + delta, 1));
}

function dateFromKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d); // mahalliy yarim tun (UTC emas)
}

function percentColor(p) {
  if (p >= 80) return "text-emerald-600";
  if (p >= 60) return "text-amber-500";
  return "text-red-500";
}

const DAY_STYLE = {
  held: "text-gray-700 hover:bg-white cursor-pointer",
  today: "bg-[#1f39a1] text-white cursor-pointer",
  missed: "text-amber-600 hover:bg-white cursor-pointer",
  upcoming: "text-gray-300 cursor-default",
};

function dayTitle(day) {
  if (day.status === "held") return day.topic || "Dars o'tilgan";
  if (day.status === "today") return "Bugun";
  if (day.status === "missed") return "Yo'qlama kiritilmagan";
  return "Hali boshlanmagan";
}

function Cell({ value }) {
  if (value === true) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <CheckIcon style={{ fontSize: 16 }} />
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-red-100 text-red-500">
        <CloseIcon style={{ fontSize: 16 }} />
      </span>
    );
  }
  return <span className="text-gray-300">–</span>;
}

function Stat({ stat }) {
  if (!stat || !stat.total) return <span className="text-gray-300">—</span>;
  return (
    <div className="leading-tight">
      <div className="text-xs text-gray-500">
        {stat.present}/{stat.total}
      </div>
      <div className={`text-sm font-bold ${percentColor(stat.percent)}`}>
        {stat.percent}%
      </div>
    </div>
  );
}

export default function JournalTab({ guruh, month, onMonthChange, onOpenDay }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!guruh?.id) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .get(`/groups/${guruh.id}/journal`, { params: { month } })
      .then((res) => {
        if (!cancelled) setData(res.data?.data ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        setData(null);
        setError(err?.response?.data?.message || "Jurnalni yuklashda xatolik");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [guruh?.id, month]);

  const [y, m] = month.split("-").map(Number);
  const days = data?.days ?? [];
  const students = data?.students ?? [];
  const canPrev = !data?.range || month > data.range.from;
  const canNext = !data?.range || month < data.range.to;

  return (
    <div>
      {/* Oy tanlagich */}
      <div className="mb-4 flex items-center gap-2">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onMonthChange(shiftMonth(month, -1))}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-100 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Oldingi oy"
        >
          <ChevronLeftIcon style={{ fontSize: 20 }} />
        </button>
        <div className="min-w-[140px] text-center text-sm font-bold text-gray-800">
          {OY_NOMLARI[m - 1]} {y}
        </div>
        <button
          type="button"
          disabled={!canNext}
          onClick={() => onMonthChange(shiftMonth(month, 1))}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-100 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Keyingi oy"
        >
          <ChevronRightIcon style={{ fontSize: 20 }} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1f39a1]" />
        </div>
      ) : error ? (
        <div className="py-12 text-center text-sm text-red-500">{error}</div>
      ) : days.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-400">
          Bu oyda dars kunlari yo'q
        </div>
      ) : students.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-400">
          Guruhda faol talabalar yo'q
        </div>
      ) : (
        <>
          <div className="w-full overflow-x-auto rounded-xl border border-gray-100 bg-white">
            <table className="min-w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#eef3ff]">
                  <th className="sticky left-0 z-10 min-w-[220px] bg-[#eef3ff] px-4 py-3 text-left text-xs font-bold text-[#1f39a1]">
                    O'quvchi
                  </th>
                  {days.map((day) => {
                    const dt = dateFromKey(day.date);
                    return (
                      <th
                        key={day.date}
                        className="min-w-[56px] px-1 py-2 text-center"
                      >
                        <button
                          type="button"
                          disabled={day.status === "upcoming"}
                          title={dayTitle(day)}
                          onClick={() => onOpenDay(dt)}
                          className={`w-full rounded-lg px-1 py-1.5 transition-colors ${DAY_STYLE[day.status]}`}
                        >
                          <span className="block text-[10px] font-semibold uppercase opacity-70">
                            {HAFTA_QISQA[dt.getDay()]}
                          </span>
                          <span className="block text-sm font-bold leading-tight">
                            {String(dt.getDate()).padStart(2, "0")}
                          </span>
                        </button>
                      </th>
                    );
                  })}
                  <th className="sticky right-[72px] z-10 w-[72px] min-w-[72px] bg-[#eef3ff] px-3 py-3 text-center text-xs font-bold text-[#1f39a1]">
                    Oy
                  </th>
                  <th className="sticky right-0 z-10 w-[72px] min-w-[72px] bg-[#eef3ff] px-3 py-3 text-center text-xs font-bold text-[#1f39a1]">
                    Kurs
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr
                    key={s.id}
                    className="group border-t border-gray-50 hover:bg-[#f9faff]"
                  >
                    <td className="sticky left-0 z-10 bg-white px-4 py-3 font-semibold text-gray-800 group-hover:bg-[#f9faff]">
                      {s.full_name}
                    </td>
                    {days.map((day) => (
                      <td key={day.date} className="px-1 py-3 text-center">
                        <Cell value={s.records[day.date]} />
                      </td>
                    ))}
                    <td className="sticky right-[72px] z-10 w-[72px] min-w-[72px] bg-white px-3 py-3 text-center group-hover:bg-[#f9faff]">
                      <Stat stat={s.month} />
                    </td>
                    <td className="sticky right-0 z-10 w-[72px] min-w-[72px] bg-white px-3 py-3 text-center group-hover:bg-[#f9faff]">
                      <Stat stat={s.course} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1.5">
              <Cell value={true} /> Keldi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cell value={false} /> Kelmadi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cell value={null} /> Ma'lumot yo'q
            </span>
            <span className="text-amber-600">
              To'q sariq sana: dars kuni o'tgan, yo'qlama kiritilmagan
            </span>
          </div>
        </>
      )}
    </div>
  );
}