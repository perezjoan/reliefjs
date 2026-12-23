"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { gameUrl } from "../services/current-world";
import { ClientGameService } from "../services/client-game-service";
import { useContentTab } from "../contexts/content-tab-context";
import { useCurrentGameData } from "../contexts/game-data-context";
import { useAccess } from "../contexts/access-context";
import { ImageInput } from "./gui/controls/image-input";
import { RolesTab } from "./settings/roles-tab";
import { MembersTab } from "./settings/members-tab";
import { Icon } from "../ui/icon";
import { ErrorNote, inputCls, labelCls } from "./settings/ui";
import type { ChunkConfig } from "../server/game-service";
import { EVERYONE_ROLE_ID, type Role } from "../server/access/types";
import type { Permission } from "../server/access/permissions";

type TabId = "chunk" | "roles" | "members";

/** Each tab shows only to people holding one of its permissions. */
const TABS: { id: TabId; label: string; needs: Permission[] }[] = [
  { id: "chunk", label: "Chunk", needs: ["manage_world"] },
  { id: "roles", label: "Roles", needs: ["manage_roles"] },
  { id: "members", label: "Members", needs: ["manage_members", "ban_members"] },
];

export function WorldConfigPanel() {
  const { can } = useAccess();
  const tabs = TABS.filter((t) => t.needs.some(can));
  const [chosen, setTab] = useState<TabId | null>(null);
  const tab = tabs.find((t) => t.id === chosen)?.id ?? tabs[0]?.id ?? null;

  const { setActiveTab } = useContentTab();
  const { gameData } = useCurrentGameData();
  const initialChunk = (gameData as any)?._chunkKey ?? null;

  return (
    <section
      aria-label="World settings"
      className="content-tab flex h-[calc(100vh-var(--studio-top)-var(--studio-bottom))] w-[min(560px,55vw)] flex-col overflow-hidden border-r border-studio-line bg-studio-panel text-studio-text"
    >
      <header className="studio-panel-head">
        <h2 className="mr-auto">World settings</h2>
        <button
          type="button"
          className="studio-tool studio-tool-small"
          title="Close"
          aria-label="Close the settings"
          onClick={() => setActiveTab(null)}
        >
          <Icon id="close" size={16} />
        </button>
      </header>

      <div role="tablist" className="flex shrink-0 gap-4 border-b border-studio-line px-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px h-9 border-b-2 text-[13px] leading-[18px] ${
              tab === t.id ? "border-studio-cyan text-studio-text" : "border-transparent text-studio-muted hover:text-studio-text"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === "chunk" && <ChunkConfigTab initialChunk={initialChunk} />}
        {tab === "roles" && <RolesTab />}
        {tab === "members" && <MembersTab />}
        {!tab && <p className="text-[13px] text-studio-muted">You don't have permission to change world settings.</p>}
      </div>
    </section>
  );
}

/**
 * Open the game in a new tab as a member holding only this role (plus
 * @everyone), Discord's "View server as role". The game server honours it
 * only for administrators.
 */
function PreviewRoleButton({ roleId, name }: { roleId: string; name: string }) {
  return (
    <button
      type="button"
      title={`Play as ${name}`}
      aria-label={`Play as ${name}`}
      onClick={() => {
        const url = gameUrl();
        url.searchParams.set("previewRole", roleId);
        window.open(url.toString(), "_blank");
      }}
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-studio-sm text-studio-muted hover:bg-studio-hover hover:text-studio-text"
    >
      <Icon id="play" size={14} />
    </button>
  );
}

function ChunkConfigTab({ initialChunk }: { initialChunk?: string | null }) {
  const { can } = useAccess();
  const canPreview = can("administrator");
  const [chunks, setChunks] = useState<string[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [chunkKey, setChunkKey] = useState<string>("");
  const [config, setConfig] = useState<ChunkConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Public = no roles listed. Restricted with nothing ticked yet is allowed while editing. */
  const [restricted, setRestricted] = useState(false);
  /** The roles last ticked, restored when switching back from Public. */
  const lastAuth = useRef<string[]>([]);
  /** Delete takes two clicks: the first arms it for this chunk. */
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => setConfirmDelete(false), [chunkKey]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [list, r] = await Promise.all([
        ClientGameService.listChunks(),
        ClientGameService.getRoles(),
      ]);
      if (!alive) return;
      setChunks(list);
      setRoles(r);
      const first = initialChunk && list.includes(initialChunk) ? initialChunk : list[0];
      setChunkKey(first ?? "");
    })();
    return () => {
      alive = false;
    };
  }, [initialChunk]);

  useEffect(() => {
    if (!chunkKey) {
      setConfig(null);
      return;
    }
    let alive = true;
    ClientGameService.getChunkConfig(chunkKey).then((c) => {
      if (!alive) return;
      setConfig(c);
      setRestricted(c.auth.length > 0);
      lastAuth.current = c.auth;
    });
    return () => {
      alive = false;
    };
  }, [chunkKey]);

  const tagsText = useMemo(() => (config?.info.tags ?? []).join(", "), [config]);

  if (chunks.length === 0) {
    return <p className="text-[13px] leading-[18px] text-studio-muted">No chunks yet. Add assets to the scene first.</p>;
  }

  const patchInfo = (patch: Partial<ChunkConfig["info"]>) =>
    setConfig((c) => (c ? { ...c, info: { ...c.info, ...patch } } : c));

  const toggleAuth = (roleId: string) =>
    setConfig((c) => {
      if (!c) return c;
      const has = c.auth.includes(roleId);
      return {
        ...c,
        auth: has ? c.auth.filter((id) => id !== roleId) : [...c.auth, roleId],
      };
    });

  const setAccessMode = (mode: "public" | "restricted") => {
    if ((mode === "restricted") === restricted) return;
    setRestricted(mode === "restricted");
    setConfig((c) => {
      if (!c) return c;
      if (mode === "public") {
        lastAuth.current = c.auth;
        return { ...c, auth: [] };
      }
      return { ...c, auth: lastAuth.current };
    });
  };

  const removeChunk = async () => {
    if (!chunkKey) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      await ClientGameService.deleteChunk(chunkKey);
      const list = await ClientGameService.listChunks();
      setChunks(list);
      setChunkKey(list[0] ?? "");
    } catch {
      setError("Couldn't delete. You may not have the Manage World permission.");
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const save = async () => {
    if (!config || !chunkKey) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const res = await ClientGameService.setChunkConfig(chunkKey, config);
      if (!res.success) {
        setError(res.error ?? "Couldn't save.");
        return;
      }
      // Show the slug as the server stored it (lowercased, dashes).
      const stored = await ClientGameService.getChunkConfig(chunkKey);
      patchInfo({ slug: stored.info.slug });
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch {
      setError("Couldn't save. You may not have the Manage World permission.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl space-y-4">
      <div>
        <label className={labelCls}>Chunk</label>
        <select
          className={inputCls}
          value={chunkKey}
          onChange={(e) => setChunkKey(e.target.value)}
        >
          {chunks.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </div>

      {config && (
        <>
          <div>
            <label className={labelCls}>Title</label>
            <input
              className={inputCls}
              value={config.info.title ?? ""}
              onChange={(e) => patchInfo({ title: e.target.value })}
            />
          </div>

          <div>
            <label className={labelCls}>Slug</label>
            <input
              className={inputCls}
              value={config.info.slug ?? ""}
              placeholder={chunkKey}
              onChange={(e) => patchInfo({ slug: e.target.value })}
            />
            <p className="mt-1 text-[12px] leading-[17px] text-studio-muted">
              Used in links: ?plot={config.info.slug || chunkKey}. Letters, numbers and dashes.
            </p>
          </div>

          <div>
            <label className={labelCls}>Owner</label>
            <input
              className={inputCls}
              value={config.info.owner ?? ""}
              onChange={(e) => patchInfo({ owner: e.target.value })}
            />
          </div>

          <div>
            <label className={labelCls}>Tags (comma separated)</label>
            <input
              className={inputCls}
              value={tagsText}
              onChange={(e) =>
                patchInfo({
                  tags: e.target.value
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>

          <div>
            <label className={labelCls}>Image</label>
            <ImageInput
              value={config.info.image ? { image: config.info.image } : null}
              accept="image/png, image/jpeg, image/jpg, image/webp"
              acceptLabel=".png .jpg .webp"
              onChange={(v: any) =>
                patchInfo({ image: v?.image ?? v?.path ?? "" })
              }
            />
          </div>

          <div>
            <label className={labelCls}>Description</label>
            <textarea
              className={`${inputCls} h-24 resize-none`}
              value={config.info.description ?? ""}
              onChange={(e) => patchInfo({ description: e.target.value })}
            />
          </div>

          <div>
            <label className={labelCls}>Access</label>
            <div className="mb-2 inline-flex rounded-studio border border-studio-line p-0.5" role="radiogroup" aria-label="Access">
              {([
                ["public", "Public"],
                ["restricted", "Restricted"],
              ] as const).map(([mode, label]) => {
                const active = (mode === "restricted") === restricted;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setAccessMode(mode)}
                    className={`rounded-studio-sm px-3 py-1 text-[13px] leading-[18px] ${
                      active ? "bg-studio-accent text-studio-on-accent font-medium" : "text-studio-muted hover:text-studio-text"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="mb-2 text-[12px] leading-[17px] text-studio-muted">
              {restricted
                ? "Only players with one of the ticked roles can enter. Admins always can."
                : "Anyone can enter, signed in or not."}
            </p>

            <div className="space-y-1.5">
              {/* @everyone can't be ticked: picking Public is how a chunk is opened to everyone. */}
              <div className="flex items-center gap-2">
                <span className={`flex flex-1 items-center gap-2 text-[13px] leading-[18px] ${restricted ? "text-studio-muted" : ""}`}>
                  {restricted && <input type="checkbox" checked={false} disabled aria-label="@everyone" />}
                  <span className="h-3 w-3 rounded-full bg-studio-hover" />
                  @everyone
                </span>
                {canPreview && <PreviewRoleButton roleId={EVERYONE_ROLE_ID} name="@everyone" />}
              </div>
              {roles.filter((r) => r.id !== EVERYONE_ROLE_ID).map((r) => (
                <div key={r.id} className="flex items-center gap-2">
                  <label className={`flex flex-1 items-center gap-2 text-[13px] leading-[18px] ${restricted ? "cursor-pointer" : ""}`}>
                    {restricted && (
                      <input
                        type="checkbox"
                        checked={config.auth.includes(r.id)}
                        onChange={() => toggleAuth(r.id)}
                      />
                    )}
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ background: r.color }}
                    />
                    {r.name}
                  </label>
                  {canPreview && <PreviewRoleButton roleId={r.id} name={r.name} />}
                </div>
              ))}
              {restricted && config.auth.length === 0 && (
                <p className="pt-1 text-[12px] leading-[17px] text-studio-warn">
                  Tick at least one role. With none ticked, the chunk saves as public.
                </p>
              )}
            </div>
          </div>

          {error && <ErrorNote onClose={() => setError(null)}>{error}</ErrorNote>}
          <SaveBar saving={saving} saved={saved} onSave={save} />

          <div className="border-t border-studio-line pt-4">
            <button
              type="button"
              onClick={removeChunk}
              disabled={deleting}
              className={`rounded-studio px-3 py-2 text-[13px] leading-[18px] ${
                confirmDelete
                  ? "bg-studio-error font-medium text-studio-on-accent"
                  : "text-studio-error hover:text-studio-error"
              } disabled:opacity-40`}
            >
              {deleting ? "Deleting…" : confirmDelete ? `Click again to delete ${chunkKey}` : "Delete chunk"}
            </button>
            {confirmDelete && (
              <p className="mt-1 text-[12px] leading-[17px] text-studio-muted">
                Removes everything placed in this chunk, portals included, plus its title, slug and access settings.{" "}
                <button type="button" className="underline hover:text-studio-text" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </button>
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function SaveBar({
  saving,
  saved,
  onSave,
}: {
  saving: boolean;
  saved: boolean;
  onSave: () => void;
}) {
  return (
    <div className="flex items-center justify-end gap-3">
      {saved && <span className="text-[12px] leading-[17px] text-studio-ok">Saved</span>}
      <button
        onClick={onSave}
        disabled={saving}
        className="rounded-studio bg-studio-accent px-4 py-2 text-[13px] leading-[18px] font-medium text-studio-on-accent hover:bg-studio-accent-hover disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
