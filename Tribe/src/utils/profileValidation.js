import { fa } from './fa.js';

// Keep these limits aligned with Backend/users/models.py and serializers.py.
export const PROFILE_LIMITS = Object.freeze({
  usernameMin: 3,
  username: 20,
  name: 100,
  headline: 100,
  bio: 300,
  skills: 20,
  skillName: 100,
  skillsDescription: 1000,
  mentoringSkills: 20,
  mentoringDescription: 1000,
});

export const profileBio = values => values.about ?? values.bio ?? values.summary ?? '';
export const profileUsername = value => String(value ?? '').trim().replace(/^@/, '').trim();
export const profileMentoringDescription = value =>
  Array.isArray(value) ? value.join('\n') : String(value ?? '');

export function normalizeProfileSkills(values) {
  const unique = new Map();
  for (const raw of values) {
    const skill = String(raw).trim();
    if (skill && !unique.has(skill.toLowerCase())) unique.set(skill.toLowerCase(), skill);
  }
  return [...unique.values()];
}

export function profileSkillError(values, { mentoring = false, required = false } = {}) {
  const max = mentoring ? PROFILE_LIMITS.mentoringSkills : PROFILE_LIMITS.skills;
  if (required && !values.length) return 'حداقل یک مهارت وارد کنید.';
  if (values.length > max) return `حداکثر ${fa(max)} مورد مجاز است.`;
  if (values.some(skill => skill.length > PROFILE_LIMITS.skillName)) {
    return `نام هر مورد نباید بیشتر از ${fa(PROFILE_LIMITS.skillName)} نویسه باشد.`;
  }
  if (!mentoring && values.some(skill => !/^[A-Za-z0-9][A-Za-z0-9 .+#/&()_-]*$/.test(skill))) {
    return 'نام مهارت‌ها و علایق باید با حروف انگلیسی نوشته شود.';
  }
  return '';
}

export function profileFieldErrors(values) {
  const errors = {};
  const name = String(values.name ?? '').trim();
  const headline = String(values.headline ?? '').trim();
  const username = profileUsername(values.username);
  if (name.length < 2) errors.name = 'نام و نام خانوادگی باید حداقل ۲ نویسه باشد.';
  if (headline.length < 2) errors.headline = 'عنوان کوتاه باید حداقل ۲ نویسه باشد.';
  if (String(values.username ?? '').trim() && username.length < PROFILE_LIMITS.usernameMin) {
    errors.username = 'نام کاربری باید حداقل ۳ نویسه باشد.';
  }
  for (const [field, value, max] of [
    ['name', name, PROFILE_LIMITS.name],
    ['headline', headline, PROFILE_LIMITS.headline],
    ['username', username, PROFILE_LIMITS.username],
    ['about', profileBio(values), PROFILE_LIMITS.bio],
    ['skillsDescription', String(values.skillsDescription ?? ''), PROFILE_LIMITS.skillsDescription],
    ['helpTopics', profileMentoringDescription(values.helpTopics), PROFILE_LIMITS.mentoringDescription],
  ]) {
    if (value.length > max) errors[field] = `حداکثر ${fa(max)} نویسه مجاز است.`;
  }
  return errors;
}
