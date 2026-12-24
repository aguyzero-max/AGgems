import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type FormEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Cpu,
  FolderOpen,
  Play,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { ConsoleGlyph } from './ConsoleGlyph';
import { useModalFocus } from '../hooks/useModalFocus';
import { exitTween, springSoft } from '../lib/motion';
import { extensionOf, FAMILY_MAP, formatBytes, type GameConsole } from '../data/consoles';
import { biosTargetFor, BIOS_REGION_LABEL, type BiosRegionId } from '../data/bios';
import {
  activeEntryFor,
  addBiosEntry,
  biosFileForEntry,
  setActiveBios,
  useBiosLibrary,
} from '../lib/biosStore';
import { stripExtension, type EmulatorSessionPayload } from '../lib/emulator';

interface RomDropDialogProps {
  gameConsole: GameConsole;
  onClose: () => void;
  onStart: (payload: EmulatorSessionPayload) => void;
}

/**
 * Step two of the emulator flow: a glass dialog that accepts a ROM via the
 * file picker or drag-and-drop and launches it without uploading anything.
 *
 * The selected File object is passed straight to the emulator iframe through
 * postMessage. A blob URL is created inside the frame, so the ROM never
 * touches a server or a third-party URL.
 *
 * Rendered through a portal on document.body: the route transition leaves a
 * `filter` on <main>, and a filtered ancestor becomes the containing block
 * for position: fixed. The portal keeps this dialog centered in the viewport
 * instead of centered on the full page height.
 */
export function RomDropDialog({ gameConsole, onClose, onStart }: RomDropDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const romInputRef = useRef<HTMLInputElement>(null);
  const biosInputRef = useRef<HTMLInputElement>(null);
  const startBtnRef = useRef<HTMLButtonElement>(null);

  const [romFile, setRomFile] = useState<File | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const biosTarget = biosTargetFor(gameConsole.id);
  const [biosRegion, setBiosRegion] = useState<BiosRegionId>(biosTarget?.regions[0]?.id ?? 'usa');
  const [biosError, setBiosError] = useState<string | null>(null);
  const biosLibrary = useBiosLibrary();
  const consoleBiosEntries = biosLibrary.entries.filter((entry) => entry.consoleId === gameConsole.id);
  const activeBios = activeEntryFor(biosLibrary.entries, biosLibrary.active, gameConsole.id);
  const biosMessage = biosError ?? biosLibrary.error;

  useModalFocus(true, onClose, dialogRef, headingRef);

  // When a file lands, move focus to the primary action so keyboard users do
  // not have to hunt for it after the drop zone is replaced by the ready card.
  useEffect(() => {
    if (romFile) startBtnRef.current?.focus({ preventScroll: true });
  }, [romFile]);

  const accent = FAMILY_MAP[gameConsole.family];
  const accentVars = {
    '--accent': accent.accent,
    '--accent-soft': accent.accentSoft,
  } as CSSProperties;

  const acceptRom = useCallback(
    (file: File) => {
      const ext = extensionOf(file.name);
      const typical =
        gameConsole.extensions.includes(ext) || ext === 'zip' || ext === '7z';
      setRomFile(file);
      setWarning(
        typical
          ? null
          : `“.${ext || 'file'}” is not a typical ${gameConsole.name} format. ${gameConsole.fullName} ROMs usually end in ${gameConsole.extensions
              .map((item) => `.${item}`)
              .join(', ')}. You can still try it.`,
      );
    },
    [gameConsole],
  );

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) acceptRom(file);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!romFile) return;
    onStart({
      gameConsole,
      core: gameConsole.core,
      gameName: stripExtension(romFile.name) || gameConsole.name,
      file: romFile,
      biosFile: activeBios ? biosFileForEntry(activeBios) : null,
      biosLabel: activeBios ? `${BIOS_REGION_LABEL[activeBios.region]} BIOS` : null,
      biosEntryId: activeBios?.id ?? null,
    });
  };

  const handleBiosFile = async (file: File) => {
    if (!biosTarget) return;
    setBiosError(null);
    try {
      const entry = await addBiosEntry(gameConsole.id, biosRegion, file);
      setActiveBios(gameConsole.id, entry.id);
    } catch (cause) {
      setBiosError(cause instanceof Error ? cause.message : 'Could not save that BIOS file.');
    }
  };

  const acceptAttr = Array.from(new Set([...gameConsole.extensions, 'zip', '7z']))
    .map((ext) => `.${ext}`)
    .join(',');

  return createPortal(
    <motion.div
      className="modal-backdrop emu-dialog-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.22 } }}
      exit={{ opacity: 0, transition: exitTween }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        ref={dialogRef}
        className="rom-dialog glass glass--strong glass--refract"
        data-glass
        role="dialog"
        aria-modal="true"
        aria-labelledby="rom-dialog-title"
        aria-describedby="rom-dialog-lead"
        tabIndex={-1}
        style={accentVars}
        initial={{ opacity: 0, y: 26, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1, transition: springSoft }}
        exit={{ opacity: 0, y: 16, scale: 0.97, transition: exitTween }}
      >
        <form onSubmit={handleSubmit} noValidate>
          <div className="rom-dialog__head">
            <span className="rom-dialog__tile" aria-hidden="true">
              <ConsoleGlyph kind={gameConsole.glyph} size={42} />
            </span>
            <div className="rom-dialog__heading">
              <p className="eyebrow">
                <span className="eyebrow__dot" />
                {gameConsole.fullName}
              </p>
              <h2 id="rom-dialog-title" ref={headingRef} tabIndex={-1}>
                Drop your {gameConsole.name} ROM
              </h2>
            </div>
            <button type="button" className="icon-btn rom-dialog__close" aria-label="Close" onClick={onClose}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <p id="rom-dialog-lead" className="rom-dialog__lead">
            Choose a file from this device, or drag it onto the glass. It stays in your browser.
          </p>

          <input
            ref={romInputRef}
            className="sr-only"
            type="file"
            tabIndex={-1}
            accept={acceptAttr}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) acceptRom(file);
              event.target.value = '';
            }}
          />

          {!romFile ? (
            <div
              className={`rom-drop${dragging ? ' is-dragging' : ''}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setDragging(false);
                }
              }}
              onDrop={handleDrop}
            >
              <span className="rom-drop__rings" aria-hidden="true" />
              <span className="rom-drop__icon" aria-hidden="true">
                <UploadCloud size={30} strokeWidth={1.7} />
              </span>
              <p className="rom-drop__title">
                Drop your <strong>{gameConsole.name}</strong> ROM here
              </p>
              <p className="rom-drop__or">or choose a file from this device</p>
              <motion.button
                type="button"
                className="btn btn--primary"
                whileTap={{ scale: 0.96 }}
                transition={springSoft}
                onClick={() => romInputRef.current?.click()}
              >
                <FolderOpen size={16} aria-hidden="true" />
                Choose ROM
              </motion.button>
              <div className="rom-drop__formats" aria-label="Typical file types">
                {gameConsole.extensions.slice(0, 6).map((ext) => (
                  <span key={ext} className="ext-chip">
                    .{ext}
                  </span>
                ))}
                {gameConsole.extensions.length > 6 && (
                  <span className="ext-chip ext-chip--more">+{gameConsole.extensions.length - 6}</span>
                )}
                {!gameConsole.extensions.includes('zip') && (
                  <span className="ext-chip ext-chip--zip">.zip</span>
                )}
              </div>
            </div>
          ) : (
            <div className="rom-ready">
              <span className="rom-ready__tile" aria-hidden="true">
                <ConsoleGlyph kind={gameConsole.glyph} size={36} />
              </span>
              <div className="rom-ready__copy">
                <span className="rom-ready__label">
                  <span className="pulse-dot" aria-hidden="true" />
                  Ready to play
                </span>
                <span className="rom-ready__name" title={romFile.name}>
                  {romFile.name}
                </span>
                <span className="rom-ready__meta">
                  {formatBytes(romFile.size)} · {gameConsole.fullName}
                </span>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Choose a different ROM"
                onClick={() => romInputRef.current?.click()}
              >
                <RefreshCw size={16} aria-hidden="true" />
              </button>
            </div>
          )}

          {warning && (
            <p className="rom-warning" role="status">
              <TriangleAlert size={15} aria-hidden="true" />
              <span>{warning}</span>
            </p>
          )}

          {gameConsole.note && (
            <p className="rom-dialog__note">
              <Cpu size={15} aria-hidden="true" />
              <span>{gameConsole.note}</span>
            </p>
          )}

          {gameConsole.bios && (
            <div className="rom-bios">
              <div className="rom-bios__copy">
                <span className="rom-bios__title">
                  BIOS file{' '}
                  <span className={`pill ${activeBios ? 'pill--live' : 'pill--quiet'}`}>
                    {activeBios ? `${BIOS_REGION_LABEL[activeBios.region]} active` : 'Optional'}
                  </span>
                </span>
                <p>
                  {biosTarget
                    ? `Pick a region and add a BIOS. You can store several regions and switch which one loads. Files stay on this device.`
                    : `Some ${gameConsole.name} games need a BIOS. Add one here if you have it.`}
                </p>
              </div>

              {biosTarget && (
                <div className="rom-bios__add">
                  <label className="sr-only" htmlFor="rom-bios-region">
                    BIOS region
                  </label>
                  <select
                    id="rom-bios-region"
                    className="bios-select"
                    value={biosRegion}
                    onChange={(event) => setBiosRegion(event.target.value as BiosRegionId)}
                  >
                    {biosTarget.regions.map((region) => (
                      <option key={region.id} value={region.id}>
                        {region.label}
                      </option>
                    ))}
                  </select>
                  <input
                    ref={biosInputRef}
                    className="sr-only"
                    type="file"
                    tabIndex={-1}
                    accept=".bin,.rom,.bio,.img,.dat"
                    aria-label={`Add ${biosRegion} BIOS file`}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      if (file) void handleBiosFile(file);
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn--ghost btn--compact"
                    onClick={() => biosInputRef.current?.click()}
                  >
                    <Upload size={14} aria-hidden="true" />
                    Add BIOS
                  </button>
                </div>
              )}

              {consoleBiosEntries.length > 0 && (
                <div className="rom-bios__active">
                  <label className="sr-only" htmlFor="rom-bios-active">
                    BIOS file to load
                  </label>
                  <select
                    id="rom-bios-active"
                    className="bios-select"
                    value={activeBios?.id ?? ''}
                    onChange={(event) => {
                      setBiosError(null);
                      setActiveBios(gameConsole.id, event.target.value || null);
                    }}
                  >
                    <option value="">No BIOS selected</option>
                    {consoleBiosEntries.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {BIOS_REGION_LABEL[entry.region]} · {entry.filename}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {biosMessage && (
                <p className="bios-error rom-bios__error" role="alert">
                  <TriangleAlert size={14} aria-hidden="true" />
                  <span>{biosMessage}</span>
                </p>
              )}

              <Link to="/settings#bios" className="rom-bios__manage">
                Manage BIOS library
              </Link>
            </div>
          )}

          <div className="rom-dialog__actions">
            <span className="rom-dialog__privacy">
              <ShieldCheck size={14} aria-hidden="true" />
              Local only. Nothing is uploaded.
            </span>
            <div className="rom-dialog__buttons">
              <button type="button" className="btn btn--ghost btn--compact" onClick={onClose}>
                Cancel
              </button>
              <motion.button
                ref={startBtnRef}
                type="submit"
                className="btn btn--primary btn--compact"
                disabled={!romFile}
                whileTap={romFile ? { scale: 0.96 } : undefined}
                transition={springSoft}
              >
                <Play size={14} strokeWidth={2.4} fill="currentColor" aria-hidden="true" />
                Start playing
              </motion.button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
