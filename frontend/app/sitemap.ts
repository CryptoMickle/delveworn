import type { MetadataRoute } from "next";
import { currentWeeklyChallengeHref } from "./challenge/routing";
import { isSomniaDeployment } from "./deployment";
import { siteUrl } from "./site-origin";

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const weekly = currentWeeklyChallengeHref();
  const weeklyPath = weekly.split("?")[0];
  const paths = ["/", weekly, `${weeklyPath}/leaderboard`, "/practice", "/living-dungeon"];
  if (!isSomniaDeployment(process.env.NEXT_PUBLIC_DEPLOYMENT)) {
    paths.push("/onchain");
  }
  return paths.map(path => ({ url: siteUrl(path) }));
}
