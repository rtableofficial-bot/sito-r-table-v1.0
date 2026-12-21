import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, Compass, Layers, Sparkles } from "lucide-react";
import { AstralBackdrop } from "@/components/ui/AstralBackdrop";
import { ArcaneCard } from "@/components/ui/ArcaneCard";
import { Badge } from "@/components/ui/Badge";
import { projects } from "@/lib/data";
import type { ProjectPhase } from "@/types/content";

export const metadata: Metadata = {
  title: "Progetti",
  description:
    "I progetti di R-Table: ambientazioni originali, raccolte di scenari, tavoli aperti dal vivo e speciali narrativi.",
};

function getPhaseVariant(phase: ProjectPhase) {
  switch (phase) {
    case "In Produzione":
      return "gold" as const;
    case "Playtest al Tavolo":
      return "aether" as const;
    case "Attivo":
      return "aether-live" as const;
    case "Ideazione":
      return "arcane" as const;
  }
}

export default function ProgettiPage() {
  return (
    <div className="space-y-14">
      {/* Atmospheric Page Header */}
      <section className="relative overflow-hidden pt-12 pb-6 md:pt-16 md:pb-8">
        <AstralBackdrop variant="section" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="gold">Progetti R-Table</Badge>
            <Badge variant="aether">{projects.length} Cantieri Aperti</Badge>
          </div>
          <h1 className="text-gold-gradient max-w-3xl">
            Progetti &amp; Nuovi Orizzonti
          </h1>
          <p className="text-text-mist max-w-[64ch] text-base md:text-lg leading-relaxed">
            Dalle ambientazioni nate al tavolo agli scenari pronti da giocare, fino ai
            tavoli dal vivo e agli speciali video: apri ogni scheda per vedere
            stato dei lavori, dettagli e roadmap.
          </p>
        </div>
      </section>

      {/* Unified Grid of Clickable Project Cards (No Chapters) */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/progetti/${project.id}`}
              className="group block h-full"
            >
              <ArcaneCard
                aura={project.aura ?? "gold"}
                padding="lg"
                className="h-full flex flex-col justify-between gap-6"
              >
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-celestial/70 pb-4">
                    <span className="inline-flex items-center gap-2 astral-label text-accent-gold">
                      <Layers className="h-4 w-4" strokeWidth={1.5} />
                      <span>
                        {project.emblem} · {project.category}
                      </span>
                    </span>
                    <Badge variant={getPhaseVariant(project.phase)}>
                      {project.phase}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <h2 className="font-display text-2xl font-semibold text-text-starlight group-hover:text-accent-gold transition-colors">
                      {project.title}
                    </h2>
                  </div>

                  {/* Phase Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-text-mist">
                      <span className="astral-label text-[10px]">
                        Avanzamento Lavori
                      </span>
                      <span className="text-accent-gold font-medium">
                        {project.progress}%
                      </span>
                    </div>
                    <div
                      className="h-2 w-full rounded-full bg-bg-void/80 border border-border-celestial overflow-hidden"
                      role="progressbar"
                      aria-valuenow={project.progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Avanzamento ${project.title}`}
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-accent-aether to-accent-gold"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-text-mist leading-relaxed">
                    {project.summary}
                  </p>

                  <ul className="space-y-2.5 pt-2 border-t border-border-celestial/60">
                    {project.highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-text-starlight/90"
                      >
                        <Sparkles
                          className="h-4 w-4 text-accent-gold mt-0.5 shrink-0"
                          strokeWidth={1.5}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4 border-t border-border-celestial/70 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-text-mist">
                    <span className="inline-flex items-center gap-1.5">
                      <Compass
                        className="h-3.5 w-3.5 text-accent-aether"
                        strokeWidth={1.5}
                      />
                      <span>{project.system}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-text-starlight">
                      <Calendar
                        className="h-3.5 w-3.5 text-accent-gold"
                        strokeWidth={1.5}
                      />
                      <span>Orizzonte: {project.targetRelease}</span>
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-2 font-display text-sm font-semibold tracking-[0.06em] text-accent-aether group-hover:text-text-starlight transition-colors">
                    <span>Apri Scheda Progetto</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                      strokeWidth={1.5}
                    />
                  </div>
                </div>
              </ArcaneCard>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
