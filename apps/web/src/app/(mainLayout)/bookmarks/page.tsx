import BookmarksList from "@/components/modules/bookmarks/bookmarks-list";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAccessToken } from "@/lib/fetch-with-auth";
import { getMyBookmarks } from "@/services/bookmark";
import type { IBlog } from "@/types";

export const metadata: Metadata = {
  title: "Bookmarks",
  description: "Articles you have saved on TechTipsHub.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/bookmarks" },
};

export default async function BookmarksPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?redirect=/bookmarks");

  const data = await getMyBookmarks({ limit: "20", page: "1" });
  const blogs: IBlog[] = Array.isArray(data?.data)
    ? (data.data as Array<{ post: IBlog }>)
        .map((item) => item.post)
        .filter(Boolean)
    : [];

  const total = (data?.meta?.total as number | undefined) ?? blogs.length;

  return <BookmarksList initialBlogs={blogs} total={total} />;
}
