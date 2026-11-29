import Container from "@/components/ui/container";
import Link from "next/link";
import type { ReactNode } from "react";
import { BiCheck } from "react-icons/bi";
import { HiOutlineArrowLeft } from "react-icons/hi2";

interface IProps {
  /** Eyebrow above the heading, e.g. "Account". */
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  /** Bottom row, usually "Don't have an account? Sign up". */
  footer?: ReactNode;
  /** The points listed beside the form on wide screens. */
  points?: { title: string; description: string }[];
  /** Heading above the value points panel. Defaults to "What you get". */
  panelTitle?: string;
}

/**
 * Shared shell for login, sign up and password reset.
 *
 * Form on the left, a quiet value panel on the right - full width on the page
 * rather than a floating card, so it reads as part of the site.
 *
 * The split is deliberately measured rather than even: the form column is
 * capped near a comfortable field width and the panel is padded well clear of
 * the divider. The earlier version pinned the panel's text to the rule and let
 * the form float in the left third of a wide screen; here the two columns are
 * centred as a pair at a fixed gap.
 */
const AuthShell = ({
  eyebrow,
  title,
  description,
  children,
  footer,
  points = [],
  panelTitle = "What you get",
}: IProps) => {
  return (
    <main>
      <Container>
        <div className="grid gap-12 py-10 sm:py-14 lg:grid-cols-[minmax(0,26rem)_minmax(0,22rem)] lg:justify-center lg:gap-16 lg:py-20 xl:gap-20">
          {/* Form column */}
          <div className="min-w-0">
            <Link
              href="/"
              className="mb-8 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-default-600 transition-colors hover:text-primary-accessible"
            >
              <HiOutlineArrowLeft aria-hidden className="size-3.5" />
              Back to the feed
            </Link>

            <p className="tth-label text-primary-accessible">{eyebrow}</p>
            <h1 className="mt-3 text-pretty font-[family-name:var(--type-editorial)] text-3xl font-semibold leading-[1.1] tracking-[-0.01em] md:text-[2.5rem]">
              {title}
            </h1>
            <p className="mt-3 leading-relaxed text-default-600">
              {description}
            </p>

            <div className="mt-8 border-t border-default/40 pt-7">{children}</div>

            {footer && (
              <div className="mt-7 text-sm text-default-600">{footer}</div>
            )}
          </div>

          {/* Support panel */}
          {points.length > 0 && (
            <aside className="lg:border-l lg:border-default/60 lg:pl-14 xl:pl-20">
              <div className="lg:sticky lg:top-[calc(var(--header-height)+4rem)]">
                <h2 className="tth-label text-primary-accessible">{panelTitle}</h2>
                <ul className="mt-5 space-y-5">
                  {points.map((point) => (
                    <li key={point.title} className="flex gap-3">
                      <BiCheck
                        aria-hidden
                        className="mt-0.5 size-4 shrink-0 text-primary-accessible"
                      />
                      <div>
                        <p className="text-sm font-semibold">{point.title}</p>
                        <p className="mt-0.5 text-sm leading-relaxed text-default-600">
                          {point.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                <p className="mt-8 border-t border-default/60 pt-5 text-sm leading-relaxed text-default-600">
                  Questions? Read the{" "}
                  <Link
                    href="/community-guidelines"
                    className="font-medium text-primary-accessible underline-offset-4 hover:underline"
                  >
                    community guidelines
                  </Link>{" "}
                  or{" "}
                  <Link
                    href="/contact"
                    className="font-medium text-primary-accessible underline-offset-4 hover:underline"
                  >
                    get in touch
                  </Link>
                  .
                </p>
              </div>
            </aside>
          )}
        </div>
      </Container>
    </main>
  );
};

export default AuthShell;
