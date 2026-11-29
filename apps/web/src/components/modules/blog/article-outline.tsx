"use client";

import { focusRing } from "@/lib/focus-ring";
import { toast } from "@/lib/toast";
import { cn } from "@heroui/react";
import { useEffect, useSyncExternalStore } from "react";

export interface IOutlineHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

/**
 * The article's headings, for the reading bar's section switch. The body is
 * HTML from the editor and,
 * on a members-only article, arrives after hydration, so the list is read from
 * the DOM rather than from props.
 */
let headings: IOutlineHeading[] = [];
let activeId: string | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((notify) => notify());
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

export const useOutline = () =>
  useSyncExternalStore(
    subscribe,
    () => headings,
    () => headings,
  );

export const useActiveHeading = () =>
  useSyncExternalStore(
    subscribe,
    () => activeId,
    () => null,
  );

/** Contents only earn their space on an article with real sections. */
export const MIN_OUTLINE = 3;

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    // Keep letters of any script, so a Bangla heading still gets a readable id.
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "section";

/** Only the column the reader can see: a guest's preview and a member's body share the page. */
const visibleBodies = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>(".tth-article")).filter(
    (el) => el.offsetParent !== null,
  );

const CopyIcon = `<svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

/**
 * Give each code block a header with its language and a copy button.
 *
 * The block is wrapped rather than given an absolute button: `pre` scrolls
 * sideways, and a button inside it would scroll away with a long line.
 */
const enhanceCode = (body: HTMLElement) => {
  body.querySelectorAll<HTMLPreElement>("pre").forEach((pre) => {
    if (pre.parentElement?.classList.contains("tth-code")) return;

    const code = pre.querySelector("code");
    const language = code?.className.match(/language-([\w+#-]+)/)?.[1];

    const wrap = document.createElement("div");
    wrap.className = "tth-code";
    const bar = document.createElement("div");
    bar.className = "tth-code-bar";

    const label = document.createElement("span");
    label.textContent =
      language && language !== "plaintext" ? language : "code";
    bar.appendChild(label);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "tth-code-copy";
    button.innerHTML = `${CopyIcon}<span>Copy</span>`;
    button.setAttribute("aria-label", "Copy code");
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText((code ?? pre).textContent ?? "");
        const text = button.querySelector("span");
        if (text) text.textContent = "Copied";
        window.setTimeout(() => {
          if (text) text.textContent = "Copy";
        }, 2000);
      } catch {
        toast.error("The code could not be copied.", { id: "code-copy" });
      }
    });
    bar.appendChild(button);

    pre.replaceWith(wrap);
    wrap.append(bar, pre);
  });
};

/** Ids and "#" links on h2/h3, and the list the contents draw. */
const enhanceHeadings = (bodies: HTMLElement[]) => {
  const used = new Set<string>();
  const found: IOutlineHeading[] = [];

  bodies.forEach((body) =>
    body.querySelectorAll<HTMLHeadingElement>("h2, h3").forEach((heading) => {
      // The "#" link is appended last, so it is the tail of the text.
      const anchorText = heading.querySelector(
        ":scope > .tth-heading-anchor",
      )?.textContent;
      const raw = heading.textContent ?? "";
      const text = (
        anchorText ? raw.slice(0, raw.length - anchorText.length) : raw
      ).trim();
      if (!text) return;

      let id = heading.id || slugify(text);
      let n = 2;
      while (used.has(id)) id = `${slugify(text)}-${n++}`;
      used.add(id);
      heading.id = id;

      if (!heading.querySelector(":scope > .tth-heading-anchor")) {
        const anchor = document.createElement("a");
        anchor.href = `#${id}`;
        anchor.className = "tth-heading-anchor";
        anchor.textContent = "#";
        anchor.setAttribute("aria-label", `Link to “${text}”`);
        heading.appendChild(anchor);
      } else {
        heading
          .querySelector<HTMLAnchorElement>(":scope > .tth-heading-anchor")
          ?.setAttribute("href", `#${id}`);
      }

      found.push({ id, text, level: heading.tagName === "H3" ? 3 : 2 });
    }),
  );

  return found;
};

const sameOutline = (a: IOutlineHeading[], b: IOutlineHeading[]) =>
  a.length === b.length &&
  a.every((h, i) => h.id === b[i].id && h.text === b[i].text);

/**
 * Reads the article body once it is on screen (and again when a members-only
 * body arrives or the reader's view switches), then keeps the active section
 * in step with the scroll. Renders nothing itself.
 */
export const ArticleEnhancer = ({ rootId }: { rootId: string }) => {
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;

    let frame = 0;
    const scan = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        observer.disconnect();
        const bodies = visibleBodies(root);
        bodies.forEach(enhanceCode);
        const next = enhanceHeadings(bodies);
        if (!sameOutline(next, headings)) {
          headings = next;
          emit();
        }
        observe();
        updateActive();
      });
    };

    // The section whose heading most recently passed under the top bar.
    const updateActive = () => {
      // Site header (64px) plus the reading bar (48px), with a little room.
      const offset = 128;
      let current: string | null = null;
      for (const heading of headings) {
        const el = document.getElementById(heading.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top - offset <= 0) current = heading.id;
        else break;
      }
      if (current !== activeId) {
        activeId = current;
        emit();
      }
    };

    const observer = new MutationObserver(scan);
    const observe = () => {
      observer.observe(root, { childList: true, subtree: true });
      // The guest/member column is picked by an attribute on <html>.
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-article-view"],
      });
    };

    scan();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", scan);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", scan);
      headings = [];
      activeId = null;
      emit();
    };
  }, [rootId]);

  return null;
};

/** The contents list the reading bar opens. */
export const OutlineList = ({
  onNavigate,
  className,
}: {
  onNavigate?: () => void;
  className?: string;
}) => {
  const outline = useOutline();
  const active = useActiveHeading();

  return (
    <ol className={cn("space-y-0.5", className)}>
      {outline.map((heading) => {
        const isActive = heading.id === active;
        return (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              aria-current={isActive ? "location" : undefined}
              onClick={onNavigate}
              className={cn(
                "-ml-px block border-l py-1 text-[13px] leading-snug transition-colors",
                heading.level === 3 ? "pl-6" : "pl-3",
                isActive
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-default-600 hover:text-foreground",
                focusRing,
              )}
            >
              {heading.text}
            </a>
          </li>
        );
      })}
    </ol>
  );
};
