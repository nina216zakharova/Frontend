export const PROJECT_TYPES = [
  { value: "startup", label: "استارتاپ" },
  { value: "learning", label: "یادگیری" },
  { value: "research", label: "پژوهش" },
  { value: "personal", label: "پروژه شخصی" },
  { value: "other", label: "سایر" },
];

export const PERSONAL_AND_OTHER = "personal,other";

export function projectTypeLabel(type, custom = "") {
  if (type === "other" && custom.trim()) return custom.trim();
  return PROJECT_TYPES.find(option => option.value === type)?.label || "مشخص نشده";
}

export function validateCustomProjectType(type, custom = "") {
  if (type !== "other") return "";
  const value = custom.trim();
  if (!value) return "نوع پروژه را مشخص کنید.";
  // Same character rules as the backend serializer, including Persian ZWNJ.
  if ([...value].length > 100 || !/^[\p{L}\p{Nd}][\p{L}\p{Nd}\p{M} .+#/&()_\u200C-]*$/u.test(value)) {
    return "نوع پروژه باید حداکثر ۱۰۰ نویسه باشد، با حرف یا عدد شروع شود و فقط از حروف، اعداد یا نمادهای مجاز تشکیل شود.";
  }
  return "";
}

export function exploreTypeUrl(type) {
  return `/explore?${new URLSearchParams({ project_type: type })}`;
}
