import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROFILE_LIMITS, profileBio, profileUsername, profileFieldErrors, profileSkillError,
  normalizeProfileSkills, profileMentoringDescription,
} from '../src/utils/profileValidation.js';

const valid = { name: 'Ali', headline: 'Developer', username: 'ali_dev', about: '', skillsDescription: '', helpTopics: '' };

test('bio loads, changes and can be cleared without restoring the previous text', () => {
  assert.equal(profileBio({ about: 'معرفی ذخیره‌شده', summary: '' }), 'معرفی ذخیره‌شده');
  assert.equal(profileBio({ about: 'تغییر جدید', bio: 'متن قدیمی' }), 'تغییر جدید');
  assert.equal(profileBio({ about: '', bio: 'متن قدیمی', summary: 'متن قدیمی' }), '');
  assert.equal(profileBio({ bio: 'متن بک‌اند' }), 'متن بک‌اند');
});

test('username accepts 3–20 characters after optional @', () => {
  assert.equal(profileUsername('@ali_dev'), 'ali_dev');
  assert.equal(profileFieldErrors({ ...valid, username: 'a'.repeat(20) }).username, undefined);
  assert.ok(profileFieldErrors({ ...valid, username: 'a'.repeat(21) }).username);
  assert.ok(profileFieldErrors({ ...valid, username: 'ab' }).username);
});

test('short headline accepts 40 characters and rejects 41', () => {
  assert.equal(PROFILE_LIMITS.headline, 40);
  assert.equal(profileFieldErrors({ ...valid, headline: 'a'.repeat(40) }).headline, undefined);
  assert.ok(profileFieldErrors({ ...valid, headline: 'a'.repeat(41) }).headline);
});

test('all profile text fields accept the backend maximum and reject maximum + 1', () => {
  for (const [field, max] of [
    ['name', PROFILE_LIMITS.name], ['headline', PROFILE_LIMITS.headline],
    ['about', PROFILE_LIMITS.bio], ['skillsDescription', PROFILE_LIMITS.skillsDescription],
    ['helpTopics', PROFILE_LIMITS.mentoringDescription],
  ]) {
    assert.equal(profileFieldErrors({ ...valid, [field]: 'a'.repeat(max) })[field], undefined);
    assert.ok(profileFieldErrors({ ...valid, [field]: 'a'.repeat(max + 1) })[field]);
  }
});

test('both skill lists accept 20 items and reject a 21st', () => {
  const values = Array.from({ length: 20 }, (_, i) => `Skill ${i + 1}`);
  for (const mentoring of [false, true]) {
    assert.equal(profileSkillError(values, { mentoring }), '');
    assert.ok(profileSkillError([...values, 'Skill 21'], { mentoring }));
    assert.ok(profileSkillError(['a'.repeat(101)], { mentoring }));
  }
});

test('skill names are trimmed, deduplicated and checked against the backend format', () => {
  assert.deepEqual(normalizeProfileSkills([' React ', 'react', '', 'Django']), ['React', 'Django']);
  assert.ok(profileSkillError(['فارسی']));
  assert.equal(profileSkillError(['C++', 'Node.js']), '');
  assert.ok(profileSkillError([], { required: true }));
});

test('mentoring notes count line breaks and preserve deliberate empty text', () => {
  assert.equal(profileMentoringDescription(['First', 'Second']), 'First\nSecond');
  assert.ok(profileFieldErrors({ ...valid, helpTopics: ['a'.repeat(500), 'b'.repeat(500)] }).helpTopics);
  assert.equal(profileMentoringDescription([]), '');
});
