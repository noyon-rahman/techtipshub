import MiniFooter from "@/components/shared/mini-footer";
import NewsletterSignup from "@/components/modules/newsletter/newsletter-signup";
import CategoriesCard from "./categories";
import { AdSlot } from "@/components/adsense";
import { FiMail } from "react-icons/fi";

/**
 * The feed's right rail.
 *
 * The rail is one column with three different weights: a ranked list to scan,
 * one card that asks for an action, and a quiet set of links. That rhythm is
 * what keeps the rail from reading as three identical boxes. Every block
 * fetches its own data on the server, so a slow category list cannot hold up
 * the signup form.
 */
const RightSideBar = () => {
  return (
    <aside className="tth-rail hidden w-80 shrink-0 xl:block">
      <div className="tth-rail-inner flex flex-col gap-6 px-4 py-5">
        <CategoriesCard />

        <NewsletterSignup
          layout="stack"
          className="rounded-[10px] border border-default/60 bg-content-1 p-4"
          title="The monthly roundup"
          titleClassName="text-sm font-semibold"
          description="One email a month with the articles worth your time."
          icon={<FiMail className="size-4" aria-hidden />}
        />

        <MiniFooter />

        <div className="tth-rail-ad">
          <AdSlot placement="right-rail" className="mt-0" />
        </div>
      </div>
    </aside>
  );
};

export default RightSideBar;
