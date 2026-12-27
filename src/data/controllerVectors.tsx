import type { ReactNode } from 'react';
import type { PadTone } from './gamepadLayouts';

/**
 * Console controller vectors for the Bindings menu.
 *
 * Every drawing shares one 860-unit-wide coordinate space. Buttons carry the
 * EmulatorJS RetroPad input number they change, so a single snapshot from the
 * frame can light the right shape and show the right key label. The renderer
 * places key chips in the empty side margins and draws arrowed leader lines
 * from each chip to its button.
 */

export type VectorShape = 'circle' | 'pill' | 'dir';
export type VectorArrow = 'up' | 'down' | 'left' | 'right';

export interface VectorButtonDef {
  input: number;
  /** Short glyph or word drawn on the controller itself. */
  label: string;
  /** Short name shown in the key chip (for example "D-pad up" or "A"). */
  name: string;
  x: number;
  y: number;
  r?: number;
  w?: number;
  h?: number;
  shape?: VectorShape;
  tone?: PadTone;
  arrow?: VectorArrow;
  side?: 'left' | 'right';
  fontSize?: number;
}

export interface ControllerVectorSpec {
  title: string;
  /** View box height. Width is always 860. Designs are laid out in 560. */
  height?: number;
  body: ReactNode;
  buttons: VectorButtonDef[];
  note?: string;
}

type DirNames = [string, string, string, string];
const DPAD_NAMES: DirNames = ['Up', 'Down', 'Left', 'Right'];
const STICK_NAMES: DirNames = ['Stick up', 'Stick down', 'Stick left', 'Stick right'];

function dir(
  cx: number,
  cy: number,
  inputs: readonly [number, number, number, number] = [4, 5, 6, 7],
  opts: {
    size?: number;
    gap?: number;
    tone?: PadTone;
    names?: DirNames;
    side?: 'left' | 'right';
  } = {},
): VectorButtonDef[] {
  const size = opts.size ?? 34;
  const gap = opts.gap ?? size * 0.96;
  const names = opts.names ?? DPAD_NAMES;
  const tone = opts.tone ?? 'neutral';
  const make = (
    input: number,
    name: string,
    arrow: VectorArrow,
    x: number,
    y: number,
  ): VectorButtonDef => ({
    input,
    label: name,
    name,
    x,
    y,
    shape: 'dir',
    w: size,
    h: size,
    tone,
    arrow,
    side: opts.side,
  });
  return [
    make(inputs[0], names[0], 'up', cx, cy - gap),
    make(inputs[1], names[1], 'down', cx, cy + gap),
    make(inputs[2], names[2], 'left', cx - gap, cy),
    make(inputs[3], names[3], 'right', cx + gap, cy),
  ];
}

function stickDirs(
  cx: number,
  cy: number,
  side: 'left' | 'right',
  size = 22,
  gap = 27,
  inputs: readonly [number, number, number, number] = [19, 18, 17, 16],
): VectorButtonDef[] {
  return dir(cx, cy, inputs, { size, gap, tone: 'neutral', names: STICK_NAMES, side });
}

function cpadDirs(cx: number, cy: number, side?: 'left' | 'right'): VectorButtonDef[] {
  return dir(cx, cy, [23, 22, 21, 20], {
    size: 20,
    gap: 20,
    tone: 'y',
    names: ['C up', 'C down', 'C left', 'C right'],
    side,
  });
}

const wideHandheld = (
  x: number,
  y: number,
  w: number,
  h: number,
  screen: { x: number; y: number; w: number; h: number },
) => (
  <>
    <rect x={x} y={y} width={w} height={h} rx={78} className="cv-body" />
    <rect
      x={screen.x - 12}
      y={screen.y - 12}
      width={screen.w + 24}
      height={screen.h + 24}
      rx={13}
      className="cv-body-inner"
    />
    <rect
      x={screen.x}
      y={screen.y}
      width={screen.w}
      height={screen.h}
      rx={5}
      className="cv-screen"
    />
    <path d={`M${x + 34} ${y + h - 28} H${x + 92}`} className="cv-line" />
    <circle cx={x + w - 42} cy={y + 24} r={3.5} className="cv-detail" />
  </>
);

const tallHandheld = (screen: { x: number; y: number; w: number; h: number }) => (
  <>
    <rect x={300} y={58} width={260} height={444} rx={32} className="cv-body" />
    <rect
      x={screen.x - 18}
      y={screen.y - 18}
      width={screen.w + 36}
      height={screen.h + 36}
      rx={12}
      className="cv-body-inner"
    />
    <rect
      x={screen.x}
      y={screen.y}
      width={screen.w}
      height={screen.h}
      rx={6}
      className="cv-screen"
    />
    <circle cx={510} cy={478} r={3} className="cv-detail" />
    <path d="M478 462 l30 12 M478 470 l30 12 M478 478 l30 12" className="cv-line" />
  </>
);

const pad = (x: number, y: number, w: number, h: number, rx: number) => (
  <rect x={x} y={y} width={w} height={h} rx={rx} className="cv-body" />
);

const joystickBody = (
  <>
    <rect x={350} y={305} width={160} height={130} rx={22} className="cv-body" />
    <rect x={418} y={188} width={24} height={128} rx={12} className="cv-body-inner" />
    <circle cx={430} cy={185} r={32} className="cv-body" />
    <circle cx={430} cy={185} r={22} className="cv-body-inner" />
    <path d="M372 325 H488" className="cv-line" />
  </>
);

const genesisBody = (
  <>
    <path
      d="M250 190 Q430 166 610 190 Q690 200 690 262 Q690 330 610 350 Q430 366 250 350 Q170 330 170 262 Q170 200 250 190 Z"
      className="cv-body"
    />
    <path d="M292 214 Q430 196 568 214" className="cv-line" />
    <rect x={390} y={300} width={86} height={32} rx={16} className="cv-body-inner" />
  </>
);

const playstationBody = (
  <path
    d="M250 185 Q430 166 610 185 Q688 197 688 255 Q688 310 642 340 Q610 360 570 360 L290 360 Q250 360 218 340 Q172 310 172 255 Q172 197 250 185 Z"
    className="cv-body"
  />
);

export const CONTROLLER_VECTORS: Record<string, ControllerVectorSpec> = {
  nes: {
    title: 'NES controller',
    body: (
      <>
        <rect x={200} y={170} width={460} height={200} rx={28} className="cv-body" />
        <rect x={214} y={184} width={432} height={172} rx={18} className="cv-body-inner" />
        <path d="M214 222 H646 M214 318 H646" className="cv-line" />
        <rect x={428} y={278} width={72} height={34} rx={17} className="cv-body-inner" />
      </>
    ),
    buttons: [
      ...dir(284, 264, [4, 5, 6, 7], { size: 36 }),
      { input: 2, label: 'Select', name: 'Select', x: 455, y: 295, shape: 'pill', w: 62, h: 24 },
      { input: 3, label: 'Start', name: 'Start', x: 520, y: 295, shape: 'pill', w: 58, h: 24 },
      { input: 0, label: 'B', name: 'B', x: 540, y: 246, r: 25, tone: 'b' },
      { input: 8, label: 'A', name: 'A', x: 604, y: 246, r: 25, tone: 'a' },
    ],
  },

  snes: {
    title: 'SNES controller',
    body: (
      <>
        <path
          d="M245 186 Q430 162 615 186 Q688 196 688 256 Q688 314 644 338 Q615 354 566 354 L294 354 Q245 354 216 338 Q172 314 172 256 Q172 196 245 186 Z"
          className="cv-body"
        />
        <path d="M292 208 Q430 190 568 208" className="cv-line" />
        <rect x={390} y={300} width={80} height={32} rx={16} className="cv-body-inner" />
        <circle cx={585} cy={270} r={49} className="cv-body-inner" />
      </>
    ),
    buttons: [
      { input: 10, label: 'L', name: 'L shoulder', x: 292, y: 170, shape: 'pill', w: 74, h: 26 },
      { input: 11, label: 'R', name: 'R shoulder', x: 570, y: 170, shape: 'pill', w: 74, h: 26 },
      ...dir(274, 286, [4, 5, 6, 7], { size: 34 }),
      { input: 2, label: 'Select', name: 'Select', x: 414, y: 316, shape: 'pill', w: 54, h: 22 },
      { input: 3, label: 'Start', name: 'Start', x: 468, y: 316, shape: 'pill', w: 48, h: 22 },
      { input: 1, label: 'Y', name: 'Y', x: 547, y: 270, r: 21, tone: 'y' },
      { input: 9, label: 'X', name: 'X', x: 585, y: 232, r: 21, tone: 'x' },
      { input: 8, label: 'A', name: 'A', x: 623, y: 270, r: 21, tone: 'a' },
      { input: 0, label: 'B', name: 'B', x: 585, y: 308, r: 21, tone: 'b' },
    ],
  },

  n64: {
    title: 'N64 controller',
    height: 620,
    body: (
      <>
        <path
          d="M242 162 Q430 132 618 162 Q666 172 668 222 L668 266 Q668 306 632 320 L612 328 Q594 336 590 356 L578 452 Q572 488 540 488 L524 488 Q492 488 486 452 L478 366 Q474 340 452 340 L408 340 Q386 340 382 366 L374 452 Q368 488 336 488 L320 488 Q288 488 282 452 L270 356 Q266 336 248 328 L228 320 Q192 306 192 266 L192 222 Q194 172 242 162 Z"
          className="cv-body"
        />
        <path d="M252 196 Q430 170 608 196" className="cv-line" />
        <circle cx={430} cy={272} r={44} className="cv-body-inner" />
        <circle cx={430} cy={272} r={19} className="cv-knob" />
        <circle cx={590} cy={250} r={39} className="cv-body-inner" />
      </>
    ),
    buttons: [
      { input: 10, label: 'L', name: 'L shoulder', x: 270, y: 148, shape: 'pill', w: 66, h: 22 },
      { input: 11, label: 'R', name: 'R shoulder', x: 590, y: 148, shape: 'pill', w: 66, h: 22 },
      { input: 12, label: 'Z', name: 'Z trigger', x: 618, y: 306, shape: 'pill', w: 54, h: 20, tone: 'trigger' },
      { input: 3, label: 'Start', name: 'Start', x: 430, y: 204, shape: 'pill', w: 50, h: 20, side: 'left' },
      ...dir(275, 260, [4, 5, 6, 7], { size: 33, gap: 31 }),
      ...stickDirs(430, 272, 'left'),
      ...cpadDirs(590, 250),
      { input: 0, label: 'A', name: 'A', x: 528, y: 362, r: 23, tone: 'a' },
      { input: 1, label: 'B', name: 'B', x: 558, y: 404, r: 18, tone: 'b' },
    ],
  },

  gameboy: {
    title: 'Game Boy',
    body: (
      <>
        {tallHandheld({ x: 352, y: 102, w: 156, h: 122 })}
        <rect x={368} y={402} width={62} height={26} rx={13} className="cv-body-inner" />
        <rect x={440} y={402} width={62} height={26} rx={13} className="cv-body-inner" />
      </>
    ),
    buttons: [
      ...dir(370, 310, [4, 5, 6, 7], { size: 32, gap: 30 }),
      { input: 2, label: 'Select', name: 'Select', x: 399, y: 415, shape: 'pill', w: 58, h: 24 },
      { input: 3, label: 'Start', name: 'Start', x: 471, y: 415, shape: 'pill', w: 56, h: 24 },
      { input: 0, label: 'B', name: 'B', x: 458, y: 332, r: 22, tone: 'b' },
      { input: 8, label: 'A', name: 'A', x: 510, y: 290, r: 22, tone: 'a' },
    ],
  },

  gba: {
    title: 'Game Boy Advance',
    body: wideHandheld(175, 185, 510, 215, { x: 332, y: 217, w: 196, h: 126 }),
    buttons: [
      { input: 10, label: 'L', name: 'L shoulder', x: 270, y: 166, shape: 'pill', w: 72, h: 24 },
      { input: 11, label: 'R', name: 'R shoulder', x: 590, y: 166, shape: 'pill', w: 72, h: 24 },
      ...dir(260, 292, [4, 5, 6, 7], { size: 32, gap: 30 }),
      { input: 2, label: 'Select', name: 'Select', x: 395, y: 372, shape: 'pill', w: 52, h: 20 },
      { input: 3, label: 'Start', name: 'Start', x: 452, y: 372, shape: 'pill', w: 50, h: 20 },
      { input: 0, label: 'B', name: 'B', x: 568, y: 322, r: 23, tone: 'b' },
      { input: 8, label: 'A', name: 'A', x: 608, y: 285, r: 23, tone: 'a' },
    ],
  },

  nds: {
    title: 'Nintendo DS',
    height: 600,
    body: (
      <>
        <rect x={300} y={45} width={260} height={195} rx={16} className="cv-body" />
        <rect x={330} y={68} width={200} height={140} rx={6} className="cv-screen" />
        <rect x={330} y={238} width={200} height={12} rx={6} className="cv-body-inner" />
        <rect x={200} y={246} width={460} height={240} rx={18} className="cv-body" />
        <rect x={350} y={272} width={160} height={140} rx={6} className="cv-screen" />
        <circle cx={330} cy={458} r={3} className="cv-detail" />
        <path d="M548 442 l24 8 M548 450 l24 8 M548 458 l24 8" className="cv-line" />
      </>
    ),
    buttons: [
      { input: 10, label: 'L', name: 'L shoulder', x: 258, y: 236, shape: 'pill', w: 62, h: 22 },
      { input: 11, label: 'R', name: 'R shoulder', x: 602, y: 236, shape: 'pill', w: 62, h: 22 },
      ...dir(272, 338, [4, 5, 6, 7], { size: 31, gap: 29 }),
      { input: 2, label: 'Select', name: 'Select', x: 395, y: 450, shape: 'pill', w: 52, h: 20 },
      { input: 3, label: 'Start', name: 'Start', x: 452, y: 450, shape: 'pill', w: 50, h: 20 },
      { input: 9, label: 'X', name: 'X', x: 588, y: 296, r: 20, tone: 'x' },
      { input: 1, label: 'Y', name: 'Y', x: 552, y: 332, r: 20, tone: 'y' },
      { input: 8, label: 'A', name: 'A', x: 624, y: 332, r: 20, tone: 'a' },
      { input: 0, label: 'B', name: 'B', x: 588, y: 368, r: 20, tone: 'b' },
    ],
  },

  vb: {
    title: 'Virtual Boy controller',
    body: (
      <>
        <rect x={195} y={185} width={470} height={190} rx={82} className="cv-body" />
        <path d="M282 208 Q430 190 578 208" className="cv-line" />
        <rect x={392} y={326} width={90} height={32} rx={16} className="cv-body-inner" />
      </>
    ),
    buttons: [
      { input: 10, label: 'L', name: 'L shoulder', x: 280, y: 172, shape: 'pill', w: 72, h: 24 },
      { input: 11, label: 'R', name: 'R shoulder', x: 580, y: 172, shape: 'pill', w: 72, h: 24 },
      ...dir(275, 280, [4, 5, 6, 7], { size: 34 }),
      { input: 2, label: 'Select', name: 'Select', x: 405, y: 342, shape: 'pill', w: 56, h: 22 },
      { input: 3, label: 'Start', name: 'Start', x: 464, y: 342, shape: 'pill', w: 52, h: 22 },
      { input: 0, label: 'B', name: 'B', x: 505, y: 300, r: 22, tone: 'b' },
      { input: 8, label: 'A', name: 'A', x: 555, y: 262, r: 22, tone: 'a' },
    ],
  },

  genesis: {
    title: 'Genesis controller',
    body: genesisBody,
    buttons: [
      ...dir(262, 280, [4, 5, 6, 7], { size: 34, gap: 32 }),
      { input: 2, label: 'Mode', name: 'Mode', x: 405, y: 320, shape: 'pill', w: 58, h: 22 },
      { input: 3, label: 'Start', name: 'Start', x: 468, y: 320, shape: 'pill', w: 54, h: 22 },
      { input: 1, label: 'A', name: 'A', x: 520, y: 282, r: 23, tone: 'a' },
      { input: 0, label: 'B', name: 'B', x: 575, y: 282, r: 23, tone: 'b' },
      { input: 8, label: 'C', name: 'C', x: 630, y: 282, r: 23, tone: 'x' },
    ],
  },

  genesis6: {
    title: 'Genesis 6-button controller',
    body: genesisBody,
    buttons: [
      ...dir(258, 282, [4, 5, 6, 7], { size: 33, gap: 31 }),
      { input: 2, label: 'Mode', name: 'Mode', x: 395, y: 326, shape: 'pill', w: 58, h: 22 },
      { input: 3, label: 'Start', name: 'Start', x: 458, y: 326, shape: 'pill', w: 54, h: 22 },
      { input: 10, label: 'X', name: 'X', x: 515, y: 236, r: 19, tone: 'x' },
      { input: 9, label: 'Y', name: 'Y', x: 570, y: 236, r: 19, tone: 'y' },
      { input: 11, label: 'Z', name: 'Z', x: 625, y: 236, r: 19, tone: 'trigger' },
      { input: 1, label: 'A', name: 'A', x: 515, y: 300, r: 19, tone: 'a' },
      { input: 0, label: 'B', name: 'B', x: 570, y: 300, r: 19, tone: 'b' },
      { input: 8, label: 'C', name: 'C', x: 625, y: 300, r: 19, tone: 'x' },
    ],
  },

  mastersystem: {
    title: 'Master System controller',
    body: (
      <>
        {pad(220, 190, 430, 170, 55)}
        <path d="M252 218 Q435 200 618 218" className="cv-line" />
        <rect x={398} y={304} width={84} height={32} rx={16} className="cv-body-inner" />
      </>
    ),
    buttons: [
      ...dir(300, 277, [4, 5, 6, 7], { size: 33, gap: 31 }),
      { input: 3, label: 'Pause', name: 'Pause', x: 440, y: 320, shape: 'pill', w: 58, h: 20 },
      { input: 0, label: '1', name: 'Button 1', x: 535, y: 268, r: 23, tone: 'b' },
      { input: 8, label: '2', name: 'Button 2', x: 595, y: 288, r: 23, tone: 'a' },
    ],
  },

  gamegear: {
    title: 'Game Gear',
    body: wideHandheld(180, 195, 500, 195, { x: 312, y: 220, w: 196, h: 121 }),
    buttons: [
      ...dir(250, 290, [4, 5, 6, 7], { size: 31, gap: 29 }),
      { input: 0, label: '1', name: 'Button 1', x: 588, y: 268, r: 21, tone: 'b' },
      { input: 8, label: '2', name: 'Button 2', x: 624, y: 304, r: 21, tone: 'a' },
      { input: 3, label: 'Start', name: 'Start', x: 575, y: 354, shape: 'pill', w: 54, h: 20 },
    ],
  },

  saturn: {
    title: 'Saturn controller',
    body: (
      <>
        {pad(175, 190, 510, 175, 65)}
        <path d="M232 214 Q430 196 628 214" className="cv-line" />
        <rect x={388} y={304} width={90} height={32} rx={16} className="cv-body-inner" />
      </>
    ),
    buttons: [
      { input: 12, label: 'L', name: 'L trigger', x: 250, y: 168, shape: 'pill', w: 78, h: 24, tone: 'trigger' },
      { input: 13, label: 'R', name: 'R trigger', x: 610, y: 168, shape: 'pill', w: 78, h: 24, tone: 'trigger' },
      ...dir(258, 280, [4, 5, 6, 7], { size: 33, gap: 31 }),
      { input: 3, label: 'Start', name: 'Start', x: 405, y: 320, shape: 'pill', w: 54, h: 22 },
      { input: 9, label: 'X', name: 'X', x: 515, y: 244, r: 19, tone: 'x' },
      { input: 10, label: 'Y', name: 'Y', x: 575, y: 244, r: 19, tone: 'y' },
      { input: 11, label: 'Z', name: 'Z', x: 635, y: 244, r: 19, tone: 'trigger' },
      { input: 1, label: 'A', name: 'A', x: 515, y: 314, r: 19, tone: 'a' },
      { input: 0, label: 'B', name: 'B', x: 575, y: 314, r: 19, tone: 'b' },
      { input: 8, label: 'C', name: 'C', x: 635, y: 314, r: 19, tone: 'x' },
    ],
  },

  playstation: {
    title: 'PlayStation controller',
    height: 620,
    body: (
      <>
        {playstationBody}
        <circle cx={430} cy={320} r={36} className="cv-body-inner" />
        <circle cx={430} cy={320} r={16} className="cv-knob" />
        <circle cx={575} cy={285} r={47} className="cv-body-inner" />
      </>
    ),
    buttons: [
      { input: 12, label: 'L2', name: 'L2 trigger', x: 235, y: 158, shape: 'pill', w: 70, h: 22, tone: 'trigger' },
      { input: 10, label: 'L1', name: 'L1', x: 310, y: 170, shape: 'pill', w: 70, h: 22 },
      { input: 11, label: 'R1', name: 'R1', x: 550, y: 170, shape: 'pill', w: 70, h: 22 },
      { input: 13, label: 'R2', name: 'R2 trigger', x: 625, y: 158, shape: 'pill', w: 70, h: 22, tone: 'trigger' },
      ...dir(255, 285, [4, 5, 6, 7], { size: 32, gap: 30 }),
      { input: 2, label: 'Select', name: 'Select', x: 405, y: 250, shape: 'pill', w: 48, h: 18 },
      { input: 3, label: 'Start', name: 'Start', x: 458, y: 250, shape: 'pill', w: 46, h: 18 },
      ...stickDirs(430, 320, 'left'),
      { input: 1, label: '△', name: 'Triangle', x: 575, y: 247, r: 21, tone: 'y' },
      { input: 9, label: '□', name: 'Square', x: 537, y: 285, r: 21, tone: 'x' },
      { input: 0, label: '○', name: 'Circle', x: 613, y: 285, r: 21, tone: 'b' },
      { input: 8, label: '✕', name: 'Cross', x: 575, y: 323, r: 21, tone: 'a' },
    ],
  },

  psp: {
    title: 'PSP',
    height: 600,
    body: wideHandheld(175, 185, 510, 215, { x: 312, y: 214, w: 236, h: 121 }),
    buttons: [
      { input: 10, label: 'L', name: 'L trigger', x: 275, y: 166, shape: 'pill', w: 72, h: 24 },
      { input: 11, label: 'R', name: 'R trigger', x: 575, y: 166, shape: 'pill', w: 72, h: 24 },
      ...dir(248, 268, [4, 5, 6, 7], { size: 30, gap: 28 }),
      ...stickDirs(248, 352, 'left', 18, 24),
      { input: 2, label: 'Select', name: 'Select', x: 395, y: 376, shape: 'pill', w: 48, h: 18 },
      { input: 3, label: 'Start', name: 'Start', x: 448, y: 376, shape: 'pill', w: 46, h: 18 },
      { input: 9, label: '△', name: 'Triangle', x: 612, y: 252, r: 17, tone: 'y' },
      { input: 1, label: '□', name: 'Square', x: 580, y: 285, r: 17, tone: 'x' },
      { input: 8, label: '○', name: 'Circle', x: 644, y: 285, r: 17, tone: 'b' },
      { input: 0, label: '✕', name: 'Cross', x: 612, y: 318, r: 17, tone: 'a' },
    ],
  },

  atari2600: {
    title: 'Atari joystick',
    body: joystickBody,
    buttons: [
      ...dir(430, 185, [4, 5, 6, 7], { size: 24, gap: 42, side: 'left' }).map((button) =>
        button.arrow === 'right' ? { ...button, side: 'right' as const } : button,
      ),
      { input: 0, label: 'Fire', name: 'Fire', x: 575, y: 345, r: 26, tone: 'a' },
      { input: 2, label: 'Select', name: 'Select', x: 400, y: 460, shape: 'pill', w: 58, h: 22, side: 'left' },
      { input: 3, label: 'Reset', name: 'Reset', x: 468, y: 460, shape: 'pill', w: 58, h: 22 },
    ],
  },

  atari5200: {
    title: 'Atari 5200 joystick',
    body: joystickBody,
    buttons: [
      ...dir(430, 185, [4, 5, 6, 7], { size: 24, gap: 42, side: 'left' }).map((button) =>
        button.arrow === 'right' ? { ...button, side: 'right' as const } : button,
      ),
      { input: 0, label: 'Fire', name: 'Fire', x: 575, y: 345, r: 26, tone: 'a' },
      { input: 2, label: 'Select', name: 'Select', x: 400, y: 460, shape: 'pill', w: 58, h: 22, side: 'left' },
      { input: 3, label: 'Start', name: 'Start', x: 468, y: 460, shape: 'pill', w: 58, h: 22 },
    ],
  },

  atari7800: {
    title: 'Atari 7800 joystick',
    body: joystickBody,
    buttons: [
      ...dir(430, 185, [4, 5, 6, 7], { size: 24, gap: 42, side: 'left' }).map((button) =>
        button.arrow === 'right' ? { ...button, side: 'right' as const } : button,
      ),
      { input: 0, label: '1', name: 'Button 1', x: 555, y: 345, r: 23, tone: 'b' },
      { input: 8, label: '2', name: 'Button 2', x: 610, y: 345, r: 23, tone: 'a' },
      { input: 2, label: 'Select', name: 'Select', x: 400, y: 460, shape: 'pill', w: 58, h: 22, side: 'left' },
      { input: 3, label: 'Pause', name: 'Pause', x: 468, y: 460, shape: 'pill', w: 58, h: 22 },
    ],
  },

  lynx: {
    title: 'Atari Lynx',
    body: wideHandheld(175, 190, 510, 210, { x: 312, y: 217, w: 226, h: 126 }),
    buttons: [
      ...dir(248, 282, [4, 5, 6, 7], { size: 31, gap: 29 }),
      { input: 3, label: 'Start', name: 'Start', x: 370, y: 374, shape: 'pill', w: 52, h: 20 },
      { input: 10, label: 'Opt 1', name: 'Option 1', x: 582, y: 350, shape: 'pill', w: 54, h: 20 },
      { input: 11, label: 'Opt 2', name: 'Option 2', x: 640, y: 350, shape: 'pill', w: 54, h: 20 },
      { input: 8, label: 'A', name: 'A', x: 600, y: 260, r: 21, tone: 'a' },
      { input: 0, label: 'B', name: 'B', x: 562, y: 302, r: 21, tone: 'b' },
    ],
  },

  jaguar: {
    title: 'Jaguar controller',
    body: (
      <>
        {pad(175, 190, 510, 175, 62)}
        <path d="M232 214 Q430 196 628 214" className="cv-line" />
        <rect x={386} y={304} width={94} height={32} rx={16} className="cv-body-inner" />
      </>
    ),
    buttons: [
      ...dir(255, 280, [4, 5, 6, 7], { size: 33, gap: 31 }),
      { input: 3, label: 'Option', name: 'Option', x: 405, y: 320, shape: 'pill', w: 58, h: 22 },
      { input: 2, label: 'Pause', name: 'Pause', x: 468, y: 320, shape: 'pill', w: 54, h: 22 },
      { input: 8, label: 'A', name: 'A', x: 520, y: 275, r: 22, tone: 'a' },
      { input: 0, label: 'B', name: 'B', x: 575, y: 275, r: 22, tone: 'b' },
      { input: 1, label: 'C', name: 'C', x: 630, y: 275, r: 22, tone: 'x' },
    ],
  },

  '3do': {
    title: '3DO controller',
    body: (
      <>
        {pad(175, 190, 510, 175, 62)}
        <path d="M232 214 Q430 196 628 214" className="cv-line" />
        <rect x={386} y={304} width={96} height={32} rx={16} className="cv-body-inner" />
      </>
    ),
    buttons: [
      { input: 10, label: 'L', name: 'L shoulder', x: 265, y: 168, shape: 'pill', w: 72, h: 24 },
      { input: 11, label: 'R', name: 'R shoulder', x: 595, y: 168, shape: 'pill', w: 72, h: 24 },
      ...dir(255, 280, [4, 5, 6, 7], { size: 33, gap: 31 }),
      { input: 2, label: 'X', name: 'X', x: 405, y: 322, shape: 'pill', w: 48, h: 22 },
      { input: 3, label: 'P', name: 'P', x: 458, y: 322, shape: 'pill', w: 44, h: 22 },
      { input: 1, label: 'A', name: 'A', x: 520, y: 275, r: 22, tone: 'a' },
      { input: 0, label: 'B', name: 'B', x: 575, y: 275, r: 22, tone: 'b' },
      { input: 8, label: 'C', name: 'C', x: 630, y: 275, r: 22, tone: 'x' },
    ],
  },

  ngp: {
    title: 'Neo Geo Pocket',
    body: (
      <>
        {tallHandheld({ x: 362, y: 106, w: 136, h: 122 })}
        <rect x={396} y={422} width={68} height={26} rx={13} className="cv-body-inner" />
      </>
    ),
    buttons: [
      ...dir(372, 315, [4, 5, 6, 7], { size: 31, gap: 29 }),
      { input: 3, label: 'Option', name: 'Option', x: 414, y: 435, shape: 'pill', w: 62, h: 22, side: 'left' },
      { input: 0, label: 'A', name: 'A', x: 475, y: 320, r: 21, tone: 'a' },
      { input: 8, label: 'B', name: 'B', x: 512, y: 282, r: 21, tone: 'b' },
    ],
  },

  arcade: {
    title: 'Arcade stick',
    body: (
      <>
        <rect x={200} y={350} width={460} height={125} rx={24} className="cv-body" />
        <rect x={216} y={366} width={428} height={93} rx={16} className="cv-body-inner" />
        <rect x={424} y={282} width={14} height={90} rx={7} className="cv-body-inner" />
        <circle cx={300} cy={262} r={29} className="cv-body" />
        <circle cx={300} cy={262} r={19} className="cv-body-inner" />
        <circle cx={300} cy={262} r={7} className="cv-knob" />
      </>
    ),
    buttons: [
      ...dir(300, 262, [4, 5, 6, 7], { size: 24, gap: 38 }),
      { input: 2, label: 'Coin', name: 'Coin', x: 400, y: 422, shape: 'pill', w: 56, h: 20 },
      { input: 3, label: 'Start', name: 'Start', x: 462, y: 422, shape: 'pill', w: 50, h: 20 },
      { input: 0, label: '1', name: 'Button 1', x: 515, y: 412, r: 19, tone: 'b' },
      { input: 1, label: '2', name: 'Button 2', x: 561, y: 412, r: 19, tone: 'y' },
      { input: 8, label: '3', name: 'Button 3', x: 607, y: 412, r: 19, tone: 'a' },
      { input: 9, label: '4', name: 'Button 4', x: 653, y: 412, r: 19, tone: 'x' },
    ],
  },

  dos: {
    title: 'Keyboard',
    body: (
      <>
        <rect x={160} y={200} width={540} height={190} rx={22} className="cv-body" />
        <rect x={174} y={214} width={512} height={162} rx={14} className="cv-body-inner" />
        {Array.from({ length: 4 }).map((_, row) => (
          <g key={row}>
            {Array.from({ length: 12 }).map((__, col) => (
              <rect
                key={col}
                x={190 + col * 40}
                y={228 + row * 36}
                width={31}
                height={27}
                rx={6}
                className="cv-key"
              />
            ))}
          </g>
        ))}
      </>
    ),
    buttons: [],
    note: 'MS-DOS uses your keyboard directly. Connect a keyboard or use your device keyboard to play.',
  },

  pce: {
    title: 'PC Engine controller',
    body: (
      <>
        {pad(220, 190, 430, 170, 58)}
        <path d="M254 218 Q435 200 616 218" className="cv-line" />
        <rect x={388} y={304} width={94} height={32} rx={16} className="cv-body-inner" />
      </>
    ),
    buttons: [
      ...dir(300, 278, [4, 5, 6, 7], { size: 33, gap: 31 }),
      { input: 2, label: 'Select', name: 'Select', x: 405, y: 320, shape: 'pill', w: 54, h: 22 },
      { input: 3, label: 'Run', name: 'Run', x: 466, y: 320, shape: 'pill', w: 48, h: 22 },
      { input: 0, label: 'II', name: 'Button II', x: 535, y: 284, r: 23, tone: 'b' },
      { input: 8, label: 'I', name: 'Button I', x: 595, y: 262, r: 23, tone: 'a' },
    ],
  },

  ws: {
    title: 'WonderSwan',
    body: (
      <>
        {tallHandheld({ x: 366, y: 109, w: 128, h: 112 })}
        <rect x={396} y={422} width={68} height={26} rx={13} className="cv-body-inner" />
      </>
    ),
    buttons: [
      ...dir(370, 315, [4, 5, 6, 7], { size: 31, gap: 29 }),
      { input: 3, label: 'Start', name: 'Start', x: 418, y: 435, shape: 'pill', w: 58, h: 22, side: 'left' },
      { input: 0, label: 'B', name: 'B', x: 512, y: 285, r: 21, tone: 'b' },
      { input: 8, label: 'A', name: 'A', x: 478, y: 322, r: 21, tone: 'a' },
    ],
  },
};

const CONSOLE_VECTOR: Record<string, string> = {
  nes: 'nes',
  snes: 'snes',
  n64: 'n64',
  gb: 'gameboy',
  gba: 'gba',
  nds: 'nds',
  vb: 'vb',
  genesis: 'genesis',
  mastersystem: 'mastersystem',
  gamegear: 'gamegear',
  segacd: 'genesis6',
  sega32x: 'genesis6',
  saturn: 'saturn',
  psx: 'playstation',
  psp: 'psp',
  atari2600: 'atari2600',
  atari5200: 'atari5200',
  atari7800: 'atari7800',
  lynx: 'lynx',
  jaguar: 'jaguar',
  '3do': '3do',
  ngp: 'ngp',
  arcade: 'arcade',
  dos: 'dos',
  pce: 'pce',
  ws: 'ws',
};

export function vectorForConsole(consoleId: string): ControllerVectorSpec {
  return CONTROLLER_VECTORS[CONSOLE_VECTOR[consoleId] ?? 'playstation'] ?? CONTROLLER_VECTORS.playstation;
}

const KEY_LABELS: Record<string, string> = {
  'up arrow': '↑',
  'down arrow': '↓',
  'left arrow': '←',
  'right arrow': '→',
  backspace: 'Bksp',
  enter: 'Enter',
  space: 'Space',
  escape: 'Esc',
  'caps lock': 'Caps',
  'page up': 'PgUp',
  'page down': 'PgDn',
  'pause/break': 'Pause',
  'num lock': 'Num',
  'scroll lock': 'ScrLk',
  insert: 'Ins',
  delete: 'Del',
  'semi-colon': ';',
  'equal sign': '=',
  comma: ',',
  dash: '-',
  period: '.',
  'forward slash': '/',
  'grave accent': '`',
  'open bracket': '[',
  'back slash': '\\',
  'close braket': ']',
  'single quote': "'",
  'left window key': 'Win',
  'right window key': 'Win',
  'select key': 'Menu',
  multiply: '*',
  add: '+',
  subtract: '-',
  'decimal point': '.',
  divide: '/',
};

/** Turn an EmulatorJS key name (for example "enter" or "up arrow") into a short chip label. */
export function formatKeyLabel(key: string): string {
  const k = (key || '').trim().toLowerCase();
  if (!k) return '—';
  if (KEY_LABELS[k]) return KEY_LABELS[k];
  if (k.startsWith('numpad ')) return `Num${k.slice(7)}`;
  if (/^[a-z0-9]$/.test(k)) return k.toUpperCase();
  if (/^f\d+$/.test(k)) return k.toUpperCase();
  if (k === 'shift' || k === 'ctrl' || k === 'alt') {
    return k.charAt(0).toUpperCase() + k.slice(1);
  }
  if (k.length <= 6) return k.charAt(0).toUpperCase() + k.slice(1);
  return `${k.slice(0, 5)}…`;
}
