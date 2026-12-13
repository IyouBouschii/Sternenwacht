import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Fuel,
  Hammer,
  Lock,
  Orbit,
  Rocket,
  Sparkles,
  Zap,
} from 'lucide-react';
import { RECIPE_CATALOG, getResourceById } from '../game/catalog.ts';
import {
  applyHyperjump,
  applySystemTravel,
  canCraftRecipe,
  canPerformHyperjump,
  canScanNeighborSystem,
  canTravelToSystem,
  getCurrentUniversePosition,
  getHypercellCount,
  getUnlockedUniverseDepth,
  hasHyperdriveInstalled,
  hasOrbitalScannerInstalled,
  isSystemPrisonZone,
} from '../game/crafting.ts';
import type {
  MonsterEnemy,
  Planet,
  PlanetSurfaceState,
  PlayerProfile,
} from '../game/types.ts';
import {
  generatePlanetSurface,
  generateStarSystem,
  getPlanetEncounterRates,
  harvestCurrentSurfaceTile,
  moveOnPlanetSurface,
} from '../game/universe.ts';
import { soundFx } from '../utils/audio.ts';
import { PlanetHoloOrb } from './CombatantVisual.tsx';
import { PlanetSurfaceView } from './PlanetSurfaceView.tsx';

interface UniverseExplorerProps {
  profile: PlayerProfile;
  surfaceSession: PlanetSurfaceState | null;
  onChangeSurfaceSession: (next: PlanetSurfaceState | null) => void;
  onUpdateProfile: (next: PlayerProfile) => void;
  onCraftRecipe: (recipeId: string) => Promise<void>;
  onStartCombat: (enemy: MonsterEnemy, planet: Planet) => void;
  onBackToCity: () => void;
}

export function UniverseExplorer({
  profile,
  surfaceSession,
  onChangeSurfaceSession,
  onUpdateProfile,
  onCraftRecipe,
  onStartCombat,
  onBackToCity,
}: UniverseExplorerProps) {
  const unlockedDepth = getUnlockedUniverseDepth(profile);
  const { depth, sectorOffset } = getCurrentUniversePosition(profile);
  const [scannedOffset, setScannedOffset] = useState<number | null>(null);
  const [showSynthesis, setShowSynthesis] = useState<boolean>(false);
  const [lastReport, setLastReport] = useState<{
    headline: string;
    description: string;
    lootText: string;
    eventType?: string;
  } | null>(null);

  const starSystem = useMemo(
    () => generateStarSystem(depth, sectorOffset, profile.username),
    [depth, sectorOffset, profile.username]
  );

  const scannedSystemPreview = useMemo(() => {
    if (scannedOffset === null || scannedOffset === sectorOffset) return null;
    return generateStarSystem(depth, scannedOffset, profile.username);
  }, [depth, sectorOffset, scannedOffset, profile.username]);

  const scannerReady = hasOrbitalScannerInstalled(profile);
  const hyperdriveReady = hasHyperdriveInstalled(profile);
  const hypercells = getHypercellCount(profile);
  const scanCheck = canScanNeighborSystem(profile);
  const travelCheck = canTravelToSystem(profile);
  const jumpCheck = canPerformHyperjump(profile);
  const prisonZone = isSystemPrisonZone(profile);
  const shipSynthesisRecipes = useMemo(
    () =>
      RECIPE_CATALOG.filter(
        (r) =>
          r.category === 'hyperraum' ||
          r.id === 'rec_treibstoff_std' ||
          r.id === 'rec_trank_klein'
      ),
    []
  );

  function handleScanPlanet(planet: Planet) {
    if (!scannerReady) {
      setLastReport({
        headline: 'Scanner fehlt',
        description: 'Du benötigst das Schiffsmodul "Orbitaler Scanner", um Planeten zu analysieren.',
        lootText: '',
      });
      setShowSynthesis(true);
      return;
    }

    if (profile.scannedPlanets.includes(planet.id)) return;
    
    soundFx.playCraft(); // oder ein neuer Scan-Sound
    const updated = {
      ...profile,
      scannedPlanets: [...profile.scannedPlanets, planet.id],
    };
    onUpdateProfile(updated);
    setLastReport({
      headline: `Planet gescannt: ${planet.name}`,
      description: 'Die Orbital-Sensoren haben die Atmosphäre, das Biom und die Ressourcenvorkommen analysiert.',
      lootText: 'Daten in der Bord-Datenbank gespeichert.',
    });
  }

  function handleLandOnPlanet(planet: Planet) {
    if (profile.fuel < planet.fuelCost) {
      setLastReport({
        headline: 'Treibstoff unzureichend',
        description: `Für den Anflug und die Landung auf ${planet.name} werden ${planet.fuelCost} Treibstoff benötigt. Synthetisiere neuen Treibstoff über die Bord-Synthese.`,
        lootText: '',
      });
      setShowSynthesis(true);
      return;
    }

    soundFx.playClick();
    const updated: PlayerProfile = {
      ...profile,
      fuel: profile.fuel - planet.fuelCost,
      stats: {
        ...profile.stats,
        planetsExplored: profile.stats.planetsExplored + 1,
      },
      updatedAt: new Date().toISOString(),
    };
    onUpdateProfile(updated);

    const newSurface = generatePlanetSurface(planet);
    setLastReport({
      headline: `Landung auf ${planet.name} abgeschlossen`,
      description: `Du bist im Biom „${planet.biome}“ gelandet. Bewege dich auf der Planetenoberfläche, um Rohstoffadern, Wracks und Antimaterie-Anomalien zu entdecken.`,
      lootText: `Landeplatz gesichert · -${planet.fuelCost} Treibstoff`,
    });
    onChangeSurfaceSession(newSurface);
  }

  function handleSurfaceStep(targetX: number, targetY: number) {
    if (!surfaceSession) return;
    soundFx.playClick();

    const outcome = moveOnPlanetSurface(surfaceSession, targetX, targetY, Date.now());
    onChangeSurfaceSession(outcome.surface);

    if (!outcome.moved) {
      setLastReport({
        headline: outcome.headline,
        description: outcome.description,
        lootText: '',
        eventType: outcome.eventType,
      });
      return;
    }

    const nextResources = { ...profile.resources };
    const MAX_STACK = 99; // Limit
    let totalResAdded = 0;
    const lootParts: string[] = [];
        for (const [resId, qty] of Object.entries(outcome.foundResources)) {
      const currentAmount = nextResources[resId] ?? 0;
      if (currentAmount >= MAX_STACK) {
        // Item ist voll, wird nicht hinzugefügt
        continue; 
      }
      const spaceLeft = MAX_STACK - currentAmount;
      const amountToAdd = Math.min(spaceLeft, qty);
      nextResources[resId] = currentAmount + amountToAdd;
      totalResAdded += amountToAdd;
      lootParts.push(`+${amountToAdd} ${getResourceById(resId)?.name ?? resId}`);
    }
    if (outcome.foundAstralMark > 0) {
      lootParts.push(`+${outcome.foundAstralMark} Astral-Mark`);
    }
    if (outcome.foundFuel > 0) {
      lootParts.push(`+${outcome.foundFuel} Treibstoff`);
    }

    if (totalResAdded > 0 || outcome.foundAstralMark > 0 || outcome.foundFuel > 0) {
      const updated: PlayerProfile = {
        ...profile,
        fuel: Math.min(profile.maxFuel, profile.fuel + outcome.foundFuel),
        astralMark: profile.astralMark + outcome.foundAstralMark,
        resources: nextResources,
        stats: {
          ...profile.stats,
          resourcesGathered: profile.stats.resourcesGathered + totalResAdded,
          astralMarkEarned: profile.stats.astralMarkEarned + outcome.foundAstralMark,
        },
        updatedAt: new Date().toISOString(),
      };
      onUpdateProfile(updated);
    }

    setLastReport({
      headline: outcome.headline,
      description: outcome.description,
      lootText: lootParts.join(' · '),
      eventType: outcome.eventType,
    });

    if (outcome.enemy) {
      onStartCombat(outcome.enemy, outcome.surface.planet);
    }
  }

  function handleHarvestCurrentTile(): { harvested: boolean; lootSummary: string } {
    if (!surfaceSession) return { harvested: false, lootSummary: '' };
    const outcome = harvestCurrentSurfaceTile(surfaceSession, Date.now());
    onChangeSurfaceSession(outcome.surface);

    const nextResources = { ...profile.resources };
    const MAX_STACK = 99; // Limit
    let totalResAdded = 0;
    const lootParts: string[] = [];
        for (const [resId, qty] of Object.entries(outcome.foundResources)) {
      const currentAmount = nextResources[resId] ?? 0;
      if (currentAmount >= MAX_STACK) {
        // Item ist voll, wird nicht hinzugefügt
        continue; 
      }
      const spaceLeft = MAX_STACK - currentAmount;
      const amountToAdd = Math.min(spaceLeft, qty);
      nextResources[resId] = currentAmount + amountToAdd;
      totalResAdded += amountToAdd;
      lootParts.push(`+${amountToAdd} ${getResourceById(resId)?.name ?? resId}`);
    }
    if (outcome.foundAstralMark > 0) {
      lootParts.push(`+${outcome.foundAstralMark} Astral-Mark`);
    }
    if (outcome.foundFuel > 0) {
      lootParts.push(`+${outcome.foundFuel} Treibstoff`);
    }

    if (totalResAdded > 0 || outcome.foundAstralMark > 0 || outcome.foundFuel > 0) {
      const updated: PlayerProfile = {
        ...profile,
        fuel: Math.min(profile.maxFuel, profile.fuel + outcome.foundFuel),
        astralMark: profile.astralMark + outcome.foundAstralMark,
        resources: nextResources,
        stats: {
          ...profile.stats,
          resourcesGathered: profile.stats.resourcesGathered + totalResAdded,
          astralMarkEarned: profile.stats.astralMarkEarned + outcome.foundAstralMark,
        },
        updatedAt: new Date().toISOString(),
      };
      onUpdateProfile(updated);
    }

    const lootSummary = lootParts.join(' · ');
    setLastReport({
      headline: outcome.headline,
      description: outcome.description,
      lootText: lootSummary,
      eventType: outcome.eventType,
    });

    if (outcome.enemy) {
      onStartCombat(outcome.enemy, outcome.surface.planet);
    }

    return { harvested: outcome.harvested, lootSummary };
  }

  function handleScanNeighborSystem() {
    const check = canScanNeighborSystem(profile);
    if (!check.ok) {
      setLastReport({
        headline: 'Scan blockiert',
        description:
          check.reason ??
          'Fehlendes Schiffsmodul: Orbitaler Scanner. Du kannst benachbarte Systeme nicht scannen.',
        lootText: '',
      });
      setShowSynthesis(true);
      return;
    }

    soundFx.playClick();
    const baseOffset =
      scannedOffset !== null && scannedOffset >= sectorOffset ? scannedOffset : sectorOffset;
    const nextScan = baseOffset + 1;
    const preview = generateStarSystem(depth, nextScan, profile.username);
    setScannedOffset(nextScan);
    setLastReport({
      headline: `Nachbarsystem geortet: ${preview.name}`,
      description: `Der Orbitale Scanner hat Koordinaten ${preview.coordinates} (${preview.starType}, ${preview.planets.length} Planeten) erfasst. Für die Reise dorthin werden der Hyperraumantrieb MK-I und 1x Hyperraumzelle benötigt.`,
      lootText: `Ziel erfasst: ${preview.name}`,
    });
  }

  function handleTravelToSystem(targetDepth: number, targetOffset: number) {
    const res = applySystemTravel(profile, targetDepth, targetOffset);
    if (!res.ok) {
      setLastReport({
        headline: 'Hyperraum-Reise blockiert',
        description: res.message,
        lootText: '',
      });
      setShowSynthesis(true);
      return;
    }

    soundFx.playVictory();
    onUpdateProfile(res.profile);
    setScannedOffset(null);
    setLastReport({
      headline: `Systemsprung abgeschlossen`,
      description: res.message,
      lootText: '-1 Hyperraumzelle',
    });
  }

  function handleTriggerHyperjump() {
    const res = applyHyperjump(profile);
    if (!res.ok) {
      setLastReport({
        headline: 'Hyperraum-Sprung blockiert',
        description: res.message,
        lootText: '',
      });
      setShowSynthesis(true);
      return;
    }

    soundFx.playVictory();
    onUpdateProfile(res.profile);
    setScannedOffset(null);
    setLastReport({
      headline: `Hyperraum-Sprung zu Gefahrenstufe ${res.newDepth}`,
      description: `Eine Hyperraumzelle wurde gezündet. Neues Sternensystem auf Gefahrenstufe ${res.newDepth} erreicht!`,
      lootText: '-1 Hyperraumzelle',
    });
  }

  return (
    <div className="min-h-screen scifi-grid-bg text-[#F4F6FA] relative">
      {/* Hintergrund Sternenkarte */}
      <div className="relative min-h-[200px] sm:min-h-[224px] w-full overflow-hidden border-b border-[#7DD3FC]/15 flex items-end">
        <img
          src="/src/assets/images/universe_starfield_1796994834261.jpg"
          alt="Prozedurales Sternensystem"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070A10] via-[#070A10]/50 to-transparent" />
        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs text-[#7DD3FC] font-medium tracking-wider uppercase">
                {surfaceSession
                  ? `Planeten-Expedition · ${surfaceSession.planet.name}`
                  : `Sternenkarte · Unendliches Universum · Koordinaten ${starSystem.coordinates}`}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
                {surfaceSession
                  ? `${surfaceSession.planet.name} (${surfaceSession.planet.biome})`
                  : `${starSystem.name} (${starSystem.starType})`}
              </h1>
            </div>
                         {/* GLIMMER-ANZEIGE */}
              <div className="scifi-subpanel px-3.5 py-2 flex items-center gap-2 whitespace-nowrap border-[#E2B659]/30">
                <img src="/items/glimmer.png" alt="Glimmer" className="w-7 h-7 object-contain" />
                <span className="text-[#E2B659] font-bold">{profile.astralMark.toLocaleString('de-DE')}</span>
              </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-mono-nums">
              <div className="scifi-subpanel px-3.5 py-2 flex items-center gap-2 whitespace-nowrap">
                <Fuel className="w-4 h-4 text-[#E2B659] shrink-0" />
                <span>
                  Treibstoff: {profile.fuel}/{profile.maxFuel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setShowSynthesis((s) => !s);
                }}
                className="px-3.5 py-2 scifi-btn-secondary text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Hammer className="w-3.5 h-3.5 text-[#E2B659]" />
                <span>Bord-Synthese</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeSurfaceSession(null);
                  onBackToCity();
                }}
                className="px-4 py-2 scifi-btn-secondary text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Zur Letzten Stadt
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Aufklappbare Bord-Synthese (Hyperraum-Antrieb, Antimaterie, Hyperraumzelle, Treibstoff) */}
        {showSynthesis && (
          <section className="scifi-panel-gold p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#F4F6FA]">
                  Schiffs-Synthese: Hyperraum, Antimaterie & Vorräte
                </h2>
                <p className="text-xs text-[#C4CDDF]">
                  Verarbeite gesammelte Planeten-Rohstoffe direkt an Bord – genau wie in den Tiefen
                  des Alls benötigt.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSynthesis(false)}
                className="px-3 py-1.5 scifi-btn-secondary text-xs cursor-pointer"
              >
                Schließen
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {shipSynthesisRecipes.map((rec) => {
                const check = canCraftRecipe(profile, rec);
                const alreadyInstalled =
                  rec.resultType === 'module' &&
                  profile.builtModules.includes(rec.resultId);
                return (
                  <div
                    key={rec.id}
                    className="scifi-subpanel p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="text-sm font-semibold text-[#F4F6FA]">{rec.name}</div>
                      <p className="text-xs text-[#9AA6BE]">{rec.description}</p>
                      <div className="flex flex-wrap gap-2.5 text-xs font-mono-nums pt-1">
                        {Object.entries(rec.ingredients).map(([rid, qty]) => {
                          const have = profile.resources[rid] ?? 0;
                          return (
                            <span
                              key={rid}
                              className={have >= qty ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'}
                            >
                              {getResourceById(rid)?.name ?? rid}: {have}/{qty}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={alreadyInstalled || !check.ok}
                      onClick={async () => {
                        soundFx.playCraft();
                        await onCraftRecipe(rec.id);
                      }}
                      className="w-full py-2 px-3 scifi-btn-primary text-xs font-semibold cursor-pointer"
                    >
                      {alreadyInstalled
                        ? 'Installiert'
                        : check.ok
                        ? 'Jetzt herstellen'
                        : check.reason}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Modus A: Planetenoberfläche (wenn auf Planet gelandet) */}
        {surfaceSession ? (
          <PlanetSurfaceView
            profile={profile}
            surface={surfaceSession}
            lastOutcome={lastReport}
            onStepTo={handleSurfaceStep}
            onHarvestCurrentTile={handleHarvestCurrentTile}
            onReturnToOrbit={() => {
              soundFx.playClick();
              onChangeSurfaceSession(null);
              setLastReport(null);
            }}
          />
        ) : (
          /* Modus B: Orbit / Sternenkarte */
          <>
            {/* Gefängnis-Zone & Gatekeeper-Statusbanner */}
            <section
              data-testid="system-prison-banner"
              className={`p-4 sm:p-5 space-y-3 ${
                prisonZone.isPrison
                  ? 'scifi-panel border-[#F97316]/55 bg-[#120D14]/90'
                  : 'scifi-panel border-[#4ADE80]/35'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                    {prisonZone.isPrison ? (
                      <>
                        <Lock className="w-4 h-4 text-[#FB923C] shrink-0" />
                        <span className="text-[#FB923C]">
                          Gefängnis-Zone · System {starSystem.name}
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
                        <span className="text-[#4ADE80]">
                          Freier Hyperraum-Korridor · System {starSystem.name}
                        </span>
                      </>
                    )}
                  </div>
                  {prisonZone.isPrison ? (
                    <p className="text-xs sm:text-sm text-[#FDE68A]">
                      Ohne Hyperraumantrieb und Hyperraumzelle bist du in diesem System gefangen.
                      {!scannerReady &&
                        ' Fehlendes Schiffsmodul: Orbitaler Scanner. Du kannst benachbarte Systeme nicht scannen.'}
                    </p>
                  ) : (
                    <p className="text-xs text-[#C4CDDF]">
                      Alle Sprungsysteme sind aktiv. Wähle ein gescanntes Nachbarsystem oder
                      erschließe die nächste Gefahrenstufe.
                    </p>
                  )}
                </div>

                {(!scannerReady || !hyperdriveReady || hypercells < 1) && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setShowSynthesis(true);
                    }}
                    className="px-3.5 py-2 scifi-btn-secondary text-xs font-semibold text-[#E2B659] whitespace-nowrap cursor-pointer shrink-0"
                  >
                    Fehlende Module herstellen
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono-nums">
                <div
                  className={`scifi-subpanel px-3 py-2 flex items-center justify-between gap-2 ${
                    scannerReady ? 'border-[#4ADE80]/40' : 'border-[#EF4444]/45'
                  }`}
                >
                  <span className="text-[#C4CDDF]">Orbitaler Scanner</span>
                  <span className={scannerReady ? 'text-[#4ADE80] font-semibold' : 'text-[#FCA5A5] font-semibold'}>
                    {scannerReady ? 'Installiert' : 'Fehlt'}
                  </span>
                </div>
                <div
                  className={`scifi-subpanel px-3 py-2 flex items-center justify-between gap-2 ${
                    hyperdriveReady ? 'border-[#4ADE80]/40' : 'border-[#EF4444]/45'
                  }`}
                >
                  <span className="text-[#C4CDDF]">Hyperraumantrieb MK-I</span>
                  <span className={hyperdriveReady ? 'text-[#4ADE80] font-semibold' : 'text-[#FCA5A5] font-semibold'}>
                    {hyperdriveReady ? 'Installiert' : 'Fehlt'}
                  </span>
                </div>
                <div
                  className={`scifi-subpanel px-3 py-2 flex items-center justify-between gap-2 ${
                    hypercells >= 1 ? 'border-[#4ADE80]/40' : 'border-[#EF4444]/45'
                  }`}
                >
                  <span className="text-[#C4CDDF]">Hyperraumzellen</span>
                  <span className={hypercells >= 1 ? 'text-[#7DD3FC] font-semibold' : 'text-[#FCA5A5] font-semibold'}>
                    {hypercells}x im Inventar
                  </span>
                </div>
              </div>
            </section>

            {/* Hyperraum-Navigation & Stufen-Fortschritt (Strikte Gatekeeper-Logik) */}
            <section className="scifi-panel p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#7DD3FC] uppercase tracking-wide">
                    Sektor-Tiefe (Freigeschaltet: 1 bis {unlockedDepth}) · Sektor #{sectorOffset + 1}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={depth <= 1 || !travelCheck.ok}
                    title={!travelCheck.ok ? travelCheck.reason : 'Zur vorherigen Gefahrenstufe reisen (-1 Hyperraumzelle)'}
                    onClick={() => handleTravelToSystem(Math.max(1, depth - 1), 0)}
                    className="px-3 py-2 scifi-btn-secondary text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Vorherige Stufe</span>
                  </button>

                  <div
                    data-testid="current-universe-depth"
                    className="px-4 py-2 scifi-subpanel text-sm font-mono-nums font-bold text-[#E2B659]"
                  >
                    Gefahrenstufe {depth} / {unlockedDepth}
                  </div>

                  <button
                    type="button"
                    disabled={depth >= unlockedDepth || !travelCheck.ok}
                    title={!travelCheck.ok ? travelCheck.reason : 'Zur nächsten freigeschalteten Gefahrenstufe reisen (-1 Hyperraumzelle)'}
                    onClick={() => handleTravelToSystem(Math.min(unlockedDepth, depth + 1), 0)}
                    className="px-3 py-2 scifi-btn-secondary text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span>Nächste Stufe</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    data-testid="scan-neighbor-button"
                    disabled={!scanCheck.ok}
                    title={
                      scanCheck.ok
                        ? 'Nachbarsystem mit dem Orbitalen Scanner erfassen'
                        : scanCheck.reason
                    }
                    onClick={handleScanNeighborSystem}
                    className="px-3.5 py-2 scifi-btn-secondary text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Orbit className="w-4 h-4 text-[#E2B659]" />
                    <span>Nachbarsystem scannen</span>
                  </button>
                </div>

                {!scanCheck.ok && (
                  <p data-testid="scanner-missing-notice" className="text-xs text-[#FCA5A5]">
                    {scanCheck.reason}
                  </p>
                )}
              </div>

              {/* Hyperraumantrieb & Sprung zur nächsten Gefahrenstufe */}
              <div className="lg:col-span-6 scifi-subpanel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#E2B659] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    <span>
                      Hyperraumantrieb MK-I:{' '}
                      {hyperdriveReady ? 'Einsatzbereit' : 'Nicht installiert'}
                    </span>
                  </div>
                  <div className="text-xs text-[#C4CDDF]">
                    {!travelCheck.ok
                      ? travelCheck.reason
                      : `Nächste Gefahrenstufe (${unlockedDepth + 1}) erfordert 1x Hyperraumzelle aus Antimaterie.`}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs font-mono-nums pt-0.5">
                    <span className="text-[#C084FC]">
                      Antimaterie: {profile.resources.antimaterie ?? 0}x
                    </span>
                    <span className="text-[#7DD3FC]">
                      Hyperraumzellen: {hypercells}x
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="hyperjump-button"
                    disabled={!jumpCheck.ok}
                    title={!jumpCheck.ok ? jumpCheck.reason : 'In nächste Gefahrenstufe springen (-1 Hyperraumzelle)'}
                    onClick={handleTriggerHyperjump}
                    className="px-4 py-2.5 scifi-btn-primary text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Rocket className="w-4 h-4 shrink-0" />
                    <span>Hyperraum-Sprung (Stufe {unlockedDepth + 1})</span>
                  </button>
                  {!hyperdriveReady && (
                    <button
                      type="button"
                      onClick={() => setShowSynthesis(true)}
                      className="px-3 py-1.5 scifi-btn-secondary text-xs font-semibold text-[#E2B659] whitespace-nowrap cursor-pointer"
                    >
                      Antrieb in Bord-Synthese bauen
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Gescanntes Nachbarsystem (Scan getrennt von Hyperraum-Reise) */}
            {scannedSystemPreview && (
              <section
                data-testid="scanned-neighbor-card"
                className="scifi-panel-gold p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#7DD3FC] uppercase tracking-wider">
                    Gescanntes Nachbarsystem (Sektor #{(scannedOffset ?? 0) + 1})
                  </div>
                  <div className="text-base font-bold text-[#F4F6FA]">
                    {scannedSystemPreview.name} ({scannedSystemPreview.starType})
                  </div>
                  <div className="text-xs text-[#C4CDDF]">
                    Koordinaten {scannedSystemPreview.coordinates} ·{' '}
                    {scannedSystemPreview.planets.length} Planeten (
                    {scannedSystemPreview.planets.map((p) => p.biome).join(', ')})
                  </div>
                  {!travelCheck.ok && (
                    <div
                      data-testid="neighbor-travel-locked-msg"
                      className="text-xs font-medium text-[#FCA5A5] pt-0.5"
                    >
                      {travelCheck.reason}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="travel-neighbor-button"
                  disabled={!travelCheck.ok}
                  title={!travelCheck.ok ? travelCheck.reason : 'Mit Hyperraumantrieb ins gescannte System reisen'}
                  onClick={() =>
                    handleTravelToSystem(depth, scannedOffset ?? sectorOffset + 1)
                  }
                  className="px-4 py-2.5 scifi-btn-primary text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Rocket className="w-4 h-4 shrink-0" />
                  <span>In Nachbarsystem reisen (-1 Hyperraumzelle)</span>
                </button>
              </section>
            )}

            {lastReport && (
              <div className="scifi-panel-gold p-4 space-y-1">
                <div className="text-sm font-semibold text-[#E2B659]">{lastReport.headline}</div>
                <p className="text-xs text-[#DCE3F0]">{lastReport.description}</p>
                {lastReport.lootText && (
                  <div className="text-xs font-mono-nums text-[#4ADE80] pt-1">
                    {lastReport.lootText}
                  </div>
                )}
              </div>
            )}

            {/* Planeten-Grid im aktuellen Sternensystem */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {starSystem.planets.map((planet) => {
                                const isScanned = profile.scannedPlanets.includes(planet.id);
                const enoughFuel = profile.fuel >= planet.fuelCost;
                const rates = getPlanetEncounterRates(planet, 0);
                const encounterPct = Math.round(rates.encounterChance * 100);

                return (
                  <div
                    key={planet.id}
                    className="scifi-panel p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <PlanetHoloOrb planet={planet} />
                          <div>
                            <div className="text-xs text-[#7DD3FC] font-medium">
                              {planet.dangerLabel}
                            </div>
                            <h2 className="text-xl font-bold text-[#F4F6FA]">{planet.name}</h2>
                          </div>
                        </div>
                        <span className="text-xs font-mono-nums text-[#E2B659] whitespace-nowrap">
                          -{planet.fuelCost} Treibstoff
                        </span>
                      </div>

                      {!isScanned ? (
                        <div className="space-y-3 py-2">
                          <div className="text-sm text-[#9AA6BE] italic">
                            Keine detaillierten Scan-Daten vorhanden. Aktiviere den Orbitalen Scanner, um Biom, Atmosphäre und Ressourcen zu analysieren.
                          </div>
                          <button
                            type="button"
                            onClick={() => handleScanPlanet(planet)}
                            className="w-full py-2 px-4 scifi-btn-secondary text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Orbit className="w-4 h-4 text-[#E2B659]" />
                            <span>Planet scannen</span>
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-[#C4CDDF]">
                            <div>Biom: {planet.biome}</div>
                            <div>Schwerkraft: {planet.gravityG} G</div>
                            <div>Lebensform: {planet.dominantLifeform}</div>
                            <div>Atmosphäre: {planet.atmosphere}</div>
                          </div>

                          <div className="text-xs font-mono-nums text-[#7DD3FC]">
                            Gefahrenzonen-Dichte: ~{encounterPct} % · Oberflächen-Expedition 9×5
                          </div>

                          <div className="text-xs text-[#9AA6BE]">
                            Vorkommen:{' '}
                            {planet.resourceIds
                              .map((r) => getResourceById(r)?.name ?? r)
                              .join(' · ')}
                          </div>

                          {planet.disaster.type !== 'keine' ? (
                            <div className="text-xs text-[#FDBA74] scifi-subpanel border-[#F97316]/35 px-3 py-2 flex items-center gap-2">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {planet.disaster.name}: {planet.disaster.description}
                              </span>
                            </div>
                          ) : (
                            <div className="text-xs text-[#A7F3D0] scifi-subpanel border-[#10B981]/30 px-3 py-2 flex items-center gap-2">
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                              <span>Stabile Umweltbedingungen für Oberflächen-Erkundung.</span>
                            </div>
                          )}
                        </>
                      )}
                    </div>

                                        <button
                      type="button"
                      disabled={!enoughFuel}
                      onClick={() => handleLandOnPlanet(planet)}
                      className="w-full py-2.5 px-4 scifi-btn-primary font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                      title={!enoughFuel ? "Nicht genug Treibstoff!" : ""}
                    >
                      <Compass className="w-4 h-4 shrink-0" />
                      <span>
                        {!isScanned 
                          ? `Blind landen (-${planet.fuelCost} Treibstoff)` 
                          : `Auf Oberfläche landen (-${planet.fuelCost} Treibstoff)`}
                      </span>
                    </button>
                  </div>
                );
              })}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
