// Ustoz profili: "Telefonim jamoaga ko'rinsin" sozlamasi
import { useEffect, useState } from "react";
import api from "../../services/axios";
import { errText } from "./teamUtils";

export default function PhoneVisibilityCard() {
  const [value, setValue] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    let off = false;
    api
      .get("/team/phone-visibility")
      .then((r) => !off && setValue(!!r.data?.show_phone))
      .catch(() => !off && setValue(false));
    return () => {
      off = true;
    };
  }, []);

  const toggle = async () => {
    const v = !value;
    setBusy(true);
    setMsg(null);
    try {
      await api.patch("/team/phone-visibility", { show_phone: v });
      setValue(v);
      setMsg({ ok: true, text: v ? "Telefoningiz endi jamoaga ko'rinadi" : "Telefoningiz yashirildi" });
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
    } finally {
      setBusy(false);
    }
  };

  if (value === null) return null;
  return (
    <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-6 shadow-sm max-w-md">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-gray-800 dark:text-white">📞 Telefonim jamoaga ko'rinsin</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Yoqsangiz, "Jamoamiz" sahifasida boshqa ustozlar raqamingizni ko'radi va qo'ng'iroq qila oladi.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={toggle}
          className={`relative w-12 h-6 rounded-full shrink-0 transition-colors ${value ? "bg-green-500" : "bg-gray-300"} ${busy ? "opacity-60" : ""}`}
        >
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${value ? "left-[26px]" : "left-0.5"}`} />
        </button>
      </div>
      {msg && <p className={`text-sm mt-3 ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>}
    </div>
  );
}
