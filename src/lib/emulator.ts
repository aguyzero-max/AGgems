import type { GameConsole } from '../data/consoles';

/** Everything the isolated emulator frame needs to boot a game. */
export interface EmulatorSessionPayload {
  gameConsole: GameConsole;
  core: string;
  gameName: string;
  file: File;
  /** Active BIOS file, already renamed to the exact name the core expects. */
  biosFile: File | null;
  /** Short human label, e.g. "USA BIOS". */
  biosLabel: string | null;
  /** Library entry id of the active BIOS, when it came from the local library. */
  biosEntryId?: string | null;
}

export function stripExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  return dot > 0 ? filename.slice(0, dot) : filename;
}

/** Message names used between EmulatorSession (parent) and emulator-frame.html. */
export const FRAME_SOURCE = 'aggems-frame';
export const PARENT_SOURCE = 'aggems-parent';

export type FrameStatusMessage = {
  source: typeof FRAME_SOURCE;
  type: 'status';
  state: 'loading' | 'running' | 'error';
  message?: string;
  detail?: string;
};

export type FrameActivityMessage = {
  source: typeof FRAME_SOURCE;
  type: 'activity';
};

export type FrameStateMessage = {
  source: typeof FRAME_SOURCE;
  type: 'state';
  supported: boolean;
  /** Save-state bytes for a BIOS hot swap, or null when the core has no states. */
  data: Uint8Array | null;
};

/** One EmulatorJS control binding for player 1, keyed by RetroPad input index. */
export interface FrameControlBinding {
  /** EmulatorJS key name, e.g. "enter" or "up arrow". Empty when unbound. */
  key: string;
  /** Browser keyCode after EmulatorJS setupKeys(), or 0 when unbound. */
  keyCode: number;
  /** EmulatorJS gamepad label (value2), e.g. "BUTTON_1" or "DPAD_UP". */
  pad: string;
}

export type FrameControlsMessage = {
  source: typeof FRAME_SOURCE;
  type: 'controls';
  controls: Record<string, FrameControlBinding> | null;
};

export type FrameGamepadMessage = {
  source: typeof FRAME_SOURCE;
  type: 'gamepad';
  state: 'connected' | 'disconnected';
  id: string;
  index: number;
};

export type FrameToParentMessage =
  | FrameStatusMessage
  | FrameActivityMessage
  | FrameStateMessage
  | FrameControlsMessage
  | FrameGamepadMessage;

export type ParentBootMessage = {
  source: typeof PARENT_SOURCE;
  type: 'boot';
  core: string;
  gameName: string;
  file: File;
  biosFile: File | null;
  biosLabel: string | null;
  /** Optional state to apply after the restarted core boots (BIOS hot swap). */
  loadState: Uint8Array | null;
};

export type ParentInputMessage = {
  source: typeof PARENT_SOURCE;
  type: 'input';
  /** RetroPad input index (0-23). */
  index: number;
  /** 1/0 for digital buttons, signed 0..32767 for analog axes. */
  value: number;
};

export type ParentExportStateMessage = {
  source: typeof PARENT_SOURCE;
  type: 'export-state';
};

export type ParentControlsGetMessage = {
  source: typeof PARENT_SOURCE;
  type: 'controls-get';
};

export type ParentControlsSetMessage = {
  source: typeof PARENT_SOURCE;
  type: 'controls-set';
  index: number;
  keyCode: number;
};

export type ParentControlsResetMessage = {
  source: typeof PARENT_SOURCE;
  type: 'controls-reset';
};

export type ParentToFrameMessage =
  | ParentBootMessage
  | ParentInputMessage
  | ParentExportStateMessage
  | ParentControlsGetMessage
  | ParentControlsSetMessage
  | ParentControlsResetMessage;
