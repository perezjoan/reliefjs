import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { classes } from "../../../utils/classes";
import { MIN_HEIGHT, MIN_WIDTH, useContentTab } from "../../../contexts/content-tab-context";
import { useWorldSelection } from "../../../hooks/use-world-selection";
import { Icon } from "../../../ui/icon";
import { useLibrary } from "../../content-bar";
import { ResizeHandle } from "../../resize-handle";
import { Loading } from "../components/loading";

const Marketplace = dynamic(() => import("./marketplace"), {
  ssr: false,
  loading: () => <Loading />,
});

const Uploads = dynamic(() => import("./uploads"), {
  ssr: false,
  loading: () => <Loading />,
});

const Owned = dynamic(() => import("./owned"), {
  ssr: false,
  loading: () => <Loading />,
});

const MAX_WIDTH = 480;

/** The asset browser: one panel docked to the rail. */
export default function AssetBrowser() {
  const {
    addAssetsHeight,
    setAddAssetsHeight,
    tabWidth,
    setTabWidth,
    isReplaceToggled,
    activeEnvironment,
  } = useContentTab();

  const { open, show } = useLibrary();
  const selection = useWorldSelection();
  const [environment, setEnvironment] = useState(activeEnvironment);
  const [room, setRoom] = useState(() => window.innerHeight - 70);

  const selected = selection?.singleSelected?.data as any;

  useEffect(() => setEnvironment(activeEnvironment), [activeEnvironment]);

  // a token avatar is replaced by another token
  useEffect(() => {
    if (isReplaceToggled && selected?.type === "avatar" && selected?.meta?.token_id) {
      setEnvironment("owned");
    }
  }, [isReplaceToggled, selected]);

  useEffect(() => {
    const onResize = () => setRoom(window.innerHeight - 70);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (!environment) return null;

  const height = Math.min(addAssetsHeight, room);

  return (
    <section
      aria-label="Asset browser"
      className={classes(
        "relative flex flex-col overflow-hidden border-b border-r border-studio-line bg-studio-panel",
        "[&>.env]:flex [&>.env]:min-h-0 [&>.env]:min-w-0 [&>.env]:flex-1 [&>.env]:flex-col [&>.env]:gap-2 [&>.env]:p-2",
        "[&_.scrollable-section]:flex-1",
      )}
      style={{ width: `${tabWidth}px`, height: `${height}px` }}
    >
      <header className="studio-panel-head">
        <h2 className="min-w-0 flex-1 truncate">
          {isReplaceToggled ? "Replace the selected object" : (open?.title ?? "Assets")}
        </h2>
        <button type="button" className="studio-tool studio-tool-small" title="Close" aria-label="Close" onClick={() => show(null)}>
          <Icon id="close" size={16} />
        </button>
      </header>

      {environment === "marketplace" && <Marketplace width={tabWidth} />}
      {environment === "uploads" && <Uploads width={tabWidth} />}
      {environment === "owned" && <Owned width={tabWidth} />}

      <ResizeHandle
        axis="y"
        label="Height of the asset browser"
        size={height}
        min={MIN_HEIGHT}
        max={room}
        style={{ bottom: 0 }}
        onResize={(value) => {
          setAddAssetsHeight(value);
          localStorage.setItem("studio.assetsHeight", String(value));
        }}
      />
      <ResizeHandle
        axis="x"
        label="Width of the asset browser"
        size={tabWidth}
        min={MIN_WIDTH}
        max={MAX_WIDTH}
        style={{ right: 0 }}
        onResize={setTabWidth}
      />
    </section>
  );
}
