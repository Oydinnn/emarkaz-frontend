// Talaba va ota-ona telefonlari: yordamchilar
const REL = { father: "Otasi", mother: "Onasi", guardian: "Vasiysi", other: "Yaqini" };
const REL_ICON = { father: "👨", mother: "👩", guardian: "🧑", other: "🧑" };

/** +998901234567 → +998 90 123 45 67 */
export function fmtPhone(p) {
  const d = String(p || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("998")) {
    return `+998 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
  }
  return p;
}

/** Talabaning qo'ng'iroq qilsa bo'ladigan raqamlari */
export function contactsOf(s) {
  const list = [];
  if (s.phone) list.push({ icon: "📞", label: "Talaba", phone: s.phone });
  for (const [name, phone, rel] of [
    [s.parent_full_name, s.parent_phone, s.parent_relation],
    [s.parent2_full_name, s.parent2_phone, s.parent2_relation],
  ]) {
    if (!phone) continue;
    const r = REL[rel] || "Ota-ona";
    list.push({ icon: REL_ICON[rel] || "👪", label: name ? `${r} (${name})` : r, phone });
  }
  if (s.extra_phone) list.push({ icon: "☎️", label: "Qo'shimcha", phone: s.extra_phone });
  return list;
}
