import { useRef } from "react";

import WorldItems from "./world-items";
import { EditComponent } from "./edit-component";
import { ResizeHandle } from "./resize-handle";
import { useContentTab } from "../contexts/content-tab-context";
import { useWorldSelection } from "../hooks/use-world-selection";

const MIN_WIDTH = 240;
const MAX_WIDTH = 380;

/** The right column: the layers on top, the inspector of the selected object below. */
export default function RightPanels({ objectCount, showWorldItems, setShowWorldItems }) {
  const panel = useRef<HTMLDivElement>(null);

  const {
    activeTab,
    rightBarWidth,
    rightBarDivider,
    editPanelAttached,
    singleWorldItemsHeight,
    setRightBarWidth,
    setRightBarDivider,
    setSingleWorldItemsHeight,
  } = useContentTab();

  const { singleSelected: selected } = useWorldSelection();

  const showInspector = Boolean(selected?.data.id) && (editPanelAttached || activeTab === "script");

  if (!showWorldItems && !showInspector) return <div className="rightPanels" style={{ width: 0 }} />;

  // shares of the column, in percent
  const layersShare = showInspector ? rightBarDivider[0] : singleWorldItemsHeight;
  const total = panel.current?.offsetHeight || window.innerHeight - 70;

  return (
    <div ref={panel} className="rightPanels">
      {showWorldItems && (
        <section aria-label="Layers" className="rightPanelDivision" style={{ height: `${layersShare}%`, flexShrink: 0 }}>
          <WorldItems count={objectCount} showWorldItems={showWorldItems} setShowWorldItems={setShowWorldItems} />
          <ResizeHandle
            axis="y"
            label="Height of the layers"
            size={(layersShare / 100) * total}
            min={140}
            max={showInspector ? total - 160 : total}
            style={{ bottom: 0 }}
            onResize={(height) => {
              const share = (height / total) * 100;
              if (showInspector) setRightBarDivider([share, 100 - share]);
              else setSingleWorldItemsHeight(share);
            }}
          />
        </section>
      )}

      {showInspector && (
        <section aria-label="Inspector" className="rightPanelDivision">
          <EditComponent className="w-full" showWorldItems={showWorldItems} onSizeChanged={null} />
        </section>
      )}

      <ResizeHandle
        axis="x"
        label="Width of the right column"
        size={rightBarWidth}
        min={MIN_WIDTH}
        max={MAX_WIDTH}
        direction={-1}
        style={{ left: 0 }}
        onResize={setRightBarWidth}
      />
    </div>
  );
}
