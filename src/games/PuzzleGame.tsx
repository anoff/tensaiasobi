import { useState, useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import GameConfetti from '../components/GameConfetti';
import DifficultySelector from '../components/DifficultySelector';
import type { GameDifficulty } from '../types/game';
import { useTranslation } from '../hooks/useTranslation';
import { PUZZLE_IMAGES, PuzzleImage } from '../data/puzzleImages';
import { useGameFX } from '../hooks/gameFXContext';
import {
  generateEdgeProfiles,
  getJigsawPath,
  generateInitialState,
  type EdgeProfile,
} from './puzzleLogic';
import { useAgeDifficulty } from '../hooks/useAgeDifficulty';
import { BUTTER, INK, LEAF, hardShadow } from '../theme/blockTable';

/** Block-Table icon button in the play top bar and the solved strip. */
const BLOCK_BUTTON =
  'shrink-0 min-w-11 min-h-11 px-3 flex items-center justify-center text-lg font-black rounded-2xl border-[3px] cursor-pointer outline-none select-none touch-manipulation transition-transform duration-75 active:translate-x-[2px] active:translate-y-[3px] active:[box-shadow:none] focus-visible:ring-4 focus-visible:ring-amber-400/70';

/** The element that scrolls the game: the app's <main>, or the page itself. */
function scrollParent(el: HTMLElement | null): HTMLElement {
  for (let node = el?.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === 'auto' || overflowY === 'scroll') return node;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

interface JigsawPieceProps {
  pieceId: number;
  size: number;
  profile?: EdgeProfile;
  svgDataUrl: string;
  isLocked: boolean;
  isSelected: boolean;
  isSilhouette?: boolean;
  /** Silhouette shows only the dashed outline, not the faded picture (hard). */
  outlineOnly?: boolean;
  isWrong?: boolean;
  onClick?: () => void;
  className?: string;
}

export function JigsawPiece({
  pieceId,
  size,
  profile,
  svgDataUrl,
  isLocked,
  isSelected,
  isSilhouette = false,
  outlineOnly = false,
  isWrong = false,
  onClick,
  className = '',
}: JigsawPieceProps) {
  const pathD = useMemo(() => {
    if (!profile) {
      return 'M 0,0 L 100,0 L 100,100 L 0,100 Z'; // fallback flat square
    }
    return getJigsawPath(profile);
  }, [profile]);
  const correctCol = pieceId % size;
  const correctRow = Math.floor(pieceId / size);
  const clipPathId = `clip-jigsaw-${pieceId}${isSilhouette ? '-sil' : ''}`;

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        if (onClick) onClick();
      }}
      disabled={isLocked || isSilhouette}
      className={`
        relative w-full aspect-square bg-transparent border-0 p-0 outline-none select-none
        ${(isLocked || isSilhouette) ? 'cursor-default pointer-events-none' : 'cursor-pointer'}
        ${className}
      `}
    >
      <svg
        viewBox="-22 -22 144 144"
        className={`
          absolute w-[140%] h-[140%] top-[-20%] left-[-20%] overflow-visible transition-all duration-150
          ${isSilhouette
            ? `${outlineOnly ? '' : 'opacity-25 grayscale-40'} z-0 filter drop-shadow-none` 
            : isWrong
              ? 'filter drop-shadow-[0_4px_0_rgba(255,77,58,0.9)] z-20 hover:scale-[1.03]'
              : isSelected 
                ? 'scale-110 filter drop-shadow-[0_0_6px_#ffc21a] drop-shadow-[0_4px_0_#2a1c14] z-30 ring-0' 
                : 'filter drop-shadow-[2px_3px_0_rgba(42,28,20,0.35)] hover:scale-[1.03] z-10'
          }
          ${isLocked ? 'z-0 filter drop-shadow-none' : ''}
        `}
      >
        <defs>
          <clipPath id={clipPathId}>
            <path d={pathD} />
          </clipPath>
        </defs>

        {/* Clipped portion of the SVG */}
        {!(isSilhouette && outlineOnly) && (
          <g clipPath={`url(#${clipPathId})`}>
            <image
              href={svgDataUrl}
              x={-correctCol * 100}
              y={-correctRow * 100}
              width={size * 100}
              height={size * 100}
            />
          </g>
        )}

        {/* Borders */}
        {isSilhouette ? (
          <path
            d={pathD}
            fill="none"
            stroke={outlineOnly ? 'rgba(42, 28, 20, 0.45)' : 'rgba(100, 116, 139, 0.45)'}
            strokeWidth={outlineOnly ? '2' : '1.5'}
            strokeDasharray="4 4"
            className="pointer-events-none"
          />
        ) : isWrong ? (
          <>
            <path
              d={pathD}
              fill="none"
              stroke="#ff4d3a"
              strokeWidth="2.5"
              className="pointer-events-none"
            />
            <path
              d={pathD}
              fill="none"
              stroke="rgba(42, 28, 20, 0.4)"
              strokeWidth="1"
              className="pointer-events-none"
            />
          </>
        ) : (
          <>
            {/* Highlight top-left/dark bottom-right border */}
            <path
              d={pathD}
              fill="none"
              stroke={isLocked ? 'rgba(255,255,255,0.2)' : '#ffffff'}
              strokeWidth="2.5"
              className="pointer-events-none"
            />
            <path
              d={pathD}
              fill="none"
              stroke={isLocked ? 'rgba(0,0,0,0.05)' : 'rgba(71,85,105,0.3)'}
              strokeWidth="1"
              className="pointer-events-none"
            />
          </>
        )}
      </svg>
    </button>
  );
}


export function PuzzleGame() {
  const { playPop, playSuccess, playError, onStarEarned, onRoundComplete } = useGameFX();
  const [level, setLevel] = useAgeDifficulty();
  const [selectedImage, setSelectedImage] = useState<PuzzleImage>(PUZZLE_IMAGES[0]);
  // The game opens on the picture gallery; tapping a picture starts its puzzle.
  const [inGallery, setInGallery] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const galleryScrollRef = useRef(0);

  // Board contains pieceId or null (empty cell)
  const [board, setBoard] = useState<(number | null)[]>([]);

  const [tray, setTray] = useState<number[]>([]);

  const [locked, setLocked] = useState<boolean[]>([]);

  const [edgeProfiles, setEdgeProfiles] = useState<EdgeProfile[]>([]);

  const [selectedTrayIdx, setSelectedTrayIdx] = useState<number | null>(null);

  // Drag from the tray: pull a piece up and drop it on a slot. Tapping still works.
  const [drag, setDrag] = useState<{ trayIdx: number; x: number; y: number; size: number; overSlot: number | null } | null>(null);
  const dragStartRef = useRef<{
    trayIdx: number;
    x: number;
    y: number;
    pointerId: number;
    touch: boolean;
    scrollLeft: number;
    scrollTop: number;
    scrolled: boolean;
  } | null>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  // Side tray (md+) copies the board height so their top and bottom edges line up.
  const [boardHeight, setBoardHeight] = useState<number | null>(null);
  const suppressClickRef = useRef(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [isSolved, setIsSolved] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  
  const { t } = useTranslation();


  // 2×2 → 3×3 → 5×5. Tray pieces stay 64px (the tray scrolls); hard also
  // drops the picture hints from the empty slots.
  const size = level === 'easy' ? 2 : level === 'medium' ? 3 : 5;
  const outlineOnly = level === 'hard';

  // Check if state is in transition/out of sync
  const isSyncing = useMemo(() => {
    const total = size * size;
    return board.length !== total || edgeProfiles.length !== total || locked.length !== total;
  }, [board.length, edgeProfiles.length, locked.length, size]);


  const initGame = (currentSize: number) => {

    const profiles = generateEdgeProfiles(currentSize);
    setEdgeProfiles(profiles);


    const { initialBoard, initialTray } = generateInitialState(currentSize);

    setBoard(initialBoard);
    setTray(initialTray);
    setLocked(new Array(currentSize * currentSize).fill(false));
    setSelectedTrayIdx(null);
    setDrag(null);
    dragStartRef.current = null;
    setIsSolved(false);
    setShowConfetti(false);
    setShowPreview(false);
  };


  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    initGame(size);
  }, [selectedImage, size, level]);

  const svgDataUrl = useMemo(() => selectedImage.src, [selectedImage]);


  const handleTrayPieceClick = (idx: number, fromPointer = false) => {
    if (!fromPointer && suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (isSolved || showPreview) {
      playError();
      return;
    }
    playPop();
    setSelectedTrayIdx(selectedTrayIdx === idx ? null : idx);
  };


  /** Put tray piece `trayIdx` on `slotIdx`; an occupant swaps back into the tray. */
  const placeFromTray = (trayIdx: number, slotIdx: number) => {
    if (locked[slotIdx]) return;
    const pieceId = tray[trayIdx];
    const currentOccupant = board[slotIdx];
    playPop();

    const newBoard = [...board];
    newBoard[slotIdx] = pieceId;

    const newTray = [...tray];
    if (currentOccupant !== null) {
      // Swap: Put the previous occupant back in the tray at the same index
      newTray[trayIdx] = currentOccupant;
    } else {
      newTray.splice(trayIdx, 1);
    }

    setBoard(newBoard);
    setTray(newTray);
    setSelectedTrayIdx(null);

    if (pieceId === slotIdx) {
      // Snap!
      playSuccess();
      const newLocked = [...locked];
      newLocked[slotIdx] = true;
      setLocked(newLocked);

      const allLocked = newLocked.every((val) => val === true);
      if (allLocked) {
        setIsSolved(true);
        setShowConfetti(true);

        let starAward = 4;
        if (level === 'medium') starAward = 10;
        else if (level === 'hard') starAward = 20;

        onStarEarned?.(starAward);
        onRoundComplete?.();
      }
    }
  };

  const slotAt = (x: number, y: number): number | null => {
    const attr = document.elementFromPoint(x, y)?.closest('[data-puzzle-slot]')?.getAttribute('data-puzzle-slot');
    return attr == null ? null : Number(attr);
  };

  const handleTrayPointerDown = (idx: number, e: ReactPointerEvent<HTMLDivElement>) => {
    if (isSolved || showPreview || e.button !== 0) return;
    // Capture right away so a fast mouse still reports moves after leaving the piece.
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      trayIdx: idx,
      x: e.clientX,
      y: e.clientY,
      pointerId: e.pointerId,
      touch: e.pointerType !== 'mouse',
      scrollLeft: trayRef.current?.scrollLeft ?? 0,
      scrollTop: trayRef.current?.scrollTop ?? 0,
      scrolled: false,
    };
  };

  const handleTrayPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    if (!drag) {
      const tray = trayRef.current;
      if (start.touch && tray) {
        const rect = tray.getBoundingClientRect();
        if (getComputedStyle(tray).display === 'grid') {
          // Side tray (tablet/desktop): a finger scrolls it up and down until it leaves the tray toward the board (left).
          if (e.clientX >= rect.left) {
            const dy = e.clientY - start.y;
            if (Math.abs(dy) >= 8) start.scrolled = true;
            if (start.scrolled) tray.scrollTop = start.scrollTop - dy;
            return;
          }
        } else if (e.clientY >= rect.top) {
          // Bottom tray (phone): a finger scrolls the tray sideways until it leaves the tray upward; then the piece comes loose.
          const dx = e.clientX - start.x;
          if (Math.abs(dx) >= 8) start.scrolled = true;
          if (start.scrolled) tray.scrollLeft = start.scrollLeft - dx;
          return;
        }
      } else if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) {
        // Small wiggles stay a tap.
        return;
      }
      const slotEl = document.querySelector('[data-puzzle-slot]');
      const slotSize = slotEl?.getBoundingClientRect().width ?? 80;
      setSelectedTrayIdx(null);
      playPop();
      setDrag({ trayIdx: start.trayIdx, x: e.clientX, y: e.clientY, size: slotSize, overSlot: null });
      return;
    }
    const over = slotAt(e.clientX, e.clientY);
    setDrag({ ...drag, x: e.clientX, y: e.clientY, overSlot: over != null && !locked[over] ? over : null });
  };

  const handleTrayPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    dragStartRef.current = null;
    // Pointer capture retargets the click, so handle the tap here and skip any click that follows.
    suppressClickRef.current = true;
    setTimeout(() => { suppressClickRef.current = false; }, 0);
    if (!drag) {
      if (!start.scrolled) handleTrayPieceClick(start.trayIdx, true);
      return;
    }
    setDrag(null);
    const slot = slotAt(e.clientX, e.clientY);
    if (slot != null && !locked[slot]) placeFromTray(drag.trayIdx, slot);
  };

  const handleTrayPointerCancel = () => {
    dragStartRef.current = null;
    setDrag(null);
  };

  const handleSlotClick = (slotIdx: number) => {
    if (isSolved || showPreview) {
      playError();
      return;
    }


    if (locked[slotIdx]) return;

    const currentOccupant = board[slotIdx];

    // Case 1: Place selected tray piece on the board
    if (selectedTrayIdx !== null) {
      placeFromTray(selectedTrayIdx, slotIdx);
    }
    // Case 2: No piece selected, but slot has a piece -> Return it to tray!
    else if (currentOccupant !== null) {
      playPop();
      const newBoard = [...board];
      newBoard[slotIdx] = null;

      const newTray = [...tray, currentOccupant];

      setBoard(newBoard);
      setTray(newTray);
    }
  };


  const handleSelectImage = (img: PuzzleImage) => {
    playPop();
    const scroller = scrollParent(rootRef.current);
    galleryScrollRef.current = scroller.scrollTop;
    setSelectedImage(img);
    initGame(size);
    setInGallery(false);
    scroller.scrollTop = 0;
  };

  const handleBackToGallery = () => {
    playPop();
    setDrag(null);
    dragStartRef.current = null;
    setInGallery(true);
  };

  // Hardware Back (App.tsx fires 'app-back') leaves a puzzle for the gallery, like the back pill.
  // Drop the listener in the handler so a second Back (before the effect re-runs) can leave for the menu.
  useEffect(() => {
    if (inGallery) return;
    const onBack = (e: Event) => {
      e.preventDefault();
      window.removeEventListener('app-back', onBack);
      playPop();
      setDrag(null);
      dragStartRef.current = null;
      setInGallery(true);
    };
    window.addEventListener('app-back', onBack);
    return () => window.removeEventListener('app-back', onBack);
  }, [inGallery, playPop]);

  useLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const observer = new ResizeObserver(() => setBoardHeight(board.getBoundingClientRect().height));
    observer.observe(board);
    return () => observer.disconnect();
  }, [inGallery]);

  // Coming back from a puzzle puts the gallery where the child left it.
  useLayoutEffect(() => {
    if (inGallery) scrollParent(rootRef.current).scrollTop = galleryScrollRef.current;
  }, [inGallery]);

  const handleLevelChange = (lvl: GameDifficulty) => {
    playPop();
    setLevel(lvl);
  };

  const getGridColsClass = () => {
    switch (size) {
      case 2: return 'grid-cols-2';
      case 3: return 'grid-cols-3';
      case 5: return 'grid-cols-5';
      default: return 'grid-cols-2';
    }
  };

  const imageName = (img: PuzzleImage) =>
    (t.puzzleGame?.[img.nameKey as keyof typeof t.puzzleGame] as string) || img.id;

  if (inGallery) {
    return (
      <div ref={rootRef} data-testid="puzzle-gallery" className="flex flex-col items-center py-4 w-full select-none max-w-lg md:max-w-2xl mx-auto">
        <div className="text-center space-y-1">
          <h2 className="text-3xl font-black text-[#2a1c14] tracking-tight">
            {t.puzzleGame?.title || 'Magic Puzzle! 🧩'}
          </h2>
          <p className="text-[#6b5a4c] font-extrabold text-sm">
            {t.puzzleGame?.selectImage || 'Choose a Picture:'}
          </p>
        </div>
        <div data-testid="puzzle-gallery-grid" className="grid grid-cols-3 md:grid-cols-4 gap-3 w-full mt-4 pr-1 pb-1">
          {PUZZLE_IMAGES.map((img) => (
            <button
              key={img.id}
              type="button"
              data-testid="puzzle-tile"
              data-puzzle-id={img.id}
              onClick={() => handleSelectImage(img)}
              aria-label={imageName(img)}
              title={imageName(img)}
              className="aspect-square min-h-24 w-full overflow-hidden rounded-2xl border-[3px] bg-white p-0 cursor-pointer outline-none select-none touch-manipulation transition-transform duration-75 focus-visible:ring-4 focus-visible:ring-amber-400/70 active:translate-x-[3px] active:translate-y-[4px] active:scale-[0.97] active:[box-shadow:none]"
              style={{ borderColor: INK, boxShadow: hardShadow(3, 4) }}
            >
              <img src={img.src} alt="" draggable={false} className="h-full w-full object-cover pointer-events-none" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  const previewLabel = t.puzzleGame?.preview || 'Show Picture';
  const resetLabel = t.common?.reset || 'Reset';

  return (
    <div ref={rootRef} data-testid="puzzle-play" className="flex-1 min-h-0 flex flex-col items-center w-full py-1 gap-2 select-none max-w-5xl mx-auto">
      <h2 className="sr-only">{t.puzzleGame?.title || 'Magic Puzzle! 🧩'}</h2>
      {showConfetti && (
        <GameConfetti pieces={120} />
      )}

      {/* One compact top bar: back to the gallery (hardware Back does the same, see the 'app-back' listener), level picker, Preview, Reset */}
      <div className="w-full flex items-center gap-2">
        <button
          type="button"
          data-testid="puzzle-back"
          onClick={handleBackToGallery}
          aria-label={t.puzzleGame?.gallery || 'All pictures'}
          className={BLOCK_BUTTON}
          style={{ borderColor: INK, backgroundColor: '#fff8ec', boxShadow: hardShadow(2, 3) }}
        >
          ⬅️ 🖼️
        </button>
        {/* Level / Difficulty Selector: every level is open for both age groups */}
        <DifficultySelector
          selected={level}
          options={['easy', 'medium', 'hard']}
          onChange={handleLevelChange}
          locked={null}
          // Compact padding keeps the top bar near the 48–52 px the layout spec asks for.
          className="flex-1 min-w-0 max-w-xs mx-auto !p-0.5 [&>button]:!py-2"
        />
        {!isSolved && (
          <button
            type="button"
            data-testid="puzzle-preview"
            onClick={() => {
              playPop();
              setShowPreview(!showPreview);
            }}
            aria-label={previewLabel}
            title={previewLabel}
            aria-pressed={showPreview}
            className={BLOCK_BUTTON}
            style={{ borderColor: INK, backgroundColor: showPreview ? BUTTER : '#fff8ec', boxShadow: hardShadow(2, 3) }}
          >
            🖼️
          </button>
        )}
        <button
          type="button"
          data-testid="puzzle-reset"
          onClick={() => {
            playPop();
            initGame(size);
          }}
          aria-label={resetLabel}
          title={resetLabel}
          className={BLOCK_BUTTON}
          style={{ borderColor: INK, backgroundColor: '#fff8ec', boxShadow: hardShadow(2, 3) }}
        >
          🔄
        </button>
      </div>

      {/* Phone: board above a sideways tray. Tablet/desktop (md): board left, tray panel right. */}
      <div className="flex-1 min-h-0 w-full flex flex-col gap-2 md:flex-row md:items-stretch md:justify-center md:gap-5">
        {/* The board is the largest square that fits the space left for it. */}
        <div className="flex-1 min-h-0 w-full md:w-auto flex items-center justify-center relative [container-type:size]">
          <div
            ref={boardRef}
            style={{ width: 'min(100cqw, 100cqh, 68dvh, 560px)', borderColor: INK, boxShadow: hardShadow(5, 6) }}
            className={`grid gap-0 aspect-square justify-center items-center relative rounded-[2rem] p-2 bg-[#fff8ec] border-[3px] ${getGridColsClass()}`}>

            {/* Faint background silhouette of the target picture */}
            <div
              className="absolute inset-2 rounded-2xl pointer-events-none transition-opacity duration-350"
              style={{
                backgroundImage: `url("${svgDataUrl}")`,
                backgroundSize: '100% 100%',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                opacity: isSolved ? 1 : 0, // full opacity when solved, hidden during play (individual slots draw silhouettes)
                zIndex: isSolved ? 20 : 0
              }}
            />

            {/* Full preview overlay (toggled by the Preview button) */}
            {showPreview && !isSolved && (
              <div
                className="absolute inset-2 z-20 rounded-2xl border-[3px] pointer-events-none transition-all duration-300"
                style={{
                  borderColor: INK,
                  backgroundImage: `url("${svgDataUrl}")`,
                  backgroundSize: '100% 100%',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                }}
              />
            )}

            {/* Grid Slots */}
            {!isSyncing && Array.from({ length: size * size }).map((_, index) => {
              const pieceId = board[index];
              const isPieceLocked = pieceId != null && locked[index];
              const isPieceWrong = pieceId != null && pieceId !== index;

              return (
                <div
                  key={index}
                  data-puzzle-slot={index}
                  onClick={() => handleSlotClick(index)}
                  className={`
                    w-full aspect-square rounded-xl relative flex items-center justify-center transition-colors duration-150
                    ${pieceId == null ? 'cursor-pointer' : 'bg-transparent'}
                    ${drag?.overSlot === index ? 'bg-[#ffc21a]/40 ring-4 ring-[#ffc21a] z-10' : ''}
                  `}
                >
                  {/* Silhouette jigsaw piece guide in empty slot */}
                  {pieceId == null && edgeProfiles[index] !== undefined && (
                    <JigsawPiece
                      pieceId={index}
                      size={size}
                      profile={edgeProfiles[index]}
                      svgDataUrl={svgDataUrl}
                      isLocked={false}
                      isSelected={false}
                      isSilhouette={true}
                      outlineOnly={outlineOnly}
                    />
                  )}

                  {/* Placed piece */}
                  {pieceId != null && edgeProfiles[pieceId] !== undefined && (
                    <JigsawPiece
                      pieceId={pieceId}
                      size={size}
                      profile={edgeProfiles[pieceId]}
                      svgDataUrl={svgDataUrl}
                      isLocked={isPieceLocked}
                      isWrong={isPieceWrong}
                      isSelected={false} // Selection is only in the tray, placed pieces are not highlighted
                      onClick={() => handleSlotClick(index)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {!isSolved ? (
          /* Tray: sideways scroll under the board on phones, a 2–3 column vertical grid beside it from md up */
          <div
            ref={trayRef}
            data-testid="puzzle-tray"
            className="w-full shrink-0 min-h-[96px] p-4 flex gap-4 overflow-x-auto items-center justify-start scrollbar-thin bg-[#fff8ec] border-[3px] rounded-2xl md:w-[220px] lg:w-[280px] md:min-h-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:content-start md:justify-items-center md:overflow-x-hidden md:overflow-y-auto md:p-4 md:self-center md:h-[var(--board-h)]"
            style={{ borderColor: INK, '--board-h': boardHeight ? `${boardHeight}px` : undefined } as CSSProperties}
          >
            {isSyncing ? (
              <div className="w-full text-center text-xs font-extrabold text-[#6b5a4c] py-4 md:col-span-full">
                🔄 Loading...
              </div>
            ) : tray.length === 0 ? (
              <div className="w-full text-center text-xs font-extrabold text-[#6b5a4c] py-4 md:col-span-full">
                🎉 All pieces placed!
              </div>
            ) : (
              tray.map((pieceId, idx) => {
                if (pieceId == null || edgeProfiles[pieceId] === undefined) return null;
                const isSelected = selectedTrayIdx === idx;
                const isDragged = drag?.trayIdx === idx;
                return (
                  <div
                    key={pieceId}
                    data-testid="puzzle-tray-piece"
                    data-piece-id={pieceId}
                    // Touch is handled in the pointer handlers: swiping scrolls the tray, pulling out drags.
                    className={`w-[68px] h-[68px] flex-shrink-0 relative touch-none ${isDragged ? 'opacity-30' : ''}`}
                    onPointerDown={(e) => handleTrayPointerDown(idx, e)}
                    onPointerMove={handleTrayPointerMove}
                    onPointerUp={handleTrayPointerUp}
                    onPointerCancel={handleTrayPointerCancel}
                  >
                    <JigsawPiece
                      pieceId={pieceId}
                      size={size}
                      profile={edgeProfiles[pieceId]}
                      svgDataUrl={svgDataUrl}
                      isLocked={false}
                      isSelected={isSelected}
                      onClick={() => handleTrayPieceClick(idx)}
                    />
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* Solved: celebration strip where the tray was */
          <div className="w-full shrink-0 flex flex-col items-center justify-center gap-3 md:w-[220px] lg:w-[280px]">
            <div className="text-[#2a1c14] font-black text-base text-center animate-bounce">
              {t.puzzleGame?.victory || '🎉 Puzzle solved!'}
            </div>
            <div className="flex gap-3 w-full max-w-[320px]">
              <button
                type="button"
                data-testid="puzzle-play-again"
                onClick={() => {
                  playPop();
                  initGame(size);
                }}
                className={`${BLOCK_BUTTON} flex-1 text-sm text-white`}
                style={{ borderColor: INK, backgroundColor: LEAF, boxShadow: hardShadow(2, 3) }}
              >
                {t.shiritori?.playAgain || 'Play Again'}
              </button>
              <button
                type="button"
                onClick={handleBackToGallery}
                className={`${BLOCK_BUTTON} flex-1 text-sm text-[#2a1c14]`}
                style={{ borderColor: INK, backgroundColor: BUTTER, boxShadow: hardShadow(2, 3) }}
              >
                🖼️ {t.puzzleGame?.gallery || 'All pictures'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Piece following the finger while dragging */}
      {drag && edgeProfiles[tray[drag.trayIdx]] !== undefined && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2"
          style={{ left: drag.x, top: drag.y, width: drag.size, height: drag.size }}
        >
          <JigsawPiece
            pieceId={tray[drag.trayIdx]}
            size={size}
            profile={edgeProfiles[tray[drag.trayIdx]]}
            svgDataUrl={svgDataUrl}
            isLocked={false}
            isSelected={true}
          />
        </div>
      )}
    </div>
  );
}

export default PuzzleGame;
