"use client";

import MemberAdSlot from "@/components/adsense/member-ad-slot";
import { useMemberArticleContent } from "@/components/modules/blog/article-access";
import { splitAfterIntro } from "@/components/modules/blog/split-article-intro";

/**
 * The body of a members-only article, rendered once `ArticleAccess` has it.
 * The in-article ad sits after the opening paragraph, as on a public article.
 */
const MemberArticleBody = ({ slug }: { slug: string }) => {
  const content = useMemberArticleContent(slug);
  if (content === undefined) return null;

  const introSplit = splitAfterIntro(content);

  if (!introSplit) {
    return (
      <>
        <div
          className="tth-article mt-10 print:mt-0"
          dangerouslySetInnerHTML={{ __html: content }}
        />
        <MemberAdSlot
          variant="inArticle"
          placement="article-after-intro"
          className="mt-10 print:hidden"
        />
      </>
    );
  }

  return (
    <>
      <div
        className="tth-article mt-10 print:mt-0"
        dangerouslySetInnerHTML={{ __html: introSplit[0] }}
      />
      <MemberAdSlot
        variant="inArticle"
        placement="article-after-intro"
        className="mt-10 print:hidden"
      />
      <div
        className="tth-article tth-article-continued"
        dangerouslySetInnerHTML={{ __html: introSplit[1] }}
      />
    </>
  );
};

export default MemberArticleBody;
