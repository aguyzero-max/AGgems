import type { CSSProperties } from 'react';
import {
  formatKeyLabel,
  vectorForConsole,
  type VectorArrow,
  type VectorButtonDef,
} from '../data/controllerVectors';
import type { FrameControlBinding } from '../lib/emulator';

interface ControllerVectorProps {
  consoleId: string;
  consoleName: string;
  controls: Record<string, FrameControlBinding> | null;
  litInputs: Set<number>;
  captureInput: number | null;
  ready: boolean;
  onSelect: (input: number) => void;
}

const VIEW_WIDTH = 860;
const DESIGN_HEIGHT = 560;
const CENTER_X = VIEW_WIDTH / 2;

function sideFor(button: VectorButtonDef): 'left' | 'right' {
  return button.side ?? (button.x < CENTER_X ? 'left' : 'right');
}

function ArrowGlyph({ arrow, size }: { arrow: VectorArrow; size: number }) {
  const s = size;
  const points: Record<VectorArrow, string> = {
    up: `0,${-s} ${s * 0.86},${s * 0.74} ${-s * 0.86},${s * 0.74}`,
    down: `0,${s} ${s * 0.86},${-s * 0.74} ${-s * 0.86},${-s * 0.74}`,
    left: `${-s},0 ${s * 0.74},${s * 0.86} ${s * 0.74},${-s * 0.86}`,
    right: `${s},0 ${-s * 0.74},${s * 0.86} ${-s * 0.74},${-s * 0.86}`,
  };
  return <polygon points={points[arrow]} className="cv-btn__arrow" />;
}

function stopBeforeButton(button: VectorButtonDef, fromX: number, fromY: number, targetY: number) {
  const dx = button.x - fromX;
  const dy = targetY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  const edge =
    button.shape === 'pill'
      ? Math.max(15, (button.h ?? 22) * 0.62)
      : button.shape === 'dir'
        ? (button.w ?? 34) * 0.68
        : (button.r ?? 22) + 4;
  const stop = edge + 6;
  return {
    x: button.x - (dx / len) * stop,
    y: targetY - (dy / len) * stop,
  };
}

export function ControllerVector({
  consoleId,
  consoleName,
  controls,
  litInputs,
  captureInput,
  ready,
  onSelect,
}: ControllerVectorProps) {
  const spec = vectorForConsole(consoleId);
  const height = spec.height ?? DESIGN_HEIGHT;
  const offsetY = (height - DESIGN_HEIGHT) / 2;

  const groups: Record<'left' | 'right', VectorButtonDef[]> = { left: [], right: [] };
  for (const button of spec.buttons) groups[sideFor(button)].push(button);

  const top = 58;
  const bottom = height - 58;
  const callouts = (['left', 'right'] as const).flatMap((side) => {
    const list = [...groups[side]].sort((a, b) => a.y - b.y);
    return list.map((button, index) => {
      const t = list.length <= 1 ? 0.5 : index / (list.length - 1);
      const chipY = top + t * (bottom - top);
      const anchorX = side === 'left' ? VIEW_WIDTH * 0.18 : VIEW_WIDTH * 0.82;
      const targetY = button.y + offsetY;
      const end = stopBeforeButton(button, anchorX, chipY, targetY);
      const binding = controls?.[String(button.input)];
      const keyText = captureInput === button.input ? 'Press…' : formatKeyLabel(binding?.key ?? '');
      const lit = litInputs.has(button.input);
      const capturing = captureInput === button.input;
      return { button, side, chipY, anchorX, end, keyText, lit, capturing };
    });
  });

  const calloutByInput = new Map(callouts.map((callout) => [callout.button.input, callout]));

  return (
    <div className="cv" style={{ '--cv-ratio': `${VIEW_WIDTH} / ${height}` } as CSSProperties}>
      <div className="cv__stage">
        <svg
          className="cv__svg"
          viewBox={`0 0 ${VIEW_WIDTH} ${height}`}
          role="group"
          aria-label={`${spec.title} layout for ${consoleName}`}
        >
          <defs>
            <marker
              id="cv-arrow"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" className="cv-arrow-head" />
            </marker>
          </defs>

          <g transform={`translate(0 ${offsetY})`}>{spec.body}</g>

          <g className="cv__leaders" aria-hidden="true">
            {callouts.map(({ button, anchorX, chipY, end, lit }) => (
              <line
                key={`leader-${button.input}`}
                x1={anchorX}
                y1={chipY}
                x2={end.x}
                y2={end.y}
                className={`cv-leader${lit ? ' is-lit' : ''}`}
                markerEnd="url(#cv-arrow)"
              />
            ))}
          </g>

          <g transform={`translate(0 ${offsetY})`}>
            {spec.buttons.map((button) => {
              const shape = button.shape ?? 'circle';
              const tone = button.tone ?? 'neutral';
              const lit = litInputs.has(button.input);
              const capturing = captureInput === button.input;
              const callout = calloutByInput.get(button.input);
              const w = button.w ?? 44;
              const h = button.h ?? 24;
              const fontSize =
                button.fontSize ??
                (shape === 'circle'
                  ? Math.min(16, (button.r ?? 22) * 0.76)
                  : button.label.length > 6
                    ? 8.6
                    : button.label.length > 4
                      ? 9.4
                      : 10.6);
              return (
                <g
                  key={`${button.input}-${button.name}`}
                  className={`cv-btn cv-btn--${tone}${lit ? ' is-lit' : ''}${capturing ? ' is-capturing' : ''}`}
                  transform={`translate(${button.x} ${button.y})`}
                  aria-hidden="true"
                  onClick={() => {
                    if (ready) onSelect(button.input);
                  }}
                >
                  {shape === 'circle' ? (
                    <circle r={button.r ?? 22} className="cv-btn__shape" />
                  ) : (
                    <rect
                      x={-w / 2}
                      y={-h / 2}
                      width={w}
                      height={h}
                      rx={shape === 'pill' ? h / 2 : Math.min(w, h) * 0.27}
                      className="cv-btn__shape"
                    />
                  )}
                  {shape === 'dir' && button.arrow ? (
                    <ArrowGlyph arrow={button.arrow} size={Math.min(w, h) * 0.27} />
                  ) : (
                    <text
                      className="cv-btn__label"
                      y={1}
                      textAnchor="middle"
                      dominantBaseline="central"
                      style={{ fontSize }}
                    >
                      {button.label}
                    </text>
                  )}
                  {capturing ? (
                    <circle
                      r={shape === 'circle' ? (button.r ?? 22) + 6 : Math.max(w, h) * 0.62}
                      className="cv-btn__capture-ring"
                    />
                  ) : null}
                  {callout?.lit ? (
                    <circle
                      r={shape === 'circle' ? (button.r ?? 22) + 6 : Math.max(w, h) * 0.6}
                      className="cv-btn__glow"
                    />
                  ) : null}
                </g>
              );
            })}
          </g>
        </svg>

        <div className="cv__callouts">
          {callouts.map(({ button, side, chipY, anchorX, keyText, lit, capturing }) => (
            <button
              key={`callout-${button.input}`}
              type="button"
              className={`cv-callout cv-callout--${side}${lit ? ' is-lit' : ''}${capturing ? ' is-capturing' : ''}`}
              style={{
                left: `${(anchorX / VIEW_WIDTH) * 100}%`,
                top: `${(chipY / height) * 100}%`,
              }}
              disabled={!ready}
              aria-label={`${button.name}: ${keyText}. Rebind ${button.name} for ${consoleName}.`}
              onClick={() => onSelect(button.input)}
            >
              <span className="cv-callout__name">{button.name}</span>
              <kbd className="cv-callout__key">{keyText}</kbd>
            </button>
          ))}
        </div>
      </div>

      {spec.note ? <p className="cv__note">{spec.note}</p> : null}
    </div>
  );
}
