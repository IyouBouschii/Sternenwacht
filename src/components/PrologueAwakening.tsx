import { useState } from 'react';
import { Compass, Hammer, Rocket, Search, Wrench } from 'lucide-react';
import {
  PROLOGUE_MODULES,
  RECIPE_CATALOG,
  STATION_SECTORS,
  getResourceById,
} from '../game/catalog.ts';
import { canCraftRecipe, isShipRepaired } from '../game/crafting.ts';
import { exploreStationSector, getStationSectorRisk } from '../game/universe.ts';
import type { MonsterEnemy, PlayerProfile } from '../game/types.ts';
import { soundFx } from '../utils/audio.ts';

interface PrologueAwakeningProps {
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onCraftRecipe: (recipeId: string) => Promise<void>;
  onStartCombat: (enemy: MonsterEnemy) => void;
  onLaunchToCity: () => void;
}

export function PrologueAwakening({
  profile,
  onUpdateProfile,
  onCraftRecipe,
  onStartCombat,
  onLaunchToCity,
}: PrologueAwakeningProps) {
  const [activeTab, setActiveTab] = useState<'erkunden' | 'werkbank'>('erkunden');
  const [williamNote, setWilliamNote] = useState<string>(
    '„Du bist endlich wach, Hüter! Diese Orbitalstation – Aegis-7 – bricht auseinander. Durchsuche die Sektoren nach Titan-Schrott, Quanten-Kabeln, Plasma-Zellen und einem Navigations-Fragment. An der Notfall-Werkbank bauen wir daraus die vier Schiffsmodule für die Flucht zur Letzten Stadt!“'
  );
  const [lastLog, setLastLog] = useState<string>('');

  const repaired = isShipRepaired(profile);
  const moduleRecipes = RECIPE_CATALOG.filter((r) => r.category === 'modul');
  const utilityRecipes = RECIPE_CATALOG.filter(
    (r) => r.id === 'rec_trank_klein' || r.id === 'rec_treibstoff_notfall'
  );

  function handleSearchSector(sectorId: string) {
    soundFx.playClick();
    const sector = STATION_SECTORS.find((s) => s.id === sectorId);
    if (!sector) return;

    const outcome = exploreStationSector(
      sectorId,
      profile.builtModules.length,
      profile.exploredSectors.length,
      Date.now()
    );

    const nextResources = { ...profile.resources };
    let addedCount = 0;
    const lootSummary: string[] = [];
    for (const [resId, qty] of Object.entries(outcome.foundResources)) {
      nextResources[resId] = (nextResources[resId] ?? 0) + qty;
      addedCount += qty;
      lootSummary.push(`+${qty} ${getResourceById(resId)?.name ?? resId}`);
    }

    const exploredSet = new Set(profile.exploredSectors);
    exploredSet.add(sectorId);

    const updated: PlayerProfile = {
      ...profile,
      exploredSectors: Array.from(exploredSet),
      resources: nextResources,
      astralMark: profile.astralMark + outcome.foundAstralMark,
      stats: {
        ...profile.stats,
        resourcesGathered: profile.stats.resourcesGathered + addedCount,
        astralMarkEarned: profile.stats.astralMarkEarned + outcome.foundAstralMark,
      },
      updatedAt: new Date().toISOString(),
    };
    onUpdateProfile(updated);

    setLastLog(
      `${sector.name}: ${lootSummary.join(', ')} und +${outcome.foundAstralMark} Astral-Mark geborgen.`
    );

    if (outcome.encounterTriggered && outcome.enemy) {
      setWilliamNote(
        `„Alarm im ${sector.name}! Beim Scannen wurde eine ${outcome.enemy.name} aktiviert – halte deinen Notfall-Karabiner bereit!“`
      );
      onStartCombat(outcome.enemy);
    } else {
      setWilliamNote(
        `„Saubere Bergung im ${sector.name}! Keine Drohnen in der Nähe. Prüfe an der Werkbank, welche Schiffsmodule wir schon bauen können.“`
      );
    }
  }

  return (
    <div className="min-h-screen scifi-grid-bg text-[#F4F6FA] relative overflow-hidden">
      {/* Hintergrundbild Station */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src="/src/assets/images/station_awakening_1796994833282.jpg"
          alt="Beschädigte Orbitalstation Aegis-7"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070A10]/75 via-[#070A10]/85 to-[#070A10]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Prolog Header & Geist William */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 scifi-panel-gold p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <div className="text-xs text-[#7DD3FC] font-medium tracking-wider uppercase">
                Prolog: Erwachen · Orbitalstation Aegis-7
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
                Schiffswrack Sternenläufer MK-I reparieren
              </h1>
              <p className="text-sm text-[#C4CDDF] leading-relaxed">
                Du bist ohne Erinnerung in den Korridoren einer zerstörten Raumstation erwacht.
                Durchsuche die Sektoren nach Rohstoffen – achte dabei auf zufällige
                Drohnen-Patrouillen – und fertige alle vier Schiffsmodule an der Werkbank, um zur
                Letzten Stadt zu starten.
              </p>
            </div>

            {/* Modul-Fortschritt */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              {PROLOGUE_MODULES.map((mod) => {
                const done = profile.builtModules.includes(mod.id);
                return (
                  <div
                    key={mod.id}
                    className={`p-3 scifi-subpanel text-xs ${
                      done
                        ? 'border-[#10B981]/50 text-[#A7F3D0]'
                        : 'text-[#9AA6BE]'
                    }`}
                  >
                    <div className="font-semibold leading-snug text-[#F4F6FA]">{mod.name}</div>
                    <div className={`mt-1 font-mono-nums ${done ? 'text-[#4ADE80]' : 'text-[#9AA6BE]'}`}>
                      {done ? 'Installiert' : 'Ausstehend'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Geist William Box */}
          <div className="lg:col-span-4 scifi-panel p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-4">
              <img
                src="/src/assets/images/companion_william_1796994833598.jpg"
                alt="William der Geist"
                referrerPolicy="no-referrer"
                className="w-16 h-16 object-cover border border-[#E2B659]/50 shrink-0 animate-float-slow"
              />
              <div>
                <div className="text-sm font-semibold text-[#E2B659]">William (Geist)</div>
                <div className="text-xs text-[#7DD3FC]">Orbitaler Begleiter</div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#DCE3F0] leading-relaxed">{williamNote}</p>
            {repaired && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playVictory();
                  onLaunchToCity();
                }}
                className="w-full py-2.5 px-4 scifi-btn-primary font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Rocket className="w-4 h-4" />
                <span>Zur Letzten Stadt starten</span>
              </button>
            )}
          </div>
        </section>

        {/* Sub-Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 scifi-subpanel p-1">
            <button
              type="button"
              onClick={() => setActiveTab('erkunden')}
              className={`px-4 py-2 text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'erkunden'
                  ? 'scifi-btn-primary'
                  : 'text-[#9AA6BE] hover:text-[#F4F6FA]'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>Station erkunden</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('werkbank')}
              className={`px-4 py-2 text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'werkbank'
                  ? 'scifi-btn-primary'
                  : 'text-[#9AA6BE] hover:text-[#F4F6FA]'
              }`}
            >
              <Hammer className="w-4 h-4" />
              <span>Notfall-Werkbank ({profile.builtModules.length}/4)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono-nums text-[#C4CDDF]">
            <span>Titan-Schrott: {profile.resources.titan_schrott ?? 0}</span>
            <span>Quanten-Kabel: {profile.resources.quanten_kabel ?? 0}</span>
            <span>Plasma-Zelle: {profile.resources.plasma_zelle ?? 0}</span>
            <span>Nav-Fragment: {profile.resources.nav_fragment ?? 0}</span>
          </div>
        </div>

        {lastLog && (
          <div className="scifi-subpanel border-[#E2B659]/35 px-4 py-2.5 text-xs text-[#F4F6FA]">
            {lastLog}
          </div>
        )}

        {/* Erkunden */}
        {activeTab === 'erkunden' ? (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {STATION_SECTORS.map((sec) => {
              const visited = profile.exploredSectors.includes(sec.id);
              const riskPct = Math.round(
                getStationSectorRisk(
                  sec.id,
                  profile.builtModules.length,
                  profile.exploredSectors.length
                ) * 100
              );
              return (
                <div
                  key={sec.id}
                  className="scifi-panel p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#9AA6BE]">
                      <span>Gefahr: {sec.danger}</span>
                      <span>{visited ? 'Erkundet' : 'Unentdeckt'}</span>
                    </div>
                    <h2 className="text-lg font-bold text-[#F4F6FA]">{sec.name}</h2>
                    <p className="text-xs text-[#C4CDDF] leading-relaxed">{sec.description}</p>
                    <div className="text-xs font-mono-nums text-[#7DD3FC] pt-1">
                      Drohnen-Hinterhalt-Risiko: {riskPct} %
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSearchSector(sec.id)}
                    className="w-full py-2.5 px-4 scifi-btn-secondary text-xs font-semibold text-[#F4F6FA] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5 text-[#E2B659]" />
                    <span>Sektor durchsuchen</span>
                  </button>
                </div>
              );
            })}
          </section>
        ) : (
          /* Notfall-Werkbank */
          <section className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-[#F4F6FA] mb-3">
                Benötigte Schiffsmodule für die Sternenläufer MK-I
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {moduleRecipes.map((rec) => {
                  const built = profile.builtModules.includes(rec.resultId);
                  const check = canCraftRecipe(profile, rec);
                  return (
                    <div
                      key={rec.id}
                      className="scifi-panel p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-semibold text-[#F4F6FA]">{rec.name}</h3>
                          <span className="text-xs font-mono-nums text-[#E2B659]">
                            {built ? 'Fertig' : 'Erforderlich'}
                          </span>
                        </div>
                        <p className="text-xs text-[#9AA6BE]">{rec.description}</p>
                        <div className="flex flex-wrap gap-3 text-xs font-mono-nums pt-1">
                          {Object.entries(rec.ingredients).map(([resId, qty]) => {
                            const have = profile.resources[resId] ?? 0;
                            const name = getResourceById(resId)?.name ?? resId;
                            return (
                              <span
                                key={resId}
                                className={have >= qty ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'}
                              >
                                {name}: {have}/{qty}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={built || !check.ok}
                        onClick={async () => {
                          soundFx.playCraft();
                          await onCraftRecipe(rec.id);
                        }}
                        className="w-full py-2.5 px-4 scifi-btn-primary font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>
                          {built
                            ? 'Bereits installiert'
                            : check.ok
                            ? 'Modul jetzt herstellen'
                            : check.reason}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="text-base font-semibold text-[#C4CDDF] mb-3">
                Notfall-Vorräte herstellen
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {utilityRecipes.map((rec) => {
                  const check = canCraftRecipe(profile, rec);
                  return (
                    <div
                      key={rec.id}
                      className="scifi-panel p-4 flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-[#F4F6FA]">{rec.name}</div>
                        <div className="text-xs text-[#9AA6BE]">{rec.description}</div>
                        <div className="flex flex-wrap gap-3 text-xs font-mono-nums">
                          {Object.entries(rec.ingredients).map(([resId, qty]) => {
                            const have = profile.resources[resId] ?? 0;
                            return (
                              <span
                                key={resId}
                                className={have >= qty ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'}
                              >
                                {getResourceById(resId)?.name ?? resId}: {have}/{qty}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!check.ok}
                        onClick={async () => {
                          soundFx.playCraft();
                          await onCraftRecipe(rec.id);
                        }}
                        className="px-4 py-2 scifi-btn-primary text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        Herstellen
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
