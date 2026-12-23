import { useContentTab } from "../../contexts/content-tab-context";
import { useAccess } from "../../contexts/access-context";
import { Icon } from "../../ui/icon";
import { classes } from "../../utils/classes";

/** What the rail can open in the asset browser. */
export const LIBRARY_SECTIONS = [
  { id: "world", label: "World", title: "World and objects", icon: "world", environment: "marketplace", category: "official" },
  { id: "models", label: "Models", title: "3D models", icon: "model", environment: "marketplace", category: "3d" },
  { id: "avatars", label: "Avatars", title: "Avatars", icon: "avatar", environment: "marketplace", category: "avatars" },
  { id: "owned", label: "Owned", title: "Owned tokens", icon: "wallet", environment: "owned", category: null },
  { id: "uploads", label: "Uploads", title: "Your uploads", icon: "upload", environment: "uploads", category: null },
] as const;

export function useLibrary() {
  const {
    activeTab,
    activeCategory,
    activeEnvironment,
    setActiveTab,
    setActiveCategory,
    setActiveEnvironment,
  } = useContentTab();

  const open =
    activeTab !== "addAssetsV1"
      ? null
      : (LIBRARY_SECTIONS.find((it) => it.environment === activeEnvironment && it.category === activeCategory) ?? null);

  const show = (section: (typeof LIBRARY_SECTIONS)[number] | null) => {
    setActiveTab(section ? "addAssetsV1" : null);
    if (!section) return;
    setActiveEnvironment(section.environment);
    setActiveCategory(section.category);
  };

  return { open, show };
}

function RailButton({ label, icon, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={classes(
        "relative flex h-[52px] w-full flex-col items-center justify-center gap-1 border-l-2 text-[11px] leading-[14px]",
        active
          ? "border-studio-cyan bg-studio-raised text-studio-text [&_.icon]:text-studio-cyan"
          : "border-transparent text-studio-muted hover:bg-studio-raised hover:text-studio-text",
      )}
    >
      <Icon id={icon} size={20} />
      {label}
    </button>
  );
}

/** The labelled rail at the left edge. */
export function ContentBar() {
  const { activeTab, setActiveTab } = useContentTab();
  const { open, show } = useLibrary();
  const { can } = useAccess();

  const canOpenSettings =
    can("manage_world") || can("manage_roles") || can("manage_members") || can("ban_members");

  return (
    <nav
      aria-label="Library"
      className="fixed bottom-[var(--studio-bottom)] left-0 top-[var(--studio-top)] z-[100] flex w-[var(--studio-rail)] flex-col overflow-y-auto border-r border-studio-line bg-studio-panel py-1 scrollbar-hidden"
    >
      {LIBRARY_SECTIONS.map((section) => (
        <RailButton
          key={section.id}
          label={section.label}
          icon={section.icon}
          active={open?.id === section.id}
          onClick={() => show(open?.id === section.id ? null : section)}
        />
      ))}

      {canOpenSettings && (
        <div className="mt-1 border-t border-studio-line pt-1">
          <RailButton
            label="Settings"
            icon="settings"
            active={activeTab === "settings"}
            onClick={() => setActiveTab(activeTab === "settings" ? null : "settings")}
          />
        </div>
      )}
    </nav>
  );
}
