import axiosInstance from "@/lib/AxiosInstance";
import { toServiceError } from "@/services/admin/shared";
import type { TLegacyBody } from "@/lib/api-contract";
import type { IFollowResult, TSocialLink } from "@techtipshub/shared";

export const getUserFollowingStatus = async (
  userId: string,
): Promise<TLegacyBody<IFollowResult>> => {
  try {
    const res = await axiosInstance.get(`/users/${userId}/follow-status`);
    return res.data;
  } catch (err: any) {
    return err?.response?.data ?? { success: false, message: err?.message };
  }
};

export const followUser = async (
  userId: string,
): Promise<TLegacyBody<IFollowResult>> => {
  try {
    const res = await axiosInstance.put(`/users/${userId}/follow`);
    return res.data;
  } catch (err: any) {
    return err?.response?.data ?? { success: false, message: err?.message };
  }
};

export const unfollowUser = async (
  userId: string,
): Promise<TLegacyBody<IFollowResult>> => {
  try {
    const res = await axiosInstance.delete(`/users/${userId}/unfollow`);
    return res.data;
  } catch (err: any) {
    return err?.response?.data ?? { success: false, message: err?.message };
  }
};

export const getAllUsers = async (params?: Record<string, unknown>) => {
  try {
    const res = await axiosInstance.get("/admin/users", { params });
    return res.data;
  } catch (err: any) {
    throw new Error(
      err?.response?.data?.message || err?.message || "Members did not load.",
    );
  }
};

export const blockUser = async (userId: string) => {
  try {
    const res = await axiosInstance.patch(`/admin/users/${userId}/block`);
    return res.data;
  } catch (err: any) {
    throw new Error(err.message);
  }
};

export const unblockUser = async (userId: string) => {
  try {
    const res = await axiosInstance.patch(`/admin/users/${userId}/unblock`);
    return res.data;
  } catch (err: any) {
    throw new Error(err.message);
  }
};

export const updateProfile = async (payload: FormData) => {
  try {
    const res = await axiosInstance.patch(`/users/update-profile`, payload);
    return res.data;
  } catch (err: any) {
    return err?.response?.data;
  }
};

export const updateSocialLinks = async (payload: {
  socialLinks: TSocialLink[];
}) => {
  try {
    const res = await axiosInstance.put(
      `/users/profile/update-social-links`,
      payload,
    );
    return res?.data;
  } catch (err: any) {
    return err?.response?.data;
  }
};

export const makeAdmin = async (id: string) => {
  try {
    const res = await axiosInstance.patch(`/admin/users/${id}/make-admin`);
    return res?.data;
  } catch (err: any) {
    return err?.response?.data;
  }
};

export const resendVerificationEmail = async (id: string) => {
  try {
    const res = await axiosInstance.post(
      `/admin/users/${id}/resend-verification`,
    );
    return res?.data;
  } catch (err: any) {
    return err?.response?.data ?? { success: false, message: err?.message };
  }
};

export const deleteUserAccount = async (id: string) => {
  try {
    const res = await axiosInstance.delete(`/admin/users/${id}`);
    return res?.data;
  } catch (err: any) {
    return err?.response?.data;
  }
};

export const deleteUsersInBulk = async (ids: string[]) => {
  try {
    const res = await axiosInstance.post("/admin/users/bulk-delete", { ids });
    return res.data;
  } catch (error) {
    throw toServiceError(error, "The members could not be deleted.");
  }
};

export const deleteUsersPermanentlyInBulk = async (ids: string[]) => {
  try {
    const res = await axiosInstance.post("/admin/users/trash/permanent", {
      ids,
    });
    return res.data;
  } catch (error) {
    throw toServiceError(error, "The members could not be deleted for good.");
  }
};
