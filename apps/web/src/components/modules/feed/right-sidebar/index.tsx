import NewsletterSignup from "@/components/modules/newsletter/newsletter-signup";
import CategoriesCard from "./categories";
import { AdSlot } from "@/components/adsense";
import { FiMail } from "react-icons/fi";

/**
 * The site's right rail.
 *
 * Three cards in one column, weighted by how often a reader acts on them.
 * Categories rank highest because every page visit is a navigation intent;
 * the newsletter follows because it asks for one clear action; the ad unit
 * sits last. Each card fetches its own data so a slow list cannot hold up
 * the signup form.
 */
const RightSideBar = () => {
  return (
    <aside className="tth-rail hidden w-72 shrink-0 xl:block">
      <div className="tth-rail-inner flex flex-col gap-5 px-4 py-5">
        {/* Top categories */}
        <div className="rounded-[10px] border border-default/60 bg-content-1 p-4">
          <CategoriesCard />
        </div>

        {/* Newsletter */}
        <NewsletterSignup
          layout="stack"
          className="rounded-[10px] border border-default/60 bg-content-1 p-4"
          title="Monthly roundup"
          titleClassName="text-sm font-semibold"
          description="One email a month with articles worth your time."
          icon={<FiMail className="size-4" aria-hidden />}
        />

        {/* Ad unit */}
        <div className="tth-rail-ad">
          <AdSlot placement="right-rail" className="mt-0" />
        </div>
      </div>
    </aside>
  );
};

export default RightSideBar;
