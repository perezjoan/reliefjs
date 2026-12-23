import dynamic from "next/dynamic";
import RightPanels from "./right-panels";
import CenterPanel from "./center-panel";
import { ContentTab } from "./content-tab";
import { WorldConfigPanel } from "./world-config-panel";
import { useUserUploads } from "../hooks/use-user-uploads";
import { useContentTab } from "../contexts/content-tab-context";
import { useCoordsChangeHandler } from "../hooks/use-coords-change-handler";
import { useWorldUpdateHandler } from "../hooks/use-world-update-handler";

const AssetBrowser = dynamic(() => import("./content-tab/add-assets"), {
  ssr: false,
});

interface EditWorldProps {
  objectCount: number;
  showWorldItems: boolean;
  setShowWorldItems: (show: boolean) => void;
}

/** The panels around the 3D view: asset browser or settings, layers, inspector. */
export function EditWorld({ objectCount, showWorldItems, setShowWorldItems }: EditWorldProps) {
  useUserUploads();
  useWorldUpdateHandler();
  useCoordsChangeHandler();

  const { tabWidth, activeTab, rightBarWidth } = useContentTab();

  return (
    <div
      className="studioEditor"
      style={{
        // @ts-ignore
        "--tabWidth": `${tabWidth}px`,
        "--rightPanelWidth": `${rightBarWidth}px`,
      }}
    >
      <div className="tabs">
        {activeTab === "addAssetsV1" && (
          <ContentTab>
            <AssetBrowser />
          </ContentTab>
        )}
        {activeTab === "settings" && (
          <ContentTab>
            <WorldConfigPanel />
          </ContentTab>
        )}
      </div>

      {activeTab !== "script" && <CenterPanel showWorldItems={showWorldItems} />}

      <RightPanels
        objectCount={objectCount}
        showWorldItems={showWorldItems}
        setShowWorldItems={setShowWorldItems}
      />
    </div>
  );
}
