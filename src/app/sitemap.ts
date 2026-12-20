import type { MetadataRoute } from "next";
import { campaigns, projects, tools } from "@/lib/data";

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/$/, "");
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function getSiteOrigin(): string {
  const envUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    "https://r-table-site.vercel.app";
  return normalizeOrigin(envUrl);
}

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteOrigin();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${origin}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${origin}/campagne`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${origin}/tools`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${origin}/progetti`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${origin}/collettivo`, changeFrequency: "monthly", priority: 0.7 },
  ];

  const campaignRoutes: MetadataRoute.Sitemap = campaigns.flatMap((campaign) => [
    {
      url: `${origin}/campagne/${campaign.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    },
    ...campaign.episodes.map((ep) => ({
      url: `${origin}/campagne/${campaign.slug}/episodi/${ep.number}`,
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
  ]);

  const toolRoutes: MetadataRoute.Sitemap = tools.map((tool) => ({
    url: `${origin}/tools/${tool.slug}`,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const projectRoutes: MetadataRoute.Sitemap = projects.map((project) => ({
    url: `${origin}/progetti/${project.id}`,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [
    ...staticRoutes,
    ...campaignRoutes,
    ...toolRoutes,
    ...projectRoutes,
  ];
}
