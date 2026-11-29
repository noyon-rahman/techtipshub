import MessagesInbox from "@/components/admin/messages-inbox";
import AdminPageHeader from "@/components/kit/page-header";
import AdminPageSpinner from "@/components/shell/admin-page-spinner";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import { adminMessagesOptions } from "@/queries/admin";
import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import { z } from "zod";

const messagesSearch = z.object({
  page: z.number().int().min(1).catch(1),
  limit: z.number().int().min(1).max(100).catch(20),
  searchTerm: z.string().optional(),
  status: z.enum(["new", "read", "archived", "all"]).catch("all"),
  /** Deep-link to a specific message from an email notification. */
  message: z.string().max(64).optional(),
});

export const Route = createFileRoute("/_shell/messages")({
  validateSearch: messagesSearch,
  loaderDeps: ({ search: { page, limit, searchTerm, status } }) => ({
    page,
    limit,
    searchTerm,
    status,
  }),
  loader: ({ context: { queryClient }, deps }) =>
    void queryClient.prefetchQuery(adminMessagesOptions(deps)),
  component: MessagesPage,
});

function MessagesBody() {
  const { message: raw } = Route.useSearch();
  const initialMessageId =
    raw && raw.length > 0 && raw.length <= 64 ? raw : undefined;

  return <MessagesInbox initialMessageId={initialMessageId} />;
}

function MessagesPage() {
  useAdminTitle("Messages");

  return (
    <div>
      <AdminPageHeader
        title="Messages"
        description="Everything visitors send through the contact form. Read a message, reply to it from your own mail app, then move it out of the unread pile."
        actions={
          <a
            href="/activity"
            className="inline-flex min-h-11 items-center rounded-[6px] border border-default-300 px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:min-h-9"
          >
            Activity log
          </a>
        }
      />
      <Suspense fallback={<AdminPageSpinner label="Loading the inbox" />}>
        <MessagesBody />
      </Suspense>
    </div>
  );
}
