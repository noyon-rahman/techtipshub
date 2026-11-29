"use client";

import { focusRing } from "@/components/kit/tau";
import { useAdminMembers, useFoundMember } from "@/hooks/admin-members";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@heroui/react";
import { useState } from "react";
import { RiArrowDownSLine } from "react-icons/ri";

/** How many members one search offers. The list is searched on the server. */
const MEMBER_SEARCH_LIMIT = 20;

const nameOf = (member?: { fullName?: string; username?: string } | null) =>
  member?.fullName?.trim() || member?.username?.trim() || "Unnamed member";

interface IProps {
  /** The dimension being filtered, e.g. "Bookmarked by". */
  label: string;
  /** The member id held in the URL, or "" for no filter. */
  value: string;
  onChange: (memberId: string) => void;
  /** The first row, which clears the filter. */
  anyLabel: string;
}

/**
 * A member filter for the list toolbars: a select-shaped trigger that opens a
 * search over the member list.
 *
 * The list is searched on the server, so a member on page 40 is found as easily
 * as one on page 1. The panel is a portaled popover, so the list frame's
 * `overflow-hidden` cannot clip it. `value` is a member id held in the URL; an
 * empty value means no filter and the first row restores it.
 */
export const MemberFilter = ({ label, value, onChange, anyLabel }: IProps) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const members = useAdminMembers({
    limit: MEMBER_SEARCH_LIMIT,
    searchTerm: search.trim() || undefined,
  });
  const chosen = useFoundMember(value || undefined);

  const close = () => {
    setOpen(false);
    setSearch("");
  };

  const pick = (memberId: string) => {
    onChange(memberId);
    close();
  };

  const chosenName = nameOf(chosen.member);
  const triggerText = value
    ? `${label}: ${chosenName || (chosen.isLoading ? "Loading" : "Unavailable")}`
    : label;

  return (
    <Popover
      placement="bottom-end"
      showArrow={false}
      isOpen={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <PopoverTrigger>
        <Button
          variant="bordered"
          size="sm"
          radius="sm"
          aria-label={triggerText}
          className={`h-11 min-h-11 max-w-[15rem] min-w-0 justify-start border-default-200 bg-background px-2.5 text-sm font-normal sm:h-9 sm:min-h-9 ${
            value ? "text-foreground" : "text-default-600"
          } ${focusRing}`}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate">{triggerText}</span>
            <RiArrowDownSLine
              aria-hidden
              className={`size-4 shrink-0 text-default-600 transition-transform ${
                open ? "rotate-180" : ""
              }`}
            />
          </span>
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-64 items-stretch p-1.5">
        <input
          autoFocus
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              close();
            }
          }}
          placeholder="Search members"
          aria-label="Search members"
          className={`h-9 w-full rounded-[6px] border border-default-200 bg-background px-2.5 text-sm text-foreground placeholder:text-default-600 ${focusRing}`}
        />

        <ul
          role="listbox"
          aria-label={label}
          className="mt-1.5 max-h-64 overflow-y-auto"
        >
          <li>
            <button
              type="button"
              role="option"
              aria-selected={!value}
              onClick={() => pick("")}
              className={`flex min-h-11 w-full items-center rounded-[5px] px-2.5 text-left text-sm transition-colors hover:bg-default-100 focus-visible:bg-default-100 ${
                !value ? "text-primary-accessible" : "text-foreground"
              } ${focusRing}`}
            >
              {anyLabel}
            </button>
          </li>

          {members.isLoading ? (
            <li className="px-2.5 py-2 text-xs text-default-600">
              Loading members.
            </li>
          ) : members.isError ? (
            <li className="px-2.5 py-2 text-xs text-danger">
              Members did not load.
            </li>
          ) : members.rows.length === 0 ? (
            <li className="px-2.5 py-2 text-xs text-default-600">
              {search.trim()
                ? `No member matches "${search.trim()}".`
                : "No members yet."}
            </li>
          ) : (
            members.rows.map((member) => {
              const selected = member._id === value;

              return (
                <li key={member._id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => pick(member._id)}
                    className={`flex min-h-11 w-full flex-col items-start justify-center rounded-[5px] px-2.5 text-left text-sm transition-colors hover:bg-default-100 focus-visible:bg-default-100 ${
                      selected ? "text-primary-accessible" : "text-foreground"
                    } ${focusRing}`}
                  >
                    <span className="w-full truncate">{nameOf(member)}</span>
                    {member.username && (
                      <span className="w-full truncate text-xs text-default-600">
                        @{member.username}
                      </span>
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
};

export default MemberFilter;
