import { useRef, useState } from 'react';
import {
  Alert, Autocomplete, Avatar, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, Stack, Switch, TextField, Typography,
} from '@mui/material';
import { isUrl } from '../utils/links';
import { fa } from '../utils/fa';
import {
  PROFILE_LIMITS, profileBio, profileFieldErrors, profileSkillError, normalizeProfileSkills,
} from '../utils/profileValidation';

const NAVY = '#071739';
const MAX_AVATAR_MB = 2;

const navyChipSx = {
  height: 32,
  maxWidth: '100%',
  borderRadius: '10px',
  bgcolor: NAVY,
  color: '#FFFFFF',
  fontWeight: 600,
  fontSize: 12,
  '& .MuiChip-label': {
    px: 1.3,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  '& .MuiChip-deleteIcon': {
    ml: 0.5,
    mr: 0.75,
    fontSize: 17,
    color: '#FFFFFF !important',
    opacity: 1,
    '&:hover': { color: '#E3C39D !important' },
  },
};

const initials = (name = '') => name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2);

const toForm = p => ({
  ...p,
  username: p.username || '',
  headline: p.headline || '',
  about: profileBio(p),
  avatarUrl: p.avatarUrl || '',
  avatarFile: null,
  skills: Array.isArray(p.skills) ? p.skills : [],
  skillsDescription: p.skillsDescription || '',
  mentoringSkills: Array.isArray(p.mentoringSkills) ? p.mentoringSkills : [],
  links: { github: '', linkedin: '', email: '', ...p.links },
  openToCollab: { enabled: false, note: '', ...p.openToCollab },
  availableToHelp: { enabled: false, note: '', ...p.availableToHelp },
  helpTopics: (Array.isArray(p.helpTopics) ? p.helpTopics : []).join('\n'),
});

// Latin text (URLs / usernames) inside an RTL form
const ltrInput = { htmlInput: { dir: 'ltr', style: { textAlign: 'left' } } };

export default function ProfileEditDialog({ open, profile, onClose, onSave }) {
  const [form, setForm] = useState(() => toForm(profile));
  const [errors, setErrors] = useState({});
  const [avatarError, setAvatarError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const fileRef = useRef(null);

  const set = (key, value) => {
    setForm(f => ({ ...f, [key]: value }));
    setErrors(previous => ({ ...previous, [key]: '' }));
  };
  const setSkills = (key, values, mentoring = false) => {
    const normalized = normalizeProfileSkills(values);
    const error = profileSkillError(normalized, { mentoring });
    if (error) {
      setErrors(previous => ({ ...previous, [key]: error }));
      return;
    }
    set(key, normalized);
  };
  const count = (value, limit) => `${fa(value.length)} از ${fa(limit)} نویسه`;
  const skillCount = (value, limit) => `${fa(value.length)} از ${fa(limit)} مورد · برای ثبت هر مورد Enter بزنید.`;
  const setIn = (group, key, value) => setForm(f => ({ ...f, [group]: { ...f[group], [key]: value } }));

  const onPickAvatar = e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setAvatarError('فقط فایل تصویری انتخاب کنید.');
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) return setAvatarError(`حجم تصویر باید کمتر از ${MAX_AVATAR_MB} مگابایت باشد.`);
    setAvatarError('');
    setForm(f => ({ ...f, avatarUrl: URL.createObjectURL(file), avatarFile: file }));
  };

  const validate = () => {
    const next = profileFieldErrors(form);
    const skillsError = profileSkillError(form.skills, { required: true });
    const mentoringError = profileSkillError(form.mentoringSkills, {
      mentoring: true, required: form.availableToHelp.enabled,
    });
    if (skillsError) next.skills = skillsError;
    if (mentoringError) next.mentoringSkills = mentoringError;
    if (!isUrl(form.links.github.trim())) next.github = 'آدرس معتبر نیست (با https:// شروع شود).';
    if (!isUrl(form.links.linkedin.trim())) next.linkedin = 'آدرس معتبر نیست (با https:// شروع شود).';
    const email = (form.links.email || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'ایمیل معتبر نیست.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async e => {
    e.preventDefault();

    setSaveError('');

    if (!validate()) return;

    setSaving(true);
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        headline: form.headline.trim(),
        about: form.about.trim(),
        avatarFile: form.avatarFile || null,
        skillsDescription: form.skillsDescription.trim(),
        mentoringSkills: form.mentoringSkills.map(s => s.trim()).filter(Boolean),
        links: Object.fromEntries(Object.entries(form.links).map(([k, v]) => [k, v.trim()])),
        openToCollab: { ...form.openToCollab, note: form.openToCollab.note.trim() },
        availableToHelp: { ...form.availableToHelp, note: form.availableToHelp.note.trim() },
        helpTopics: form.helpTopics.split('\n').map(s => s.trim()).filter(Boolean),
      });
    } catch (err) {
      setSaveError(err.message || 'ذخیره‌ی تغییرات با خطا مواجه شد.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm" scroll="paper">
      <Box component="form" onSubmit={submit} noValidate sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <DialogTitle sx={{ fontWeight: 800, color: NAVY }}>ویرایش پروفایل</DialogTitle>

        <DialogContent dividers>
          <Stack spacing={3} sx={{ pt: 0.5 }}>
            {/* Avatar */}
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
              <Avatar src={form.avatarUrl || undefined} sx={{ width: 72, height: 72, fontSize: 24, bgcolor: '#CDD5DB', color: NAVY }}>
                {initials(form.name)}
              </Avatar>
              <Box>
                <Stack direction="row" spacing={1}>
                  <Button size="small" variant="outlined" onClick={() => fileRef.current?.click()} sx={{ color: NAVY, borderColor: NAVY }}>
                    تغییر تصویر
                  </Button>
                  {form.avatarUrl && (
                    <Button size="small" color="inherit" onClick={() => setForm(f => ({ ...f, avatarUrl: '', avatarFile: null }))}>حذف تصویر</Button>
                  )}
                </Stack>
                <Typography variant="caption" color={avatarError ? 'error' : 'text.secondary'} sx={{ display: 'block', mt: 0.5 }}>
                  {avatarError || `فرمت تصویر، حداکثر ${MAX_AVATAR_MB} مگابایت`}
                </Typography>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPickAvatar} />
              </Box>
            </Stack>

            <TextField
              label="نام و نام خانوادگی" required value={form.name} error={!!errors.name}
              helperText={errors.name || count(form.name, PROFILE_LIMITS.name)}
              onChange={e => set('name', e.target.value)} slotProps={{ htmlInput: { maxLength: PROFILE_LIMITS.name } }}
            />
            <TextField
              label="نام کاربری"
              value={form.username}
              onChange={e => set('username', e.target.value)}
              placeholder="مثلاً: niusha_dev"
              error={!!errors.username}
              helperText={errors.username || count(form.username, PROFILE_LIMITS.username)}
              slotProps={{
                htmlInput: {
                  dir: 'ltr',
                  style: { textAlign: 'left' },
                  maxLength: PROFILE_LIMITS.username,
                },
              }}
            />
            <TextField
              label="عنوان کوتاه" value={form.headline} onChange={e => set('headline', e.target.value)}
              error={!!errors.headline}
              helperText={errors.headline || count(form.headline, PROFILE_LIMITS.headline)}
              slotProps={{ htmlInput: { maxLength: PROFILE_LIMITS.headline } }}
            />
            <TextField
              label="جمله‌ی معرفی" multiline minRows={2} value={form.about} onChange={e => set('about', e.target.value)}
              error={!!errors.about}
              helperText={errors.about || count(form.about, PROFILE_LIMITS.bio)}
              slotProps={{ htmlInput: { maxLength: PROFILE_LIMITS.bio } }}
            />

            <Autocomplete
              multiple freeSolo autoSelect options={[]} value={form.skills}
              onChange={(_, value) => setSkills('skills', value)}
              renderValue={(value, getItemProps) => value.map((option, index) => {
                const { key, ...itemProps } = getItemProps({ index });
                return <Chip key={key} label={option} {...itemProps} sx={navyChipSx} />;
              })}
              renderInput={params => (
                <TextField {...params} label="مهارت‌ها و علایق"
                  error={!!errors.skills}
                  helperText={errors.skills || skillCount(form.skills, PROFILE_LIMITS.skills)} />
              )}
            />

            <TextField
              label="توضیحات مهارت‌ها و علایق (اختیاری)"
              multiline
              minRows={3}
              value={form.skillsDescription}
              onChange={e => set('skillsDescription', e.target.value)}
              error={!!errors.skillsDescription}
              helperText={errors.skillsDescription || count(form.skillsDescription, PROFILE_LIMITS.skillsDescription)}
              slotProps={{ htmlInput: { maxLength: PROFILE_LIMITS.skillsDescription } }}
            />

            {/* Optional links */}
            <Box>
              <Typography color={NAVY} sx={{ fontWeight: 700, mb: 1.5 }}>لینک‌ها (اختیاری)</Typography>
              <Stack spacing={2}>
                <TextField
                  label="گیت‌هاب" placeholder="https://github.com/username" value={form.links.github}
                  onChange={e => setIn('links', 'github', e.target.value)} error={!!errors.github} helperText={errors.github}
                  slotProps={ltrInput}
                />
                <TextField
                  label="لینکدین" placeholder="https://linkedin.com/in/username" value={form.links.linkedin}
                  onChange={e => setIn('links', 'linkedin', e.target.value)} error={!!errors.linkedin} helperText={errors.linkedin}
                  slotProps={ltrInput}
                />
                <TextField
                  label="ایمیل"
                  placeholder="example@gmail.com"
                  value={form.links.email}
                  onChange={e => setIn('links', 'email', e.target.value)}
                  error={!!errors.email}
                  helperText={errors.email}
                  slotProps={ltrInput}
                />
              </Stack>
            </Box>

            {/* Mentoring & Skill Swap */}
            <Box>
              <Typography color={NAVY} sx={{ fontWeight: 700, mb: 1 }}>راهنمایی و تبادل مهارت</Typography>
              <FormControlLabel
                control={<Switch checked={form.availableToHelp.enabled} onChange={e => setIn('availableToHelp', 'enabled', e.target.checked)} />}
                label="آماده‌ی کمک به دیگران هستم"
              />
              <Stack spacing={2} sx={{ mt: 1 }}>
                <Autocomplete
                  multiple
                  freeSolo
                  options={[]}
                  value={form.mentoringSkills}
                  disabled={!form.availableToHelp.enabled}
                  onChange={(_, value) => setSkills('mentoringSkills', value, true)}
                  renderValue={(value, getItemProps) =>
                    value.map((option, index) => {
                      const { key, ...itemProps } = getItemProps({ index });
                      return (
                        <Chip
                          key={key}
                          label={option}
                          {...itemProps}
                          sx={navyChipSx}
                        />
                      );
                    })
                  }
                  renderInput={params => (
                    <TextField
                      {...params}
                      fullWidth
                      size="small"
                      label="در چه زمینه‌هایی می‌توانم کمک کنم؟"
                      error={!!errors.mentoringSkills}
                      helperText={errors.mentoringSkills || skillCount(form.mentoringSkills, PROFILE_LIMITS.mentoringSkills)}
                    />
                  )}
                />

                <TextField
                  label="توضیحات تکمیلی راهنمایی (اختیاری)"
                  multiline
                  minRows={3}
                  disabled={!form.availableToHelp.enabled}
                  value={form.helpTopics}
                  onChange={e => set('helpTopics', e.target.value)}
                  error={!!errors.helpTopics}
                  helperText={errors.helpTopics || `هر مورد را در یک خط جدید بنویسید. · ${count(form.helpTopics, PROFILE_LIMITS.mentoringDescription)}`}
                  slotProps={{ htmlInput: { maxLength: PROFILE_LIMITS.mentoringDescription } }}
                />
              </Stack>
            </Box>

            {saveError && <Alert severity="error">{saveError}</Alert>}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={saving} sx={{ color: NAVY }}>
            انصراف
          </Button>

          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            sx={{ bgcolor: NAVY, px: 3, '&:hover': { bgcolor: '#0E2452' } }}
          >
            {saving ? 'در حال ذخیره...' : 'ذخیره‌ی تغییرات'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
