import { useEffect, useMemo, useState, type ReactNode } from "react";
import { classes } from "../utils/classes";
import { StudioScene } from "./studio-scene";
import { GameDataProvider, useCurrentGameData } from "../contexts/game-data-context";
import { EngineFacade } from "../utils/engine-api";
import { EditWorld } from "./edit-world";
import { ContentBar, LIBRARY_SECTIONS, useLibrary } from "./content-bar";
import { WorldSettingsToolbar } from "./world-settings/toolbar";
import { FeatureValues } from "./feature-values";
import { EditorNotice, StatusBar } from "./status-bar";
import { WorldMenu } from "./world-menu";
import { gameUrl } from "../services/current-world";
import { StudioLoading, StudioPage } from "./studio-loading";
import { BrandMark } from "../brand";
import { Icon } from "../ui/icon";
import { getComponentPrimaryGroup } from "../hooks/component-hooks";
import { EditoServiceProvider, useEditorService } from "../contexts/editor-service-context";
import { ContentTabProvider, useContentTab } from "../contexts/content-tab-context";
import { TokenProvider } from "../contexts/token-context";
import { useWorldToolsState } from "../hooks/use-world-tools-state";
import { showError } from "../modals/context";
import { useUndoState } from "../hooks/use-undo-state";

function UndoButtons() {
  const { canUndo, canRedo, undo, redo } = useUndoState();

  return (
    <div className="flex items-center gap-0.5 px-1.5">
      <button type="button" className="studio-tool" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!canUndo} onClick={undo}>
        <Icon id="undo" size={18} />
      </button>
      <button type="button" className="studio-tool" title="Redo (Ctrl+Y)" aria-label="Redo" disabled={!canRedo} onClick={redo}>
        <Icon id="redo" size={18} />
      </button>
    </div>
  );
}

function TopBar({ ready, headerActions, objectCount, showLayers, setShowLayers }) {
  const { editor } = useEditorService();
  const toolsState = useWorldToolsState();
  const { open, show } = useLibrary();
  const { store } = useCurrentGameData();

  const run = async () => {
    // the game reads the saved files
    if (await store.saveNow()) window.open(gameUrl().toString(), "_blank");
    else showError("Your last edits could not be saved yet. The studio keeps trying; run the world once the red message below is gone.", "Not saved");
  };

  return (
    <header className="fixed left-0 top-0 z-[101] flex h-[var(--studio-top)] w-full items-center border-b border-studio-line bg-studio-panel">
      <div className="flex shrink-0 items-center gap-2 pl-[21px] pr-3">
        <BrandMark />
        <WorldMenu />
        <button
          type="button"
          className="studio-tool"
          aria-pressed={open != null}
          onClick={() => show(open ? null : LIBRARY_SECTIONS[0])}
        >
          <Icon id="plus" size={18} />
          Add
        </button>
      </div>

      {ready && (
        <>
          <div className="border-l border-studio-line">
            <UndoButtons />
          </div>
          <WorldSettingsToolbar />
        </>
      )}

      <div className="ml-auto flex shrink-0 items-center gap-1.5 pr-2">
        <button
          type="button"
          className="studio-tool"
          title={toolsState.gridViewer ? "Hide the grid" : "Show the grid"}
          aria-pressed={Boolean(toolsState.gridViewer)}
          disabled={!ready}
          onClick={() => void editor.setGridViewer(!toolsState.gridViewer)}
        >
          <Icon id="grid" size={18} />
          Grid
        </button>
        <button
          type="button"
          className="studio-tool"
          title={showLayers ? "Hide the layers" : "Show the layers"}
          aria-pressed={showLayers}
          disabled={!ready}
          onClick={() => setShowLayers(!showLayers)}
        >
          <Icon id="layers" size={18} />
          Layers
          <span className="studio-count">{objectCount ?? 0}</span>
        </button>

        {headerActions}

        <button
          type="button"
          className="studio-tool studio-tool-primary"
          title="Open the world in a new tab"
          onClick={() => void run()}
        >
          <Icon id="play" size={16} fill="currentColor" />
          Run
        </button>
      </div>
    </header>
  );
}

function StudioUI_Child({ headerActions }: { headerActions?: ReactNode }) {
  const { gameData } = useCurrentGameData();
  const [isEditorReady, setIsEditorReady] = useState(false);
  const [showWorldItems, setShowWorldItems] = useState(false);

  const { hideEditorUi } = useContentTab();

  const objectCount = useMemo(() => {
    if (!isEditorReady) return undefined;

    return Object.values(gameData.components).filter((it) => getComponentPrimaryGroup(it)).length;
  }, [isEditorReady, gameData.components]);

  useEffect(() => {
    const dispose = EngineFacade.on(EngineFacade.Events.EDITOR_STATE_CHANGED, (event) => {
      setIsEditorReady(event.state === EngineFacade.EDITOR_STATES.READY);
    });

    return () => {
      dispose?.();
    };
  }, []);

  return (
    <div
      className={classes("studio-container fixed inset-0 select-none", hideEditorUi && "hideUi")}
    >
      <TopBar
        ready={isEditorReady}
        headerActions={headerActions}
        objectCount={objectCount}
        showLayers={showWorldItems}
        setShowLayers={setShowWorldItems}
      />

      <ContentBar />

      <div className="studio-canvas absolute bottom-[var(--studio-bottom)] left-[var(--studio-rail)] right-0 top-[var(--studio-top)] overflow-hidden bg-studio-bg">
        <StudioScene game={gameData} />
      </div>

      <div className="studio-ui-click pointer-events-none transition-opacity duration-100">
        {isEditorReady && (
          <EditWorld
            objectCount={objectCount}
            showWorldItems={showWorldItems}
            setShowWorldItems={setShowWorldItems}
          />
        )}
      </div>

      <StatusBar ready={isEditorReady} objectCount={objectCount} />
      <EditorNotice />
      <FeatureValues />

      {/* covers the 3D view, and the panels that have nothing to show yet */}
      {!isEditorReady && <StudioLoading />}

      <div className="fixed inset-0 z-[1000] hidden max-[668px]:block [@media(max-height:480px)]:block">
        <StudioPage>
          <p>
            This window is too small for the editor.
            <br />
            Make it larger to go on.
          </p>
        </StudioPage>
      </div>
    </div>
  );
}

export function StudioUI({ game, headerActions }: { game: any; headerActions?: ReactNode }) {
  return (
    <GameDataProvider gameData={game}>
      <EditoServiceProvider>
        <ContentTabProvider>
          <TokenProvider>
            <StudioUI_Child headerActions={headerActions} />
          </TokenProvider>
        </ContentTabProvider>
      </EditoServiceProvider>
    </GameDataProvider>
  );
}
