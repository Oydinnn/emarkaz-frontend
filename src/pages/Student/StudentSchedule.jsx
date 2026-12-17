// StudentSchedule.jsx — Talabaning dars jadvali: haftalik jadval va keyingi 2 hafta
import { useEffect, useState } from "react";
import api from "../../services/axios";
import { DAY_FULL, DAY_SHORT, WEEK, dateText, dayLabel, timeText } from "./scheduleUtils";

const boxCls = "bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm p-4 sm:p-6";

export default function StudentSchedule() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/students/my/schedule")
      .then((r) => setData(r.data.data))
      .catch((e) => setError(e.response?.data?.message || "Jadvalni yuklab bo'lmadi"));
  }, []);

  // Hafta kunlari bo'yicha darslar
  const byDay = WEEK.map((day) => ({
    day,
    lessons: (data?.groups ?? [])
      .flatMap((g) =>
        g.days
          .filter((d) => d.day === day)
          .map((d) => ({ ...d, group: g.name, course: g.course, room: g.room, teachers: g.teachers })),
      )
      .sort((a, b) => a.start.localeCompare(b.start)),
  }));
  const todayDay = data
    ? WEEK[(new Date(`${data.today}T00:00:00Z`).getUTCDay() + 6) % 7]
    : null;

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#4a5568] dark:text-white">Dars jadvalim</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Haftalik jadval va yaqin darslar</p>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}
      {!data && !error && <p className="text-sm text-gray-400">Yuklanmoqda...</p>}

      {data && !data.groups.length && (
        <div className={`${boxCls} text-center text-gray-400 text-sm`}>Hozircha faol guruhingiz yo'q</div>
      )}

      {data && data.groups.length > 0 && (
        <>
          {/* Haftalik jadval */}
          <div className={boxCls}>
            <p className="font-semibold text-gray-700 dark:text-slate-200 mb-3">Haftalik jadval</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
              {byDay.map(({ day, lessons }) => (
                <div
                  key={day}
                  className={`rounded-xl border p-2.5 ${
                    day === todayDay
                      ? "border-[#1f39a1]/40 bg-[#f0f4ff] dark:bg-slate-800"
                      : "border-gray-100 dark:border-slate-800"
                  } ${lessons.length ? "" : "hidden lg:block"}`}
                >
                  <p className={`text-xs font-semibold mb-2 ${day === todayDay ? "text-[#1f39a1]" : "text-gray-500"}`}>
                    <span className="lg:hidden">{DAY_FULL[day]}</span>
                    <span className="hidden lg:inline">{DAY_SHORT[day]}</span>
                    {day === todayDay && " · bugun"}
                  </p>
                  <div className="space-y-2">
                    {lessons.map((l, i) => (
                      <div key={i} className="rounded-lg bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-700 p-2">
                        <p className="text-sm font-semibold text-[#1f39a1] dark:text-blue-400">{timeText(l)}</p>
                        <p className="text-sm font-medium text-gray-800 dark:text-slate-100 break-words">{l.course || l.group}</p>
                        <p className="text-[11px] text-gray-400 break-words">
                          {l.group}
                          {l.room ? ` · ${l.room}` : ""}
                        </p>
                        {l.teachers.length > 0 && (
                          <p className="text-[11px] text-gray-400 break-words">
                            {l.teachers.map((t) => t.full_name).join(", ")}
                          </p>
                        )}
                      </div>
                    ))}
                    {!lessons.length && <p className="text-[11px] text-gray-300">—</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Keyingi 2 hafta */}
          <div className={boxCls}>
            <p className="font-semibold text-gray-700 dark:text-slate-200 mb-3">Keyingi 2 hafta</p>
            <div className="space-y-2">
              {data.upcoming.map((l, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${
                    l.cancelled ? "bg-red-50 dark:bg-red-900/20" : "bg-gray-50 dark:bg-slate-800"
                  } ${l.past ? "opacity-50" : ""}`}
                >
                  <div className="w-20 shrink-0">
                    <p className="text-xs font-semibold text-gray-700 dark:text-slate-200">{dayLabel(l, data.today)}</p>
                    <p className="text-[11px] text-gray-400">{dateText(l.date)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium break-words ${
                        l.cancelled ? "text-red-600 line-through" : "text-gray-800 dark:text-slate-100"
                      }`}
                    >
                      {timeText(l)} · {l.course || l.group.name}
                    </p>
                    <p className="text-[11px] text-gray-400 break-words">
                      {l.group.name}
                      {l.room ? ` · ${l.room}` : ""}
                    </p>
                    {l.cancelled && (
                      <span className="inline-block mt-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-red-100 text-red-600">
                        Bekor qilingan{l.cancel_reason ? `: ${l.cancel_reason}` : ""}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {!data.upcoming.length && <p className="text-sm text-gray-400 text-center py-4">Yaqin 2 haftada dars yo'q</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
