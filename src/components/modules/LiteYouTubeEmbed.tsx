"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Play } from "lucide-react";

export interface LiteYouTubeEmbedProps {
  videoId: string;
  title: string;
  chronicleLabel?: string;
  duration?: string;
  className?: string;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function LiteYouTubeEmbed({
  videoId,
  title,
  chronicleLabel,
  duration,
  className = "",
}: LiteYouTubeEmbedProps) {
  const isValidVideoId = YOUTUBE_ID_REGEX.test(videoId);
  const [useAstralFallback, setUseAstralFallback] = useState(!isValidVideoId);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setUseAstralFallback(!YOUTUBE_ID_REGEX.test(videoId));
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth <= 120) {
      setUseAstralFallback(true);
    }
  }, [videoId]);

  const thumbnailUrl = `https://i.ytimg.com/vi/${encodeURIComponent(
    videoId
  )}/hqdefault.jpg`;
  const youtubeWatchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(
    videoId
  )}`;

  const innerContent = (
    <>
      {!useAstralFallback ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={thumbnailUrl}
          alt={title}
          loading="lazy"
          onError={() => setUseAstralFallback(true)}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth <= 120) {
              setUseAstralFallback(true);
            }
          }}
          className="h-full w-full object-cover opacity-90 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="relative h-full w-full p-5 sm:p-7 flex flex-col justify-between overflow-hidden"
          style={{
            background:
              "radial-gradient(circle at 52% 42%, rgba(139, 92, 246, 0.28), rgba(56, 214, 196, 0.14) 38%, #14182B 68%, #0B0D17 100%)",
          }}
        >
          {/* Decorative Astral Rings */}
          <svg
            viewBox="0 0 600 340"
            fill="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
            preserveAspectRatio="xMidYMid slice"
          >
            <circle
              cx="300"
              cy="170"
              r="142"
              stroke="#E2B354"
              strokeOpacity="0.55"
              strokeWidth="1"
              strokeDasharray="4 8"
            />
            <circle
              cx="300"
              cy="170"
              r="102"
              stroke="#38D6C4"
              strokeOpacity="0.6"
              strokeWidth="1"
            />
            <ellipse
              cx="300"
              cy="170"
              rx="225"
              ry="74"
              transform="rotate(-12 300 170)"
              stroke="#E2B354"
              strokeOpacity="0.35"
              strokeWidth="0.9"
            />
            <path
              d="M28 56V24H60M572 56V24H540M28 284V316H60M572 284V316H540"
              stroke="#E2B354"
              strokeOpacity="0.5"
              strokeWidth="1.2"
            />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="astral-label rounded-full border border-accent-aether/40 bg-bg-void/65 px-3 py-1 text-accent-aether backdrop-blur-sm">
              {chronicleLabel ?? "Cronaca R-Table"}
            </span>
            {duration && (
              <span className="astral-label rounded-full border border-border-celestial bg-bg-void/70 px-3 py-1 text-text-starlight">
                {duration}
              </span>
            )}
          </div>

          <div className="relative z-10 max-w-[80%] space-y-1">
            <p className="font-display text-base sm:text-xl md:text-2xl font-semibold text-text-starlight leading-snug drop-shadow-[0_2px_12px_rgba(11,13,23,0.9)] line-clamp-2">
              {title}
            </p>
          </div>
        </div>
      )}

      {/* Atmospheric vignette overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg-void/85 via-bg-void/20 to-transparent"
      />

      {!useAstralFallback && duration && (
        <span className="pointer-events-none absolute right-4 top-4 astral-label rounded-full border border-border-celestial bg-bg-void/75 px-3 py-1 text-text-starlight backdrop-blur-sm">
          {duration}
        </span>
      )}

      {isValidVideoId && (
        <span className="pointer-events-none absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 astral-label rounded-full border border-accent-gold/50 bg-bg-void/80 px-3 py-1 text-[10px] text-accent-gold backdrop-blur-sm transition-colors duration-300 group-hover:border-accent-gold group-hover:bg-accent-gold group-hover:text-bg-void">
          <span>Apri su YouTube</span>
          <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
        </span>
      )}

      {/* Central Geometric/Circular Alchemical Gold Play Medallion */}
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="relative inline-flex h-16 w-16 sm:h-[72px] sm:w-[72px] items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-accent-gold/55 transition-transform duration-300 group-hover:scale-110"
          />
          <span
            aria-hidden="true"
            className="absolute inset-1.5 rotate-45 rounded-sm border border-accent-aether/45 transition-transform duration-300 group-hover:rotate-90"
          />
          <span className="relative inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-accent-gold text-bg-void shadow-[0_0_26px_rgba(226,179,84,0.48)] transition-all duration-300 group-hover:scale-105 group-hover:bg-[#ecc065] group-hover:shadow-[0_0_36px_rgba(226,179,84,0.68)]">
            <Play
              className="h-5 w-5 sm:h-6 sm:w-6 fill-current translate-x-[1.5px]"
              strokeWidth={1.5}
            />
          </span>
        </span>
      </span>
    </>
  );

  if (!isValidVideoId) {
    return (
      <div
        aria-label={title}
        className={`relative block aspect-video w-full overflow-hidden rounded-xl border border-border-celestial bg-bg-nebula text-left ${className}`}
      >
        {innerContent}
      </div>
    );
  }

  return (
    <a
      href={youtubeWatchUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Guarda su YouTube: ${title}`}
      className={`group relative block aspect-video w-full overflow-hidden rounded-xl border border-border-celestial bg-bg-nebula text-left cursor-pointer transition-all duration-300 hover:border-accent-gold/65 hover:shadow-[0_0_32px_rgba(226,179,84,0.18)] ${className}`}
    >
      {innerContent}
    </a>
  );
}
