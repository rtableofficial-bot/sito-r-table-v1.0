"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Cloud,
  Compass,
  ExternalLink,
  Film,
  HardDrive,
  Layers,
  Lock,
  LogOut,
  Save,
  Sparkles,
  Users,
} from "lucide-react";
import { ArcaneCard } from "@/components/ui/ArcaneCard";
import { CampaignsEditor } from "@/components/studio/CampaignsEditor";
import { ToolsEditor } from "@/components/studio/ToolsEditor";
import { ProjectsEditor } from "@/components/studio/ProjectsEditor";
import { TavolaEditor } from "@/components/studio/TavolaEditor";
import { STUDIO_INPUT_CLASS } from "@/components/studio/StudioFields";
import type {
  Campaign,
  CampaignTaxonomy,
  ProjectItem,
  TavolaContent,
  ToolItem,
} from "@/types/content";

type StudioChapterTab = "campagne" | "fucina" | "progetti" | "tavola";

export function StudioApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [storageMode, setStorageMode] = useState<"local" | "github">("local");

  const [codeInput, setCodeInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<StudioChapterTab>("campagne");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
    link?: string;
  } | null>(null);

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [taxonomy, setTaxonomy] = useState<CampaignTaxonomy>({
    statuses: [],
    atmosphereSystemTags: [],
  });
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [tavola, setTavola] = useState<TavolaContent | null>(null);
  const [covers, setCovers] = useState<string[]>([]);
  const [downloads, setDownloads] = useState<string[]>([]);

  const [dirtyMap, setDirtyMap] = useState<Record<StudioChapterTab, boolean>>({
    campagne: false,
    fucina: false,
    progetti: false,
    tavola: false,
  });

  const notify = useCallback(
    (type: "ok" | "err", text: string, link?: string) => {
      setStatusMsg({ type, text, link });
      window.setTimeout(() => {
        setStatusMsg((curr) => (curr?.text === text ? null : curr));
      }, 7000);
    },
    []
  );

  const applyLoadedPayload = useCallback(
    (data: {
      mode?: string;
      campaigns?: Campaign[];
      campaignTaxonomy?: CampaignTaxonomy;
      tools?: ToolItem[];
      projects?: ProjectItem[];
      tavola?: TavolaContent;
      covers?: string[];
      downloads?: string[];
    }) => {
      if (data.mode === "github" || data.mode === "local") {
        setStorageMode(data.mode);
      }
      setCampaigns(Array.isArray(data.campaigns) ? data.campaigns : []);
      setTaxonomy(
        data.campaignTaxonomy || { statuses: [], atmosphereSystemTags: [] }
      );
      setTools(Array.isArray(data.tools) ? data.tools : []);
      setProjects(Array.isArray(data.projects) ? data.projects : []);
      setTavola(data.tavola || null);
      setCovers(Array.isArray(data.covers) ? data.covers : []);
      setDownloads(Array.isArray(data.downloads) ? data.downloads : []);
      setDirtyMap({
        campagne: false,
        fucina: false,
        progetti: false,
        tavola: false,
      });
    },
    []
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/studio/content");
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Errore caricamento dati");
      applyLoadedPayload(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Errore di caricamento";
      notify("err", message);
    } finally {
      setLoading(false);
    }
  }, [applyLoadedPayload, notify]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/studio/auth");
        const data = await res.json();
        if (!active) return;
        const isAuthed = Boolean(data.authenticated);
        setAuthenticated(isAuthed);
        setAuthConfigured(data.configured !== false);
        if (data.mode === "github" || data.mode === "local") {
          setStorageMode(data.mode);
        }
        if (isAuthed) {
          const contentRes = await fetch("/api/studio/content");
          if (contentRes.ok && active) {
            const contentData = await contentRes.json();
            applyLoadedPayload(contentData);
          }
        }
      } catch {
        if (active) setAuthenticated(false);
      } finally {
        if (active) setAuthChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [applyLoadedPayload]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/studio/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: codeInput,
          password: passwordInput,
          rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Accesso negato.");
        return;
      }
      setCodeInput("");
      setPasswordInput("");
      setAuthenticated(true);
      if (data.mode === "github" || data.mode === "local") {
        setStorageMode(data.mode);
      }
      await loadAll();
    } catch {
      setLoginError("Errore di rete durante il login.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/studio/auth", { method: "DELETE" }).catch(() => null);
    setAuthenticated(false);
  };

  const saveUpdates = async (
    savedTabs: StudioChapterTab[],
    updates: Array<{ chapter: string; data: unknown }>,
    commitLabel: string
  ) => {
    setSaving(true);
    try {
      const res = await fetch("/api/studio/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates, commitLabel }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Errore salvataggio");

      setDirtyMap((prev) => {
        const next = { ...prev };
        for (const tab of savedTabs) {
          next[tab] = false;
        }
        return next;
      });
      notify(
        "ok",
        json.mode === "github"
          ? "Pubblicato su GitHub! Vercel aggiornerà il sito automaticamente in ~30–60s."
          : "Modifiche salvate in locale su disco.",
        json.commitUrl
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Errore nel salvataggio";
      notify("err", message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveActiveOrDirty = async () => {
    const allTabs: StudioChapterTab[] = [
      "campagne",
      "fucina",
      "progetti",
      "tavola",
    ];
    const dirtyTabs = allTabs.filter((t) => dirtyMap[t]);
    const targetTabs = dirtyTabs.length > 0 ? dirtyTabs : [activeTab];

    const updates: Array<{ chapter: string; data: unknown }> = [];
    for (const tab of targetTabs) {
      if (tab === "campagne") {
        updates.push(
          { chapter: "campaigns", data: campaigns },
          { chapter: "campaign-taxonomy", data: taxonomy }
        );
      } else if (tab === "fucina") {
        updates.push({ chapter: "tools", data: tools });
      } else if (tab === "progetti") {
        updates.push({ chapter: "projects", data: projects });
      } else if (tab === "tavola" && tavola) {
        updates.push({ chapter: "tavola", data: tavola });
      }
    }

    if (updates.length === 0) return;

    const commitLabel =
      targetTabs.length === 1
        ? `studio: save ${targetTabs[0]}`
        : "studio: publish studio changes";

    await saveUpdates(targetTabs, updates, commitLabel);
  };

  const uploadAsset = async (
    file: File,
    folder: "covers" | "downloads"
  ): Promise<{ url: string; filename: string } | null> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await fetch("/api/studio/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              filename: file.name,
              dataUrl: reader.result,
              folder,
            }),
          });
          if (res.status === 401) {
            setAuthenticated(false);
            resolve(null);
            return;
          }
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || "Upload fallito");
          if (folder === "covers") {
            setCovers((prev) =>
              prev.includes(json.url) ? prev : [...prev, json.url]
            );
          } else {
            setDownloads((prev) =>
              prev.includes(json.url) ? prev : [...prev, json.url]
            );
          }
          notify("ok", `File caricato: ${json.url}`, json.commitUrl);
          resolve({ url: json.url, filename: json.filename });
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : "Errore caricamento file";
          notify("err", message);
          resolve(null);
        }
      };
      reader.onerror = () => {
        notify("err", "Impossibile leggere il file selezionato.");
        resolve(null);
      };
      reader.readAsDataURL(file);
    });
  };

  if (!authChecked) {
    return (
      <div className="py-24 text-center text-sm text-text-mist">
        Verifica sessione Studio in corso...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md my-12">
        <ArcaneCard interactive={false} aura="gold" padding="lg" className="space-y-6">
          <div className="space-y-2 text-center border-b border-border-celestial/70 pb-5">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-accent-gold/60 bg-accent-gold/12 text-accent-gold mx-auto">
              <Lock className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <p className="astral-label text-[10px] text-accent-aether">
              Area Riservata · R-Table
            </p>
            <h1 className="font-display text-3xl font-semibold text-gold-gradient">
              Studio Editoriale
            </h1>
          </div>

          {!authConfigured && (
            <div className="rounded-lg border border-red-400/50 bg-red-500/10 p-3 text-xs text-red-200">
              Server non ancora configurato: imposta{" "}
              <code>STUDIO_ACCESS_CODE</code> e <code>STUDIO_PASSWORD</code>{" "}
              nelle Environment Variables.
            </div>
          )}

          {loginError && (
            <div
              role="alert"
              className="rounded-lg border border-red-400/50 bg-red-500/10 p-3 text-xs text-red-200"
            >
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="astral-label text-[11px] text-text-mist block">
                Codice di accesso
              </span>
              <input
                type="password"
                autoComplete="off"
                required
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="••••••••"
                className={STUDIO_INPUT_CLASS}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="astral-label text-[11px] text-text-mist block">
                Password
              </span>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className={STUDIO_INPUT_CLASS}
              />
            </label>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer text-xs text-text-mist">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-[#E2B354]"
              />
              <span>Resta connesso per 7 giorni su questo dispositivo</span>
            </label>

            <button
              type="submit"
              disabled={loggingIn || !authConfigured}
              className="w-full rounded-lg bg-accent-gold py-3 font-display text-sm font-semibold tracking-[0.06em] text-bg-void hover:bg-[#ecc065] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loggingIn ? "Verifica in corso..." : "Accedi allo Studio →"}
            </button>
          </form>
        </ArcaneCard>
      </div>
    );
  }

  const chapterTabs: Array<{
    id: StudioChapterTab;
    label: string;
    count: string;
    Icon: typeof Film;
  }> = [
    {
      id: "campagne",
      label: "Campagne",
      count: String(campaigns.length),
      Icon: Film,
    },
    {
      id: "fucina",
      label: "La Fucina",
      count: String(tools.length),
      Icon: Sparkles,
    },
    {
      id: "progetti",
      label: "Progetti",
      count: String(projects.length),
      Icon: Layers,
    },
    {
      id: "tavola",
      label: "La Tavola",
      count: String(tavola?.members.length ?? 0),
      Icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Studio Unified Top Bar */}
      <ArcaneCard interactive={false} padding="md" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5 astral-label text-[10px] text-accent-gold">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5" />
                <span>Studio R-Table</span>
              </span>
              <span className="opacity-40">·</span>
              <span className="inline-flex items-center gap-1.5 text-text-mist">
                {storageMode === "github" ? (
                  <>
                    <Cloud className="h-3.5 w-3.5 text-accent-aether" />
                    <span>Online (GitHub → Vercel)</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3.5 w-3.5 text-accent-aether" />
                    <span>Locale (Disco)</span>
                  </>
                )}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-gold-gradient">
              Regia Contenuti &amp; Pagine
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {Object.values(dirtyMap).some(Boolean) && (
              <span className="text-[11px] text-accent-gold">
                ● Modifiche non salvate
              </span>
            )}
            <button
              type="button"
              disabled={saving || loading}
              onClick={handleSaveActiveOrDirty}
              className="inline-flex items-center gap-2 rounded-lg bg-accent-gold px-4 py-2 text-xs sm:text-sm font-display font-semibold text-bg-void hover:bg-[#ecc065] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>
                {saving
                  ? "Salvataggio..."
                  : storageMode === "github"
                  ? "Salva e Pubblica su GitHub"
                  : "Salva Modifiche"}
              </span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-border-celestial px-3.5 py-2 text-xs text-text-mist hover:border-accent-gold/60 hover:text-text-starlight cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Esci</span>
            </button>
          </div>
        </div>

        {/* Unified Chapter Selector */}
        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-border-celestial/70"
          role="tablist"
          aria-label="Seleziona capitolo da gestire"
        >
          {chapterTabs.map(({ id, label, count, Icon }) => {
            const active = activeTab === id;
            const hasDirty = dirtyMap[id];
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`relative flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all cursor-pointer ${
                  active
                    ? "border-accent-gold bg-accent-gold/14 text-text-starlight shadow-[0_0_24px_rgba(226,179,84,0.16)]"
                    : "border-border-celestial bg-bg-void/60 text-text-mist hover:border-accent-aether/55 hover:text-text-starlight"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-accent-gold" : "text-accent-aether"
                    }`}
                  />
                  <span className="font-display text-sm font-semibold truncate">
                    {label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {hasDirty && (
                    <span
                      title="Modifiche non salvate"
                      className="h-2 w-2 rounded-full bg-accent-gold"
                    />
                  )}
                  <span className="rounded-full border border-border-celestial bg-bg-panel/80 px-2 py-0.5 text-[10px] text-text-starlight">
                    {count}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </ArcaneCard>

      {statusMsg && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-2 ${
            statusMsg.type === "ok"
              ? "border-accent-aether/55 bg-accent-aether/12 text-text-starlight"
              : "border-red-400/55 bg-red-500/12 text-red-200"
          }`}
        >
          <span>{statusMsg.text}</span>
          {statusMsg.link && (
            <a
              href={statusMsg.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-accent-gold underline"
            >
              <span>Vedi commit</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      {loading ? (
        <ArcaneCard interactive={false} padding="lg" className="text-center">
          <p className="text-sm text-text-mist">
            Caricamento archivio R-Table in corso...
          </p>
        </ArcaneCard>
      ) : (
        <>
          {activeTab === "campagne" && (
            <CampaignsEditor
              campaigns={campaigns}
              taxonomy={taxonomy}
              covers={covers}
              saving={saving}
              dirty={dirtyMap.campagne}
              onChangeCampaigns={(next) => {
                setCampaigns(next);
                setDirtyMap((p) => ({ ...p, campagne: true }));
              }}
              onChangeTaxonomy={(next) => {
                setTaxonomy(next);
                setDirtyMap((p) => ({ ...p, campagne: true }));
              }}
              onSaveAll={(label) =>
                saveUpdates(
                  ["campagne"],
                  [
                    { chapter: "campaigns", data: campaigns },
                    { chapter: "campaign-taxonomy", data: taxonomy },
                  ],
                  label
                )
              }
              onUploadCover={async (file) => {
                const res = await uploadAsset(file, "covers");
                return res ? res.url : null;
              }}
            />
          )}

          {activeTab === "fucina" && (
            <ToolsEditor
              tools={tools}
              campaigns={campaigns}
              downloads={downloads}
              saving={saving}
              dirty={dirtyMap.fucina}
              onChangeTools={(next) => {
                setTools(next);
                setDirtyMap((p) => ({ ...p, fucina: true }));
              }}
              onSaveTools={(label) =>
                saveUpdates(
                  ["fucina"],
                  [{ chapter: "tools", data: tools }],
                  label
                )
              }
              onUploadFile={(file) => uploadAsset(file, "downloads")}
            />
          )}

          {activeTab === "progetti" && (
            <ProjectsEditor
              projects={projects}
              saving={saving}
              dirty={dirtyMap.progetti}
              onChangeProjects={(next) => {
                setProjects(next);
                setDirtyMap((p) => ({ ...p, progetti: true }));
              }}
              onSaveProjects={(label) =>
                saveUpdates(
                  ["progetti"],
                  [{ chapter: "projects", data: projects }],
                  label
                )
              }
            />
          )}

          {activeTab === "tavola" && tavola && (
            <TavolaEditor
              tavola={tavola}
              saving={saving}
              dirty={dirtyMap.tavola}
              onChangeTavola={(next) => {
                setTavola(next);
                setDirtyMap((p) => ({ ...p, tavola: true }));
              }}
              onSaveTavola={(label) =>
                saveUpdates(
                  ["tavola"],
                  [{ chapter: "tavola", data: tavola }],
                  label
                )
              }
            />
          )}
        </>
      )}
    </div>
  );
}
