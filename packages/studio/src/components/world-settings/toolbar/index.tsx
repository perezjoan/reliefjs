import React, { useEffect, useMemo, useState } from "react";
import { useHotkey } from "../../../hooks/use-hotkey";
import { useWorldSelection } from "../../../hooks/use-world-selection";
import { useWorldTransformerState } from "../../../hooks/use-world-transformer-state";
import { useEditorService } from "../../../contexts/editor-service-context";
import { useContentTab } from "../../../contexts/content-tab-context";

import Icon from "../../../ui/icon";

import { canChangeLock } from "../../../utils/editor";
import { useCurrentGameData } from "../../../contexts/game-data-context";
import { useWorldToolsState } from "../../../hooks/use-world-tools-state";

import { showConfirm, showError } from "../../../modals/context";

/** Keys typed in these belong to the field, not to the scene. */
const EXCLUDED_TAGS = { INPUT: true, TEXTAREA: true, SELECT: true };

interface ToolItem {
  key: ToolbarAction;
  label: string;
  icon: string;
  /** Stays pressed while it is on. */
  toggle?: boolean;
}

/** The tools of the top bar, in groups with a line between them. */
const TOOL_GROUPS: ToolItem[][] = [
  [
    { key: "translation", label: "Move handles", icon: "move", toggle: true },
    { key: "rotation", label: "Rotate handles", icon: "rotate", toggle: true },
    { key: "local-space", label: "Use the axes of the object", icon: "axes", toggle: true },
  ],
  [
    { key: "target", label: "Look at the selection (F)", icon: "target" },
    { key: "duplicate", label: "Duplicate (Ctrl+D)", icon: "duplicate" },
    { key: "replace", label: "Replace with another asset", icon: "replace", toggle: true },
    { key: "delete", label: "Delete (Del)", icon: "trash" },
  ],
];

type ToolbarAction =
  | "translation"
  | "rotation"
  | "replace"
  | "duplicate"
  | "local-space"
  | "toggleLock"
  | "delete"
  | "drawerTool"
  | "group"
  | "ungroup"
  | "target";

export function WorldSettingsToolbar() {
  //
  const { editor } = useEditorService();

  const selection = useWorldSelection();

  const { store } = useCurrentGameData();

  const [replaceStatus, setReplaceStatus] = useState(0);

  const { gameData } = store;

  const {
    activeTab,
    setActiveTab,
    setActiveTabCollapsed,
    isReplaceToggled,
    isReplaceLocked,
    setIsReplaceToggled,
    setIsReplaceLocked,
  } = useContentTab();

  useHotkey(
    (event) => {
      //
      if (
        (event.ctrlKey || event.metaKey) &&
        (event.key === "d" || event.key === "D")
      ) {
        event.preventDefault();
        handleAction("duplicate");
      }

      if (event.key === "Backspace" || event.key === "Delete") {
        confirmDelete();
      }

      if (event.key === "f" || event.key === "F") {
        //
        handleAction("target");
      }

      if (event.key === "g" || event.key === "G") {
        //
        if (event.shiftKey) handleAction("ungroup");
        else handleAction("group");
      }
    },
    EXCLUDED_TAGS
  );

  const transformState = useWorldTransformerState();

  const toolsState = useWorldToolsState();

  const confirmDelete = async () => {
    if (!canDelete || activeTab === "script" || document.getElementById("publish-module")) return;

    const count = selection.allSelected.length;

    await showConfirm(
      count > 1 ? `Delete ${count} objects?` : "Delete this object?",
      "Danger",
      "You can bring it back with undo.",
      async () => {
        try {
          await editor.deleteSelection();
        } catch (err) {
          console.error(err);

          showError(err?.message ?? "Cannot delete the selection");
        }
      },
    );
  };

  const handleAction = async (action: ToolbarAction) => {
    //
    if (action === "delete") {
      //
      await confirmDelete();
    } else if (action === "duplicate") {
      const insances = selection.allSelected.filter((it) => {
        // ensure we can duplicate
        return !it.info.singleton;
      });

      if (insances.length === 0) {
        return;
      }

      const ids = insances.map((item) => item.data.id);

      editor.duplicateComponents(ids);
    } else if (action === "group") {
      //
      if (canGroup) {
        editor.groupSelection().catch((err) => console.error("Group failed", err));
      }
    } else if (action === "ungroup") {
      //
      if (canUngroup) {
        editor.ungroupSelection().catch((err) => console.error("Ungroup failed", err));
      }
    } else if (action === "replace") {
      //
      if (!canReplace) return;

      let status = replaceStatus;

      if (replaceStatus === 1) {
        status = 0;
      } else {
        status = status + 1;
      }

      if (status !== 0) {
        setIsReplaceToggled(true);

        setActiveTab("addAssetsV1");

        setActiveTabCollapsed(false);

        if (status == 2) {
          setIsReplaceLocked(true);
        } else {
          setIsReplaceLocked(false);
        }
      } else {
        setIsReplaceLocked(false);
        setIsReplaceToggled(false);
      }

      setReplaceStatus(status);

      //
    } else if (action === "toggleLock") {
      //
      if (!canLock) return;

      editor.toggleComponentsLock(
        selection.allSelected
          .filter((it) =>
            canChangeLock(gameData, it?.data?.lock?.lockedBy, store.userId)
          )
          .map((it) => it.data.id)
      );
      //
    } else if (action === "translation") {
      //
      if (!canTranslate) return;
      transformState.toggleMode({
        enableTranslate: !transformState.enableTranslate,
      });
      //
    } else if (action === "local-space") {
      //
      if (!canTranslate) return;
      transformState.toggleMode({
        enableLocalSpace: !transformState.enableLocalSpace,
      });
      //
    } else if (action === "rotation") {
      //
      if (!canRotate) return;
      transformState.toggleMode({
        enableRotate: !transformState.enableRotate,
      });
      //
    } else if (action === "target") {
      //
      if (!canFocus) return;
      editor.focusOnComponent(selection.singleSelected.data.id);
      //
    } else if (action === "drawerTool") {
      //
      // console.log(toolsState.drawer);
      editor.setDrawerTool({
        enabled: !toolsState.drawer,
      });
    } else {
      //
      console.error("Unknown action", action);
    }
    //
  };

  const canDuplicate = useMemo(() => {
    //
    return editor.canDuplicate(selection.allSelected);
    //
  }, [selection.allSelected]);

  const hasSelection = selection.allSelected.length > 0;

  const canDelete = hasSelection && selection.allSelected.every((it) => {
    return !it.info.required && it.data.lock == null;
  });

  const canFocus = useMemo(() => {
    //
    if (!selection.singleSelected) return false;

    return editor.getComponentEditor(selection.singleSelected.data.id)
      ?.isFocusable;
    //
  }, [selection.singleSelected?.data.id]);

  const someLocked = selection.allSelected.some((it) => {
    return it.data.lock != null;
  });

  const allLocked = selection.allSelected.every((it) => {
    return it.data.lock != null;
  });

  const activeStates = {
    drawerTool: toolsState.drawer,
    translation: transformState.enableTranslate,
    rotation: transformState.enableRotate,
    "local-space": transformState.enableLocalSpace,
    replace: isReplaceToggled,
    duplicate: false,
    toggleLock: allLocked,
    target: false,
    delete: false,
  };

  const canTransform =
    hasSelection &&
    transformState.targets?.length === selection.allSelected.length;

  const canTranslate = useMemo(() => {
    //
    return transformState.targets?.every((it) => {
      return (it.data as any).position;
    });
  }, [transformState.targets]);

  const canRotate = useMemo(() => {
    //
    return transformState.targets?.every((it) => {
      return (it.data as any).rotation;
    });
  }, [transformState.targets]);

  const canLock = canTransform;

  const canGroup = useMemo(() => {
    //
    return editor.canGroup(selection.allSelected);
    //
  }, [selection.allSelected]);

  const canUngroup = useMemo(() => {
    //
    if (selection.singleSelected == null) return false;

    return editor.canUngroup(selection.singleSelected);
    //
  }, [selection.allSelected]);

  const canReplace = useMemo(() => {
    //
    if (!selection.singleSelected) return false;

    return editor.canReplace(selection.singleSelected);
    //
  }, [selection.allSelected]);

  // samsy
  // need update render mode for selected component
  const canDraw = useMemo(() => {
    //
    const instance = selection.singleSelected;

    if (instance == null) return false;

    return instance.data.type === "batch" || instance?._canBatchDraw();
    //
  }, [selection.singleSelected]);

  const disabledSates = {
    drawerTool: !canDraw,
    translation: !canTransform || !canTranslate || someLocked,
    rotation: !canTransform || !canRotate || someLocked,
    replace: !canReplace,
    duplicate: !hasSelection || !canDuplicate,
    "local-space": !canTransform || !canTranslate || someLocked,
    toggleLock: !canLock,
    target: !canFocus,
    delete: !canDelete,
  };

  useEffect(() => {
    if (transformState.enableTranslate || transformState.enableRotate) {
      // Disabled for now since feature doesnt exist
      // if (isNewUser) {
      // showPrompt("clickShift")
      // }
    }
  }, [transformState.enableTranslate, transformState.enableRotate]);

  useEffect(() => {
    if (!isReplaceLocked) {
      setIsReplaceToggled(false);
    }
  }, [selection.singleSelected]);

  useEffect(() => {
    if (!isReplaceToggled) {
      setReplaceStatus(0);
    }
  }, [isReplaceToggled]);

  return (
    <div role="toolbar" aria-label="Selected object" className="flex items-center">
      {TOOL_GROUPS.map((group, i) => (
        <div key={i} className="flex items-center gap-0.5 border-l border-studio-line px-1.5">
          {group.map((item) => {
            const disabled = Boolean(disabledSates[item.key]);

            return (
              <button
                key={item.key}
                type="button"
                className="studio-tool"
                title={item.label}
                aria-label={item.label}
                aria-pressed={item.toggle ? Boolean(activeStates[item.key]) && !disabled : undefined}
                disabled={disabled}
                onClick={() => handleAction(item.key)}
                // keep the focus where it is, so the keys go on working in the 3D view
                onMouseDown={(e) => e.preventDefault()}
              >
                <Icon id={item.icon} size={18} />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
