"use client";

import { resolveArticleAccess } from "@/services/blog/article-access";
import { useEffect, useState, useSyncExternalStore } from "react";

const READY_EVENT = "tth:article-access";

export type ArticleAccessState = "member" | "guest";

interface ArticleAccessAnswer {
  slug: string;
  view: ArticleAccessState;
  /** The full body, only for "member". */
  content?: string;
}

// The current page's answer, read through `useSyncExternalStore`.
let lastAnswer: ArticleAccessAnswer | undefined;

/**
 * Which half of a prerendered article is visible.
 *
 * The document is cached and served to everyone, so it only carries the preview
 * with the members prompt. This component asks the server action for the full
 * body with the reader's own token, and shows it when the API sends it.
 *
 * Until that answer lands neither half is shown. The prompt is the conservative
 * default for a document nobody has asked about - CSS shows it when scripting
 * never runs - but it is the wrong thing to show a member, and it was being
 * shown to every member on every cold load for the length of the round trip.
 *
 * The visible half is keyed on `data-article-view` on the article container
 * (see the article access rules in `globals.css`); `MemberArticleBody` renders
 * the body that arrives with the answer.
 */
const ArticleAccess = ({ slug }: { slug: string }) => {
  const [state, setState] = useState<ArticleAccessState>("guest");

  useEffect(() => {
    const container = document.querySelector<HTMLElement>(
      "[data-article-access]",
    );
    if (!container) return;

    // Before the answer arrives neither column is shown. The prompt is the safe
    // default for a document nobody has asked about, but showing it to a member
    // and then swapping it for the body is exactly the flash being fixed: the
    // header and byline stay, and the body area opens when the check answers.
    container.setAttribute("data-article-waiting", "");

    // Once the body is shown it stays: the reader has been given it, and a
    // later answer must not take it away and restore the prompt.
    let shown: ArticleAccessState | undefined;
    lastAnswer = undefined;

    const setView = (answer: ArticleAccessAnswer) => {
      if (shown === "member") return;
      if (shown === answer.view) return;

      shown = answer.view;
      lastAnswer = answer;
      container.removeAttribute("data-article-waiting");
      container.setAttribute("data-article-view", answer.view);
      setState(answer.view);
      window.dispatchEvent(
        new CustomEvent<ArticleAccessAnswer>(READY_EVENT, { detail: answer }),
      );
    };

    // The check restarts with every effect run, including the second one React
    // makes on mount in development, so an abandoned run can never leave the
    // page waiting.
    resolveArticleAccess(slug)
      .then(({ canRead, content }) =>
        setView(
          canRead && content !== undefined
            ? { slug, view: "member", content }
            : { slug, view: "guest" },
        ),
      )
      // The check never answered: the prompt, never the body.
      .catch(() => setView({ slug, view: "guest" }));

    // Leaving the article drops its answer, so the next page starts clean.
    return () => {
      lastAnswer = undefined;
    };
  }, [slug]);

  return <span hidden aria-hidden data-article-access-for={state} />;
};

const subscribe = (onChange: () => void) => {
  window.addEventListener(READY_EVENT, onChange);
  return () => window.removeEventListener(READY_EVENT, onChange);
};

const useArticleAnswer = () =>
  useSyncExternalStore(
    subscribe,
    () => lastAnswer,
    () => undefined,
  );

/** False until the reader is confirmed, so a guest requests no in-article ad. */
export const useCanReadArticle = () => useArticleAnswer()?.view === "member";

/** The full body once the reader is confirmed, otherwise undefined. */
export const useMemberArticleContent = (slug: string) => {
  const answer = useArticleAnswer();
  return answer?.view === "member" && answer.slug === slug
    ? answer.content
    : undefined;
};

export default ArticleAccess;
