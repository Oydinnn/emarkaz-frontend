// Guruhdagi har bir ustoz uchun oylik stavkasi.
// Faqat filialning asosiy admini (yoki SUPERADMIN) ko'radi: backend boshqalarga 403 qaytaradi.
import { useEffect, useState } from "react";
import api from "../../services/axios";
import { useAuth } from "../../contexts/AuthContext";

const TYPES = [
  { value: "FIXED", label: "Aniq summa (har bir o'quvchidan)", unit: "so'm" },
  { value: "PERCENT", label: "Foiz (o'quvchi to'lovidan)", unit: "%" },
];

const errorText = (e, fallback) => {
  const m = e?.response?.data?.message;
  return (Array.isArray(m) ? m.join(", ") : m) || fallback;
};

function RateRow({ groupId, teacher, saved, onSaved }) {
  const [type, setType] = useState(saved?.type || "FIXED");
  const [value, setValue] = useState(saved ? String(Number(saved.value)) : "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { ok, text }

  const number = Number(value);
  const valid = value !== "" && number > 0 && (type !== "PERCENT" || number <= 100);
  const changed = !saved || saved.type !== type || Number(saved.value) !== number;
  const unit = TYPES.find((t) => t.value === type).unit;

  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await api.put("/finance/rates", {
        group_id: groupId,
        teacher_id: teacher.id,
        type,
        value: number,
      });
      onSaved(res.data.data);
      setMessage({ ok: true, text: "Saqlandi" });
    } catch (e) {
      setMessage({ ok: false, text: errorText(e, "Saqlanmadi") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="px-5 py-4 flex flex-wrap items-center gap-3">
      <div className="w-full sm:w-48">
        <p className="text-sm font-semibold text-[#4a5568]">{teacher.full_name}</p>
        <p className="text-xs text-gray-400">
          {saved ? "Stavka belgilangan" : "Stavka hali belgilanmagan"}
        </p>
      </div>
      <select
        value={type}
        onChange={(e) => {
          setType(e.target.value);
          setValue("");
          setMessage(null);
        }}
        className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-[#4a5568] bg-white"
      >
        {TYPES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>
      <div className="flex items-center gap-2">
        <input
          type="text"
          inputMode="numeric"
          aria-label={`${teacher.full_name} stavkasi`}
          value={value}
          onChange={(e) => {
            setValue(e.target.value.replace(/\D/g, ""));
            setMessage(null);
          }}
          placeholder={type === "PERCENT" ? "30" : "200000"}
          className="w-32 border border-gray-200 rounded-lg px-3 py-2 text-sm"
        />
        <span className="text-sm text-gray-400 w-10">{unit}</span>
      </div>
      <button
        onClick={save}
        disabled={busy || !valid || !changed}
        className="bg-[#1f39a1] hover:bg-[#162870] text-white text-sm px-4 py-2 rounded-lg
          disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {busy ? "Saqlanmoqda..." : "Saqlash"}
      </button>
      {value !== "" && !valid && (
        <span className="text-xs text-red-500">
          {type === "PERCENT" ? "Foiz 1 dan 100 gacha" : "Summa 0 dan katta bo'lsin"}
        </span>
      )}
      {message && (
        <span className={`text-xs ${message.ok ? "text-green-600" : "text-red-500"}`}>
          {message.text}
        </span>
      )}
    </div>
  );
}

export default function TeacherRates({ guruh }) {
  const { role } = useAuth();
  const isStaff = ["ADMIN", "SUPERADMIN"].includes(String(role || "").toUpperCase());
  const [rates, setRates] = useState(null); // null: hali yuklanmagan yoki ruxsat yo'q
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isStaff || !guruh?.id) return;
    let cancelled = false;
    setRates(null);
    setError(null);
    api
      .get("/finance/rates")
      .then((res) => {
        if (!cancelled) setRates(res.data.data.filter((r) => r.group_id === guruh.id));
      })
      .catch((e) => {
        // 403: oddiy admin, bo'lim ko'rsatilmaydi
        if (!cancelled && e?.response?.status !== 403) {
          setError(errorText(e, "Stavkalarni yuklab bo'lmadi"));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [guruh?.id, isStaff]);

  if (!isStaff || (!rates && !error)) return null;

  return (
    <div className="bg-white border border-gray-200 shadow-sm rounded-xl mb-4">
      <div className="px-5 py-3.5 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-[#1f39a1]">Ustoz oylik stavkasi</h3>
        <p className="text-xs text-gray-400 mt-0.5">
          Oylik shu guruhdagi har bir o'quvchining to'lovidan hisoblanadi. O'zgarish hali
          tasdiqlanmagan oylarga ham ta'sir qiladi.
        </p>
      </div>
      {error && <p className="px-5 py-4 text-sm text-red-500">{error}</p>}
      {rates && !guruh.teachers?.length && (
        <p className="px-5 py-4 text-sm text-gray-400">O'qituvchi biriktirilmagan</p>
      )}
      {rates && (
        <div className="divide-y divide-gray-50">
          {guruh.teachers?.map((t) => (
            <RateRow
              key={t.id}
              groupId={guruh.id}
              teacher={t}
              saved={rates.find((r) => r.teacher_id === t.id)}
              onSaved={(rate) =>
                setRates((prev) => [...prev.filter((r) => r.teacher_id !== rate.teacher_id), rate])
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
