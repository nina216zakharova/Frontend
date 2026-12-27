
// Match ProjectSerializer.validate_skills and the backend skill field limits.
export function normalizeProjectSkill(raw) {
  return raw.replace(/[,،]/g, "").trim();
}

function validateProjectSkillName(value) {
  if (value.length > 100) return "نام هر مهارت باید حداکثر ۱۰۰ نویسه باشد.";
  if (!/^[A-Za-z0-9][A-Za-z0-9 .+#/&()_-]*$/.test(value)) {
    return "مهارت‌ها را فقط با حروف انگلیسی، اعداد و نمادهای مجاز وارد کنید (مثلاً React یا C++).";
  }
  return "";
}

export function validatePendingProjectSkill(raw, skills) {
  const value = normalizeProjectSkill(raw);
  if (!value) return "";
  const error = validateProjectSkillName(value);
  if (error) return error;
  if (skills.length >= 15 && !skills.some(skill => skill.toLowerCase() === value.toLowerCase())) {
    return "حداکثر ۱۵ مهارت می‌توانید اضافه کنید.";
  }
  return "";
}

export function validateProjectSkills(skills) {
  if (!skills.length) return "حداقل یک مهارت وارد کنید.";
  if (skills.length > 15) return "حداکثر ۱۵ مهارت می‌توانید اضافه کنید.";
  const seen = new Set();
  for (const skill of skills) {
    const error = validateProjectSkillName(skill);
    if (error) return error;
    const key = skill.toLowerCase();
    if (seen.has(key)) return "مهارت تکراری مجاز نیست.";
    seen.add(key);
  }
  return "";
}

export function validateProjectStep(formData, step) {
  const errors = {};

  if (step === 0) {
    if (!formData.title.trim()) {
      errors.title = "وارد کردن عنوان پروژه الزامی است.";
    }

    if (!formData.goal.trim()) {
      errors.goal = "وارد کردن هدف پروژه الزامی است.";
    }

    if (!formData.description.trim()) {
      errors.description = "وارد کردن توضیحات پروژه الزامی است.";
    }
  }

  if (step === 1) {
    const skills = formData.requiredSkills.split(",").map(skill => skill.trim()).filter(Boolean);
    const skillError = validateProjectSkills(skills);
    if (skillError) errors.requiredSkills = skillError;

    const capacity = Number(formData.capacity);

    if (formData.capacity === "") {
      errors.capacity = "وارد کردن ظرفیت تیم الزامی است.";
    } else if (!Number.isInteger(capacity) || capacity <= 0) {
      errors.capacity = "ظرفیت تیم باید یک عدد صحیح بزرگ‌تر از صفر باشد.";
    }
  }

  return errors;
}

export function validateProject(formData) {
  return {
    ...validateProjectStep(formData, 0),
    ...validateProjectStep(formData, 1),
  };
}
