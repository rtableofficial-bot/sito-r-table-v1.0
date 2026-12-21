import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Compass,
  FileText,
  Film,
  Sparkles,
  Users,
} from "lucide-react";
import { ArcaneCard } from "@/components/ui/ArcaneCard";
import { Badge } from "@/components/ui/Badge";
import { CelestialDivider } from "@/components/ui/CelestialDivider";
import { getCampaignStatusVariant } from "@/components/modules/CampaignShowcase";
import { LiteYouTubeEmbed } from "@/components/modules/LiteYouTubeEmbed";
import { ToolGrid } from "@/components/modules/ToolGrid";
import { getCoverImageStyle } from "@/lib/cover-framing";
import {
  campaigns,
  campaignTaxonomy,
  getCampaignBySlug,
  getToolsForCampaign,
} from "@/lib/data";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  if (campaigns.length === 0) return [{ slug: "__empty__" }];
  return campaigns.map((campaign) => ({ slug: campaign.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const campaign = getCampaignBySlug(slug);

  if (!campaign) {
    return { title: "Campagna non trovata" };
  }

  return {
    title: campaign.title,
    description: campaign.subtitle,
  };
}

export default async function CampaignDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const campaign = getCampaignBySlug(slug);

  if (!campaign) {
    notFound();
  }

  const relatedTools = getToolsForCampaign(campaign.slug);
  const statusVariant = getCampaignStatusVariant(
    campaign.status,
    campaignTaxonomy.statuses
  );

  return (
    <div className="space-y-16">
      {/* Wide Atmospheric Hero Cover Fading into Void */}
      <section className="relative overflow-hidden border-b border-border-celestial/60">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={campaign.coverImage}
            alt=""
            aria-hidden="true"
            style={getCoverImageStyle({
              position: campaign.coverPosition,
              zoom: campaign.coverZoom,
              fit: campaign.coverFit,
            })}
            className="h-full w-full opacity-35 scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-bg-void/65 via-bg-void/80 to-bg-void"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-14 md:pt-14 md:pb-20 space-y-8">
          <Link
            href="/campagne"
            className="inline-flex items-center gap-2 astral-label text-text-mist hover:text-accent-aether transition-colors"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>Torna alle Campagne</span>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant={statusVariant}>{campaign.status}</Badge>
                <Badge variant="gold">{campaign.chronicleNumber}</Badge>
                <Badge variant="subtle">{campaign.atmosphere}</Badge>
              </div>

              <h1 className="text-gold-gradient">{campaign.title}</h1>

              <p className="text-base md:text-lg text-text-starlight/90 leading-relaxed max-w-[62ch]">
                {campaign.synopsis}
              </p>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-text-starlight">
                <span className="inline-flex items-center gap-2">
                  <Compass className="h-4 w-4 text-accent-gold" strokeWidth={1.5} />
                  <span>{campaign.system}</span>
                </span>
                <span className="inline-flex items-center gap-2 text-text-mist">
                  <Film className="h-4 w-4 text-accent-aether" strokeWidth={1.5} />
                  <span>
                    {campaign.episodesCount > 0
                      ? `${campaign.episodesCount} episodi pubblicati`
                      : "In preparazione — Prossimamente"}
                  </span>
                </span>
              </div>
            </div>

            {/* Cast & Themes Card */}
            <div className="lg:col-span-5">
              <ArcaneCard interactive={false} aura="gold" padding="md" className="space-y-4">
                <div className="flex items-center gap-2 astral-label text-accent-gold border-b border-border-celestial/70 pb-3">
                  <Users className="h-4 w-4" strokeWidth={1.5} />
                  <span>La Compagnia al Tavolo</span>
                </div>
                <ul className="space-y-2.5">
                  {campaign.cast.map((member) => (
                    <li
                      key={member.name}
                      className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 text-sm border-b border-border-celestial/45 pb-2 last:border-0 last:pb-0"
                    >
                      <span className="font-medium text-text-starlight">
                        {member.name}
                      </span>
                      <span className="text-xs text-text-mist">
                        {member.character ?? member.role}
                      </span>
                    </li>
                  ))}
                </ul>
              </ArcaneCard>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Campaign Trailer */}
        {campaign.trailerVideoId && (
          <section aria-labelledby="trailer-heading" className="space-y-6">
            <div className="space-y-1.5">
              <p className="astral-label text-accent-gold">Anteprima</p>
              <h2 id="trailer-heading">Trailer della Cronaca</h2>
            </div>
            <div className="max-w-4xl">
              <LiteYouTubeEmbed
                videoId={campaign.trailerVideoId}
                title={`Trailer — ${campaign.title}`}
                chronicleLabel={`${campaign.chronicleNumber} · Trailer`}
              />
            </div>
          </section>
        )}

        {/* Episodes Gallery */}
        <section aria-labelledby="episodi-heading" className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div className="space-y-1.5">
              <p className="astral-label text-accent-aether">Galleria Video</p>
              <h2 id="episodi-heading">Gli Episodi della Cronaca</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {campaign.themes.map((theme, idx) => (
                <Badge key={idx} variant="subtle">
                  {theme}
                </Badge>
              ))}
            </div>
          </div>

          {campaign.episodes.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {campaign.episodes.map((ep) => (
                <ArcaneCard
                  key={ep.videoId}
                  aura={campaign.aura ?? "gold"}
                  padding="md"
                  className="flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="gold">Episodio {ep.number}</Badge>
                      <span className="text-xs text-text-mist">
                        {ep.publishedAt} · {ep.duration}
                      </span>
                    </div>

                    <LiteYouTubeEmbed
                      videoId={ep.videoId}
                      title={ep.title}
                      chronicleLabel={`${campaign.chronicleNumber} · ${campaign.title}`}
                      duration={ep.duration}
                    />

                    <div className="space-y-1.5 pt-1">
                      <h3 className="font-display text-xl font-semibold text-text-starlight tracking-[0.02em]">
                        <Link
                          href={`/campagne/${campaign.slug}/episodi/${ep.number}`}
                          className="hover:text-accent-gold transition-colors"
                        >
                          {ep.title}
                        </Link>
                      </h3>
                      <p className="text-sm text-text-mist leading-relaxed">
                        {ep.summary}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border-celestial/60 flex items-center justify-between gap-3">
                    <span className="text-xs text-text-mist">
                      {ep.locations[0]}
                    </span>
                    <Link
                      href={`/campagne/${campaign.slug}/episodi/${ep.number}`}
                      className="group/ep inline-flex items-center gap-2 font-display text-xs sm:text-sm font-semibold tracking-[0.05em] text-accent-aether hover:text-text-starlight transition-colors"
                    >
                      <FileText className="h-4 w-4" strokeWidth={1.5} />
                      <span>Apri Scheda Episodio</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover/ep:translate-x-1"
                        strokeWidth={1.5}
                      />
                    </Link>
                  </div>
                </ArcaneCard>
              ))}
            </div>
          ) : (
            <ArcaneCard
              interactive={false}
              aura="arcane"
              padding="lg"
              className="text-center space-y-4"
            >
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-accent-arcane/50 bg-accent-arcane/15 text-[#D8B4FE] mx-auto">
                <Clock className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <h3 className="font-display text-2xl text-text-starlight">
                Cronaca in Arrivo
              </h3>
              <p className="mx-auto max-w-[54ch] text-sm sm:text-base text-text-mist leading-relaxed">
                Questa campagna è attualmente in fase di preparazione al tavolo.
                I primi episodi e le relative schede arriveranno prossimamente su
                YouTube.
              </p>
            </ArcaneCard>
          )}
        </section>

        {/* Strumenti usati in questa cronaca */}
        {relatedTools.length > 0 && (
          <section aria-labelledby="strumenti-cronaca-heading" className="space-y-10">
            <CelestialDivider label="Dalla Fucina" />

            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 astral-label text-accent-gold">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Strumenti Collegati</span>
                </div>
                <h2 id="strumenti-cronaca-heading">
                  Strumenti Usati in Questa Cronaca
                </h2>
              </div>

              <Link
                href="/tools"
                className="group inline-flex items-center gap-2 font-display text-sm font-semibold tracking-[0.06em] text-accent-aether hover:text-text-starlight transition-colors"
              >
                <span>Apri tutta la Fucina</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  strokeWidth={1.5}
                />
              </Link>
            </div>

            <ToolGrid tools={relatedTools} />
          </section>
        )}
      </div>
    </div>
  );
}
