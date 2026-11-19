// Sabit departman listesi — istemci bileşenlerinde de kullanılabilir (DB gerektirmez).
// Anahtarlar 20261118120000_add_training_portal migration'ındaki seed ile AYNI olmalı.
// "general" (Genel) bir üyelik departmanı değil, herkese açık eğitim alanıdır;
// bu yüzden kullanıcı formlarındaki seçimlerde gösterilmez.

export type DepartmentOption = { key: string; nameTr: string; nameEn: string };

export const MEMBER_DEPARTMENTS: DepartmentOption[] = [
  { key: "finance", nameTr: "Finans", nameEn: "Finance" },
  { key: "collections", nameTr: "Tahsilat", nameEn: "Collections" },
  { key: "customer-care", nameTr: "Müşteri Hizmetleri", nameEn: "Customer Care" },
  { key: "sales", nameTr: "Satış", nameEn: "Sales" },
  { key: "technical-team", nameTr: "Teknik Ekip", nameEn: "Technical Team" },
  { key: "it", nameTr: "Bilgi Teknolojileri", nameEn: "IT" },
  { key: "hr", nameTr: "İnsan Kaynakları", nameEn: "HR" },
  { key: "admin-affairs", nameTr: "İdari İşler", nameEn: "Administrative Affairs" },
];

/** Serbest metni (anahtar / TR adı / EN adı) bir üyelik departmanına eşler. */
export function matchMemberDepartment(raw: string | null | undefined): DepartmentOption | null {
  const v = (raw ?? "").trim().toLocaleLowerCase("tr-TR");
  if (!v) return null;
  return (
    MEMBER_DEPARTMENTS.find(
      (d) =>
        d.key === v ||
        d.nameTr.toLocaleLowerCase("tr-TR") === v ||
        d.nameEn.toLocaleLowerCase("tr-TR") === v
    ) ?? null
  );
}

/** Departman metnini arayüz diline çevirir (eşleşmezse olduğu gibi döner). */
export function localizeDepartment(raw: string | null | undefined, lang: string): string | null {
  if (!raw) return null;
  const d = matchMemberDepartment(raw);
  return d ? (lang === "EN" ? d.nameEn : d.nameTr) : raw;
}
