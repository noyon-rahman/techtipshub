import { getAllBlogs, deleteBlogByAdminUsingId } from "@/services/blog";
import { toast } from "@/lib/toast";
import { useMutation, useQuery } from "@tanstack/react-query";

export const useGetAllBlogs = (params?: Record<string, string>) => {
  return useQuery({
    queryKey: params ? ["GET_ALL_BLOGS", params] : ["GET_ALL_BLOGS"],
    queryFn: async () => await getAllBlogs(params),
    placeholderData: (previous: unknown) => previous,
  });
};

export const useDeleteBlogByAdminUsingId = () => {
  return useMutation<any, Error, { blogId: string; reason: string }>({
    mutationKey: ["DELETE_BLOG_BY_ADMIN"],
    mutationFn: async ({ blogId, reason }) =>
      await deleteBlogByAdminUsingId(blogId, reason),
    onSuccess: (data) => {
      if (!data?.success) {
        toast.error(data?.message || "The article was not removed.", {
          id: "delete-blog-by-admin",
        });
        return;
      }
      toast.success("Article removed.", { id: "delete-blog-by-admin" });
    },
  });
};
