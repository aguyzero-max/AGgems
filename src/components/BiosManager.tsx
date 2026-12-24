import { useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Upload,
} from 'lucide-react';
import { BIOS_CONSOLES, BIOS_REGION_LABEL, biosTargetFor, type BiosRegionId } from '../data/bios';
import { CONSOLES, formatBytes, type GameConsole } from '../data/consoles';
import {
  activeEntryFor,
  addBiosEntry,
  removeBiosEntry,
  setActiveBios,
  useBiosLibrary,
  type BiosEntry,
} from '../lib/biosStore';

const CONSOLE_NAMES: Record<string, string> = Object.fromEntries(
  CONSOLES.map((item) => [item.id, item.name]),
);

function consoleLabel(consoleId: string): string {
  return CONSOLE_NAMES[consoleId] ?? consoleId.toUpperCase();
}

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback;
}

function formatDate(time: number): string {
  try {
    return new Date(time).toLocaleDateString();
  } catch {
    return '';
  }
}

/**
 * Central BIOS library.
 *
 * Files are grouped by console and by region. Each uploaded file is stored in
 * this browser (IndexedDB); nothing is sent anywhere. The active file per
 * console can be switched at any time, and the emulator reads the same active
 * map, so a switch in Settings or in the in-game drawer always agrees.
 */
export function BiosManager() {
  const { entries, active, loading, error: loadError } = useBiosLibrary();
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingRef = useRef<{ consoleId: string; region: BiosRegionId } | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<{ consoleId: string; message: string } | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const openPicker = (consoleId: string, region: BiosRegionId) => {
    pendingRef.current = { consoleId, region };
    if (!inputRef.current) return;
    inputRef.current.value = '';
    inputRef.current.click();
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    const target = pendingRef.current;
    pendingRef.current = null;
    if (!file || !target) return;
    const key = `${target.consoleId}:${target.region}`;
    setBusyKey(key);
    setError(null);
    setStatus(null);
    try {
      const entry = await addBiosEntry(target.consoleId, target.region, file);
      setActiveBios(target.consoleId, entry.id);
      setStatus(
        `${BIOS_REGION_LABEL[target.region]} BIOS saved and selected for ${consoleLabel(target.consoleId)}.`,
      );
    } catch (cause) {
      setError({
        consoleId: target.consoleId,
        message: errorMessage(cause, 'Could not save that BIOS file.'),
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRemove = async (entry: BiosEntry) => {
    setError(null);
    setStatus(null);
    try {
      await removeBiosEntry(entry.id);
      setStatus('BIOS file removed.');
    } catch (cause) {
      setError({
        consoleId: entry.consoleId,
        message: errorMessage(cause, 'Could not remove that BIOS file.'),
      });
    }
  };

  return (
    <div className="bios-mgr">
      <div className="bios-mgr__note">
        <ShieldCheck size={17} aria-hidden="true" />
        <p>
          <strong>BIOS files stay on this device.</strong> They are stored in this browser and
          never uploaded. Use dumps from hardware you own. When you pick a file, AGgems renames it
          to the exact name the emulator core expects, so any original file name works.
        </p>
      </div>

      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        tabIndex={-1}
        accept=".bin,.rom,.bio,.img,.dat"
        aria-label="Choose a BIOS file"
        onChange={handleFile}
      />

      {loadError && (
        <p className="bios-error" role="alert">
          <TriangleAlert size={14} aria-hidden="true" />
          <span>{loadError}</span>
        </p>
      )}
      {loading && (
        <p className="bios-mgr__loading" role="status">
          Reading your local BIOS library…
        </p>
      )}
      {status && (
        <p className="bios-status" role="status">
          <Check size={14} aria-hidden="true" />
          <span>{status}</span>
        </p>
      )}

      {BIOS_CONSOLES.map((def) => {
        const activeEntry = activeEntryFor(entries, active, def.consoleId);
        const busyOnConsole = busyKey?.startsWith(`${def.consoleId}:`) ?? false;
        return (
          <article key={def.consoleId} className="bios-card">
            <header className="bios-card__head">
              <div className="bios-card__intro">
                <h3>{consoleLabel(def.consoleId)}</h3>
                <p>{def.note}</p>
              </div>
              <div className="bios-card__active">
                {activeEntry ? (
                  <>
                    <span className="pill pill--live">
                      <Check size={12} aria-hidden="true" />
                      {BIOS_REGION_LABEL[activeEntry.region]} active
                    </span>
                    <span className="bios-card__active-file" title={activeEntry.filename}>
                      {activeEntry.filename}
                    </span>
                    <button
                      type="button"
                      className="bios-card__clear"
                      onClick={() => {
                        setActiveBios(def.consoleId, null);
                        setStatus(`No BIOS selected for ${consoleLabel(def.consoleId)}.`);
                      }}
                    >
                      Use no BIOS
                    </button>
                  </>
                ) : (
                  <span className="pill pill--quiet">No BIOS selected</span>
                )}
              </div>
            </header>

            <div className="bios-regions">
              {def.regions.map((region) => {
                const regionEntries = entries.filter(
                  (entry) => entry.consoleId === def.consoleId && entry.region === region.id,
                );
                const key = `${def.consoleId}:${region.id}`;
                const busy = busyKey === key;
                return (
                  <div key={region.id} className="bios-region">
                    <div className="bios-region__head">
                      <div className="bios-region__copy">
                        <span className="bios-region__label">{region.label}</span>
                        <code title={`Saved for the core as ${region.canonicalFile}`}>
                          {region.canonicalFile}
                        </code>
                        <p>{region.hint}</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn--ghost btn--compact"
                        disabled={busyKey !== null}
                        onClick={() => openPicker(def.consoleId, region.id)}
                      >
                        <Upload size={14} aria-hidden="true" />
                        {busy ? 'Adding…' : 'Add file'}
                      </button>
                    </div>

                    {regionEntries.length > 0 && (
                      <ul className="bios-entries" aria-label={`${consoleLabel(def.consoleId)} ${region.label} BIOS files`}>
                        {regionEntries.map((entry) => {
                          const isActive = activeEntry?.id === entry.id;
                          return (
                            <li key={entry.id} className={`bios-entry${isActive ? ' is-active' : ''}`}>
                              <div className="bios-entry__copy">
                                <span className="bios-entry__name" title={entry.filename}>
                                  {entry.filename}
                                </span>
                                <span className="bios-entry__meta">
                                  {formatBytes(entry.size)}
                                  {formatDate(entry.addedAt) ? ` · ${formatDate(entry.addedAt)}` : ''}
                                </span>
                              </div>
                              {isActive ? (
                                <span className="pill pill--live">
                                  <Check size={12} aria-hidden="true" />
                                  Active
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn--ghost btn--compact"
                                  aria-label={`Use ${region.label} BIOS ${entry.filename}`}
                                  onClick={() => {
                                    setActiveBios(def.consoleId, entry.id);
                                    setError(null);
                                    setStatus(
                                      `${region.label} BIOS selected for ${consoleLabel(def.consoleId)}.`,
                                    );
                                  }}
                                >
                                  Use
                                </button>
                              )}
                              <button
                                type="button"
                                className="icon-btn icon-btn--tiny"
                                aria-label={`Remove ${region.label} BIOS ${entry.filename}`}
                                onClick={() => void handleRemove(entry)}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>

            {error?.consoleId === def.consoleId && (
              <p className="bios-error" role="alert">
                <TriangleAlert size={14} aria-hidden="true" />
                <span>{error.message}</span>
              </p>
            )}
            {busyOnConsole && (
              <p className="sr-only" role="status">
                Saving BIOS file…
              </p>
            )}
          </article>
        );
      })}

      <p className="fine-print">
        Switching the active BIOS inside the emulator restarts the emulator core and restores a
        save state when the core supports save states. Without state support the game restarts
        from the beginning with the new BIOS.
      </p>
    </div>
  );
}

interface BiosQuickSwitchProps {
  gameConsole: GameConsole;
  loadedBiosId: string | null;
  loadedLabel: string | null;
  onSwap: (entry: BiosEntry) => void;
  busy: boolean;
}

/**
 * In-emulator BIOS switcher.
 *
 * Lists every stored BIOS for the current console, grouped visually by region
 * badge. Choosing one updates the active selection and asks EmulatorSession
 * to hot swap the core. A file can also be added for any region right here.
 */
export function BiosQuickSwitch({
  gameConsole,
  loadedBiosId,
  loadedLabel,
  onSwap,
  busy,
}: BiosQuickSwitchProps) {
  const target = biosTargetFor(gameConsole.id);
  const { entries, loading, error: loadError } = useBiosLibrary();
  const [region, setRegion] = useState<BiosRegionId>(target?.regions[0]?.id ?? 'usa');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!target) {
    return (
      <p className="bios-quick__hint">
        {gameConsole.name} does not use a BIOS file in AGgems.
      </p>
    );
  }

  const consoleEntries = entries.filter((entry) => entry.consoleId === gameConsole.id);
  const canonical =
    target.regions.find((item) => item.id === region)?.canonicalFile ?? target.regions[0]?.canonicalFile;

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setAdding(true);
    setError(null);
    try {
      const entry = await addBiosEntry(gameConsole.id, region, file);
      setActiveBios(gameConsole.id, entry.id);
      onSwap(entry);
    } catch (cause) {
      setError(errorMessage(cause, 'Could not save that BIOS file.'));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="bios-quick">
      <div className="bios-quick__current">
        <span>Loaded BIOS</span>
        <strong>{loadedLabel ?? 'None'}</strong>
      </div>

      {loading && (
        <p className="bios-quick__hint" role="status">
          Reading your local BIOS library…
        </p>
      )}
      {loadError && (
        <p className="bios-error" role="alert">
          <TriangleAlert size={14} aria-hidden="true" />
          <span>{loadError}</span>
        </p>
      )}

      {consoleEntries.length > 0 ? (
        <div className="bios-quick__list" role="group" aria-label={`BIOS files for ${gameConsole.name}`}>
          {consoleEntries.map((entry) => {
            const isLoaded = entry.id === loadedBiosId;
            return (
              <button
                key={entry.id}
                type="button"
                className={`bios-quick__row${isLoaded ? ' is-loaded' : ''}`}
                disabled={busy || adding || isLoaded}
                aria-label={`${isLoaded ? 'Loaded' : 'Switch to'} ${BIOS_REGION_LABEL[entry.region]} BIOS ${entry.filename}`}
                onClick={() => {
                  setError(null);
                  setActiveBios(gameConsole.id, entry.id);
                  onSwap(entry);
                }}
              >
                <span className="bios-quick__region">{BIOS_REGION_LABEL[entry.region]}</span>
                <span className="bios-quick__name" title={entry.filename}>
                  {entry.filename}
                </span>
                <span className="bios-quick__state">
                  {isLoaded ? 'Loaded' : busy ? 'Switching…' : 'Switch'}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        !loading && (
          <p className="bios-quick__empty">
            No BIOS files stored for {gameConsole.name} yet. Add one below to load it now.
          </p>
        )
      )}

      <div className="bios-quick__add">
        <label className="bios-quick__select">
          <span className="sr-only">BIOS region</span>
          <select
            className="bios-select"
            value={region}
            disabled={busy || adding}
            onChange={(event) => setRegion(event.target.value as BiosRegionId)}
          >
            {target.regions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="btn btn--ghost btn--compact"
          disabled={busy || adding}
          onClick={() => {
            if (!inputRef.current) return;
            inputRef.current.value = '';
            inputRef.current.click();
          }}
        >
          <Upload size={14} aria-hidden="true" />
          {adding ? 'Adding…' : 'Add & switch'}
        </button>
        <input
          ref={inputRef}
          className="sr-only"
          type="file"
          tabIndex={-1}
          accept=".bin,.rom,.bio,.img,.dat"
          aria-label={`Add ${gameConsole.name} BIOS file`}
          onChange={handleFile}
        />
      </div>

      <p className="bios-quick__hint">
        Saved as <code>{canonical}</code> for the core. Switching restarts the core; the game state
        is restored when the core supports save states. Files stay on this device.
      </p>

      {error && (
        <p className="bios-error" role="alert">
          <TriangleAlert size={14} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
