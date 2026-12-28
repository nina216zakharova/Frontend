import { ApiError, request } from "./apiClient";
import { emitChange } from "./store";
import { getToken } from "../utils/tokenStorage";

function asList(data) {
  return Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
}

function extractMsg(data) {
  if (!data) return "";
  if (typeof data === "string") return data;
  if (typeof data.detail === "string") return data.detail;
  for (const val of Object.values(data)) {
    if (Array.isArray(val) && val.length) return String(val[0]);
    if (typeof val === "string") return val;
  }
  return "";
}

function toFriendlyError(error, fallback) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      const err = new Error("برای دسترسی به بخش تبادل مهارت ابتدا وارد حساب کاربری شوید.");
      err.authRequired = true;
      return err;
    }
    if (error.status === 404) {
      const err = new Error("سرویس تبادل مهارت هنوز روی سرور فعال نشده است.");
      err.notDeployed = true;
      return err;
    }
    const raw = extractMsg(error.data);
    if (raw.toLowerCase().includes("already have an entry")) {
      return new Error("درخواستی با همین مهارت و عنوان از قبل ثبت کرده‌اید.");
    }
    if (raw) return new Error(raw);
  }
  return new Error(error?.message || fallback);
}

export async function getSkillSwapPeople({ search = "", skill = "", type = "all" } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (skill.trim()) params.set("skill", skill.trim());
  if (type && type !== "all") params.set("type", type);
  const query = params.toString();
  try {
    const data = await request(`/api/skillswap/people/${query ? `?${query}` : ""}`, { auth: false });
    return asList(data);
  } catch (error) {
    throw toFriendlyError(error, "دریافت فهرست تبادل مهارت انجام نشد.");
  }
}

export async function getMySkillSwapEntries() {
  if (!getToken()) return [];
  try {
    const data = await request("/api/skillswap/my-entries/");
    return asList(data);
  } catch (error) {
    throw toFriendlyError(error, "دریافت درخواست‌های یادگیری شما انجام نشد.");
  }
}

function profileIncompleteError() {
  const error = new Error("برای ثبت درخواست یادگیری، ابتدا پروفایل خود را تکمیل کنید.");
  error.profileIncomplete = true;
  return error;
}

export async function ensureLearningRequestProfileComplete() {
  let completion;
  try {
    completion = await request("/api/users/profile/completion/");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw toFriendlyError(error, "برای ثبت درخواست یادگیری ابتدا وارد حساب شوید.");
    }
    throw new Error("بررسی وضعیت پروفایل انجام نشد. لطفاً دوباره تلاش کنید.");
  }

  if (completion?.is_complete === false) {
    throw profileIncompleteError();
  }
  // Do not open the form when the server response is missing or invalid.
  if (completion?.is_complete !== true) {
    throw new Error("وضعیت تکمیل پروفایل مشخص نیست. لطفاً دوباره تلاش کنید.");
  }
}

export async function createSkillSwapEntry({ skill_name, title, description = "", is_active = true }) {
  const payload = {
    skill_name: skill_name.trim(),
    title: title.trim(),
    description: description.trim(),
    is_active: Boolean(is_active),
  };

  try {
    const created = await request("/api/skillswap/my-entries/", {
      method: "POST",
      body: payload,
    });
    emitChange();
    return created;
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) {
      throw profileIncompleteError();
    }
    throw toFriendlyError(error, "ثبت درخواست مهارت انجام نشد.");
  }
}

export async function updateSkillSwapEntry(publicId, patch) {
  try {
    const updated = await request(`/api/skillswap/my-entries/${encodeURIComponent(publicId)}/`, {
      method: "PATCH",
      body: patch,
    });
    emitChange();
    return updated;
  } catch (error) {
    throw toFriendlyError(error, "به‌روزرسانی درخواست انجام نشد.");
  }
}

export async function deleteSkillSwapEntry(publicId) {
  try {
    await request(`/api/skillswap/my-entries/${encodeURIComponent(publicId)}/`, {
      method: "DELETE",
    });
    emitChange();
  } catch (error) {
    throw toFriendlyError(error, "حذف درخواست انجام نشد.");
  }
}
