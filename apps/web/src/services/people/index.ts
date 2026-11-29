import envConfig from "@/config/env.config";
import type { IPublicPerson } from "@techtipshub/shared";

/**
 * The public people search.
 *
 * Server-only, like the other reads in `services/`: the search page asks for
 * the members whose name or handle contains the term and renders the rows.
 * A failed request is an empty list, because a search page still has articles
 * and categories to show when profiles cannot be loaded.
 */
export const searchPeople = async (term: string): Promise<IPublicPerson[]> => {
  const value = term.trim();
  if (!value) return [];

  try {
    const url = new URL(`${envConfig.baseApi}/users/search`);
    url.searchParams.set("q", value);

    const res = await fetch(url.toString(), { cache: "no-store" });
    if (!res.ok) return [];

    const body = (await res.json()) as { data?: unknown };
    return Array.isArray(body.data) ? (body.data as IPublicPerson[]) : [];
  } catch {
    return [];
  }
};
