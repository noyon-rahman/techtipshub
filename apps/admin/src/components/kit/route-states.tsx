import { Button, Spinner } from "@heroui/react";
import { Link, type ErrorComponentProps } from "@tanstack/react-router";
import { MdOutlineDashboard } from "react-icons/md";

/**
 * The three states every route needs and none of them should invent: waiting,
 * failed, and a address that is not part of the panel. Each one says what
 * happened and offers the one action that helps.
 */

export const RouteSpinner = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <p
      role="status"
      className="flex items-center gap-3 text-sm text-default-600"
    >
      <Spinner size="sm" />
      Loading this screen
    </p>
  </div>
);

export const RouteError = ({ error, reset }: ErrorComponentProps) => {
  const message =
    error instanceof Error
      ? error.message
      : "The screen failed for a reason it could not describe.";

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center text-center">
      <p className="font-[family-name:var(--type-editorial)] text-xl font-semibold tracking-[-0.015em]">
        This screen did not load
      </p>
      <p className="mt-2 text-sm leading-relaxed text-default-600">
        {message || "The API did not answer."}
      </p>
      <Button className="mt-5" color="primary" onPress={reset}>
        Try again
      </Button>
    </div>
  );
};

export const RouteNotFound = () => (
  <div className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center text-center">
    <p className="font-[family-name:var(--type-editorial)] text-xl font-semibold tracking-[-0.015em]">
      No screen at that address
    </p>
    <p className="mt-2 text-sm leading-relaxed text-default-600">
      The admin panel does not have a page here. The dashboard lists everything
      it does have.
    </p>
    <Link
      to="/dashboard"
      className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-[6px] border border-default-200 px-3.5 text-sm font-medium text-foreground transition-colors hover:border-default-300 hover:bg-default-100"
    >
      <MdOutlineDashboard aria-hidden className="size-4" />
      Go to the dashboard
    </Link>
  </div>
);

/** A grid of placeholder tiles, so the dashboard does not jump when it lands. */
export const StatTileSkeleton = () => (
  <div
    aria-hidden
    className="h-[7.5rem] animate-pulse rounded-xl border border-default/60 bg-content-1 p-4 sm:p-5"
  >
    <div className="h-3 w-24 rounded bg-default-200" />
    <div className="mt-3 h-8 w-20 rounded bg-default-200" />
  </div>
);
