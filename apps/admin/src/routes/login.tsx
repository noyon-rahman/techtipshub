import { useState, type FormEvent } from "react";
import {
  createFileRoute,
  isRedirect,
  redirect,
  useNavigate,
} from "@tanstack/react-router";
import { Button, Input, Spinner } from "@heroui/react";
import { ApiError } from "@/lib/api";
import { loginSearchSchema } from "@/lib/search";
import { isAdmin, readSession, signIn, signOut } from "@/lib/session";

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

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(
    search.reason === "not-admin"
      ? "That account is not an administrator, so it cannot open the panel."
      : null,
  );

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

  return (
    <div className="flex min-h-dvh flex-col bg-admin-paper">
      <header className="flex h-14 items-center px-4 sm:px-6">
        <span className="flex flex-col leading-none">
          <span className="font-[family-name:var(--type-editorial)] text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
            TechTipsHub
          </span>
          <span className="mt-1 text-[0.6875rem] font-medium text-default-600">
            Admin panel
          </span>
        </span>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <h1 className="font-[family-name:var(--type-editorial)] text-2xl font-semibold tracking-[-0.02em]">
            Sign in to the panel
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-default-600">
            Only administrator accounts are accepted here. Readers sign in on
            the site.
          </p>

          <form onSubmit={submit} className="mt-7 flex flex-col gap-4">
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
                classNames={{ inputWrapper: "h-11 rounded-[6px]" }}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="tth-label">Password</span>
              <Input
                type="password"
                name="password"
                autoComplete="current-password"
                isRequired
                value={password}
                onValueChange={setPassword}
                placeholder="Your password"
                classNames={{ inputWrapper: "h-11 rounded-[6px]" }}
              />
            </label>

            {failure && (
              <p
                role="alert"
                className="rounded-[6px] border border-danger/30 bg-danger/10 px-3 py-2 text-sm leading-relaxed text-danger"
              >
                {failure}
              </p>
            )}

            <Button
              type="submit"
              color="primary"
              isDisabled={isPending || !email || !password}
              className="mt-1 h-11 rounded-[6px] text-sm font-medium"
              startContent={isPending ? <Spinner size="sm" /> : undefined}
            >
              {isPending ? "Signing in" : "Sign in"}
            </Button>
          </form>
        </div>
      </main>

      <footer className="px-4 py-5 sm:px-6">
        <p className="text-xs text-default-600">
          The public site is a different app. This one only holds the panel.
        </p>
      </footer>
    </div>
  );
}
