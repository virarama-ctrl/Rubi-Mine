import { ValidationPopupRequest } from '../game/types';

export interface ActiveValidationPopup extends ValidationPopupRequest {
  id: string;
  createdAt: number;
}

export interface PopupQueueState {
  active: ActiveValidationPopup | null;
  queue: ActiveValidationPopup[];
  lastShownByCode: Record<string, number>;
}

const DEFAULT_DEDUPE_MS = 1800;

export function createInitialPopupQueueState(): PopupQueueState {
  return {
    active: null,
    queue: [],
    lastShownByCode: {},
  };
}

export function enqueueValidationPopup(
  state: PopupQueueState,
  req: ValidationPopupRequest,
  now = Date.now()
): PopupQueueState {
  // Prevent duplicate stacking if identical popup is active or queued
  if (!req.force) {
    if (state.active?.code === req.code) {
      return state;
    }
    if (state.queue.some((q) => q.code === req.code)) {
      return state;
    }
    const lastShown = state.lastShownByCode[req.code];
    if (lastShown !== undefined && req.type !== 'confirm' && now - lastShown < DEFAULT_DEDUPE_MS) {
      return state;
    }
  }

  const entry: ActiveValidationPopup = {
    ...req,
    id: req.id || `${req.code}_${now}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now,
  };

  const nextLastShown = { ...state.lastShownByCode, [req.code]: now };

  if (!state.active) {
    return {
      active: entry,
      queue: state.queue,
      lastShownByCode: nextLastShown,
    };
  }

  return {
    active: state.active,
    queue: [...state.queue, entry],
    lastShownByCode: nextLastShown,
  };
}

export function dismissValidationPopup(state: PopupQueueState): PopupQueueState {
  if (state.queue.length === 0) {
    return {
      ...state,
      active: null,
    };
  }
  const [nextActive, ...rest] = state.queue;
  return {
    ...state,
    active: nextActive,
    queue: rest,
  };
}
