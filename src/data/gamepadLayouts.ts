/**
 * Per-console touch controller layouts.
 *
 * Input numbers match EmulatorJS's RetroPad numbers (see
 * https://emulatorjs.org/docs4devs/control-mapping):
 *   0 B, 1 Y, 2 Select, 3 Start, 4-7 D-pad up/down/left/right,
 *   8 A, 9 X, 10 L, 11 R, 12 L2, 13 R2,
 *   16-19 left stick right/left/down/up, 20-23 right stick right/left/down/up.
 * N64 C-pad buttons reuse 20-23 (right/left/down/up).
 *
 * Each layout only lists what the console's controller actually has, so an
 * NES gets a D-pad and two face buttons, while an N64 gets a stick, bumpers
 * and a trigger.
 */

export type PadTone = 'a' | 'b' | 'x' | 'y' | 'neutral' | 'trigger';
export type StickInputs = readonly [number, number, number, number];

export interface PadButtonDef {
  label: string;
  input: number;
  tone?: PadTone;
  /** Longer label for screen readers. */
  name?: string;
}

export interface PadLayout {
  id: string;
  /** Face cluster layout. Diamond order is [top, left, right, bottom]. */
  faceStyle?: 'row' | 'diamond' | 'three' | 'six';
  face?: PadButtonDef[];
  dpad?: boolean;
  dpadLabel?: string;
  /** Analog stick inputs: [right, left, down, up]. */
  stick?: { inputs: StickInputs; label: string };
  /** N64 C buttons, inputs: [up, down, left, right]. */
  cpad?: { inputs: StickInputs; label: string };
  leftShoulders?: PadButtonDef[];
  rightShoulders?: PadButtonDef[];
  center?: PadButtonDef[];
  note?: string;
  keyboardOnly?: boolean;
}

const btn = (label: string, input: number, tone: PadTone = 'neutral', name?: string): PadButtonDef => ({
  label,
  input,
  tone,
  name,
});

const Dpad = true;
const Stick = { inputs: [16, 17, 18, 19] as StickInputs, label: 'Left stick' };
const CLeft = btn('L', 10, 'neutral', 'Left bumper');
const CRight = btn('R', 11, 'neutral', 'Right bumper');
const L1 = btn('L1', 10, 'neutral', 'L1');
const L2 = btn('L2', 12, 'trigger', 'L2 trigger');
const R1 = btn('R1', 11, 'neutral', 'R1');
const R2 = btn('R2', 13, 'trigger', 'R2 trigger');
const Select = btn('Select', 2, 'neutral', 'Select');
const Start = btn('Start', 3, 'neutral', 'Start');
const ABRow = [btn('B', 0, 'b'), btn('A', 8, 'a')];
const Diamond = (a = 8, b = 0, x = 9, y = 1): PadButtonDef[] => [
  btn('X', x, 'x'),
  btn('Y', y, 'y'),
  btn('A', a, 'a'),
  btn('B', b, 'b'),
];
const PSFace = (): PadButtonDef[] => [
  btn('△', 1, 'y', 'Triangle'),
  btn('□', 9, 'x', 'Square'),
  btn('○', 0, 'b', 'Circle'),
  btn('✕', 8, 'a', 'Cross'),
];

const PLAYSTATION_STICK = Stick;

export const PAD_LAYOUTS: Record<string, PadLayout> = {
  nes: {
    id: 'nes',
    dpad: Dpad,
    faceStyle: 'row',
    face: ABRow,
    center: [Select, Start],
  },
  snes: {
    id: 'snes',
    dpad: Dpad,
    leftShoulders: [CLeft],
    rightShoulders: [CRight],
    faceStyle: 'diamond',
    face: Diamond(),
    center: [Select, Start],
  },
  n64: {
    id: 'n64',
    dpad: Dpad,
    dpadLabel: 'D-pad',
    stick: { inputs: Stick.inputs, label: 'N64 stick' },
    cpad: { inputs: [23, 22, 21, 20], label: 'C buttons' },
    leftShoulders: [CLeft],
    rightShoulders: [CRight, btn('Z', 12, 'trigger', 'Z trigger')],
    faceStyle: 'row',
    face: [btn('B', 1, 'b'), btn('A', 0, 'a')],
    center: [Start],
  },
  gb: {
    id: 'gb',
    dpad: Dpad,
    faceStyle: 'row',
    face: ABRow,
    center: [Select, Start],
  },
  gba: {
    id: 'gba',
    dpad: Dpad,
    leftShoulders: [CLeft],
    rightShoulders: [CRight],
    faceStyle: 'row',
    face: ABRow,
    center: [Select, Start],
  },
  nds: {
    id: 'nds',
    dpad: Dpad,
    leftShoulders: [CLeft],
    rightShoulders: [CRight],
    faceStyle: 'diamond',
    face: Diamond(),
    center: [Select, Start],
    note: 'Tap the touch screen directly for stylus input.',
  },
  vb: {
    id: 'vb',
    dpad: Dpad,
    leftShoulders: [CLeft],
    rightShoulders: [CRight],
    faceStyle: 'row',
    face: [btn('B', 0, 'b'), btn('A', 8, 'a')],
    center: [Select, Start],
  },
  genesis: {
    id: 'genesis',
    dpad: Dpad,
    faceStyle: 'three',
    face: [btn('A', 1, 'a'), btn('B', 0, 'b'), btn('C', 8, 'x')],
    center: [btn('Mode', 2, 'neutral', 'Mode'), Start],
  },
  mastersystem: {
    id: 'mastersystem',
    dpad: Dpad,
    faceStyle: 'row',
    face: [btn('1', 0, 'b', 'Button 1'), btn('2', 8, 'a', 'Button 2')],
    center: [btn('Pause', 3, 'neutral', 'Pause')],
  },
  gamegear: {
    id: 'gamegear',
    dpad: Dpad,
    faceStyle: 'row',
    face: [btn('1', 0, 'b', 'Button 1'), btn('2', 8, 'a', 'Button 2')],
    center: [Start],
  },
  segacd: {
    id: 'segacd',
    dpad: Dpad,
    faceStyle: 'three',
    face: [btn('A', 1, 'a'), btn('B', 0, 'b'), btn('C', 8, 'x')],
    center: [btn('Mode', 2, 'neutral', 'Mode'), Start],
  },
  sega32x: {
    id: 'sega32x',
    dpad: Dpad,
    faceStyle: 'three',
    face: [btn('A', 1, 'a'), btn('B', 0, 'b'), btn('C', 8, 'x')],
    center: [btn('Mode', 2, 'neutral', 'Mode'), Start],
  },
  saturn: {
    id: 'saturn',
    dpad: Dpad,
    leftShoulders: [btn('L', 12, 'trigger', 'L trigger')],
    rightShoulders: [btn('R', 13, 'trigger', 'R trigger')],
    faceStyle: 'six',
    face: [
      btn('X', 9, 'x'),
      btn('Y', 10, 'y'),
      btn('Z', 11, 'trigger'),
      btn('A', 1, 'a'),
      btn('B', 0, 'b'),
      btn('C', 8, 'x'),
    ],
    center: [Start],
  },
  psx: {
    id: 'psx',
    dpad: Dpad,
    dpadLabel: 'D-pad',
    stick: { inputs: PLAYSTATION_STICK.inputs, label: 'Analog stick' },
    leftShoulders: [L1, L2],
    rightShoulders: [R1, R2],
    faceStyle: 'diamond',
    face: PSFace(),
    center: [Select, Start],
  },
  psp: {
    id: 'psp',
    dpad: Dpad,
    dpadLabel: 'D-pad',
    stick: Stick,
    leftShoulders: [btn('L', 10, 'neutral', 'L trigger')],
    rightShoulders: [btn('R', 11, 'neutral', 'R trigger')],
    faceStyle: 'diamond',
    face: PSFace(),
    center: [Select, Start],
  },
  atari2600: {
    id: 'atari2600',
    dpad: Dpad,
    faceStyle: 'row',
    face: [btn('Fire', 0, 'a', 'Fire')],
    center: [Select, btn('Reset', 3, 'neutral', 'Reset')],
  },
  atari5200: {
    id: 'atari5200',
    dpad: Dpad,
    faceStyle: 'row',
    face: [btn('Fire', 0, 'a', 'Fire')],
    center: [Select, Start],
    note: 'The original Atari 5200 stick was analog. The D-pad drives the same joystick inputs.',
  },
  atari7800: {
    id: 'atari7800',
    dpad: Dpad,
    faceStyle: 'row',
    face: [btn('1', 0, 'b', 'Button 1'), btn('2', 8, 'a', 'Button 2')],
    center: [Select, btn('Pause', 3, 'neutral', 'Pause')],
  },
  lynx: {
    id: 'lynx',
    dpad: Dpad,
    leftShoulders: [btn('Opt 1', 10, 'neutral', 'Option 1')],
    rightShoulders: [btn('Opt 2', 11, 'neutral', 'Option 2')],
    faceStyle: 'row',
    face: ABRow,
    center: [Start],
  },
  jaguar: {
    id: 'jaguar',
    dpad: Dpad,
    faceStyle: 'three',
    face: [btn('A', 8, 'a'), btn('B', 0, 'b'), btn('C', 9, 'x')],
    center: [btn('Option', 2, 'neutral', 'Option'), btn('Pause', 3, 'neutral', 'Pause')],
  },
  '3do': {
    id: '3do',
    dpad: Dpad,
    leftShoulders: [CLeft],
    rightShoulders: [CRight],
    faceStyle: 'three',
    face: [btn('A', 1, 'a'), btn('B', 0, 'b'), btn('C', 8, 'x')],
    center: [btn('X', 2, 'neutral', 'X'), btn('P', 3, 'neutral', 'P')],
  },
  ngp: {
    id: 'ngp',
    dpad: Dpad,
    faceStyle: 'row',
    face: ABRow,
    center: [btn('Option', 2, 'neutral', 'Option')],
  },
  arcade: {
    id: 'arcade',
    dpad: Dpad,
    faceStyle: 'diamond',
    face: [
      btn('1', 0, 'b', 'Button 1'),
      btn('2', 1, 'y', 'Button 2'),
      btn('3', 8, 'a', 'Button 3'),
      btn('4', 9, 'x', 'Button 4'),
    ],
    center: [btn('Coin', 2, 'neutral', 'Coin'), Start],
  },
  dos: {
    id: 'dos',
    keyboardOnly: true,
    note: 'MS-DOS games need a keyboard. Connect one to play on a phone or tablet.',
  },
  pce: {
    id: 'pce',
    dpad: Dpad,
    faceStyle: 'row',
    face: [btn('II', 0, 'b', 'Button II'), btn('I', 8, 'a', 'Button I')],
    center: [Select, btn('Run', 3, 'neutral', 'Run')],
  },
  ws: {
    id: 'ws',
    dpad: Dpad,
    faceStyle: 'row',
    face: ABRow,
    center: [btn('Sound', 2, 'neutral', 'Sound'), Start],
  },
};

export const DEFAULT_PAD_LAYOUT: PadLayout = {
  id: 'default',
  dpad: true,
  leftShoulders: [CLeft],
  rightShoulders: [CRight],
  faceStyle: 'diamond',
  face: Diamond(),
  center: [Select, Start],
};

export function padLayoutFor(consoleId: string): PadLayout {
  return PAD_LAYOUTS[consoleId] ?? DEFAULT_PAD_LAYOUT;
}
