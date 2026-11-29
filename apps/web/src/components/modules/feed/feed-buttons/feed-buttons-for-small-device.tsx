"use client";

import { Button } from "@heroui/react";
import { usePathname } from "next/navigation";
import { PiListBulletsLight, PiMagicWandLight, PiUsers } from "react-icons/pi";
import { feedTabs } from "../feed-tabs";
import { useFeedTab } from "../feed-tab-provider";

/**
 * One icon per tab, and each one says what the words say: a list for the
 * newest writing, a wand for the order built from the reader's topics, people
 * for the writers they follow.
 */
const icons: Record<string, React.ReactNode> = {
  recent: <PiListBulletsLight className="text-lg" />,
  "for-you": <PiMagicWandLight className="text-lg" />,
  following: <PiUsers className="text-lg" />,
};

/**
 * Three tabs have to share the row with Categories on a 390px phone, so the
 * bar scrolls sideways instead of wrapping onto a second line.
 */
const itemClass = (active: boolean) => {
  const base =
    "shrink-0 cursor-pointer px-2 font-medium transition-colors min-[420px]:px-3";

  return active
    ? `${base} bg-content-1 font-semibold text-foreground shadow-sm`
    : `${base} bg-transparent text-default-600 hover:bg-default-100 hover:text-foreground`;
};

/**
 * The feed switch, for the widths where the header switch is hidden.
 *
 * The same three tabs and the same context as the desktop switch. The row is
 * only drawn on the feed itself; a filtered search or a category page carries
 * Categories alone.
 */
const FeedButtons = () => {
  const pathname = usePathname();
  const context = useFeedTab();

  if (pathname !== "/" || !context) return null;

  const { tab, setTab, ready } = context;

  return (
    <>
      {feedTabs.map((item) => (
        <Button
          key={item.id}
          className={itemClass(ready && tab === item.id)}
          radius="full"
          aria-pressed={ready && tab === item.id}
          aria-controls="feed-list"
          onPress={() => setTab(item.id)}
          startContent={icons[item.id]}
        >
          <span className="hidden min-[420px]:inline">{item.label}</span>
          <span className="sr-only min-[420px]:hidden">{item.label}</span>
        </Button>
      ))}
    </>
  );
};

export default FeedButtons;
