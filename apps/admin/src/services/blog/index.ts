import axiosInstance from "@/lib/AxiosInstance";

/** DELETE /admin/comments/:id as an admin. */
export const deleteCommentAsAdmin = async (commentId: string) => {
  try {
    const res = await axiosInstance.delete(`/admin/comments/${commentId}`);
    return res.data;
  } catch (err: any) {
    return err?.response?.data;
  }
};

/** GET /blogs — the public article list, used by moderation. */
export const getAllBlogs = async (
  params?: Record<string, string | undefined>,
) => {
  try {
    const cleanedParams: Record<string, string> = {};
    for (const [key, value] of Object.entries(params ?? {})) {
      if (value !== undefined && value !== "") cleanedParams[key] = value;
    }
    const res = await axiosInstance.get("/blogs", { params: cleanedParams });
    return res.data;
  } catch (err: any) {
    return err?.response?.data;
  }
};

/** DELETE /admin/blogs/:id with a reason, as an admin. */
export const deleteBlogByAdminUsingId = async (
  blogId: string,
  reason: string,
) => {
  try {
    const res = await axiosInstance.delete(`/admin/blogs/${blogId}`, {
      data: { reason },
    });
    return res.data;
  } catch (err: any) {
    return err?.response?.data;
  }
};
