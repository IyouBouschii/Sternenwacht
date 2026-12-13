import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Gem,
  Orbit,
  Pickaxe,
  Rocket,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ELEMENT_COLORS, getResourceById, getWeaponById } from '../game/catalog.ts';
import type { PlanetSurfaceState, PlayerProfile, SurfaceTile } from '../game/types.ts';
import { findNextStepOnSurface } from '../game/universe.ts';
import { soundFx } from '../utils/audio.ts';
import { PlanetBiomeCanvas } from './PlanetBiomeCanvas.tsx';

interface PlanetSurfaceViewProps {
  profile: PlayerProfile;
  surface: PlanetSurfaceState;
  lastOutcome: {
    headline: string;
    description: string;
    lootText: string;
    eventType?: string;
  } | null;
  onStepTo: (targetX: number, targetY: number) => void;
  onHarvestCurrentTile: () => { harvested: boolean; lootSummary: string };
  onReturnToOrbit: () => void;
}

interface FloatingLoot {
  id: number;
  x: number;
  y: number;
  text: string;
}

const HARVEST_DURATION_MS = 1450;

export function PlanetSurfaceView({
  profile,
  surface,
  lastOutcome,
  onStepTo,
  onHarvestCurrentTile,
  onReturnToOrbit,
}: PlanetSurfaceViewProps) {
  const { planet, width, height, playerX, playerY, tiles } = surface;
  const activeWeapon = getWeaponById(profile.activeWeaponId);
  const playerElemColor = ELEMENT_COLORS[activeWeapon.element] ?? '#E2B659';

  const [isHarvesting, setIsHarvesting] = useState(false);
  const [harvestProgress, setHarvestProgress] = useState(0);
  const [flashTick, setFlashTick] = useState(0);
  const [floatingLoot, setFloatingLoot] = useState<FloatingLoot[]>([]);

  const harvestIntervalRef = useRef<number | null>(null);
  const lootTimerRefs = useRef<number[]>([]);
  const onHarvestRef = useRef(onHarvestCurrentTile);
  onHarvestRef.current = onHarvestCurrentTile;

  // Aufräumen aller Timer beim Verlassen der Ansicht
  useEffect(() => {
    return () => {
      if (harvestIntervalRef.current) window.clearInterval(harvestIntervalRef.current);
      for (const tid of lootTimerRefs.current) window.clearTimeout(tid);
    };
  }, []);

  const currentTile = tiles[playerY * width + playerX];
  const canHarvestHere = Boolean(
    currentTile &&
      !currentTile.cleared &&
      (currentTile.terrain === 'ressource' ||
        currentTile.terrain === 'wrack' ||
        currentTile.terrain === 'anomalie')
  );

  const harvestVerb = useMemo(() => {
    if (!currentTile) return 'Abbauen';
    if (currentTile.terrain === 'wrack') return 'Wrack bergen';
    if (currentTile.terrain === 'anomalie') return 'Anomalie erfassen';
    return 'Rohstoff abbauen';
  }, [currentTile]);

  const currentDepositName = useMemo(() => {
    if (!currentTile) return '';
    if (currentTile.terrain === 'ressource') {
      const res = currentTile.resourceId ? getResourceById(currentTile.resourceId) : undefined;
      return res ? `${res.name}-Ader` : 'Rohstoff-Vorkommen';
    }
    if (currentTile.terrain === 'wrack') return 'Abgestürzte Versorgungskapsel';
    if (currentTile.terrain === 'anomalie') return 'Instabiler Antimaterie-Riss';
    return '';
  }, [currentTile]);

  const discoveredCount = tiles.filter((t) => t.discovered).length;
  const discoveredPct = Math.round((discoveredCount / tiles.length) * 100);
  const remainingNodes = tiles.filter(
    (t) =>
      !t.cleared &&
      (t.terrain === 'ressource' ||
        t.terrain === 'wrack' ||
        t.terrain === 'anomalie' ||
        t.terrain === 'gefahrenzone')
  ).length;

  const startHarvest = useCallback(() => {
    if (isHarvesting || !canHarvestHere) return;
    soundFx.playClick();
    setIsHarvesting(true);
    setHarvestProgress(0);

    const startTime = performance.now();
    const targetX = playerX;
    const targetY = playerY;

    if (harvestIntervalRef.current) window.clearInterval(harvestIntervalRef.current);
    harvestIntervalRef.current = window.setInterval(() => {
      const ratio = Math.min(1, (performance.now() - startTime) / HARVEST_DURATION_MS);
      setHarvestProgress(ratio);

      if (ratio >= 1) {
        if (harvestIntervalRef.current) {
          window.clearInterval(harvestIntervalRef.current);
          harvestIntervalRef.current = null;
        }
        setIsHarvesting(false);
        setHarvestProgress(0);

        const res = onHarvestRef.current();
        if (res.harvested) {
          soundFx.playCraft();
          setFlashTick((t) => t + 1);

          if (res.lootSummary) {
            const lootId = Date.now() + Math.floor(Math.random() * 1000);
            setFloatingLoot((prev) => [
              ...prev,
              { id: lootId, x: targetX, y: targetY, text: res.lootSummary },
            ]);
            const tid = window.setTimeout(() => {
              setFloatingLoot((prev) => prev.filter((item) => item.id !== lootId));
            }, 1600);
            lootTimerRefs.current.push(tid);
          }
        }
      }
    }, 35);
  }, [isHarvesting, canHarvestHere, playerX, playerY]);

  const tryMoveDelta = useCallback(
    (dx: number, dy: number) => {
      if (isHarvesting) return;
      const nx = playerX + dx;
      const ny = playerY + dy;
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) return;
      onStepTo(nx, ny);
    },
    [isHarvesting, playerX, playerY, width, height, onStepTo]
  );

  // Tastatursteuerung WASD / Pfeiltasten + [E] Abbauen
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      const k = e.key.toLowerCase();
      if (k === 'e') {
        if (canHarvestHere && !isHarvesting) {
          e.preventDefault();
          startHarvest();
        }
        return;
      }
      if (k === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        tryMoveDelta(0, -1);
      } else if (k === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        tryMoveDelta(0, 1);
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        tryMoveDelta(-1, 0);
      } else if (k === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        tryMoveDelta(1, 0);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [tryMoveDelta, canHarvestHere, isHarvesting, startHarvest]);

  const canNorth =
    !isHarvesting &&
    playerY > 0 &&
    Boolean(tiles[(playerY - 1) * width + playerX]?.passable);
  const canSouth =
    !isHarvesting &&
    playerY < height - 1 &&
    Boolean(tiles[(playerY + 1) * width + playerX]?.passable);
  const canWest =
    !isHarvesting &&
    playerX > 0 &&
    Boolean(tiles[playerY * width + (playerX - 1)]?.passable);
  const canEast =
    !isHarvesting &&
    playerX < width - 1 &&
    Boolean(tiles[playerY * width + (playerX + 1)]?.passable);

  function handleTileClick(tile: SurfaceTile) {
    if (isHarvesting) return;
    if (tile.x === playerX && tile.y === playerY) {
      if (canHarvestHere) startHarvest();
      return;
    }
    if (tile.discovered && !tile.passable) return;
    const dist = Math.abs(tile.x - playerX) + Math.abs(tile.y - playerY);
    if (dist === 1) {
      onStepTo(tile.x, tile.y);
      return;
    }
    const nextStep = findNextStepOnSurface(surface, tile.x, tile.y);
    if (nextStep) {
      onStepTo(nextStep.x, nextStep.y);
    }
  }

  return (
    <div className="space-y-5">
      {/* Oberflächen-Kopfzeile */}
      <section className="scifi-panel-gold p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-[#7DD3FC] font-medium tracking-wider uppercase">
            Planetenoberfläche · {planet.systemName} · {planet.dangerLabel}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#F4F6FA]">
            {planet.name} — {planet.biome}
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#C4CDDF]">
            <span>Schwerkraft: {planet.gravityG} G</span>
            <span aria-hidden="true">·</span>
            <span>Atmosphäre: {planet.atmosphere}</span>
            <span aria-hidden="true">·</span>
            <span>Lebensform: {planet.dominantLifeform}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="scifi-subpanel px-3 py-2 text-xs font-mono-nums">
            <span className="text-[#9AA6BE]">Erkundet: </span>
            <span className="text-[#4ADE80] font-semibold">{discoveredPct} %</span>
            <span className="text-[#9AA6BE]"> · Signale offen: </span>
            <span className="text-[#E2B659] font-semibold">{remainingNodes}</span>
          </div>
          <button
            type="button"
            disabled={isHarvesting}
            onClick={onReturnToOrbit}
            className="px-4 py-2.5 scifi-btn-secondary text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-45"
          >
            <Orbit className="w-4 h-4 text-[#7DD3FC]" />
            <span>Zurück in den Orbit</span>
          </button>
        </div>
      </section>

      {/* Visuelle Planeten-Landschaft (Canvas) + Dezente Interaktions-Steuerung */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-9 scifi-panel p-2.5 sm:p-3 flex flex-col gap-3">
          <div
            data-testid="planet-surface-viewport"
            className="relative w-full aspect-[16/9] min-h-[240px] sm:min-h-[380px] overflow-hidden border border-[#7DD3FC]/25 bg-[#050810] select-none"
          >
            {/* Prozedurales Biom-Canvas: dynamischer Himmel, Parallax, Geländeelemente, Partikel */}
            <PlanetBiomeCanvas
              surface={surface}
              isHarvesting={isHarvesting}
              harvestProgress={harvestProgress}
              flashTick={flashTick}
            />

            {/* Kontrast-Badges am oberen Rand */}
            <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="px-3 py-1.5 bg-[#070A12]/80 border border-white/15 text-xs text-[#DCE3F0] flex items-center gap-2">
                {planet.disaster.type !== 'keine' ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-[#FB923C] shrink-0" />
                    <span>{planet.disaster.name} aktiv</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                    <span>Stabile Atmosphäre</span>
                  </>
                )}
              </div>
              <div className="px-3 py-1.5 bg-[#070A12]/80 border border-white/15 text-xs font-mono-nums text-[#E2B659]">
                Position: Sektor ({playerX + 1} | {playerY + 1})
              </div>
            </div>

            {/* Schwebende Beute-Texte nach erfolgreichem Abbau */}
            {floatingLoot.map((item) => {
              const leftPct = 3.5 + ((item.x + 0.5) / width) * 93;
              const topPct = 37 + ((item.y + 0.2) / height) * 59;
              return (
                <div
                  key={item.id}
                  data-testid="floating-loot-text"
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className="absolute z-30 pointer-events-none px-2.5 py-1 bg-[#070B14]/90 border border-[#4ADE80]/70 text-[#4ADE80] text-xs font-mono-nums font-bold whitespace-nowrap shadow-lg animate-float-up-fade"
                >
                  {item.text}
                </div>
              );
            })}

            {/* Dezentes, halbtransparentes Interaktions-Overlay exakt über dem Canvas-Gelände (9x5) */}
            <div
              className="absolute left-[3.5%] right-[3.5%] top-[37%] bottom-[4%] z-10 grid"
              style={{
                gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${height}, minmax(0, 1fr))`,
              }}
            >
              {tiles.map((tile) => {
                const isPlayer = tile.x === playerX && tile.y === playerY;
                const dist = Math.abs(tile.x - playerX) + Math.abs(tile.y - playerY);
                const isAdjacent = dist === 1 && tile.passable;
                const isShipPad = tile.terrain === 'landezone';

                const resName = tile.resourceId
                  ? getResourceById(tile.resourceId)?.name ?? tile.resourceId
                  : '';

                let cellClass = 'border border-transparent';
                if (!tile.discovered) {
                  cellClass =
                    'border border-white/[0.03] hover:bg-white/[0.05] cursor-pointer';
                } else if (!tile.passable) {
                  cellClass = 'border border-transparent cursor-not-allowed';
                } else if (isPlayer && isHarvesting) {
                  cellClass =
                    'border-2 border-[#4ADE80] bg-[#4ADE80]/18 animate-mining-flash cursor-default';
                } else if (isPlayer) {
                  cellClass = canHarvestHere
                    ? 'border border-[#4ADE80]/85 bg-[#4ADE80]/[0.08] cursor-pointer'
                    : 'border border-[#E2B659]/75 bg-[#E2B659]/[0.07] cursor-default';
                } else if (isAdjacent) {
                  cellClass =
                    'border border-[#7DD3FC]/30 hover:border-[#7DD3FC]/80 hover:bg-[#7DD3FC]/12 cursor-pointer';
                } else if (tile.passable) {
                  cellClass =
                    'border border-transparent hover:border-[#E2B659]/45 hover:bg-[#E2B659]/[0.07] cursor-pointer';
                }

                const accessibleLabel = isPlayer
                  ? `Deine Position (${tile.x + 1},${tile.y + 1}): ${tile.label}${
                      canHarvestHere ? ' – bereit zum Abbau' : ''
                    }`
                  : !tile.discovered
                  ? `Unbekanntes Gelände (${tile.x + 1},${tile.y + 1}) erkunden`
                  : !tile.passable
                  ? `Blockiert: ${tile.label}`
                  : `${tile.label}${resName ? ` (${resName})` : ''}${
                      tile.cleared ? ' – bereits gesichert' : ''
                    }`;

                return (
                  <button
                    key={`${tile.x}_${tile.y}`}
                    type="button"
                    data-testid={`surface-tile-${tile.x}-${tile.y}`}
                    disabled={(tile.discovered && !tile.passable) || (isPlayer && !canHarvestHere)}
                    onClick={() => handleTileClick(tile)}
                    title={accessibleLabel}
                    aria-label={accessibleLabel}
                    className={`relative transition-colors flex flex-col items-center justify-center p-0.5 focus-visible:outline-2 focus-visible:outline-[#E2B659] ${cellClass}`}
                  >
                    {/* Kompaktes Orientierungs-Label nur für wichtige POIs */}
                    {isShipPad && !isPlayer && (
                      <span className="sr-only">Schiff Sternenläufer (Landezone)</span>
                    )}

                    {tile.discovered && !isPlayer && !isShipPad && !tile.cleared && (
                      <>
                        {tile.terrain === 'ressource' && (
                          <span className="hidden md:inline-block mt-auto mb-0.5 px-1 max-w-[92%] truncate whitespace-nowrap bg-[#060A12]/70 text-[9px] font-medium text-[#4ADE80] leading-tight">
                            {resName || 'Ader'}
                          </span>
                        )}
                        {tile.terrain === 'wrack' && (
                          <span className="hidden md:inline-block mt-auto mb-0.5 px-1 max-w-[92%] truncate whitespace-nowrap bg-[#060A12]/70 text-[9px] font-medium text-[#FBBF24] leading-tight">
                            Wrack
                          </span>
                        )}
                        {tile.terrain === 'anomalie' && (
                          <span className="hidden md:inline-block mt-auto mb-0.5 px-1 max-w-[92%] truncate whitespace-nowrap bg-[#060A12]/70 text-[9px] font-medium text-[#D8B4FE] leading-tight">
                            Anomalie
                          </span>
                        )}
                        {tile.terrain === 'gefahrenzone' && (
                          <span
                            className={`hidden md:inline-block mt-auto mb-0.5 px-1 max-w-[92%] truncate whitespace-nowrap bg-[#060A12]/75 text-[9px] font-semibold leading-tight ${
                              tile.isBossLair ? 'text-[#E2B659]' : 'text-[#FCA5A5]'
                            }`}
                          >
                            {tile.isBossLair ? 'Boss' : 'Gefahr'}
                          </span>
                        )}
                      </>
                    )}

                    {/* Sichtbarer Hüter & Geist William direkt auf dem Terrain */}
                    {isPlayer && (
                      <div className="relative flex flex-col items-center justify-center">
                        <div
                          className="w-7 h-7 sm:w-8 sm:h-8 rounded-sm border-2 border-[#E2B659] bg-[#0B111E]/95 flex flex-col items-center justify-center shadow-lg"
                          style={{ boxShadow: `0 0 14px ${playerElemColor}88` }}
                        >
                          <div
                            className="w-3.5 h-1.5 rounded-xs"
                            style={{ backgroundColor: playerElemColor }}
                          />
                          <div className="w-4 h-2 mt-0.5 bg-[#94A3B8]/40 rounded-t-xs" />
                        </div>
                        <div
                          className="absolute -top-1.5 -right-2 w-3 h-3 rotate-45 bg-[#38BDF8] border border-[#E2B659] animate-holo-pulse"
                          aria-hidden="true"
                        />
                        {isHarvesting && (
                          <div className="mt-1 w-9 h-1 bg-[#070B14] border border-[#4ADE80]/60 overflow-hidden">
                            <div
                              className="h-full bg-[#4ADE80] origin-left"
                              style={{ transform: `scaleX(${harvestProgress})` }}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Legende & Steuerungshinweis */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-[#9AA6BE]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="text-[#E2B659] font-medium flex items-center gap-1">
                <Rocket className="w-3.5 h-3.5 text-[#7DD3FC]" /> Landezone
              </span>
              <span className="text-[#4ADE80] flex items-center gap-1">
                <Gem className="w-3.5 h-3.5" /> Vorkommen ([E] Abbauen)
              </span>
              <span className="text-[#FBBF24] flex items-center gap-1">
                <Compass className="w-3.5 h-3.5" /> Wrack
              </span>
              <span className="text-[#D8B4FE] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Anomalie
              </span>
              <span className="text-[#FCA5A5] flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" /> Gefahr
              </span>
            </div>
            <span className="font-mono-nums">
              Steuerung: Klick im Terrain · WASD / Pfeile · [E] Abbauen
            </span>
          </div>
        </div>

        {/* Rechte Konsole: Aktives Abbauen, Bewegung & William-Scanner */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* Aktionsfeld für manuelles Rohstoff-Abbauen */}
          <div
            className={`scifi-panel p-4 space-y-3 ${
              canHarvestHere || isHarvesting ? 'border-[#4ADE80]/55' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#E2B659] tracking-wide uppercase">
                Feld-Interaktion
              </span>
              {canHarvestHere && !isHarvesting && (
                <span className="text-xs font-mono-nums text-[#4ADE80]">Bereit [E]</span>
              )}
            </div>

            {isHarvesting ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono-nums text-[#4ADE80]">
                  <span>Extraktion läuft …</span>
                  <span>{Math.round(harvestProgress * 100)} %</span>
                </div>
                <div
                  data-testid="harvest-progress-bar"
                  role="progressbar"
                  aria-valuenow={Math.round(harvestProgress * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2.5 w-full bg-[#070B14] border border-[#4ADE80]/45 overflow-hidden"
                >
                  <div
                    className="h-full w-full bg-gradient-to-r from-[#22C55E] to-[#86EFAC] origin-left transition-transform duration-75"
                    style={{ transform: `scaleX(${harvestProgress})` }}
                  />
                </div>
                <p className="text-xs text-[#C4CDDF]">
                  William schneidet Material aus {currentDepositName || 'dem Untergrund'}.
                </p>
              </div>
            ) : canHarvestHere ? (
              <div className="space-y-2.5">
                <div className="text-xs text-[#F4F6FA] font-medium">{currentDepositName}</div>
                <button
                  type="button"
                  data-testid="harvest-action-button"
                  onClick={startHarvest}
                  className="w-full py-2.5 px-4 scifi-btn-primary text-xs font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Pickaxe className="w-4 h-4 shrink-0" />
                  <span>{harvestVerb} [E]</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-[#9AA6BE]">
                  Bewege dich auf ein grünes Vorkommen, Wrack oder eine Anomalie, um aktiv
                  Rohstoffe abzubauen.
                </p>
                <button
                  type="button"
                  disabled
                  data-testid="harvest-action-button"
                  className="w-full py-2 px-3 scifi-btn-primary text-xs font-semibold flex items-center justify-center gap-2 opacity-50 whitespace-nowrap"
                >
                  <Pickaxe className="w-3.5 h-3.5 shrink-0" />
                  <span>Kein Vorkommen hier</span>
                </button>
              </div>
            )}
          </div>

          {/* Richtungs-Steuerung */}
          <div className="scifi-panel p-4 space-y-3">
            <div className="text-xs font-semibold text-[#E2B659] tracking-wide uppercase">
              Bewegung auf dem Planeten
            </div>
            <div className="grid grid-cols-3 gap-2 max-w-[200px] mx-auto">
              <div />
              <button
                type="button"
                disabled={!canNorth}
                onClick={() => tryMoveDelta(0, -1)}
                aria-label="Nach Norden bewegen"
                className="h-11 scifi-btn-secondary flex items-center justify-center cursor-pointer disabled:opacity-35"
              >
                <ArrowUp className="w-4 h-4 text-[#F4F6FA]" />
              </button>
              <div />

              <button
                type="button"
                disabled={!canWest}
                onClick={() => tryMoveDelta(-1, 0)}
                aria-label="Nach Westen bewegen"
                className="h-11 scifi-btn-secondary flex items-center justify-center cursor-pointer disabled:opacity-35"
              >
                <ArrowLeft className="w-4 h-4 text-[#F4F6FA]" />
              </button>
              <div className="h-11 scifi-subpanel flex items-center justify-center text-xs font-mono-nums text-[#E2B659]">
                {playerX + 1}|{playerY + 1}
              </div>
              <button
                type="button"
                disabled={!canEast}
                onClick={() => tryMoveDelta(1, 0)}
                aria-label="Nach Osten bewegen"
                className="h-11 scifi-btn-secondary flex items-center justify-center cursor-pointer disabled:opacity-35"
              >
                <ArrowRight className="w-4 h-4 text-[#F4F6FA]" />
              </button>

              <div />
              <button
                type="button"
                disabled={!canSouth}
                onClick={() => tryMoveDelta(0, 1)}
                aria-label="Nach Süden bewegen"
                className="h-11 scifi-btn-secondary flex items-center justify-center cursor-pointer disabled:opacity-35"
              >
                <ArrowDown className="w-4 h-4 text-[#F4F6FA]" />
              </button>
              <div />
            </div>
          </div>

          {/* William Expeditions-Log & Vorräte */}
          <div className="scifi-panel p-4 space-y-2.5 flex-1">
            <div className="flex items-center gap-2.5">
              <img
                src="/src/assets/images/companion_william_1796994833598.jpg"
                alt="William der Geist"
                referrerPolicy="no-referrer"
                className="w-10 h-10 object-cover border border-[#E2B659]/45 shrink-0"
              />
              <div>
                <div className="text-xs font-semibold text-[#E2B659]">William-Scanner</div>
                <div className="text-xs text-[#7DD3FC]">Schritte: {surface.stepsTaken}</div>
              </div>
            </div>

            {lastOutcome ? (
              <div className="scifi-subpanel p-3 space-y-1">
                <div className="text-xs font-semibold text-[#F4F6FA]">
                  {lastOutcome.headline}
                </div>
                <p className="text-xs text-[#C4CDDF] leading-relaxed">
                  {lastOutcome.description}
                </p>
                {lastOutcome.lootText && (
                  <div className="text-xs font-mono-nums text-[#4ADE80] pt-1">
                    {lastOutcome.lootText}
                  </div>
                )}
              </div>
            ) : (
              <div className="scifi-subpanel p-3 text-xs text-[#C4CDDF] leading-relaxed">
                „Wir sind sicher auf {planet.name} gelandet, Hüter! Erkunde das Terrain und nutze
                [E] oder den Abbauen-Button über Rohstoffadern.“
              </div>
            )}

            <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs font-mono-nums">
              <div className="text-[#9AA6BE] font-sans font-medium">
                Wichtige Vorräte an Bord:
              </div>
              <div className="flex justify-between text-[#C4CDDF]">
                <span>Helium-3 Gas</span>
                <span className="text-[#E2B659]">{profile.resources.helium_3 ?? 0}x</span>
              </div>
              <div className="flex justify-between text-[#C4CDDF]">
                <span>Sternen-Titan</span>
                <span className="text-[#E2B659]">{profile.resources.stern_titan ?? 0}x</span>
              </div>
              <div className="flex justify-between text-[#C4CDDF]">
                <span>Äther-Kristall</span>
                <span className="text-[#E2B659]">{profile.resources.aether_kristall ?? 0}x</span>
              </div>
              <div className="flex justify-between text-[#C084FC]">
                <span>Antimaterie</span>
                <span>{profile.resources.antimaterie ?? 0}x</span>
              </div>
              <div className="flex justify-between text-[#7DD3FC]">
                <span>Hyperraumzellen</span>
                <span>{profile.resources.hyperraum_zelle ?? 0}x</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
