import { useState, type FormEvent } from "react";
import {
  createFileRoute,
  isRedirect,
  redirect,
  useNavigate,
} from "@tanstack/react-router";
import { Button, Input, Spinner } from "@heroui/react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { LogoMark } from "@/components/logo";
import { ApiError } from "@/lib/api";
import { loginSearchSchema } from "@/lib/search";
import {
  forgetPassword,
  isAdmin,
  readSession,
  sessionKey,
  signIn,
  signOut,
} from "@/lib/session";
import { queryClient } from "@/providers/app-providers";

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  /*
   * An admin who is already signed in does not need this screen. A failure to
   * ask is not a reason to hide the form: only a redirect is rethrown, so an
   * API that is down still shows a sign-in field rather than an error page.
   */
  beforeLoad: async () => {
    try {
      const user = await readSession();
      if (isAdmin(user)) throw redirect({ to: "/dashboard" });
    } catch (error) {
      if (isRedirect(error)) throw error;
    }
  },
  component: LoginPage,
});

/**
 * Which addresses this screen will send an admin back to.
 *
 * A redirect is taken from the URL, so it is checked against the routes that
 * exist instead of being navigated to as given: otherwise a shared link could
 * carry any address at all.
 */
const ALLOWED_REDIRECTS = ["/dashboard", "/articles", "/members"] as const;

type TAllowedRedirect = (typeof ALLOWED_REDIRECTS)[number];

const isAllowedRedirect = (value?: string): value is TAllowedRedirect =>
  ALLOWED_REDIRECTS.includes(value as TAllowedRedirect);

function LoginPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(
    search.reason === "not-admin"
      ? "That account is not an administrator, so it cannot open the panel."
      : null,
  );
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setFailure(null);

    try {
      const user = await signIn(email.trim(), password);

      if (!isAdmin(user)) {
        await signOut();
        setFailure(
          "That account is not an administrator, so it cannot open the panel.",
        );
        return;
      }

      queryClient.setQueryData(sessionKey, user);
      await navigate({
        to: isAllowedRedirect(search.redirect) ? search.redirect : "/dashboard",
      });
    } catch (error) {
      setFailure(
        error instanceof ApiError
          ? error.message
          : "Sign-in did not go through. Try again.",
      );
    } finally {
      setPending(false);
    }
  };

  const submitForgot = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setFailure(null);

    try {
      await forgetPassword(forgotEmail.trim());
      setForgotSent(true);
    } catch (error) {
      setFailure(
        error instanceof ApiError
          ? error.message
          : "Could not send the reset link. Try again.",
      );
    } finally {
      setPending(false);
    }
  };

  const enterForgot = () => {
    setMode("forgot");
    setFailure(null);
    setForgotEmail(email);
    setForgotSent(false);
  };

  const backToLogin = () => {
    setMode("login");
    setFailure(null);
    setForgotSent(false);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-admin-paper">
      <main className="flex flex-1 items-center justify-center px-4 py-16 sm:py-20">
        <div className="w-full max-w-[22rem]">

          {/* Brand identity: logo mark + name + amber accent rule */}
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

          {mode === "login" ? (
            <>
              <div className="mb-5">
                <h1 className="font-[family-name:var(--type-editorial)] text-xl font-semibold tracking-[-0.02em] text-foreground">
                  Welcome back
                </h1>
                <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-default-600">
                  Administrator access only. Readers sign in on the site.
                </p>
              </div>

              <div className="rounded-[12px] border border-default/60 bg-content-1 p-7 shadow-[0_2px_12px_rgba(20,19,21,0.07)]">
                <form onSubmit={submit} className="flex flex-col gap-5">
                  <label className="flex flex-col gap-1.5">
                    <span className="tth-label">Email</span>
                    <Input
                      type="email"
                      name="email"
                      autoComplete="username"
                      isRequired
                      value={email}
                      onValueChange={setEmail}
                      placeholder="admin@techtipshub.com"
                      classNames={{ inputWrapper: "h-11 rounded-[8px]" }}
                    />
                  </label>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="tth-label">Password</span>
                      <button
                        type="button"
                        onClick={enterForgot}
                        className="text-[0.75rem] font-medium text-default-500 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-1 focus-visible:ring-offset-content-1 rounded-[4px]"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <Input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete="current-password"
                      isRequired
                      value={password}
                      onValueChange={setPassword}
                      placeholder="Your password"
                      classNames={{ inputWrapper: "h-11 rounded-[8px]" }}
                      endContent={
                        <button
                          type="button"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          onClick={() => setShowPassword((v) => !v)}
                          className="flex items-center text-default-400 transition-colors hover:text-default-600 focus-visible:outline-none"
                          tabIndex={-1}
                        >
                          {showPassword ? (
                            <FiEyeOff aria-hidden className="size-4" />
                          ) : (
                            <FiEye aria-hidden className="size-4" />
                          )}
                        </button>
                      }
                    />
                  </div>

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
                    isDisabled={isPending || !email || !password}
                    className="h-11 rounded-[8px] text-sm font-semibold"
                    startContent={isPending ? <Spinner size="sm" /> : undefined}
                  >
                    {isPending ? "Signing in..." : "Sign in to the panel"}
                  </Button>
                </form>
              </div>
            </>
          ) : (
            <>
              <div className="mb-5">
                <h1 className="font-[family-name:var(--type-editorial)] text-xl font-semibold tracking-[-0.02em] text-foreground">
                  Reset your password
                </h1>
                <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-default-600">
                  Enter your admin email and we'll send a reset link.
                </p>
              </div>

              <div className="rounded-[12px] border border-default/60 bg-content-1 p-7 shadow-[0_2px_12px_rgba(20,19,21,0.07)]">
                {forgotSent ? (
                  <div className="flex flex-col gap-5">
                    <p className="rounded-[8px] border border-success/30 bg-success/10 px-3.5 py-2.5 text-sm leading-relaxed text-success-700 dark:text-success-400">
                      Reset link sent to <strong>{forgotEmail}</strong>. Check your inbox.
                    </p>
                    <button
                      type="button"
                      onClick={backToLogin}
                      className="text-[0.8125rem] font-medium text-default-600 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-[4px]"
                    >
                      ← Back to sign in
                    </button>
                  </div>
                ) : (
                  <form onSubmit={submitForgot} className="flex flex-col gap-5">
                    <label className="flex flex-col gap-1.5">
                      <span className="tth-label">Email</span>
                      <Input
                        type="email"
                        name="email"
                        autoComplete="email"
                        isRequired
                        value={forgotEmail}
                        onValueChange={setForgotEmail}
                        placeholder="admin@techtipshub.com"
                        classNames={{ inputWrapper: "h-11 rounded-[8px]" }}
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
                      isDisabled={isPending || !forgotEmail}
                      className="h-11 rounded-[8px] text-sm font-semibold"
                      startContent={isPending ? <Spinner size="sm" /> : undefined}
                    >
                      {isPending ? "Sending..." : "Send reset link"}
                    </Button>

                    <button
                      type="button"
                      onClick={backToLogin}
                      className="text-[0.8125rem] font-medium text-default-600 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-[4px]"
                    >
                      ← Back to sign in
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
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
