import { useCallback, useEffect, useRef, useState } from 'react';
import { LogOut, Volume2, VolumeX } from 'lucide-react';
import { WEAPON_CATALOG, getResourceById } from './game/catalog.ts';
import type { CombatState } from './game/combat.ts';
import { applyCraftRecipe, applyXpAndLevelUps, computeEffectiveStats } from './game/crafting.ts';
import { createDemoAwakenedProfile } from './game/defaults.ts';
import type { EnvironmentalDisaster, MonsterEnemy, Planet, PlanetSurfaceState, PlayerProfile } from './game/types.ts';
import { api } from './utils/api.ts';
import { soundFx } from './utils/audio.ts';
import { CityHub } from './components/CityHub.tsx';
import { CombatArena } from './components/CombatArena.tsx';
import { PrologueAwakening } from './components/PrologueAwakening.tsx';
import { TitleScreen } from './components/TitleScreen.tsx';
import { UniverseExplorer } from './components/UniverseExplorer.tsx';

type ScreenMode = 'TITLE' | 'PROLOGUE' | 'CITY_HUB' | 'UNIVERSE' | 'COMBAT';
const NO_DISASTER: EnvironmentalDisaster = { type: 'keine', name: 'Stabile Atmosphäre', description: 'Keine Umweltkatastrophe aktiv.', damagePerTurn: 0, favoredElement: 'kinetik', shieldDrainPerTurn: 0 };

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [loadingSession, setLoadingSession] = useState(true);
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [previousScreen, setPreviousScreen] = useState<ScreenMode>('CITY_HUB');
  const [activeCombat, setActiveCombat] = useState<{ enemy: MonsterEnemy; disaster: EnvironmentalDisaster } | null>(null);
  const [surfaceSession, setSurfaceSession] = useState<PlanetSurfaceState | null>(null);
  const [toast, setToast] = useState<string>('');
  const [muted, setMuted] = useState(false);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 4200);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    api.me().then((res) => {
      if (res.profile) { setProfile(res.profile); if (autostart) setScreen(res.profile.awakeningDone ? 'CITY_HUB' : 'PROLOGUE'); }
      else if (autostart) { setProfile(createDemoAwakenedProfile()); setIsDemoMode(true); setScreen('PROLOGUE'); }
    }).catch(() => {
      if (autostart) { setProfile(createDemoAwakenedProfile()); setIsDemoMode(true); setScreen('PROLOGUE'); }
    }).finally(() => setLoadingSession(false));
  }, []);

  useEffect(() => { document.body.dataset.state = screen === 'TITLE' ? 'title' : 'playing'; }, [screen]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key.toLowerCase() === 'm') setMuted((prev) => { const next = !prev; soundFx.muted = next; return next; });
      if (screen === 'TITLE' && profile && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setScreen(profile.awakeningDone ? 'CITY_HUB' : 'PROLOGUE'); }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, profile]);

  const syncProfile = useCallback((next: PlayerProfile) => {
    setProfile(next);
    if (!isDemoMode) void api.saveProfile(next).catch(() => {});
  }, [isDemoMode]);

  async function handleCraftRecipe(recipeId: string) {
    if (!profile) return;
    if (isDemoMode) {
      const res = applyCraftRecipe(profile, recipeId);
      if (!res.ok) { showToast(res.message); return; }
      setProfile(res.profile); showToast(res.message); return;
    }
    try {
      const res = await api.craft(recipeId);
      setProfile(res.profile); showToast(res.message);
    } catch (err) { showToast(err instanceof Error ? err.message : 'Herstellung fehlgeschlagen.'); }
  }

  function handleStartCombat(enemy: MonsterEnemy, planet?: Planet) {
    setPreviousScreen(screen === 'PROLOGUE' ? 'PROLOGUE' : 'UNIVERSE');
    setActiveCombat({ enemy, disaster: planet ? planet.disaster : NO_DISASTER });
    setScreen('COMBAT');
  }

  function handleFinishCombat(result: { won: boolean; finalState: CombatState }) {
    if (!profile || !activeCombat) { setScreen(previousScreen); return; }
    const { won, finalState } = result;
    
    let newCurrentHp = finalState.playerHp;
    if (!won) {
      const maxHp = computeEffectiveStats(profile).maxHp;
      newCurrentHp = Math.max(1, Math.floor(maxHp * 0.1));
    }

    let next: PlayerProfile = {
      ...profile,
      currentHp: newCurrentHp,
      activeWeaponId: finalState.activeWeaponId,
      consumables: { ...finalState.consumables },
      resources: { ...profile.resources },
      stats: {
        ...profile.stats,
        damageDealt: profile.stats.damageDealt + finalState.damageDealtTotal,
        damageTaken: profile.stats.damageTaken + finalState.damageTakenTotal,
        criticalHits: profile.stats.criticalHits + finalState.critCount,
        battlesWon: profile.stats.battlesWon + (won ? 1 : 0),
        battlesLost: profile.stats.battlesLost + (won ? 0 : 1),
        kills: profile.stats.kills + (won ? 1 : 0),
        bossKills: profile.stats.bossKills + (won && finalState.enemy.isBoss ? 1 : 0),
      },
      updatedAt: new Date().toISOString(),
    };

    if (won) {
      // Astral-Marks
      const baseMarks = 50 + Math.floor(Math.random() * 51);
      let roundMultiplier = 1.0;
      if (finalState.turn <= 2) roundMultiplier = 1.5;
      else if (finalState.turn <= 5) roundMultiplier = 1.2;
      else if (finalState.turn >= 10) roundMultiplier = 0.7;
      
      const gainedMark = Math.round(baseMarks * roundMultiplier);
      next.astralMark += gainedMark;
      next.stats.astralMarkEarned += gainedMark;

      // HIER WERDEN DIE DROPS AUS DEM COMBAT-STATE ANGEWENDET
      const droppedItems = finalState.droppedItems;
      for (const itemId of droppedItems) {
        next.resources[itemId] = (next.resources[itemId] ?? 0) + 1;
        next.stats.resourcesGathered += 1;
      }

      // Waffen-Drop
            const weaponDropChance = finalState.enemy.isBoss ? 0.5 : 0.05;
      let droppedWeaponName = '';
      
      if (Math.random() < weaponDropChance) {
        const candidates = WEAPON_CATALOG.filter((w) => !w.craftableOnly && w.id !== 'notfall_karabiner' && !next.ownedWeaponIds.includes(w.id) && w.lightLevel <= 150 + finalState.enemy.depth * 90);
        if (candidates.length > 0) {
          const dropped = candidates[Math.floor(Math.random() * candidates.length)];
          next.ownedWeaponIds = [...next.ownedWeaponIds, dropped.id];
          droppedWeaponName = dropped.name;
        }
      }

      // XP
      const baseXp = finalState.enemy.rewardXp;
      const randomXp = Math.round(baseXp * (0.8 + Math.random() * 0.4));
      next = applyXpAndLevelUps(next, randomXp);

      // Toast
      if (droppedWeaponName) {
        showToast(`Sieg! +${gainedMark} Glimmer & Waffe: ${droppedWeaponName}!`);
      } else if (droppedItems.length > 0) {
        const itemNames = droppedItems.map(id => getResourceById(id)?.name ?? id).join(', ');
        showToast(`Sieg! +${gainedMark} Glimmer & Beute: ${itemNames}.`);
      } else {
        showToast(`Sieg! +${gainedMark} Glimmer & ${randomXp} EP. (Keine Beute gefunden)`);
      }
    } else {
      showToast('Niederlage – William hat dich sicher zurückgezogen.');
    }

    syncProfile(next);
    setActiveCombat(null);
    setScreen(previousScreen);
  }

  if (loadingSession) return <div className="min-h-screen bg-[#0B0E14] text-[#F4F6FA] flex items-center justify-center text-sm">Verbindung zur Sternenwacht wird hergestellt …</div>;

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F4F6FA] relative flex flex-col">
      {screen !== 'TITLE' && (
        <div className="w-full h-11 bg-[#06090F]/95 border-b border-[#7DD3FC]/20 px-4 sm:px-6 flex items-center justify-between text-xs shrink-0">
          <span className="font-display font-semibold text-[#E2B659] tracking-wider whitespace-nowrap">Sternenwacht: Erwachen</span>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); const next = !muted; setMuted(next); soundFx.muted = next; }} className="px-2.5 h-7 scifi-btn-secondary flex items-center gap-1.5 text-[#C4CDDF] hover:text-[#E2B659] cursor-pointer whitespace-nowrap">
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{muted ? 'Ton aus' : 'Ton an'}</span>
            </button>
            <button type="button" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); setScreen('TITLE'); }} className="px-2.5 h-7 scifi-btn-secondary flex items-center gap-1.5 text-[#C4CDDF] hover:text-[#E2B659] cursor-pointer whitespace-nowrap">
              <LogOut className="w-3.5 h-3.5" /><span>Titelmenü</span>
            </button>
          </div>
        </div>
      )}
      {toast && (<div role="status" className="fixed bottom-4 left-4 z-50 max-w-md pointer-events-auto"><div className="scifi-panel-gold text-[#F4F6FA] text-xs px-4 py-3 shadow-2xl">{toast}</div></div>)}
      {screen === 'TITLE' && (<TitleScreen existingProfile={profile} onAuthenticated={(p) => { setProfile(p); setIsDemoMode(false); setScreen(p.awakeningDone ? 'CITY_HUB' : 'PROLOGUE'); }} onResumeGame={() => { if (!profile) return; setScreen(profile.awakeningDone ? 'CITY_HUB' : 'PROLOGUE'); }} />)}
      {screen === 'PROLOGUE' && profile && (<PrologueAwakening profile={profile} onUpdateProfile={syncProfile} onCraftRecipe={handleCraftRecipe} onStartCombat={(enemy) => handleStartCombat(enemy)} onLaunchToCity={() => { const next: PlayerProfile = { ...profile, awakeningDone: true, astralMark: profile.astralMark + 250, fuel: Math.max(profile.fuel, 45), stats: { ...profile.stats, astralMarkEarned: profile.stats.astralMarkEarned + 250 }, updatedAt: new Date().toISOString() }; syncProfile(next); setScreen('CITY_HUB'); showToast('Willkommen in der Letzten Stadt! (+250 Glimmer Reisebonus)'); }} />)}
      {screen === 'CITY_HUB' && profile && (<CityHub profile={profile} isDemoMode={isDemoMode} onProfileChanged={syncProfile} onCraftRecipe={handleCraftRecipe} onOpenUniverse={() => setScreen('UNIVERSE')} onNotify={showToast} />)}
      {screen === 'UNIVERSE' && profile && (<UniverseExplorer profile={profile} surfaceSession={surfaceSession} onChangeSurfaceSession={setSurfaceSession} onUpdateProfile={syncProfile} onCraftRecipe={handleCraftRecipe} onStartCombat={(enemy, planet) => handleStartCombat(enemy, planet)} onBackToCity={() => { setSurfaceSession(null); setScreen('CITY_HUB'); }} />)}
      {screen === 'COMBAT' && profile && activeCombat && (<CombatArena profile={profile} enemy={activeCombat.enemy} disaster={activeCombat.disaster} onFinishCombat={handleFinishCombat} />)}
    </div>
  );
}