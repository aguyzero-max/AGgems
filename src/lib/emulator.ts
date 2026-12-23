import type { GameConsole } from '../data/consoles';

/** Everything the isolated emulator frame needs to boot a game. */
export interface EmulatorSessionPayload {
  gameConsole: GameConsole;
  core: string;
  gameName: string;
  file: File;
  biosFile: File | null;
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
