import UserAvatar from "@/components/ui/user-avatar";
import { publicProfilePath } from "@/lib/blog-routes";
import { focusRing } from "@/lib/focus-ring";
import type { IPublicPerson } from "@techtipshub/shared";
import Link from "next/link";
import { FiArrowUpRight } from "react-icons/fi";

interface IProps {
  people: IPublicPerson[];
  /** Every person that matched, including rows not shown. */
  total: number;
  /** Where "See all" goes when more people matched than this file shows. */
  browseAllHref: string;
}

/**
 * The member matches for a search term.
 *
 * People are read from the authors the article search already returned, so a
 * search stays one request and no public member directory has to exist. Each
 * row opens the member's public profile.
 */
const SearchPeople = ({ people, total, browseAllHref }: IProps) => (
  <section aria-labelledby="search-people-title" className="mt-8">
    <div className="flex items-baseline justify-between gap-3">
      <h2 id="search-people-title" className="tth-label">
        People
      </h2>
      {total > people.length && (
        <Link
          href={browseAllHref}
          className="rounded text-xs font-medium text-primary-accessible underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          See all {total}
        </Link>
      )}
    </div>

    <ul className="mt-2 divide-y divide-default/60 overflow-hidden rounded-[10px] border border-default/60 bg-content-1 dark:bg-background">
      {people.map((person) => (
        <li key={person._id}>
          <Link
            href={publicProfilePath(person.username)}
            className={`flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-default-50 dark:hover:bg-default-100/40 ${focusRing}`}
          >
            <UserAvatar
              className="size-9 shrink-0"
              src={person.profilePicture}
              name={person.fullName}
              showFallback
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">
                {person.fullName || `@${person.username}`}
              </span>
              <span className="block truncate text-xs text-default-600">
                @{person.username}
              </span>
            </span>
            <FiArrowUpRight
              aria-hidden
              className="size-4 shrink-0 text-default-400"
            />
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

export default SearchPeople;
