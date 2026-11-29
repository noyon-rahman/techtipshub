"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { HiFire, HiOutlineFire } from "react-icons/hi2";
import { readInterestsAction } from "@/services/reader/actions";
import { getMyFollowing } from "@/services/user";
import {
  followingPath,
  ownProfilePath,
  publicProfilePath,
} from "@/lib/blog-routes";
import { searchFilterPath } from "@/lib/feed-routes";
import { useStreak } from "@/hooks/streak.hook";
import { useStreakPanel } from "@/components/modules/streak/streak-panel-store";
import UserAvatar from "@/components/ui/user-avatar";
import { browseHref } from "../right-sidebar/category-list";

const FOLLOWING_SHOWN = 5;

/** Five minutes: topics and follows change on purpose, not while reading. */
const MEMBER_STALE_MS = 5 * 60 * 1000;

const sectionLink =
  "rounded text-xs font-medium text-primary-accessible underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

const rowLink =
  "flex min-h-9 items-center gap-2.5 rounded-[6px] px-3 text-sm text-default-700 transition-colors hover:bg-default-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

const SectionHeading = ({
  id,
  title,
  action,
}: {
  id: string;
  title: string;
  action?: React.ReactNode;
}) => (
  <div className="mb-1.5 flex items-baseline justify-between gap-2 px-3">
    <p id={id} className="tth-label-sm">
      {title}
    </p>
    {action}
  </div>
);

/**
 * The categories the member picked. Each opens its category page; "Change"
 * opens the profile editor on the picker. Nothing is drawn until the answer
 * arrives, and nothing if it fails: a rail that says "no topics" because a
 * request dropped would be telling the member something untrue.
 */
export const RailTopics = () => {
  const topics = useQuery({
    queryKey: ["RAIL", "topics"],
    queryFn: async () => {
      const body = await readInterestsAction();
      if (!body?.success || !body.data) throw new Error("Topics did not load");
      return body.data.names;
    },
    staleTime: MEMBER_STALE_MS,
    retry: 0,
  });

  if (!topics.data) return null;
  const names = topics.data;

  return (
    <nav
      aria-labelledby="rail-topics-title"
      className="mt-5 border-t border-default/60 pt-5"
    >
      <SectionHeading
        id="rail-topics-title"
        title="Your topics"
        action={
          <Link href={`${ownProfilePath}#topics`} className={sectionLink}>
            {names.length > 0 ? "Change" : "Choose"}
          </Link>
        }
      />
      {names.length === 0 ? (
        <p className="px-3 text-sm leading-relaxed text-default-600">
          Pick topics and the feed leads with them.
        </p>
      ) : (
        <ul className="space-y-0.5">
          {names.map((name) => (
            <li key={name}>
              <Link href={browseHref({ name })} className={rowLink}>
                <span
                  aria-hidden
                  className="text-xs font-medium text-default-500"
                >
                  #
                </span>
                <span className="truncate">{name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
};

/**
 * The first few people the member follows, with a link to the whole list when
 * there are more. An empty list points at people search, which is where a
 * member finds someone to follow.
 */
export const RailFollowing = ({ username }: { username: string }) => {
  const following = useQuery({
    queryKey: ["RAIL", "following"],
    queryFn: async () => {
      const body = await getMyFollowing(FOLLOWING_SHOWN);
      if (!body?.success || !body.data) {
        throw new Error("Following did not load");
      }
      return body.data;
    },
    staleTime: MEMBER_STALE_MS,
    retry: 0,
  });

  if (!following.data) return null;
  const { writers, total } = following.data;

  return (
    <nav
      aria-labelledby="rail-following-title"
      className="mt-5 border-t border-default/60 pt-5"
    >
      <SectionHeading
        id="rail-following-title"
        title="Following"
        action={
          total > writers.length ? (
            <Link href={followingPath(username)} className={sectionLink}>
              All {total}
            </Link>
          ) : undefined
        }
      />
      {writers.length === 0 ? (
        <p className="px-3 text-sm leading-relaxed text-default-600">
          Nobody yet.{" "}
          <Link href={searchFilterPath(null, "people")} className={sectionLink}>
            Find writers
          </Link>
        </p>
      ) : (
        <ul className="space-y-0.5">
          {writers.map((writer) => (
            <li key={writer._id}>
              <Link
                href={publicProfilePath(writer.username)}
                className={rowLink}
              >
                <UserAvatar
                  className="size-6 shrink-0"
                  src={writer.profilePicture}
                  name={writer.fullName}
                  showFallback
                />
                <span className="truncate">{writer.fullName}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
};

/**
 * The member's streak in one row, above their profile. It reads the header's
 * own cached answer (same query), so it costs no request, and it opens the
 * same panel the header button does.
 */
export const RailStreak = () => {
  const streak = useStreak(true);
  const setOpen = useStreakPanel((panel) => panel.setOpen);
  const state = streak.data;
  if (!state) return null;

  const alive = state.current > 0;
  const status = state.todayCounted
    ? "Today counts"
    : state.atRisk
      ? "Visit today to keep it"
      : "Start today";

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => setOpen(true)}
      className="flex w-full items-center gap-3 rounded-[6px] px-2 py-2 text-left transition-colors hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-[6px] border border-default/60"
      >
        {alive ? (
          <HiFire className="size-4 text-primary-accessible" />
        ) : (
          <HiOutlineFire className="size-4 text-default-600" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold tabular-nums text-foreground">
          {state.current}-day streak
        </span>
        <span className="block truncate text-xs text-default-600">
          {status} · {state.points.toLocaleString()} points
        </span>
      </span>
    </button>
  );
};
