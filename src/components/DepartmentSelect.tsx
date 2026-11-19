"use client";

import { MEMBER_DEPARTMENTS, matchMemberDepartment } from "@/lib/department-list";

/**
 * Kullanıcı formlarında departman seçimi (zorunlu). Değer olarak departman anahtarı
 * gönderilir (`department` alanı); sunucu bunu departmentId'ye çevirir.
 * `current` eski serbest metin değer olabilir — TR/EN ad veya anahtarla eşlenir;
 * eşleşmezse kullanıcı listeden bir departman seçmek zorundadır.
 */
export default function DepartmentSelect({
  lang,
  current,
  name = "department",
}: {
  lang: "TR" | "EN";
  current?: string | null;
  name?: string;
}) {
  const matched = matchMemberDepartment(current);

  return (
    <select
      name={name}
      required
      defaultValue={matched?.key ?? ""}
      className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
    >
      <option value="" disabled>
        {lang === "EN" ? "Select a department…" : "Departman seçin…"}
      </option>
      {MEMBER_DEPARTMENTS.map((d) => (
        <option key={d.key} value={d.key}>
          {lang === "EN" ? d.nameEn : d.nameTr}
        </option>
      ))}
    </select>
  );
}
