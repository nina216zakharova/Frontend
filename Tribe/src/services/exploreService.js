
import { ApiError, request } from './apiClient.js';

const asList = data =>
  Array.isArray(data)
    ? data
    : Array.isArray(data?.results)
      ? data.results
      : [];

// Convert API errors into user-friendly messages.
function toError(error, fallback) {
  if (error instanceof ApiError && error.status === 404) {
    return new Error('اطلاعات موردنظر پیدا نشد.');
  }

  return new Error(fallback);
}

// Convert skill objects or strings into skill names.
function toSkill(skill) {
  if (typeof skill === 'string') return skill;

  if (typeof skill === 'number') return String(skill);

  if (skill && typeof skill === 'object') {
    return (
      skill.name ||
      skill.label ||
      String(skill.id ?? '')
    );
  }

  return '';
}

// Backend project -> frontend project card shape.
function toProject(project) {
  const rawCreator =
    project.creator && typeof project.creator === 'object'
      ? project.creator
      : {};

  const creatorName =
    rawCreator.name ||
    rawCreator.full_name ||
    [
      rawCreator.first_name,
      rawCreator.last_name,
    ].filter(Boolean).join(' ') ||
    project.creator_name ||
    rawCreator.username ||
    project.creator_username ||
    'عضو Tribe';

  const creator = {
    public_id: rawCreator.public_id || '',
    name: creatorName,
    username:
      rawCreator.username ||
      project.creator_username ||
      '',
    avatar:
      rawCreator.avatar ||
      rawCreator.avatar_url ||
      rawCreator.profile_image ||
      rawCreator.profile_picture ||
      project.creator_avatar ||
      '',
  };

  const capacity = Number(project.capacity) || 0;

  const accepted = Number(
    project.accepted_count ??
    project.accepted ??
    project.members_count
  ) || 0;

  const remaining =
    project.remaining_capacity == null
      ? Math.max(capacity - accepted, 0)
      : Math.max(
          Number(project.remaining_capacity) || 0,
          0
        );

  const rawSkills =
    project.skills ||
    project.required_skills ||
    project.requiredSkills ||
    [];

  const skills = Array.isArray(rawSkills)
    ? rawSkills.map(toSkill).filter(Boolean)
    : [];

  return {
    id: project.public_id || project.id,
    title: project.title || '',
    image: project.avatar || null,
    cover_id: project.cover_id ?? null,
    goal: project.goal || '',
    description:
      project.description ||
      project.goal ||
      '',
    type:
      project.project_type ||
      project.type ||
      '',
    customType:
      project.custom_project_type ||
      project.customType ||
      '',
    requiredSkills: skills,
    capacity,
    accepted,
    remaining,
    openRoles: Array.isArray(project.open_roles)
      ? project.open_roles
      : Array.isArray(project.openRoles)
        ? project.openRoles
        : [],
    status: project.status || 'open',
    createdAt: project.created_at || project.createdAt || null,
    creator,
  };
}

// Build backend query parameters.
function buildParams({
  search = '',
  skill = '',
  status = '',
  project_type = '',
  ordering = '-created_at',
} = {}) {
  const params = new URLSearchParams();

  if (search.trim()) {
    params.set('search', search.trim());
  }

  // Backend expects skill name, not database ID.
  if (skill) {
    params.set('skill', skill);
  }

  if (project_type) {
    params.set('project_type', project_type);
  }

  // DRF OrderingFilter supports created_at in both directions.
  params.set('ordering', ordering === 'created_at' ? 'created_at' : '-created_at');

  // Backend accepts only open and closed.
  // Never send "all" to the backend.
  if (status === 'open' || status === 'closed') {
    params.set('status', status);
  }

  return params;
}

// Fetch projects by status from backend.
async function fetchProjectsByStatus(filters, status) {
  const params = buildParams({
    ...filters,
    status,
  });

  const query = params.toString();

  const data = await request(
    `/api/projects/explore/${query ? `?${query}` : ''}`,
    { auth: false }
  );

  return asList(data).map(toProject);
}

// Sort the combined API results too; each status is fetched separately.
// Projects with no valid creation date stay at the end in either direction.
function sortByCreatedAt(projects, ordering) {
  const ascending = ordering === 'created_at';
  const dateValue = project => {
    if (!project.createdAt) return null;
    const value = new Date(project.createdAt).getTime();
    return Number.isNaN(value) ? null : value;
  };

  return [...projects].sort((a, b) => {
    const first = dateValue(a);
    const second = dateValue(b);
    if (first === null) return second === null ? 0 : 1;
    if (second === null) return -1;
    return ascending ? first - second : second - first;
  });
}

// GET Explore projects with filters.
export async function getExploreProjects(filters = {}) {
  const { status = '', ordering = '-created_at' } = filters;
  const normalizedOrdering = ordering === 'created_at' ? 'created_at' : '-created_at';
  const requestFilters = { ...filters, ordering: normalizedOrdering };

  try {
    if (status === 'open' || status === 'closed') {
      const projects = await fetchProjectsByStatus(requestFilters, status);
      return sortByCreatedAt(projects, normalizedOrdering);
    }

    const [openProjects, closedProjects] = await Promise.all([
      fetchProjectsByStatus(requestFilters, 'open'),
      fetchProjectsByStatus(requestFilters, 'closed'),
    ]);

    return sortByCreatedAt([...openProjects, ...closedProjects], normalizedOrdering);
  } catch (error) {
    throw toError(error, 'دریافت پروژه‌ها با خطا مواجه شد.');
  }
}

// GET one project.
export async function getExploreProjectById(projectId) {
  try {
    const data = await request(`/api/projects/${projectId}/`, { auth: false });
    return toProject(data);
  } catch (error) {
    throw toError(error, 'پروژه پیدا نشد.');
  }
}
