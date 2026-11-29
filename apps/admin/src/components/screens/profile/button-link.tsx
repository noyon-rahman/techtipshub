import { button as buttonStyles, type ButtonVariantProps } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

interface IProps extends Omit<
  ButtonVariantProps,
  "disableRipple" | "disableAnimation"
> {
  href: string;
  /** The public site is another origin, so that address is a plain anchor. */
  external?: boolean;
  children: ReactNode;
  startContent?: ReactNode;
  endContent?: ReactNode;
  className?: string;
  /** Stretch to the container width, matching HeroUI's `fullWidth`. */
  fullWidth?: boolean;
  size?: "sm" | "md" | "lg";
}

/**
 * A link drawn with the button recipe.
 *
 * The profile page uses it where the site navigates to another screen: the
 * article list's actions and the failure card. The recipe is read from the same
 * theme HeroUI's Button uses, so the shape matches a button exactly.
 */
const ButtonLink = ({
  href,
  external = false,
  children,
  startContent,
  endContent,
  className = "",
  fullWidth = false,
  size = "md",
  ...variantProps
}: IProps) => {
  const { variant, ...rest } = variantProps;
  const secondary = variant === "bordered";
  const recipeProps: Parameters<typeof buttonStyles>[0] = secondary
    ? { radius: "lg", variant: "bordered", color: "default" }
    : { radius: "lg", color: "primary", ...rest };

  const classes = `${buttonStyles(recipeProps)} ${fullWidth ? "w-full" : ""} inline-flex items-center justify-center gap-2 ${
    size === "sm"
      ? "px-3 py-2 text-sm"
      : size === "lg"
        ? "px-6 py-3 text-base"
        : "px-4 py-2.5 text-sm"
  } font-semibold ${
    secondary
      ? "border border-default-300 text-foreground hover:bg-default-100"
      : ""
  } ${className}`;

  const inner = (
    <>
      {startContent}
      {children}
      {endContent}
    </>
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
      >
        {inner}
      </a>
    );
  }

  return (
    <Link to={href} className={classes}>
      {inner}
    </Link>
  );
};

export default ButtonLink;
