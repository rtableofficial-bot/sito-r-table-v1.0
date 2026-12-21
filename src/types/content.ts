export type CampaignBadgeVariant =
  | "aether-live"
  | "gold-done"
  | "arcane-upcoming"
  | "gold"
  | "aether"
  | "arcane"
  | "subtle";

export type CampaignStatus = string;

export interface CampaignStatusOption {
  label: string;
  variant: CampaignBadgeVariant;
}

export interface CampaignTaxonomy {
  statuses: CampaignStatusOption[];
  atmosphereSystemTags: string[];
}

export interface EpisodeMoment {
  time?: string;
  title: string;
  description: string;
}

export interface EpisodeCharacter {
  name: string;
  role: string;
}

export interface Episode {
  number: number;
  title: string;
  videoId: string;
  duration: string;
  publishedAt: string;
  summary: string;
  synopsisLong: string;
  keyMoments: EpisodeMoment[];
  locations: string[];
  charactersInScene: EpisodeCharacter[];
  tableNotes: string;
  draft?: boolean;
}

export interface CastMember {
  name: string;
  role: string;
  character?: string;
}

export interface Campaign {
  slug: string;
  chronicleNumber: string;
  title: string;
  subtitle: string;
  status: CampaignStatus;
  atmosphere: string;
  system: string;
  genre: string;
  atmosphereSystemTags?: string[];
  episodesCount: number;
  coverImage: string;
  coverPosition?: string;
  coverZoom?: number;
  coverFit?: "cover" | "contain";
  trailerVideoId?: string;
  aura?: "gold" | "aether" | "arcane";
  synopsis: string;
  themes: string[];
  cast: CastMember[];
  episodes: Episode[];
  featured?: boolean;
  draft?: boolean;
}

export type ToolFormat = "Web Tool" | "PDF / Scheda" | "Tabella / Oracolo";
export type ToolType = "interactive" | "download";
export type ToolIconName =
  | "sparkles"
  | "compass"
  | "orbit"
  | "scroll"
  | "gem"
  | "shield";

export interface ToolItem {
  slug: string;
  sigil: ToolIconName;
  title: string;
  shortDescription: string;
  description: string;
  format: ToolFormat;
  type: ToolType;
  version: string;
  system: string;
  credits?: string;
  featured: boolean;
  draft?: boolean;
  relatedCampaignSlug: string;
  downloadFileName?: string;
  fileSize?: string;
  downloadUrl?: string;
  interactiveUrl?: string;
  includedContents?: string[];
  sessionGuide: string[];
  tags?: string[];
}

export type ProjectPhase =
  | "Ideazione"
  | "Playtest al Tavolo"
  | "In Produzione"
  | "Attivo";

export interface ProjectRoadmapStep {
  phase: string;
  title: string;
  status: "completata" | "in_corso" | "prossima";
}

export interface ProjectSpec {
  label: string;
  value: string;
}

export interface ProjectItem {
  id: string;
  emblem: string;
  category: string;
  title: string;
  format?: string;
  phase: ProjectPhase;
  progress: number;
  targetRelease: string;
  system: string;
  aura?: "gold" | "aether" | "arcane";
  featured: boolean;
  draft?: boolean;
  summary: string;
  longDescription: string;
  highlights: string[];
  roadmap: ProjectRoadmapStep[];
  specs: ProjectSpec[];
}

export interface CollectiveMember {
  id: string;
  constellation?: string;
  name: string;
  tableRole: string;
  specialties: string[];
  bio: string;
}

export type ManifestoIconName =
  | "compass"
  | "feather"
  | "sparkles"
  | "users"
  | "scroll"
  | "shield";

export interface ManifestoPrinciple {
  icon: ManifestoIconName;
  eyebrow: string;
  title: string;
  description: string;
}

export interface SocialLinkConfig {
  id: "instagram" | "youtube" | "tipeee" | "buymeacoffee";
  label: string;
  href: string;
  description: string;
}

export interface HomeContentConfig {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitlePrefix: string;
  heroBrandHighlight: string;
  heroSubtitleSuffix: string;
  portalEyebrow: string;
  portalTitle: string;
  portalDescription: string;
}

export interface TavolaContent {
  hero: {
    badges: string[];
    title: string;
    introPrefix: string;
    introSuffix: string;
  };
  manifestoValues: ManifestoPrinciple[];
  membersSection: {
    dividerLabel: string;
    eyebrow: string;
    title: string;
    description: string;
  };
  contactSection: {
    dividerLabel: string;
    eyebrow: string;
    title: string;
    description: string;
  };
  members: CollectiveMember[];
  socialChannels: SocialLinkConfig[];
  home: HomeContentConfig;
}
