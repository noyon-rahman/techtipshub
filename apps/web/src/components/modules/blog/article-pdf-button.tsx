"use client";

import { useMemberArticleContent } from "@/components/modules/blog/article-access";
import { siteConfig } from "@/config/site";
import { toast } from "@/lib/toast";
import type { IBlog } from "@/types";
import { Button, Spinner } from "@heroui/react";
import { useState } from "react";
import { FiDownload } from "react-icons/fi";

/**
 * Download the article as a PDF.
 *
 * Nothing is built until the press: the old `PDFDownloadLink` rendered a whole
 * document in every reader's browser as soon as it mounted. A members-only
 * article is printed from the body the reader's session fetched, never from
 * the preview the page carries.
 */
const ArticlePdfButton = ({
  blog,
  iconOnly = false,
  className,
}: {
  blog: IBlog;
  iconOnly?: boolean;
  className?: string;
}) => {
  const [busy, setBusy] = useState(false);
  const memberContent = useMemberArticleContent(blog.slug);
  const isPublic = blog.access === "public";
  const content = isPublic ? blog.content : memberContent;

  const download = async () => {
    if (busy || !content) return;
    setBusy(true);
    const id = "article-pdf";
    toast.loading("Preparing the PDF…", { id });
    try {
      const { downloadArticlePdf } = await import("@/lib/article-pdf");
      await downloadArticlePdf({
        blog,
        content,
        siteName: siteConfig.name,
        siteUrl: siteConfig.url,
      });
      toast.success("PDF downloaded.", { id });
    } catch {
      toast.error("The PDF could not be made. Try again in a moment.", { id });
    } finally {
      setBusy(false);
    }
  };

  if (iconOnly) {
    return (
      <Button
        isIconOnly
        size="sm"
        radius="sm"
        variant="light"
        aria-label={busy ? "Preparing the PDF" : "Download as PDF"}
        title="Download as PDF"
        isDisabled={!content}
        onPress={download}
        className={`text-default-600 ${className ?? ""}`}
      >
        {busy ? (
          <Spinner size="sm" color="current" />
        ) : (
          <FiDownload aria-hidden className="size-[1.05rem]" />
        )}
      </Button>
    );
  }

  return (
    <Button
      radius="lg"
      variant="light"
      size="sm"
      isDisabled={!content}
      isLoading={busy}
      onPress={download}
      startContent={busy ? null : <FiDownload aria-hidden className="size-4" />}
      className={className}
    >
      {busy ? "Preparing…" : "PDF"}
    </Button>
  );
};

export default ArticlePdfButton;
