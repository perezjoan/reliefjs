import { useCallback, useSyncExternalStore } from "react";
import { useEditorService } from "../contexts/editor-service-context";

/** Undo and redo for buttons, kept up to date with the history. */
export function useUndoState() {
  const { editor } = useEditorService();
  const manager = editor?.undoManager;

  const subscribe = useCallback(
    (listener: () => void) => manager?.subscribeState(listener) ?? (() => {}),
    [manager],
  );

  const state = useSyncExternalStore(subscribe, () => manager?.getState() ?? null);
  const idle = state != null && !state.isUndoPaused && state.undoingCmd == null;

  return {
    canUndo: idle && state.undoIndex >= 0,
    canRedo: idle && state.undoIndex < state.undoStack.length - 1,
    undo: () => void manager?.undo(),
    redo: () => void manager?.redo(),
  };
}
