import type { ReactNode } from "react";
import { HeroUIProvider } from "@heroui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { ApiError } from "@/lib/api";

/**
 * Query defaults for an admin app: a screen is expected to be current when it
 * is opened, so the window is short, and only a failure worth retrying is
 * retried. A 4xx is the API's answer, not a hiccup, so retrying it only delays
 * the message the admin needs to read.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status && error.status < 500) {
          return false;
        }

        return failureCount < 1;
      },
    },
  },
});

/** Sonner needs the resolved theme to match the shell; it does not read ours. */
const ThemedToaster = () => {
  const { resolvedTheme } = useTheme();

  return (
    <Toaster
      theme={resolvedTheme === "light" ? "light" : "dark"}
      position="bottom-right"
      closeButton
      richColors
    />
  );
};

export const AppProviders = ({ children }: { children: ReactNode }) => (
  <ThemeProvider
    attribute="class"
    defaultTheme="dark"
    enableSystem={false}
    disableTransitionOnChange
  >
    <HeroUIProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <ThemedToaster />
      </QueryClientProvider>
    </HeroUIProvider>
  </ThemeProvider>
);
