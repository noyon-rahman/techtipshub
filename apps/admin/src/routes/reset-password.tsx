import { useState, useEffect, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button, Input, Spinner } from "@heroui/react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { z } from "zod";
import { LogoMark } from "@/components/logo";
import { ApiError } from "@/lib/api";
import { resetPassword } from "@/lib/session";

const resetSearchSchema = z.object({
  email: z.string().optional(),
});

export const Route = createFileRoute("/reset-password")({
  validateSearch: resetSearchSchema,
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { email } = Route.useSearch();

  const [token, setToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isPending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    const match = hash.match(/[#&]token=([^&]+)/);
    setToken(match ? decodeURIComponent(match[1]) : null);
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirm) {
      setFailure("Passwords don't match.");
      return;
    }
    if (!token) {
      setFailure("Reset link is missing or incomplete. Request a new one.");
      return;
    }

    setPending(true);
    setFailure(null);

    try {
      await resetPassword(token, newPassword);
      setDone(true);
    } catch (error) {
      setFailure(
        error instanceof ApiError
          ? error.message
          : "Password reset did not go through. Try again.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-admin-paper">
      <main className="flex flex-1 items-center justify-center px-4 py-16 sm:py-20">
        <div className="w-full max-w-[22rem]">

          <div className="mb-10 flex flex-col items-center text-center">
            <LogoMark size="lg" className="text-primary-400" />
            <div className="mt-4 flex flex-col gap-0.5">
              <span className="font-[family-name:var(--type-editorial)] text-[1.5rem] font-bold leading-none tracking-[-0.025em] text-foreground">
                TechTipsHub
              </span>
              <span className="text-[0.75rem] font-medium text-default-500">
                Admin panel
              </span>
            </div>
            <div className="mt-5 h-[2px] w-8 rounded-full bg-primary-400" />
          </div>

          <div className="mb-5">
            <h1 className="font-[family-name:var(--type-editorial)] text-xl font-semibold tracking-[-0.02em] text-foreground">
              Set a new password
            </h1>
            {email && (
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-default-600">
                Resetting password for <span className="font-medium text-foreground">{email}</span>.
              </p>
            )}
          </div>

          <div className="rounded-[12px] border border-default/60 bg-content-1 p-7 shadow-[0_2px_12px_rgba(20,19,21,0.07)]">
            {done ? (
              <div className="flex flex-col gap-5">
                <p className="rounded-[8px] border border-success/30 bg-success/10 px-3.5 py-2.5 text-sm leading-relaxed text-success-700 dark:text-success-400">
                  Password updated. You can sign in now.
                </p>
                <Link
                  to="/login"
                  className="text-[0.8125rem] font-medium text-default-600 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-[4px]"
                >
                  Go to sign in →
                </Link>
              </div>
            ) : !token ? (
              <div className="flex flex-col gap-5">
                <p
                  role="alert"
                  className="rounded-[8px] border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm leading-relaxed text-danger"
                >
                  This reset link is not valid or has expired. Request a new one from the sign-in page.
                </p>
                <Link
                  to="/login"
                  className="text-[0.8125rem] font-medium text-default-600 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-[4px]"
                >
                  ← Back to sign in
                </Link>
              </div>
            ) : (
              <form onSubmit={submit} className="flex flex-col gap-5">
                <label className="flex flex-col gap-1.5">
                  <span className="tth-label">New password</span>
                  <Input
                    type={showNew ? "text" : "password"}
                    name="newPassword"
                    autoComplete="new-password"
                    isRequired
                    value={newPassword}
                    onValueChange={setNewPassword}
                    placeholder="At least 8 characters"
                    classNames={{ inputWrapper: "h-11 rounded-[8px]" }}
                    endContent={
                      <button
                        type="button"
                        aria-label={showNew ? "Hide password" : "Show password"}
                        onClick={() => setShowNew((v) => !v)}
                        className="flex items-center text-default-400 transition-colors hover:text-default-600 focus-visible:outline-none"
                        tabIndex={-1}
                      >
                        {showNew ? (
                          <FiEyeOff aria-hidden className="size-4" />
                        ) : (
                          <FiEye aria-hidden className="size-4" />
                        )}
                      </button>
                    }
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="tth-label">Confirm password</span>
                  <Input
                    type={showConfirm ? "text" : "password"}
                    name="confirmPassword"
                    autoComplete="new-password"
                    isRequired
                    value={confirm}
                    onValueChange={setConfirm}
                    placeholder="Repeat the new password"
                    classNames={{ inputWrapper: "h-11 rounded-[8px]" }}
                    endContent={
                      <button
                        type="button"
                        aria-label={showConfirm ? "Hide password" : "Show password"}
                        onClick={() => setShowConfirm((v) => !v)}
                        className="flex items-center text-default-400 transition-colors hover:text-default-600 focus-visible:outline-none"
                        tabIndex={-1}
                      >
                        {showConfirm ? (
                          <FiEyeOff aria-hidden className="size-4" />
                        ) : (
                          <FiEye aria-hidden className="size-4" />
                        )}
                      </button>
                    }
                  />
                </label>

                {failure && (
                  <p
                    role="alert"
                    className="rounded-[8px] border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm leading-relaxed text-danger"
                  >
                    {failure}
                  </p>
                )}

                <Button
                  type="submit"
                  color="primary"
                  isDisabled={isPending || !newPassword || !confirm}
                  className="h-11 rounded-[8px] text-sm font-semibold"
                  startContent={isPending ? <Spinner size="sm" /> : undefined}
                >
                  {isPending ? "Updating..." : "Set new password"}
                </Button>

                <Link
                  to="/login"
                  className="text-[0.8125rem] font-medium text-default-600 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-[4px]"
                >
                  ← Back to sign in
                </Link>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="pb-8 text-center">
        <p className="text-xs text-default-500">
          The public site is a different app. This one only holds the panel.
        </p>
      </footer>
    </div>
  );
}
