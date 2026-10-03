import { statsFallback, site } from "./content";

export type Stats = {
  /** true when at least one source answered live */
  live: boolean;
  asOf: string;
  codeforces: { rating: number; max: number; rank: string; handle: string; history: { t: number; r: number }[] };
  leetcode: { rating: number; topPercent: number; solved: number };
  codechef: { stars: number; rating: number; handle: string };
};

const DAY = 60 * 60 * 24;

async function getJson<T>(url: string, init?: RequestInit & { next?: { revalidate: number } }): Promise<T | null> {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Fetched on the server, cached for a day, never on the client. Each source fails
 * independently and falls back to a dated snapshot — the page never renders an
 * empty box because someone else's API had a bad minute.
 */
export async function getStats(): Promise<Stats> {
  const handle = statsFallback.codeforces.handle;

  const [info, rating, lc] = await Promise.all([
    getJson<{ status: string; result: { rating: number; maxRating: number; rank: string }[] }>(
      `https://codeforces.com/api/user.info?handles=${handle}`,
      { next: { revalidate: DAY } },
    ),
    getJson<{ status: string; result: { ratingUpdateTimeSeconds: number; newRating: number }[] }>(
      `https://codeforces.com/api/user.rating?handle=${handle}`,
      { next: { revalidate: DAY } },
    ),
    getJson<{
      data?: {
        userContestRanking?: { rating: number; topPercentage: number } | null;
        matchedUser?: { submitStatsGlobal: { acSubmissionNum: { difficulty: string; count: number }[] } } | null;
      };
    }>("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json", Referer: "https://leetcode.com" },
      body: JSON.stringify({
        query:
          "query($u:String!){userContestRanking(username:$u){rating topPercentage} matchedUser(username:$u){submitStatsGlobal{acSubmissionNum{difficulty count}}}}",
        variables: { u: site.links.leetcode.split("/u/")[1].replace(/\/$/, "") },
      }),
      next: { revalidate: DAY },
    }),
  ]);

  const cfInfo = info?.status === "OK" ? info.result[0] : null;
  const cfHist = rating?.status === "OK" ? rating.result.map((p) => ({ t: p.ratingUpdateTimeSeconds * 1000, r: p.newRating })) : [];
  const lcRank = lc?.data?.userContestRanking;
  const lcSolved = lc?.data?.matchedUser?.submitStatsGlobal.acSubmissionNum.find((d) => d.difficulty === "All")?.count;

  const fb = statsFallback;
  return {
    live: Boolean(cfInfo || lcRank),
    asOf: cfInfo || lcRank ? new Date().toISOString().slice(0, 10) : fb.asOf,
    codeforces: {
      handle,
      rating: cfInfo?.rating ?? fb.codeforces.rating,
      max: cfInfo?.maxRating ?? fb.codeforces.max,
      rank: cfInfo ? cfInfo.rank[0].toUpperCase() + cfInfo.rank.slice(1) : fb.codeforces.rank,
      history: cfHist.length ? cfHist : fb.codeforces.history,
    },
    leetcode: {
      rating: Math.round(lcRank?.rating ?? fb.leetcode.rating),
      topPercent: lcRank ? Math.round(lcRank.topPercentage * 10) / 10 : fb.leetcode.topPercent,
      solved: lcSolved ?? fb.leetcode.solved,
    },
    codechef: fb.codechef,
  };
}
