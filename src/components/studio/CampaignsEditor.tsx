"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Film,
  ImagePlus,
  Layers,
  Plus,
  Save,
  Tags,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { ArcaneCard } from "@/components/ui/ArcaneCard";
import { Badge } from "@/components/ui/Badge";
import { getCampaignStatusVariant } from "@/components/modules/CampaignShowcase";
import { CoverFramingEditor } from "@/components/studio/CoverFramingEditor";
import {
  DEFAULT_COVER_FIT,
  DEFAULT_COVER_POSITION,
  DEFAULT_COVER_ZOOM,
} from "@/lib/cover-framing";
import {
  extractYouTubeId,
  FieldInput,
  FieldSelect,
  FieldShell,
  FieldTextarea,
  moveArrayItem,
  SlugInput,
  slugifyClient,
  StringListEditor,
  STUDIO_INPUT_CLASS,
  ToggleField,
} from "@/components/studio/StudioFields";
import type {
  Campaign,
  CampaignBadgeVariant,
  CampaignTaxonomy,
  Episode,
} from "@/types/content";

const BADGE_VARIANTS: Array<{ value: CampaignBadgeVariant; label: string }> = [
  { value: "aether-live", label: "Live / In corso (Etere pulsante)" },
  { value: "gold-done", label: "Conclusa (Oro classico)" },
  { value: "arcane-upcoming", label: "In arrivo (Arcano viola)" },
  { value: "aether", label: "Etere Ciano" },
  { value: "gold", label: "Oro Alchemico" },
  { value: "arcane", label: "Arcano" },
  { value: "subtle", label: "Neutro / Sottile" },
];

function createEmptyEpisode(nextNumber: number): Episode {
  return {
    number: nextNumber,
    title: `Episodio ${nextNumber} — Nuovo Titolo`,
    videoId: "",
    duration: "1h 30m",
    publishedAt: new Date().toISOString().slice(0, 10),
    summary: "",
    synopsisLong: "",
    keyMoments: [],
    locations: [],
    charactersInScene: [],
    tableNotes: "",
    draft: false,
  };
}

function createEmptyCampaign(
  index: number,
  taxonomy: CampaignTaxonomy
): Campaign {
  const defaultStatus = taxonomy.statuses[0]?.label || "In arrivo";
  return {
    slug: `nuova-campagna-${index + 1}`,
    chronicleNumber: `Cronaca ${index + 1}`,
    title: `Nuova Campagna ${index + 1}`,
    subtitle: "Sottotitolo evocativo della nuova cronaca.",
    status: defaultStatus,
    atmosphere: "Dark Fantasy / Arcano",
    system: "D&D 5e",
    genre: "Dark Fantasy / Arcano",
    atmosphereSystemTags: [],
    episodesCount: 0,
    coverImage: "/covers/corona-ossidiana.svg",
    synopsis: "",
    themes: [],
    cast: [],
    episodes: [],
    featured: false,
    draft: true,
  };
}

export function CampaignsEditor({
  campaigns,
  taxonomy,
  covers,
  saving,
  dirty,
  onChangeCampaigns,
  onChangeTaxonomy,
  onSaveAll,
  onUploadCover,
}: {
  campaigns: Campaign[];
  taxonomy: CampaignTaxonomy;
  covers: string[];
  saving: boolean;
  dirty: boolean;
  onChangeCampaigns: (next: Campaign[]) => void;
  onChangeTaxonomy: (next: CampaignTaxonomy) => void;
  onSaveAll: (commitLabel: string) => Promise<void>;
  onUploadCover: (file: File) => Promise<string | null>;
}) {
  const [viewMode, setViewMode] = useState<"campaign" | "taxonomy">("campaign");
  const [selectedSlug, setSelectedSlug] = useState<string>(
    campaigns[0]?.slug || ""
  );
  const [subTab, setSubTab] = useState<"details" | "episodes">("details");
  const [selectedEpisodeIndex, setSelectedEpisodeIndex] = useState<number>(0);
  const [filterMode, setFilterMode] = useState<"all" | "published" | "drafts">(
    "all"
  );
  const [slugLocked, setSlugLocked] = useState<boolean>(true);
  const [newTagInput, setNewTagInput] = useState<string>("");
  const [newStatusLabel, setNewStatusLabel] = useState<string>("");
  const [newStatusVariant, setNewStatusVariant] =
    useState<CampaignBadgeVariant>("aether");
  const [uploadingCover, setUploadingCover] = useState(false);

  const selectedIndex = campaigns.findIndex((c) => c.slug === selectedSlug);
  const activeIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const activeCampaign = campaigns[activeIndex];

  const filteredList = campaigns
    .map((c, idx) => ({ campaign: c, idx }))
    .filter(({ campaign }) => {
      if (filterMode === "drafts") return Boolean(campaign.draft);
      if (filterMode === "published") return !campaign.draft;
      return true;
    });

  const updateActiveCampaign = (updater: (c: Campaign) => Campaign) => {
    if (!activeCampaign) return;
    const next = [...campaigns];
    const updated = updater(activeCampaign);
    next[activeIndex] = updated;
    onChangeCampaigns(next);
    if (updated.slug !== selectedSlug) {
      setSelectedSlug(updated.slug);
    }
  };

  const handleAddCampaign = () => {
    const fresh = createEmptyCampaign(campaigns.length, taxonomy);
    let candidateSlug = fresh.slug;
    let suffix = 2;
    while (campaigns.some((c) => c.slug === candidateSlug)) {
      candidateSlug = `${fresh.slug}-${suffix++}`;
    }
    fresh.slug = candidateSlug;
    onChangeCampaigns([...campaigns, fresh]);
    setSelectedSlug(fresh.slug);
    setViewMode("campaign");
    setSubTab("details");
    setSlugLocked(false);
  };

  const handleDuplicateCampaign = (idx: number) => {
    const source = campaigns[idx];
    if (!source) return;
    const clone: Campaign = JSON.parse(JSON.stringify(source));
    clone.title = `${source.title} (Copia)`;
    let candidate = `${source.slug}-copia`;
    let n = 2;
    while (campaigns.some((c) => c.slug === candidate)) {
      candidate = `${source.slug}-copia-${n++}`;
    }
    clone.slug = candidate;
    clone.draft = true;
    const next = [...campaigns];
    next.splice(idx + 1, 0, clone);
    onChangeCampaigns(next);
    setSelectedSlug(clone.slug);
    setViewMode("campaign");
  };

  const handleDeleteCampaign = (idx: number) => {
    const target = campaigns[idx];
    if (!target) return;
    if (
      !window.confirm(
        `Eliminare definitivamente la campagna "${target.title}" e tutti i suoi ${target.episodes.length} episodi?`
      )
    ) {
      return;
    }
    const next = campaigns.filter((_, i) => i !== idx);
    onChangeCampaigns(next);
    setSelectedSlug(next[0]?.slug || "");
  };

  const handleAddTagToCategory = (rawTag: string, assignToActive: boolean) => {
    const clean = rawTag.trim();
    if (!clean) return;
    if (!taxonomy.atmosphereSystemTags.includes(clean)) {
      onChangeTaxonomy({
        ...taxonomy,
        atmosphereSystemTags: [...taxonomy.atmosphereSystemTags, clean],
      });
    }
    if (assignToActive && activeCampaign) {
      const current = activeCampaign.atmosphereSystemTags || [];
      if (!current.includes(clean)) {
        updateActiveCampaign((c) => ({
          ...c,
          atmosphereSystemTags: [...current, clean],
        }));
      }
    }
    setNewTagInput("");
  };

  const handleDeleteTag = (tagToRemove: string) => {
    onChangeTaxonomy({
      ...taxonomy,
      atmosphereSystemTags: taxonomy.atmosphereSystemTags.filter(
        (t) => t !== tagToRemove
      ),
    });
    const anyCampaignHasTag = campaigns.some((c) =>
      (c.atmosphereSystemTags || []).includes(tagToRemove)
    );
    if (anyCampaignHasTag) {
      onChangeCampaigns(
        campaigns.map((c) => ({
          ...c,
          atmosphereSystemTags: (c.atmosphereSystemTags || []).filter(
            (t) => t !== tagToRemove
          ),
        }))
      );
    }
  };

  const handleAddStatusToTaxonomy = (assignToActive: boolean) => {
    const clean = newStatusLabel.trim();
    if (!clean) return;
    const exists = taxonomy.statuses.some(
      (s) => s.label.toLowerCase() === clean.toLowerCase()
    );
    if (!exists) {
      onChangeTaxonomy({
        ...taxonomy,
        statuses: [
          ...taxonomy.statuses,
          { label: clean, variant: newStatusVariant },
        ],
      });
    }
    if (assignToActive && activeCampaign) {
      updateActiveCampaign((c) => ({ ...c, status: clean }));
    }
    setNewStatusLabel("");
  };

  const handleCoverUpload = async (file?: File) => {
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await onUploadCover(file);
      if (url && activeCampaign) {
        updateActiveCampaign((c) => ({ ...c, coverImage: url }));
      }
    } finally {
      setUploadingCover(false);
    }
  };

  // Active Episode helpers
  const episodes = activeCampaign?.episodes || [];
  const safeEpIdx =
    selectedEpisodeIndex >= 0 && selectedEpisodeIndex < episodes.length
      ? selectedEpisodeIndex
      : 0;
  const activeEpisode = episodes[safeEpIdx];

  const updateActiveEpisode = (updater: (ep: Episode) => Episode) => {
    if (!activeCampaign || !activeEpisode) return;
    updateActiveCampaign((c) => {
      const nextEps = [...c.episodes];
      nextEps[safeEpIdx] = updater(c.episodes[safeEpIdx]);
      return { ...c, episodes: nextEps };
    });
  };

  const handleAddEpisode = () => {
    if (!activeCampaign) return;
    const maxNum = activeCampaign.episodes.reduce(
      (max, ep) => Math.max(max, ep.number || 0),
      0
    );
    const freshEp = createEmptyEpisode(maxNum + 1);
    const nextEps = [freshEp, ...activeCampaign.episodes];
    updateActiveCampaign((c) => ({
      ...c,
      episodes: nextEps,
      episodesCount: nextEps.filter((e) => !e.draft).length,
    }));
    setSelectedEpisodeIndex(0);
    setSubTab("episodes");
  };

  const handleDeleteEpisode = (epIdx: number) => {
    if (!activeCampaign) return;
    const ep = activeCampaign.episodes[epIdx];
    if (!ep) return;
    if (!window.confirm(`Eliminare l'episodio "${ep.title}"?`)) return;
    const nextEps = activeCampaign.episodes.filter((_, i) => i !== epIdx);
    updateActiveCampaign((c) => ({
      ...c,
      episodes: nextEps,
      episodesCount: nextEps.filter((e) => !e.draft).length,
    }));
    setSelectedEpisodeIndex(0);
  };

  const availableStatuses = Array.from(
    new Set([
      ...taxonomy.statuses.map((s) => s.label),
      ...campaigns.map((c) => c.status).filter(Boolean),
    ])
  );

  const allAvailableTags = Array.from(
    new Set([
      ...taxonomy.atmosphereSystemTags,
      ...campaigns.flatMap((c) => c.atmosphereSystemTags || []),
    ])
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* LEFT SIDEBAR: LIST + TAXONOMY BUTTON */}
      <aside className="xl:col-span-4 space-y-4">
        <ArcaneCard interactive={false} padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="astral-label text-[10px] text-accent-aether">
                Capitolo I
              </p>
              <h2 className="font-display text-lg font-semibold text-text-starlight">
                Campagne ({campaigns.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={handleAddCampaign}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent-gold px-3 py-2 text-xs font-display font-semibold text-bg-void hover:bg-[#ecc065] transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Nuova</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setViewMode(viewMode === "taxonomy" ? "campaign" : "taxonomy")
            }
            className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-all cursor-pointer ${
              viewMode === "taxonomy"
                ? "border-accent-gold bg-accent-gold/14 text-accent-gold"
                : "border-border-celestial bg-bg-void/65 text-text-starlight hover:border-accent-aether/60"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Tags className="h-4 w-4" />
              <span>Stati Cronaca &amp; Tag Atmosfera/Sistema</span>
            </span>
            <span className="astral-label text-[10px] opacity-80">
              {taxonomy.statuses.length} · {taxonomy.atmosphereSystemTags.length}
            </span>
          </button>

          {/* Filter Pills */}
          <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-bg-void/60 p-1 border border-border-celestial/70">
            {(
              [
                { id: "all", label: "Tutte" },
                { id: "published", label: "Pubbliche" },
                { id: "drafts", label: "Bozze" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`rounded-md py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  filterMode === f.id
                    ? "bg-bg-panel text-text-starlight border border-border-celestial"
                    : "text-text-mist hover:text-text-starlight"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Campaign List */}
          <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
            {filteredList.map(({ campaign, idx }) => {
              const active =
                viewMode === "campaign" && activeCampaign?.slug === campaign.slug;
              return (
                <div
                  key={`${campaign.slug}-${idx}`}
                  className={`rounded-xl border p-3 transition-all ${
                    active
                      ? "border-accent-gold bg-accent-gold/10"
                      : "border-border-celestial/80 bg-bg-void/55 hover:border-accent-aether/45"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlug(campaign.slug);
                        setViewMode("campaign");
                        setSelectedEpisodeIndex(0);
                        setSlugLocked(true);
                      }}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="astral-label text-[9px] text-accent-aether">
                          {campaign.chronicleNumber}
                        </span>
                        {campaign.draft && (
                          <span className="rounded-full border border-accent-arcane/50 bg-accent-arcane/15 px-2 py-0.5 text-[9px] uppercase tracking-wider text-[#D8B4FE]">
                            Bozza
                          </span>
                        )}
                        {campaign.featured && (
                          <span className="rounded-full border border-accent-gold/50 bg-accent-gold/12 px-2 py-0.5 text-[9px] uppercase tracking-wider text-accent-gold">
                            Home
                          </span>
                        )}
                      </div>
                      <p className="font-display text-sm font-semibold text-text-starlight truncate">
                        {campaign.title}
                      </p>
                      <p className="text-[11px] text-text-mist mt-0.5">
                        {campaign.status} · {campaign.episodes.length} episodi
                      </p>
                    </button>

                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          onChangeCampaigns(moveArrayItem(campaigns, idx, -1))
                        }
                        title="Sposta su"
                        className="inline-flex h-6 w-6 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === campaigns.length - 1}
                        onClick={() =>
                          onChangeCampaigns(moveArrayItem(campaigns, idx, 1))
                        }
                        title="Sposta giù"
                        className="inline-flex h-6 w-6 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {activeCampaign.coverImage && (
                    <CoverFramingEditor
                      src={activeCampaign.coverImage}
                      position={
                        activeCampaign.coverPosition || DEFAULT_COVER_POSITION
                      }
                      zoom={activeCampaign.coverZoom ?? DEFAULT_COVER_ZOOM}
                      fit={activeCampaign.coverFit ?? DEFAULT_COVER_FIT}
                      onChange={(next) =>
                        updateActiveCampaign((c) => ({
                          ...c,
                          coverPosition: next.coverPosition,
                          coverZoom: next.coverZoom,
                          coverFit: next.coverFit,
                        }))
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>
        </ArcaneCard>
      </aside>

      {/* RIGHT MAIN EDITOR */}
      <div className="xl:col-span-8 space-y-6">
        {viewMode === "taxonomy" ? (
          <ArcaneCard interactive={false} aura="gold" padding="lg" className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-celestial/70 pb-4">
              <div>
                <p className="astral-label text-accent-gold">
                  Filtri Pubblici di /campagne
                </p>
                <h3 className="font-display text-2xl font-semibold text-text-starlight">
                  Stati della Cronaca &amp; Tag Atmosfera / Sistema
                </h3>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  onSaveAll("studio: update campaign taxonomy and states")
                }
                className="inline-flex items-center gap-2 rounded-lg bg-accent-gold px-4 py-2.5 text-xs sm:text-sm font-display font-semibold text-bg-void hover:bg-[#ecc065] disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? "Salvataggio..." : "Salva Tassonomia"}</span>
              </button>
            </div>

            {/* STATI DELLA CRONACA */}
            <div className="space-y-4">
              <div>
                <h4 className="font-display text-lg text-text-starlight">
                  Stati della Cronaca
                </h4>
                <p className="text-xs text-text-mist mt-0.5">
                  Definisci gli stati selezionabili per le campagne e il loro
                  aspetto grafico nelle schede e nei filtri.
                </p>
              </div>

              <div className="space-y-2.5">
                {taxonomy.statuses.map((st, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center rounded-xl border border-border-celestial bg-bg-void/55 p-3"
                  >
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={st.label}
                        onChange={(e) => {
                          const next = [...taxonomy.statuses];
                          next[idx] = { ...st, label: e.target.value };
                          onChangeTaxonomy({ ...taxonomy, statuses: next });
                        }}
                        placeholder="Nome stato..."
                        className={STUDIO_INPUT_CLASS}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <select
                        value={st.variant}
                        onChange={(e) => {
                          const next = [...taxonomy.statuses];
                          next[idx] = {
                            ...st,
                            variant: e.target.value as CampaignBadgeVariant,
                          };
                          onChangeTaxonomy({ ...taxonomy, statuses: next });
                        }}
                        className={STUDIO_INPUT_CLASS}
                      >
                        {BADGE_VARIANTS.map((bv) => (
                          <option
                            key={bv.value}
                            value={bv.value}
                            className="bg-bg-void"
                          >
                            {bv.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-3 flex items-center justify-between gap-2">
                      <Badge variant={st.variant}>{st.label || "Stato"}</Badge>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            onChangeTaxonomy({
                              ...taxonomy,
                              statuses: moveArrayItem(taxonomy.statuses, idx, -1),
                            })
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === taxonomy.statuses.length - 1}
                          onClick={() =>
                            onChangeTaxonomy({
                              ...taxonomy,
                              statuses: moveArrayItem(taxonomy.statuses, idx, 1),
                            })
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeTaxonomy({
                              ...taxonomy,
                              statuses: taxonomy.statuses.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <input
                  type="text"
                  value={newStatusLabel}
                  onChange={(e) => setNewStatusLabel(e.target.value)}
                  placeholder="Nuovo stato (es. In Pausa, One-Shot)..."
                  className={`${STUDIO_INPUT_CLASS} sm:flex-1`}
                />
                <select
                  value={newStatusVariant}
                  onChange={(e) =>
                    setNewStatusVariant(e.target.value as CampaignBadgeVariant)
                  }
                  className={`${STUDIO_INPUT_CLASS} sm:w-56`}
                >
                  {BADGE_VARIANTS.map((bv) => (
                    <option
                      key={bv.value}
                      value={bv.value}
                      className="bg-bg-void"
                    >
                      {bv.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleAddStatusToTaxonomy(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-accent-aether/60 bg-accent-aether/12 px-4 py-2.5 text-xs font-medium text-accent-aether hover:bg-accent-aether/20 cursor-pointer shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Aggiungi Stato</span>
                </button>
              </div>
            </div>

            {/* TAG ATMOSFERA & SISTEMA */}
            <div className="border-t border-border-celestial/70 pt-6 space-y-4">
              <div>
                <h4 className="font-display text-lg text-text-starlight">
                  Tag nella Categoria &ldquo;Atmosfera &amp; Sistema&rdquo;
                </h4>
                <p className="text-xs text-text-mist mt-0.5">
                  Questi tag compaiono nella barra filtri &ldquo;Atmosfera &amp;
                  Sistema&rdquo; su /campagne e possono essere associati a più
                  campagne.
                </p>
              </div>

              <StringListEditor
                label="Elenco Tag Attivi"
                items={taxonomy.atmosphereSystemTags}
                onChange={(nextTags) => {
                  const removed = taxonomy.atmosphereSystemTags.filter(
                    (t) => !nextTags.includes(t)
                  );
                  onChangeTaxonomy({
                    ...taxonomy,
                    atmosphereSystemTags: nextTags,
                  });
                  if (removed.length > 0) {
                    const removedSet = new Set(removed);
                    onChangeCampaigns(
                      campaigns.map((c) => ({
                        ...c,
                        atmosphereSystemTags: (
                          c.atmosphereSystemTags || []
                        ).filter((t) => !removedSet.has(t)),
                      }))
                    );
                  }
                }}
                placeholder="Es. Dark Fantasy / Arcano · D&D 5e"
                addLabel="Aggiungi Tag Atmosfera & Sistema"
              />
            </div>
          </ArcaneCard>
        ) : activeCampaign ? (
          <ArcaneCard interactive={false} aura="gold" padding="lg" className="space-y-6">
            {/* Campaign Action Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-celestial/70 pb-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={getCampaignStatusVariant(
                      activeCampaign.status,
                      taxonomy.statuses
                    )}
                  >
                    {activeCampaign.status}
                  </Badge>
                  <Badge variant="gold">{activeCampaign.chronicleNumber}</Badge>
                  {activeCampaign.draft && (
                    <Badge variant="arcane">Bozza (Nascosta)</Badge>
                  )}
                  {dirty && (
                    <span className="text-[11px] text-accent-gold">
                      ● Modifiche non salvate
                    </span>
                  )}
                </div>
                <h3 className="font-display text-2xl font-semibold text-text-starlight truncate">
                  {activeCampaign.title || "Campagna senza titolo"}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!activeCampaign.draft && activeCampaign.slug && (
                  <a
                    href={`/campagne/${activeCampaign.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-celestial px-3 py-2 text-xs text-accent-aether hover:border-accent-aether transition-colors"
                  >
                    <span>Apri Pagina</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleDuplicateCampaign(activeIndex)}
                  title="Duplica campagna"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-celestial px-3 py-2 text-xs text-text-mist hover:text-text-starlight cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Duplica</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCampaign(activeIndex)}
                  title="Elimina campagna"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-celestial px-3 py-2 text-xs text-text-mist hover:border-red-400/60 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    onSaveAll(`studio: save campaign "${activeCampaign.title}"`)
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-accent-gold px-4 py-2 text-xs sm:text-sm font-display font-semibold text-bg-void hover:bg-[#ecc065] disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>{saving ? "Salvataggio..." : "Salva Campagne"}</span>
                </button>
              </div>
            </div>

            {/* Sub-Tabs: Scheda Campagna vs Episodi */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSubTab("details")}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  subTab === "details"
                    ? "border-accent-gold bg-accent-gold/15 text-accent-gold"
                    : "border-border-celestial bg-bg-void/60 text-text-mist hover:text-text-starlight"
                }`}
              >
                <Layers className="h-4 w-4" />
                <span>Personalizzazione Pagina Campagna</span>
              </button>
              <button
                type="button"
                onClick={() => setSubTab("episodes")}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  subTab === "episodes"
                    ? "border-accent-aether bg-accent-aether/15 text-accent-aether"
                    : "border-border-celestial bg-bg-void/60 text-text-mist hover:text-text-starlight"
                }`}
              >
                <Film className="h-4 w-4" />
                <span>Episodi ({activeCampaign.episodes.length})</span>
              </button>
            </div>

            {subTab === "details" ? (
              <div className="space-y-6">
                {/* Visibility & Aura */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <ToggleField
                    label="Modalità Bozza"
                    description="Se attivo, la campagna resta salvata ma invisibile sul sito."
                    checked={Boolean(activeCampaign.draft)}
                    onChange={(v) =>
                      updateActiveCampaign((c) => ({ ...c, draft: v }))
                    }
                    tone="arcane"
                  />
                  <ToggleField
                    label="In Evidenza in Home"
                    description="Mostra tra le cronache principali in Home."
                    checked={Boolean(activeCampaign.featured)}
                    onChange={(v) =>
                      updateActiveCampaign((c) => ({ ...c, featured: v }))
                    }
                    tone="gold"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FieldInput
                    label="Titolo Campagna"
                    required
                    value={activeCampaign.title}
                    onChange={(val) =>
                      updateActiveCampaign((c) => ({
                        ...c,
                        title: val,
                        slug: slugLocked ? c.slug : slugifyClient(val),
                      }))
                    }
                  />
                  <SlugInput
                    label="Slug URL (/campagne/...)"
                    value={activeCampaign.slug}
                    sourceTitle={activeCampaign.title}
                    locked={slugLocked}
                    onToggleLock={() => setSlugLocked((p) => !p)}
                    onChange={(val) =>
                      updateActiveCampaign((c) => ({ ...c, slug: val }))
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FieldInput
                    label="Numero Cronaca"
                    hint="es. Cronaca I"
                    value={activeCampaign.chronicleNumber}
                    onChange={(val) =>
                      updateActiveCampaign((c) => ({
                        ...c,
                        chronicleNumber: val,
                      }))
                    }
                  />
                  <FieldSelect
                    label="Stato della Cronaca"
                    value={activeCampaign.status}
                    onChange={(val) =>
                      updateActiveCampaign((c) => ({ ...c, status: val }))
                    }
                    options={availableStatuses.map((s) => ({
                      value: s,
                      label: s,
                    }))}
                  />
                  <FieldInput
                    label="Conteggio Episodi"
                    type="number"
                    min={0}
                    hint={`Episodi inseriti: ${activeCampaign.episodes.length}`}
                    value={activeCampaign.episodesCount}
                    onChange={(val) =>
                      updateActiveCampaign((c) => ({
                        ...c,
                        episodesCount: Math.max(0, Number(val) || 0),
                      }))
                    }
                  />
                </div>

                {/* Quick Status Creator */}
                <div className="rounded-xl border border-border-celestial/70 bg-bg-void/45 p-3.5 space-y-2.5">
                  <p className="astral-label text-[10px] text-text-mist">
                    Crea e applica al volo un nuovo Stato della Cronaca
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newStatusLabel}
                      onChange={(e) => setNewStatusLabel(e.target.value)}
                      placeholder="Es. Stagione II in pausa..."
                      className={`${STUDIO_INPUT_CLASS} sm:flex-1`}
                    />
                    <select
                      value={newStatusVariant}
                      onChange={(e) =>
                        setNewStatusVariant(
                          e.target.value as CampaignBadgeVariant
                        )
                      }
                      className={`${STUDIO_INPUT_CLASS} sm:w-52`}
                    >
                      {BADGE_VARIANTS.map((bv) => (
                        <option
                          key={bv.value}
                          value={bv.value}
                          className="bg-bg-void"
                        >
                          {bv.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleAddStatusToTaxonomy(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-accent-gold/60 bg-accent-gold/12 px-3.5 py-2 text-xs font-medium text-accent-gold hover:bg-accent-gold/20 cursor-pointer shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Crea &amp; Imposta</span>
                    </button>
                  </div>
                </div>

                <FieldInput
                  label="Sottotitolo"
                  value={activeCampaign.subtitle}
                  onChange={(val) =>
                    updateActiveCampaign((c) => ({ ...c, subtitle: val }))
                  }
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FieldInput
                    label="Atmosfera"
                    value={activeCampaign.atmosphere}
                    onChange={(val) =>
                      updateActiveCampaign((c) => ({ ...c, atmosphere: val }))
                    }
                  />
                  <FieldInput
                    label="Sistema di Gioco"
                    value={activeCampaign.system}
                    onChange={(val) =>
                      updateActiveCampaign((c) => ({ ...c, system: val }))
                    }
                  />
                  <FieldInput
                    label="Genere (campo modello)"
                    value={activeCampaign.genre}
                    onChange={(val) =>
                      updateActiveCampaign((c) => ({ ...c, genre: val }))
                    }
                  />
                </div>

                {/* Tag Atmosfera & Sistema */}
                <div className="rounded-xl border border-border-celestial bg-bg-void/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="astral-label text-[11px] text-accent-gold">
                      Tag Categoria &ldquo;Atmosfera &amp; Sistema&rdquo;
                    </span>
                    <span className="text-[11px] text-text-mist">
                      Seleziona o crea nuovi tag visibili nei filtri di /campagne
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {allAvailableTags.length === 0 ? (
                      <p className="text-xs text-text-mist">
                        Nessun tag presente. Aggiungine uno qui sotto.
                      </p>
                    ) : (
                      allAvailableTags.map((tag) => {
                        const selected = (
                          activeCampaign.atmosphereSystemTags || []
                        ).includes(tag);
                        return (
                          <div
                            key={tag}
                            className={`inline-flex items-center rounded-full border text-xs transition-all overflow-hidden ${
                              selected
                                ? "border-accent-aether bg-accent-aether/18 text-accent-aether font-medium"
                                : "border-border-celestial bg-bg-panel/60 text-text-mist"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                const current =
                                  activeCampaign.atmosphereSystemTags || [];
                                const nextTags = selected
                                  ? current.filter((t) => t !== tag)
                                  : [...current, tag];
                                updateActiveCampaign((c) => ({
                                  ...c,
                                  atmosphereSystemTags: nextTags,
                                }));
                              }}
                              className="pl-3 pr-2 py-1.5 hover:text-text-starlight cursor-pointer"
                            >
                              {selected ? "✓ " : "+ "}
                              {tag}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTag(tag)}
                              title={`Elimina tag "${tag}"`}
                              aria-label={`Elimina tag ${tag}`}
                              className="pr-2.5 pl-1 py-1.5 text-text-mist/80 hover:text-red-300 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddTagToCategory(newTagInput, true);
                        }
                      }}
                      placeholder="Aggiungi nuovo tag (es. Dark Fantasy, OSR, Solo-GM...)"
                      className={`${STUDIO_INPUT_CLASS} sm:flex-1`}
                    />
                    <button
                      type="button"
                      onClick={() => handleAddTagToCategory(newTagInput, true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-accent-aether/60 bg-accent-aether/12 px-3.5 py-2 text-xs font-medium text-accent-aether hover:bg-accent-aether/20 cursor-pointer shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Aggiungi Tag</span>
                    </button>
                  </div>
                </div>

                {/* Cover Image Picker & Upload */}
                <div className="rounded-xl border border-border-celestial bg-bg-void/50 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="astral-label text-[11px] text-accent-aether">
                      Immagine di Copertina
                    </span>
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-accent-gold/55 bg-accent-gold/12 px-3 py-1.5 text-xs font-medium text-accent-gold hover:bg-accent-gold/20 cursor-pointer">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>
                        {uploadingCover
                          ? "Caricamento..."
                          : "Carica nuova immagine"}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="sr-only"
                        disabled={uploadingCover}
                        onChange={(e) => handleCoverUpload(e.target.files?.[0])}
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-5 aspect-video overflow-hidden rounded-lg border border-border-celestial bg-bg-nebula">
                      {activeCampaign.coverImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={activeCampaign.coverImage}
                          alt="Anteprima copertina"
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="sm:col-span-7 space-y-3">
                      <FieldSelect
                        label="Scegli tra le copertine esistenti"
                        value={
                          covers.includes(activeCampaign.coverImage)
                            ? activeCampaign.coverImage
                            : ""
                        }
                        onChange={(val) => {
                          if (val) {
                            updateActiveCampaign((c) => ({
                              ...c,
                              coverImage: val,
                            }));
                          }
                        }}
                        options={[
                          { value: "", label: "— Seleziona da archivio —" },
                          ...covers.map((c) => ({ value: c, label: c })),
                        ]}
                      />
                      <FieldInput
                        label="Oppure URL / Path Copertina"
                        value={activeCampaign.coverImage}
                        onChange={(val) =>
                          updateActiveCampaign((c) => ({
                            ...c,
                            coverImage: val,
                          }))
                        }
                      />
                    </div>
                  </div>

                  {activeCampaign.coverImage && (
                    <CoverFramingEditor
                      src={activeCampaign.coverImage}
                      position={
                        activeCampaign.coverPosition || DEFAULT_COVER_POSITION
                      }
                      zoom={activeCampaign.coverZoom ?? DEFAULT_COVER_ZOOM}
                      fit={activeCampaign.coverFit ?? DEFAULT_COVER_FIT}
                      onChange={(next) =>
                        updateActiveCampaign((c) => ({
                          ...c,
                          coverPosition: next.coverPosition,
                          coverZoom: next.coverZoom,
                          coverFit: next.coverFit,
                        }))
                      }
                    />
                  )}
                </div>

                {/* Trailer Campagna (YouTube) */}
                <div className="rounded-xl border border-border-celestial bg-bg-void/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="astral-label text-[11px] text-accent-gold">
                      Trailer Campagna (YouTube)
                    </span>
                    <span className="text-[11px] text-text-mist">
                      Opzionale · mostra solo la copertina cliccabile verso YouTube
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
                    <div className="flex-1">
                      <FieldInput
                        label="URL o ID YouTube del Trailer"
                        hint="Incolla il link del trailer YouTube o l'ID di 11 caratteri"
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={activeCampaign.trailerVideoId || ""}
                        onChange={(val) =>
                          updateActiveCampaign((c) => ({
                            ...c,
                            trailerVideoId: val.trim()
                              ? extractYouTubeId(val)
                              : "",
                          }))
                        }
                      />
                    </div>
                    {activeCampaign.trailerVideoId && (
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveCampaign((c) => ({
                            ...c,
                            trailerVideoId: "",
                          }))
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-celestial bg-bg-panel/60 px-3 py-2.5 text-xs text-text-mist hover:text-red-300 hover:border-red-400/50 cursor-pointer shrink-0"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Rimuovi</span>
                      </button>
                    )}
                  </div>
                  {/^[a-zA-Z0-9_-]{11}$/.test(
                    activeCampaign.trailerVideoId || ""
                  ) && (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-border-celestial bg-bg-nebula/80 p-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`https://i.ytimg.com/vi/${activeCampaign.trailerVideoId}/hqdefault.jpg`}
                          alt="Anteprima trailer YouTube"
                          className="h-14 w-24 rounded object-cover border border-border-celestial shrink-0"
                        />
                        <div className="text-xs text-text-mist min-w-0">
                          <p className="text-text-starlight font-medium">
                            Anteprima trailer YouTube rilevata
                          </p>
                          <p className="truncate">
                            ID: {activeCampaign.trailerVideoId}
                          </p>
                        </div>
                      </div>
                      <a
                        href={`https://www.youtube.com/watch?v=${encodeURIComponent(
                          activeCampaign.trailerVideoId || ""
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-accent-aether hover:text-text-starlight shrink-0"
                      >
                        <span>Apri</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}
                </div>

                <FieldTextarea
                  label="Sinossi Completa"
                  rows={4}
                  value={activeCampaign.synopsis}
                  onChange={(val) =>
                    updateActiveCampaign((c) => ({ ...c, synopsis: val }))
                  }
                />

                <StringListEditor
                  label="Temi della Campagna"
                  items={activeCampaign.themes}
                  onChange={(nextThemes) =>
                    updateActiveCampaign((c) => ({ ...c, themes: nextThemes }))
                  }
                  placeholder="Es. Esplorazione di rovine arcane e intrighi di corte"
                  addLabel="Aggiungi Tema"
                />

                {/* Cast Editor */}
                <FieldShell label="La Compagnia al Tavolo (Cast)">
                  <div className="space-y-2.5">
                    {activeCampaign.cast.map((member, mIdx) => (
                      <div
                        key={mIdx}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-border-celestial/80 bg-bg-void/55 p-3"
                      >
                        <input
                          type="text"
                          value={member.name}
                          onChange={(e) => {
                            const nextCast = [...activeCampaign.cast];
                            nextCast[mIdx] = {
                              ...member,
                              name: e.target.value,
                            };
                            updateActiveCampaign((c) => ({
                              ...c,
                              cast: nextCast,
                            }));
                          }}
                          placeholder="Nome giocatore/GM"
                          className={`${STUDIO_INPUT_CLASS} sm:col-span-3`}
                        />
                        <input
                          type="text"
                          value={member.role}
                          onChange={(e) => {
                            const nextCast = [...activeCampaign.cast];
                            nextCast[mIdx] = {
                              ...member,
                              role: e.target.value,
                            };
                            updateActiveCampaign((c) => ({
                              ...c,
                              cast: nextCast,
                            }));
                          }}
                          placeholder="Ruolo (es. Game Master)"
                          className={`${STUDIO_INPUT_CLASS} sm:col-span-3`}
                        />
                        <input
                          type="text"
                          value={member.character || ""}
                          onChange={(e) => {
                            const nextCast = [...activeCampaign.cast];
                            nextCast[mIdx] = {
                              ...member,
                              character: e.target.value || undefined,
                            };
                            updateActiveCampaign((c) => ({
                              ...c,
                              cast: nextCast,
                            }));
                          }}
                          placeholder="Personaggio (opzionale)"
                          className={`${STUDIO_INPUT_CLASS} sm:col-span-4`}
                        />
                        <div className="sm:col-span-2 flex justify-end gap-1">
                          <button
                            type="button"
                            disabled={mIdx === 0}
                            onClick={() =>
                              updateActiveCampaign((c) => ({
                                ...c,
                                cast: moveArrayItem(c.cast, mIdx, -1),
                              }))
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={mIdx === activeCampaign.cast.length - 1}
                            onClick={() =>
                              updateActiveCampaign((c) => ({
                                ...c,
                                cast: moveArrayItem(c.cast, mIdx, 1),
                              }))
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveCampaign((c) => ({
                                ...c,
                                cast: c.cast.filter((_, i) => i !== mIdx),
                              }))
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveCampaign((c) => ({
                          ...c,
                          cast: [...c.cast, { name: "", role: "Giocatore", character: "" }],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-accent-gold/50 bg-accent-gold/8 px-3 py-1.5 text-xs font-medium text-accent-gold hover:bg-accent-gold/15 cursor-pointer"
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>Aggiungi Membro Cast</span>
                    </button>
                  </div>
                </FieldShell>
              </div>
            ) : (
              /* EPISODES MANAGER */
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-celestial bg-bg-void/50 p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddEpisode}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-accent-aether px-3.5 py-2 text-xs font-display font-semibold text-bg-void hover:opacity-90 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Nuovo Episodio</span>
                    </button>
                    {episodes.map((ep, idx) => (
                      <button
                        key={`${ep.number}-${idx}`}
                        type="button"
                        onClick={() => setSelectedEpisodeIndex(idx)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          safeEpIdx === idx
                            ? "border-accent-gold bg-accent-gold/16 text-accent-gold"
                            : "border-border-celestial bg-bg-panel/60 text-text-mist hover:text-text-starlight"
                        }`}
                      >
                        Ep. {ep.number}
                        {ep.draft ? " (Bozza)" : ""}
                      </button>
                    ))}
                  </div>
                </div>

                {activeEpisode ? (
                  <div className="space-y-6 rounded-xl border border-border-celestial/80 bg-bg-void/40 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-celestial/70 pb-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="gold">
                          Episodio {activeEpisode.number}
                        </Badge>
                        {activeEpisode.draft && (
                          <Badge variant="arcane">Bozza</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {!activeCampaign.draft && !activeEpisode.draft && (
                          <a
                            href={`/campagne/${activeCampaign.slug}/episodi/${activeEpisode.number}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border-celestial px-3 py-1.5 text-xs text-accent-aether hover:border-accent-aether"
                          >
                            <span>Apri Scheda Episodio</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={safeEpIdx === 0}
                          onClick={() => {
                            updateActiveCampaign((c) => ({
                              ...c,
                              episodes: moveArrayItem(c.episodes, safeEpIdx, -1),
                            }));
                            setSelectedEpisodeIndex(safeEpIdx - 1);
                          }}
                          title="Sposta prima"
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={safeEpIdx === episodes.length - 1}
                          onClick={() => {
                            updateActiveCampaign((c) => ({
                              ...c,
                              episodes: moveArrayItem(c.episodes, safeEpIdx, 1),
                            }));
                            setSelectedEpisodeIndex(safeEpIdx + 1);
                          }}
                          title="Sposta dopo"
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEpisode(safeEpIdx)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <ToggleField
                      label="Episodio in Bozza"
                      description="Se attivo, l'episodio rimane nascosto dal sito pubblico e non compare tra gli ultimi episodi."
                      checked={Boolean(activeEpisode.draft)}
                      onChange={(v) =>
                        updateActiveEpisode((ep) => ({ ...ep, draft: v }))
                      }
                      tone="arcane"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <FieldInput
                        label="Numero Episodio"
                        type="number"
                        min={0}
                        value={activeEpisode.number}
                        onChange={(val) =>
                          updateActiveEpisode((ep) => ({
                            ...ep,
                            number: Math.max(0, Number(val) || 0),
                          }))
                        }
                      />
                      <div className="sm:col-span-3">
                        <FieldInput
                          label="Titolo Episodio"
                          required
                          value={activeEpisode.title}
                          onChange={(val) =>
                            updateActiveEpisode((ep) => ({ ...ep, title: val }))
                          }
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <FieldInput
                        label="ID o URL YouTube"
                        hint="Incolla link YouTube o ID 11 caratteri"
                        value={activeEpisode.videoId}
                        onChange={(val) =>
                          updateActiveEpisode((ep) => ({
                            ...ep,
                            videoId: extractYouTubeId(val),
                          }))
                        }
                      />
                      <FieldInput
                        label="Durata"
                        hint="es. 1h 54m"
                        value={activeEpisode.duration}
                        onChange={(val) =>
                          updateActiveEpisode((ep) => ({
                            ...ep,
                            duration: val,
                          }))
                        }
                      />
                      <FieldInput
                        label="Data Pubblicazione"
                        type="date"
                        value={activeEpisode.publishedAt}
                        onChange={(val) =>
                          updateActiveEpisode((ep) => ({
                            ...ep,
                            publishedAt: val,
                          }))
                        }
                      />
                    </div>

                    {/^[a-zA-Z0-9_-]{11}$/.test(activeEpisode.videoId) && (
                      <div className="flex items-center gap-3 rounded-lg border border-border-celestial bg-bg-nebula/80 p-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`https://i.ytimg.com/vi/${activeEpisode.videoId}/hqdefault.jpg`}
                          alt="Anteprima YouTube"
                          className="h-14 w-24 rounded object-cover border border-border-celestial"
                        />
                        <div className="text-xs text-text-mist">
                          <p className="text-text-starlight font-medium">
                            Anteprima video YouTube rilevata
                          </p>
                          <p>ID: {activeEpisode.videoId}</p>
                        </div>
                      </div>
                    )}

                    <FieldTextarea
                      label="Riassunto Breve (Card Campagna)"
                      rows={2}
                      value={activeEpisode.summary}
                      onChange={(val) =>
                        updateActiveEpisode((ep) => ({ ...ep, summary: val }))
                      }
                    />

                    <FieldTextarea
                      label="Sinossi Estesa dell'Episodio"
                      rows={4}
                      value={activeEpisode.synopsisLong}
                      onChange={(val) =>
                        updateActiveEpisode((ep) => ({
                          ...ep,
                          synopsisLong: val,
                        }))
                      }
                    />

                    {/* Key Moments */}
                    <FieldShell label="Momenti Chiave della Sessione">
                      <div className="space-y-3">
                        {activeEpisode.keyMoments.map((km, kmIdx) => (
                          <div
                            key={kmIdx}
                            className="rounded-xl border border-border-celestial bg-bg-nebula/60 p-3 space-y-2.5"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                              <input
                                type="text"
                                value={km.time || ""}
                                onChange={(e) => {
                                  const nextKm = [...activeEpisode.keyMoments];
                                  nextKm[kmIdx] = {
                                    ...km,
                                    time: e.target.value,
                                  };
                                  updateActiveEpisode((ep) => ({
                                    ...ep,
                                    keyMoments: nextKm,
                                  }));
                                }}
                                placeholder="Minuto (es. 00:14)"
                                className={`${STUDIO_INPUT_CLASS} sm:col-span-3`}
                              />
                              <input
                                type="text"
                                value={km.title}
                                onChange={(e) => {
                                  const nextKm = [...activeEpisode.keyMoments];
                                  nextKm[kmIdx] = {
                                    ...km,
                                    title: e.target.value,
                                  };
                                  updateActiveEpisode((ep) => ({
                                    ...ep,
                                    keyMoments: nextKm,
                                  }));
                                }}
                                placeholder="Titolo momento chiave"
                                className={`${STUDIO_INPUT_CLASS} sm:col-span-7`}
                              />
                              <div className="sm:col-span-2 flex justify-end gap-1">
                                <button
                                  type="button"
                                  disabled={kmIdx === 0}
                                  onClick={() =>
                                    updateActiveEpisode((ep) => ({
                                      ...ep,
                                      keyMoments: moveArrayItem(
                                        ep.keyMoments,
                                        kmIdx,
                                        -1
                                      ),
                                    }))
                                  }
                                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    kmIdx ===
                                    activeEpisode.keyMoments.length - 1
                                  }
                                  onClick={() =>
                                    updateActiveEpisode((ep) => ({
                                      ...ep,
                                      keyMoments: moveArrayItem(
                                        ep.keyMoments,
                                        kmIdx,
                                        1
                                      ),
                                    }))
                                  }
                                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateActiveEpisode((ep) => ({
                                      ...ep,
                                      keyMoments: ep.keyMoments.filter(
                                        (_, i) => i !== kmIdx
                                      ),
                                    }))
                                  }
                                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-red-300 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <textarea
                              rows={2}
                              value={km.description}
                              onChange={(e) => {
                                const nextKm = [...activeEpisode.keyMoments];
                                nextKm[kmIdx] = {
                                  ...km,
                                  description: e.target.value,
                                };
                                updateActiveEpisode((ep) => ({
                                  ...ep,
                                  keyMoments: nextKm,
                                }));
                              }}
                              placeholder="Descrizione del momento chiave..."
                              className={`${STUDIO_INPUT_CLASS} resize-y`}
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveEpisode((ep) => ({
                              ...ep,
                              keyMoments: [
                                ...ep.keyMoments,
                                { time: "", title: "", description: "" },
                              ],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-accent-aether/50 bg-accent-aether/8 px-3 py-1.5 text-xs font-medium text-accent-aether hover:bg-accent-aether/15 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Aggiungi Momento Chiave</span>
                        </button>
                      </div>
                    </FieldShell>

                    <StringListEditor
                      label="Luoghi Esplorati"
                      items={activeEpisode.locations}
                      onChange={(nextLocs) =>
                        updateActiveEpisode((ep) => ({
                          ...ep,
                          locations: nextLocs,
                        }))
                      }
                      placeholder="Es. Abbazia Sommersa di San Mirel"
                      addLabel="Aggiungi Luogo"
                    />

                    {/* Characters in Scene */}
                    <FieldShell label="Protagonisti & PNG in Scena">
                      <div className="space-y-2">
                        {activeEpisode.charactersInScene.map((ch, chIdx) => (
                          <div
                            key={chIdx}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                          >
                            <input
                              type="text"
                              value={ch.name}
                              onChange={(e) => {
                                const nextCh = [
                                  ...activeEpisode.charactersInScene,
                                ];
                                nextCh[chIdx] = { ...ch, name: e.target.value };
                                updateActiveEpisode((ep) => ({
                                  ...ep,
                                  charactersInScene: nextCh,
                                }));
                              }}
                              placeholder="Nome personaggio / PNG"
                              className={`${STUDIO_INPUT_CLASS} sm:col-span-5`}
                            />
                            <input
                              type="text"
                              value={ch.role}
                              onChange={(e) => {
                                const nextCh = [
                                  ...activeEpisode.charactersInScene,
                                ];
                                nextCh[chIdx] = { ...ch, role: e.target.value };
                                updateActiveEpisode((ep) => ({
                                  ...ep,
                                  charactersInScene: nextCh,
                                }));
                              }}
                              placeholder="Ruolo (es. Custode delle Lampade (PG))"
                              className={`${STUDIO_INPUT_CLASS} sm:col-span-5`}
                            />
                            <div className="sm:col-span-2 flex justify-end gap-1">
                              <button
                                type="button"
                                disabled={chIdx === 0}
                                onClick={() =>
                                  updateActiveEpisode((ep) => ({
                                    ...ep,
                                    charactersInScene: moveArrayItem(
                                      ep.charactersInScene,
                                      chIdx,
                                      -1
                                    ),
                                  }))
                                }
                                className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  chIdx ===
                                  activeEpisode.charactersInScene.length - 1
                                }
                                onClick={() =>
                                  updateActiveEpisode((ep) => ({
                                    ...ep,
                                    charactersInScene: moveArrayItem(
                                      ep.charactersInScene,
                                      chIdx,
                                      1
                                    ),
                                  }))
                                }
                                className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-text-starlight disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateActiveEpisode((ep) => ({
                                    ...ep,
                                    charactersInScene:
                                      ep.charactersInScene.filter(
                                        (_, i) => i !== chIdx
                                      ),
                                  }))
                                }
                                className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-celestial text-text-mist hover:text-red-300 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveEpisode((ep) => ({
                              ...ep,
                              charactersInScene: [
                                ...ep.charactersInScene,
                                { name: "", role: "" },
                              ],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-accent-gold/50 bg-accent-gold/8 px-3 py-1.5 text-xs font-medium text-accent-gold hover:bg-accent-gold/15 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Aggiungi Personaggio / PNG</span>
                        </button>
                      </div>
                    </FieldShell>

                    <FieldTextarea
                      label="Note dal Tavolo"
                      rows={3}
                      value={activeEpisode.tableNotes}
                      onChange={(val) =>
                        updateActiveEpisode((ep) => ({
                          ...ep,
                          tableNotes: val,
                        }))
                      }
                    />
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-border-celestial p-8 text-center space-y-3">
                    <p className="text-sm text-text-mist">
                      Nessun episodio ancora presente in questa campagna.
                    </p>
                    <button
                      type="button"
                      onClick={handleAddEpisode}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-accent-aether px-4 py-2 text-xs font-display font-semibold text-bg-void cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Crea il Primo Episodio</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </ArcaneCard>
        ) : (
          <ArcaneCard interactive={false} padding="lg" className="text-center space-y-4">
            <p className="text-text-mist">
              Seleziona una campagna o creane una nuova per iniziare.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleAddCampaign}
                className="inline-flex items-center gap-1.5 rounded-lg border border-accent-aether/60 bg-accent-aether/12 px-4 py-2 text-xs font-display font-semibold text-accent-aether hover:bg-accent-aether/20 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Nuova Campagna</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => onSaveAll("studio: update campaigns")}
                className="inline-flex items-center gap-2 rounded-lg bg-accent-gold px-4 py-2 text-xs font-display font-semibold text-bg-void hover:bg-[#ecc065] disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? "Salvataggio..." : "Salva Campagne"}</span>
              </button>
            </div>
          </ArcaneCard>
        )}
      </div>
    </div>
  );
}
