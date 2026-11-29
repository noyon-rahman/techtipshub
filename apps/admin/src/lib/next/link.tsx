import { useRouter } from "@tanstack/react-router";
import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { hrefToString, toAppHref, type THrefInput } from "@/lib/route-map";

/**
 * `next/link` for the screens ported from the site.
 *
 * It takes the same `href` (a string or a URL object), translates a site admin
 * address to this app's route, and hands a plain left click to the router so
 * the shell is not reloaded. Modified clicks, middle clicks and `target`
 * links are left to the browser, the way an anchor behaves. The public site
 * is another origin, so its addresses are plain anchors.
 */
export interface ILinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: THrefInput;
  replace?: boolean;
  scroll?: boolean;
  prefetch?: boolean | null;
}

const isPlainClick = (event: MouseEvent<HTMLAnchorElement>) =>
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey;

const Link = forwardRef<HTMLAnchorElement, ILinkProps>(function Link(
  { href, replace, scroll = true, prefetch: _prefetch, onClick, target, ...rest },
  ref,
) {
  const router = useRouter();
  const { href: mapped, internal } = toAppHref(hrefToString(href));

  return (
    <a
      ref={ref}
      href={mapped}
      target={target}
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || !internal) return;
        if (!isPlainClick(event) || (target && target !== "_self")) return;
        if (mapped.startsWith("#")) return;

        event.preventDefault();
        void router.navigate({
          href: mapped,
          replace,
          resetScroll: scroll,
        });
      }}
    />
  );
});

export default Link;
