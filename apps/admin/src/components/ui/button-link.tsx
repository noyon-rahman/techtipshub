import { button as buttonStyles, type ButtonVariantProps } from "@heroui/theme";
import Link from "@/lib/next/link";
import type { MouseEvent, ReactNode } from "react";

interface IProps
  extends Omit<ButtonVariantProps, "disableRipple" | "disableAnimation"> {
  href: string;
  children: ReactNode;
  startContent?: ReactNode;
  endContent?: ReactNode;
  className?: string;
  fullWidth?: boolean;
  size?: "sm" | "md" | "lg";
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  hasPopup?: boolean;
  isExpanded?: boolean;
  /** Open target="_blank" with rel="noopener noreferrer". */
  external?: boolean;
}

const ButtonLink = ({
  href,
  children,
  startContent,
  endContent,
  className = "",
  fullWidth = false,
  size = "md",
  onClick,
  hasPopup = false,
  isExpanded,
  external,
  ...variantProps
}: IProps) => {
  const { variant, ...rest } = variantProps;
  const secondary = variant === "bordered";
  const recipeProps: Parameters<typeof buttonStyles>[0] = secondary
    ? { radius: "lg", variant: "bordered", color: "default" }
    : { radius: "lg", color: "primary", ...rest };

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-haspopup={hasPopup ? "dialog" : undefined}
      aria-expanded={hasPopup ? isExpanded : undefined}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={`${buttonStyles(recipeProps)} ${fullWidth ? "w-full" : ""} inline-flex items-center justify-center gap-2 ${
        size === "sm"
          ? "px-3 py-2 text-sm"
          : size === "lg"
            ? "px-6 py-3 text-base"
            : "px-4 py-2.5 text-sm"
      } font-semibold ${
        secondary
          ? "border border-default-300 text-foreground hover:bg-default-100"
          : ""
      } ${className}`}
    >
      {startContent}
      {children}
      {endContent}
    </Link>
  );
};

export default ButtonLink;
