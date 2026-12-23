import { useRef, useEffect, useState, useMemo, useId } from "react";
import { classes } from "../../utils/classes";
import { useEditorService } from "../../contexts/editor-service-context";

import { usePromptTip } from "../../hooks/use-prompt-tip";
import { useWorldToolsState } from "../../hooks/use-world-tools-state";
import { ScrollableSection } from "../scrollable-section";
import { EngineFacade } from "../../utils/engine-api";
import { useUserStudioProfile } from "../../hooks/use-user-studio-profile";
import { useWorldSelection } from "../../hooks/use-world-selection";
import { useWorldEvent } from "../../hooks/use-world-event";
import { useContentTab } from "../../contexts/content-tab-context";
import { useSelectionEditor } from "./use-selection-editor";
import { useEventCallback } from "../../hooks/use-event-callback";
import { useCurrentGameData } from "../../contexts/game-data-context";
import { useWorldTransformerState } from "../../hooks/use-world-transformer-state";
import Icon from "../../ui/icon";
import { iconForType } from "../../ui/icon/component-icons";
import { RenameField } from "../rename-field";
import { isComponentLocked, hasOwnLock } from "@reliefjs/engine-edit/utils/lock";

export function EditComponent({ className, showWorldItems, onSizeChanged }) {
  //
  const { store, gameData } = useCurrentGameData();

  const wrapper = useRef(null);
  const panel = useRef(null);
  const resizerWrapper = useRef(null);

  const {
    activeTab,
    setHideEditorUi,
    editPanelAttached,
    setEditPanelAttached,
  } = useContentTab();

  const id = useId();
  const { editor } = useEditorService();
  const { uiEditor, selected } = useSelectionEditor();
  const selection = useWorldSelection();
  const { showPrompt } = usePromptTip();
  const toolsState = useWorldToolsState();
  const { isNewUser } = useUserStudioProfile();
  const transformState = useWorldTransformerState();

  let title = selected.data.name || selected.info.title;

  const [error, setError] = useState<String>("");

  useWorldEvent(EngineFacade.Events.COMPONENTS_COORDS_CHANGED_STARTED, () => {
    setHideEditorUi(true);
  });

  useWorldEvent(EngineFacade.Events.COMPONENTS_COORDS_CHANGED, () => {
    setHideEditorUi(false);
  });

  const canFocus = useMemo(() => {
    //
    if (!selection.singleSelected) return false;

    return editor.getComponentEditor(selection.singleSelected.data.id)
      ?.isFocusable;
    //
  }, [selection.singleSelected?.data.id]);

  // const canTransform =
  //     transformState.targets?.length === selected?.allSelected?.length;

  const canLock = (selected.data as any).position != null;

  // Locked itself or inside a locked group: the panel can be read, not used,
  // until it is unlocked.
  const lockedAll =
    hasOwnLock(selected.data) || isComponentLocked(editor.getComponent(selected.data.id));

  const canDraw = useMemo(() => {
    //
    const instance = selection.singleSelected;

    if (instance == null) return false;

    return instance.data.type === "batch" || instance?._canBatchDraw();
    //
  }, [selection.singleSelected]);

  const handleFocus = () => {
    //
    if (!canFocus) return;

    editor.focusOnComponent(selected?.data?.id);
  };

  const updateComponentName = (value) => {
    editor.updateComponents([
      {
        id: selected.data.id,
        changes: {
          name: value,
        },
        undo: {
          name: selected.data.name,
        },
      },
    ]);
  };

  const submitNewName = (newName) => {
    setError(null);

    if (newName == "") {
      throw new Error("Field can't be empty");
      return;
    }
    //
    try {
      updateComponentName(newName);
    } catch (e) {
      setError(e.message);
    }
  };

  // const disableLock = selected?.info?.disableLock;

  const canDelete = !selected?.info?.required && !lockedAll;

  // const canEdit = selected?.data?.meta?.metaType !== "nft";

  const locked = selected?.data?.lock?.position;

  const lockedBy = selected?.data?.lock?.lockedBy;

  const isBehavior = editor.isBehavior(selected?.data?.type as string);
  // const isBehavior = true;

  const onDelete = () => {
    //
    if (locked) return;

    if (isNewUser) {
      showPrompt("objectBackspaceDelete");
    }

    editor.deleteSelection();
  };

  const handleDraw = () => {
    editor.setDrawerTool({
      enabled: !toolsState.drawer,
    });
  };

  const onToggleLock = useEventCallback(
    (e) => {
      if (!canLock) return;
      editor.toggleComponentsLock([selected.data.id]);
    },
    [canLock]
  );

  const resizeObserver = new ResizeObserver((entries) => {
    onSizeChanged?.();
  });

  // Observe one or multiple elements
  useEffect(() => {
    if (resizerWrapper.current && onSizeChanged) {
      resizeObserver.observe(resizerWrapper.current);
    }
  }, [selected]);

  let el = null;

  if (uiEditor != null) {
    //
    el = (
      <div
        key={title}
        ref={panel}
        className={classes(
          "edit-layout max-h-full z-[1000] flex flex-col px-3 select-none w-full text-studio-text pointer-events-auto min-h-0",
          !editPanelAttached && "detached pointer-events-none"
        )}
      >
        <div
          className={classes(
            "edit-header studio-panel-head -mx-3 w-[calc(100%+24px)] relative",
            isBehavior && "text-studio-orange"
          )}
        >
          <RenameField
            id={id}
            disabledEditing={lockedAll}
            value={title}
            error={error}
            resetError={() => {
              setError(null);
            }}
            onSubmit={(val) => {
              submitNewName(val);
            }}
          />

          <span className="edit-header-icon order-1 text-studio-cyan">
            <Icon id={isBehavior ? "behavior" : iconForType(String(selected.data.type))} size={17} />
          </span>

          <div className="order-[3] flex shrink-0 items-center">
            <button
              type="button"
              className="studio-tool studio-tool-small"
              title={editPanelAttached || activeTab === "script" ? "Take the panel out" : "Put the panel back in the column"}
              aria-label={editPanelAttached || activeTab === "script" ? "Take the panel out" : "Put the panel back in the column"}
              onClick={() => {
                setEditPanelAttached(!editPanelAttached);
              }}
              disabled={activeTab === "script"}
            >
              <Icon id={editPanelAttached || activeTab === "script" ? "detach-tab" : "attach-tab"} size={16} />
            </button>

            <button
              type="button"
              className="studio-tool studio-tool-small"
              title="Close"
              aria-label="Close the inspector"
              onClick={() => {
                editor.selectComponents([]);
              }}
            >
              <Icon id="close" size={16} />
            </button>
          </div>
        </div>

        <div className="edit-actions flex shrink-0 items-center gap-0.5 py-1">
          <span className="studio-label min-w-0 flex-1 truncate" title="Type of object">
            {String(selected.info?.title ?? selected.data.type)}
          </span>
          {(
            [
              ["pencil", "Draw many of these with the mouse", !canDraw || lockedAll, handleDraw, toolsState.drawer],
              ["target", "Look at it", !canFocus, handleFocus, undefined],
              [locked ? "lock" : "unlock", locked ? "Unlock" : "Lock", !canLock, onToggleLock, Boolean(locked)],
              ["trash", "Delete", !canDelete, onDelete, undefined],
            ] as const
          ).map(([icon, label, disabled, action, pressed]) => (
            <button
              key={icon}
              type="button"
              className="studio-tool studio-tool-small"
              title={label}
              aria-label={label}
              aria-pressed={pressed}
              disabled={Boolean(disabled)}
              onClick={action as any}
            >
              <Icon id={icon} size={16} />
            </button>
          ))}
        </div>

        {lockedAll && (
          <div className="edit-locked-note shrink-0 px-1 py-2 text-[11px] text-studio-muted flex items-center gap-1.5">
            <Icon id="lock" width={10} height={12} />
            {hasOwnLock(selected.data) ? "Locked: unlock to edit" : "In a locked group: unlock the group to edit"}
          </div>
        )}

        <ScrollableSection className="!-mx-3 !w-[calc(100%+24px)] [&>.scrollable-wrapper]:!px-3 [&>.scrollable-wrapper]:!pb-0">
          <div
            className={classes("resizer-wrapper w-full", lockedAll && "opacity-50")}
            ref={resizerWrapper}
            inert={lockedAll || undefined}
          >
            {uiEditor}
          </div>
        </ScrollableSection>
      </div>
    );
  }

  return (
    <div
      key={selected?.data.id ?? "no-sel"}
      ref={wrapper}
      className={classes("edit-wrapper pointer-events-none z-[2] flex justify-start items-end flex-col w-full relative h-full min-h-0", className)}
    >
      {el}
    </div>
  );
}
