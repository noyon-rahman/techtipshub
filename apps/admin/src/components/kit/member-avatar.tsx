import { useState } from "react";

/**
 * A member's picture, or their initial when there is none or it fails.
 *
 * HeroUI's `Avatar` renders the `<img>` it is given and keeps it even when the
 * request fails, which leaves an empty circle: a stale or missing file reads
 * as a layout bug rather than as "this account has no photo". The fallback
 * here is drawn by this component, so the failure is handled once, in one
 * place, and the picture is decorative because the name always sits beside it.
 */
export default function MemberAvatar({
  src,
  name,
  className = "size-8",
}: {
  src?: string | null;
  name?: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;
  const initial = (name ?? "?").trim().charAt(0).toUpperCase() || "?";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-default text-[0.6875rem] font-medium text-default-700 ${className}`}
    >
      {showImage ? (
        <img
          src={src ?? undefined}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden>{initial}</span>
      )}
    </span>
  );
}
