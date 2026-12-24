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

export type FrameToParentMessage =
  | FrameStatusMessage
  | FrameActivityMessage
  | FrameStateMessage;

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

export type ParentToFrameMessage = ParentBootMessage | ParentInputMessage | ParentExportStateMessage;
