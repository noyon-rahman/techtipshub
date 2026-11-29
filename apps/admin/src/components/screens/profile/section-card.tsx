import type { ReactNode } from "react";

interface IProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  /** Remove the inner padding when the child manages its own (e.g. tables). */
  flush?: boolean;
  footer?: ReactNode;
  className?: string;
}

/**
 * The titled panel the article list sits in.
 *
 * Ported from the web admin kit so the profile page keeps the same paper, the
 * same hairline and the same header rhythm as the rest of the shell.
 */
const SectionCard = ({
  title,
  description,
  action,
  children,
  flush = false,
  footer,
  className = "",
}: IProps) => {
  return (
    <section
      className={`overflow-hidden rounded-xl border border-default/60 bg-content-1 shadow-[0_1px_2px_rgba(20,19,21,0.04)] dark:shadow-none ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-default/60 px-4 py-3 sm:px-5 sm:py-3.5">
        <div className="min-w-0">
          <h2 className="font-[family-name:var(--type-editorial)] text-base font-semibold tracking-[-0.01em]">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 max-w-[62ch] text-xs leading-relaxed text-default-600">
              {description}
            </p>
          )}
        </div>
        {action && (
          <div className="flex shrink-0 items-center gap-2">{action}</div>
        )}
      </div>

      <div className={flush ? "" : "p-4 sm:p-5"}>{children}</div>

      {footer && (
        <div className="border-t border-default/60 bg-default-50/40 px-4 py-2.5 text-xs text-default-600 sm:px-5">
          {footer}
        </div>
      )}
    </section>
  );
};

export default SectionCard;
