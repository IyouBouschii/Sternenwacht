import { useState } from 'react';
import {
  AlertTriangle, Flame, Heart, Shield, Sparkles, Swords, Snowflake, Trophy, Zap, Box, Scale, Info
} from 'lucide-react';
import {
  ELEMENT_COLORS, ELEMENT_LABELS, RARITY_COLORS, RARITY_LABELS, getConsumableById, getResourceById, getSkillById, getWeaponById,
} from '../game/catalog.ts';
import { createCombatState, executeCombatAction, executeEnemyTurn } from '../game/combat.ts';
import type { CombatAction, CombatState } from '../game/combat.ts';
import type { EnvironmentalDisaster, MonsterEnemy, PlayerProfile } from '../game/types.ts';
import { soundFx } from '../utils/audio.ts';
import { EnemyPortrait, GuardianPortrait } from './CombatantVisual.tsx';
import { ElementEmblem, WeaponSilhouette } from './WeaponVisual.tsx';

interface CombatArenaProps {
  profile: PlayerProfile;
  enemy: MonsterEnemy;
  disaster: EnvironmentalDisaster;
  onFinishCombat: (result: { won: boolean; finalState: CombatState }) => void;
}

export function CombatArena({ profile, enemy, disaster, onFinishCombat }: CombatArenaProps) {
  const [combat, setCombat] = useState<CombatState>(() => createCombatState(profile, enemy, disaster));
  const [actionTab, setActionTab] = useState<'techniken' | 'skills' | 'trank' | 'arsenal'>('techniken');
  const [hitFlash, setHitFlash] = useState<'enemy' | 'player' | null>(null);
  const [hoveredDropId, setHoveredDropId] = useState<string | null>(null);
  const [isActionLocked, setIsActionLocked] = useState(false);
  const [isEnemyThinking, setIsEnemyThinking] = useState(false);

  const activeWeapon = getWeaponById(combat.activeWeaponId);
  const enemyHpPct = Math.max(0, Math.round((combat.enemy.hp / combat.enemy.maxHp) * 100));
  const enemyShieldPct = combat.enemy.maxShield > 0 ? Math.max(0, Math.round((combat.enemy.shield / combat.enemy.maxShield) * 100)) : 0;
  const playerHpPct = Math.max(0, Math.round((combat.playerHp / combat.playerMaxHp) * 100));
  const playerShieldPct = Math.max(0, Math.round((combat.playerShield / combat.playerMaxShield) * 100));
  const playerEnergyPct = Math.max(0, Math.round((combat.playerEnergy / combat.playerMaxEnergy) * 100));

  const hoveredItemDef = hoveredDropId ? getResourceById(hoveredDropId) : null;

  function dispatchAction(action: CombatAction) {
    if (combat.phase !== 'SPIELER_ZUG' || isActionLocked) return;
    setIsActionLocked(true);
    setIsEnemyThinking(false);

    const applyDamage = () => {
      // 1. NUR SPIELER-AKTION
      const afterPlayer = executeCombatAction(combat, profile, action);
      setCombat(afterPlayer);

      if (afterPlayer.lastPlayerHit?.heal && afterPlayer.lastPlayerHit.damage === 0) soundFx.playHeal();
      else if (afterPlayer.lastPlayerHit && afterPlayer.lastPlayerHit.damage > 0) {
        let hitSound = '/sounds/hit_normal.mp3';
        const organicLifeforms = ['Schar-Brutkulte', 'Gefallene Äther-Piraten', 'Besessene Schatten', 'Silizium-Bestien'];
        if (organicLifeforms.includes(afterPlayer.enemy.lifeform)) hitSound = '/sounds/hit_organic.mp3';
        if (afterPlayer.lastPlayerHit.isCrit) hitSound = '/sounds/hit_crit.mp3';
        new Audio(hitSound).play().catch(() => {});
        setHitFlash('enemy'); setTimeout(() => setHitFlash(null), 160);
      } else if (action.type !== 'switch_weapon') soundFx.playClick();

      if (afterPlayer.phase === 'SIEG') {
        soundFx.playVictory();
        setIsActionLocked(false);
        return;
      }

      // 2. GEGNER ÜBERLEGT (3 Sekunden)
      setIsEnemyThinking(true);
      
      setTimeout(() => {
        // 3. GEGNER-ZUG
        const afterEnemy = executeEnemyTurn(afterPlayer);
        setCombat(afterEnemy);
        setIsEnemyThinking(false);
        
        if (afterEnemy.lastEnemyHit && !afterEnemy.lastEnemyHit.dodged) {
          setHitFlash('player'); 
          setTimeout(() => setHitFlash(null), 160);
        }

        if (afterEnemy.phase === 'NIEDERLAGE') {
          soundFx.playDefeat();
        }
        
        setIsActionLocked(false);
      }, 3000);
    };

    if (action.type === 'technique') {
      const weapon = getWeaponById(action.weaponId);
      if (weapon.id === 'notfall_karabiner') {
        const soundFiles = [
          '/sounds/notfall_karabiner_1.mp3',
          '/sounds/notfall_karabiner_2.mp3',
          '/sounds/notfall_karabiner_3.mp3',
        ];
        const soundFile = soundFiles[action.techniqueIndex] || soundFiles[0];
        const audio = new Audio(soundFile);
        audio.onended = () => { applyDamage(); };
        audio.play().catch(() => { applyDamage(); });
        return;
      }
    }

    applyDamage();
  }

  const renderLogText = (text: string, isCrit?: boolean) => {
    const damageRegex = /für (\d+) Schaden/g;
    const healRegex = /heilt \+(\d+) LP/g;
    
    let processedText = text;
    
    processedText = processedText.replace(damageRegex, (match, p1) => {
      const color = isCrit ? 'text-[#FCA5A5] font-bold' : 'text-[#FDBA74] font-bold';
      return `für <span class="${color}">${p1}</span> Schaden`;
    });
    
    processedText = processedText.replace(healRegex, (match, p1) => {
      return `heilt +<span class="text-[#4ADE80] font-bold">${p1}</span> LP`;
    });
    
    processedText = processedText.replace(/\(KRITISCHER TREFFER!\)/g, 
      '( <span class="text-[#FCA5A5] font-bold">KRITISCHER TREFFER!</span> )'
    );

    return <span dangerouslySetInnerHTML={{ __html: processedText }} />;
  };

  return (
    <div className="min-h-screen scifi-grid-bg text-[#F4F6FA] flex flex-col relative">
      <div className="relative w-full border-b border-[#7DD3FC]/15 overflow-hidden">
        <img src="/src/assets/images/combat_arena_void_1796994832987.jpg" alt="Illustrierte Sci-Fi-Kampfarena" referrerPolicy="no-referrer" className="absolute inset-0 w-full h-full object-cover opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070A10]/70 via-[#070A10]/45 to-[#070A10]" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs text-[#C4CDDF]">
              <span className="font-mono-nums font-semibold text-[#E2B659]">Runde {combat.turn}</span>
              <span aria-hidden="true">·</span>
              <span>{combat.enemy.faction}</span>
              <span aria-hidden="true">·</span>
              <span>Gefahrenstufe {combat.enemy.depth}</span>
            </div>
            {combat.disaster.type !== 'keine' && (
              <div className="flex items-center gap-2 text-xs text-[#FDBA74] scifi-subpanel border-[#F97316]/40 px-3 py-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{combat.disaster.name} (-{Math.round(combat.disaster.damagePerTurn * 0.65)} LP/Runde)</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch py-1">
            <div className={`lg:col-span-5 scifi-panel-gold p-5 sm:p-6 flex flex-col sm:flex-row gap-4 items-center sm:items-stretch transition-transform duration-150 ${hitFlash === 'player' ? 'translate-x-[-4px]' : ''}`}>
              <div className="relative">
                <GuardianPortrait callsign={profile.callsign} element={activeWeapon.element} equippedArmor={profile.equippedArmor} shieldActive={combat.playerShield > 0} hitFlash={hitFlash === 'player'} />
                {combat.disaster.type !== 'keine' && (
                  <div className="absolute -top-2 -right-2 z-20 w-8 h-8 rounded-full bg-[#070A10] border-2 border-[#F97316] flex items-center justify-center shadow-[0_0_10px_rgba(249,115,22,0.6)] animate-pulse" title={`${combat.disaster.name}: -${Math.round(combat.disaster.damagePerTurn * 0.65)} LP/Runde`}>
                    {combat.disaster.type === 'kryo_orkan' ? <Snowflake className="w-4 h-4 text-[#7DD3FC]" /> : 
                     combat.disaster.type === 'solarsturm' ? <Flame className="w-4 h-4 text-[#F97316]" /> : 
                     combat.disaster.type === 'ionengewitter' ? <Zap className="w-4 h-4 text-[#38BDF8]" /> : 
                     <AlertTriangle className="w-4 h-4 text-[#C084FC]" />}
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 w-full flex flex-col justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs text-[#7DD3FC] font-medium whitespace-nowrap">Lichthüter · Stufe {profile.level}</div>
                  <h2 className="text-lg font-bold text-[#F4F6FA] truncate">{profile.callsign}</h2>
                  <div className="text-xs text-[#E2B659] truncate">{activeWeapon.name} · {ELEMENT_LABELS[activeWeapon.element]}</div>
                </div>
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-xs font-mono-nums mb-0.5"><span className="text-[#FCA5A5] flex items-center gap-1"><Heart className="w-3 h-3" /> Leben</span><span>{combat.playerHp} / {combat.playerMaxHp}</span></div>
                    <div className="h-2 w-full bg-[#070A10] overflow-hidden border border-white/15"><div className="h-full bg-[#EF4444] transition-all duration-300" style={{ width: `${playerHpPct}%` }} /></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-mono-nums mb-0.5"><span className="text-[#7DD3FC] flex items-center gap-1"><Shield className="w-3 h-3" /> Schild</span><span>{combat.playerShield} / {combat.playerMaxShield}</span></div>
                    <div className="h-2 w-full bg-[#070A10] overflow-hidden border border-white/15"><div className="h-full bg-[#38BDF8] transition-all duration-300" style={{ width: `${playerShieldPct}%` }} /></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-mono-nums mb-0.5"><span className="text-[#FDE047] flex items-center gap-1"><Zap className="w-3 h-3" /> Energie</span><span>{combat.playerEnergy} / {combat.playerMaxEnergy}</span></div>
                    <div className="h-2 w-full bg-[#070A10] overflow-hidden border border-white/15"><div className="h-full bg-[#E2B659] transition-all duration-300" style={{ width: `${playerEnergyPct}%` }} /></div>
                  </div>
                </div>
                {combat.disaster.type !== 'keine' && (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-[#FCA5A5] bg-[#F97316]/10 px-2 py-1 rounded-sm border border-[#F97316]/30">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{combat.disaster.name}: -{Math.round(combat.disaster.damagePerTurn * 0.65)} LP pro Runde</span>
                  </div>
                )}
                {combat.playerStatuses.length > 0 && (<div className="flex flex-wrap gap-2 text-xs text-[#A7F3D0]">{combat.playerStatuses.map((st) => (<span key={st.type}>{st.type} ({st.turnsRemaining} Rd.)</span>))}</div>)}
              </div>
            </div>

            <div className="lg:col-span-2 flex flex-col items-center justify-center text-center gap-2 py-2">
              <div className="w-12 h-12 scifi-subpanel border-[#E2B659]/50 flex items-center justify-center"><Swords className="w-5 h-5 text-[#E2B659]" /></div>
              {combat.lastPlayerHit && (
                <div className="text-xs font-mono-nums">
                  {combat.lastPlayerHit.damage > 0 && (<div className={combat.lastPlayerHit.isCrit ? 'text-[#E2B659] font-bold text-sm' : 'text-[#F4F6FA] font-semibold'}>-{combat.lastPlayerHit.damage} {combat.lastPlayerHit.isCrit ? 'KRIT!' : ''}</div>)}
                  {combat.lastPlayerHit.heal && (<div className="text-[#4ADE80]">+{combat.lastPlayerHit.heal} LP</div>)}
                </div>
              )}
              {combat.lastEnemyHit && (<div className="text-xs font-mono-nums text-[#FCA5A5]">{combat.lastEnemyHit.dodged ? 'Ausgewichen' : `Gegner: -${combat.lastEnemyHit.damage}`}</div>)}
            </div>

            <div className={`lg:col-span-5 scifi-panel p-5 sm:p-6 flex flex-col-reverse sm:flex-row gap-4 items-center sm:items-stretch transition-transform duration-150 ${hitFlash === 'enemy' ? 'scale-[1.01]' : ''} ${combat.enemy.telegraphedHeavy ? 'border-[#F97316]' : ''}`}>
              <div className="flex-1 w-full flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#9AA6BE]">{combat.enemy.isBoss ? 'Sektor-Boss' : 'Feindliche Lebensform'}</div>
                    <h2 className="text-lg font-bold text-[#F4F6FA]">{combat.enemy.name}</h2>
                  </div>
                  <div className="flex items-center gap-1 text-xs shrink-0">
                    <ElementEmblem element={combat.enemy.element} size={16} />
                    <span>{ELEMENT_LABELS[combat.enemy.element]}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-xs font-mono-nums mb-0.5"><span className="text-[#FCA5A5]">Gegner-Leben</span><span>{combat.enemy.hp} / {combat.enemy.maxHp}</span></div>
                    <div className="h-2 w-full bg-[#070A10] overflow-hidden border border-white/15"><div className="h-full bg-[#DC2626] transition-all duration-300" style={{ width: `${enemyHpPct}%` }} /></div>
                  </div>
                  {combat.enemy.maxShield > 0 && (
                    <div>
                      <div className="flex justify-between text-xs font-mono-nums mb-0.5"><span style={{ color: combat.enemy.shieldElement ? ELEMENT_COLORS[combat.enemy.shieldElement] : '#7DD3FC' }}>Schild ({combat.enemy.shieldElement ? ELEMENT_LABELS[combat.enemy.shieldElement] : 'Energie'})</span><span>{combat.enemy.shield} / {combat.enemy.maxShield}</span></div>
                      <div className="h-2 w-full bg-[#070A10] overflow-hidden border border-white/15"><div className="h-full transition-all duration-300" style={{ width: `${enemyShieldPct}%`, backgroundColor: combat.enemy.shieldElement ? ELEMENT_COLORS[combat.enemy.shieldElement] : '#38BDF8' }} /></div>
                    </div>
                  )}
                </div>
                {combat.enemy.telegraphedHeavy && (<div className="text-xs text-[#FDBA74] scifi-subpanel border-[#F97316]/45 px-2.5 py-1 flex items-center gap-1.5"><Flame className="w-3.5 h-3.5 shrink-0" /><span>Lädt schweren Gegenschlag!</span></div>)}
                {combat.enemyStatuses.length > 0 && (<div className="flex flex-wrap gap-2 text-xs text-[#FDE047]">{combat.enemyStatuses.map((st) => (<span key={st.type}>{st.type} ({st.turnsRemaining} Rd.)</span>))}</div>)}
              </div>
              <EnemyPortrait enemy={combat.enemy} hitFlash={hitFlash === 'enemy'} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          {combat.phase === 'SPIELER_ZUG' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 scifi-subpanel">
                  <button type="button" onClick={() => setActionTab('techniken')} className={`px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${actionTab === 'techniken' ? 'scifi-btn-primary' : 'text-[#9AA6BE] hover:text-[#F4F6FA]'}`}>Waffentechniken</button>
                  <button type="button" onClick={() => setActionTab('skills')} className={`px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${actionTab === 'skills' ? 'scifi-btn-primary' : 'text-[#9AA6BE] hover:text-[#F4F6FA]'}`}>Fähigkeiten ({combat.equippedSkillIds.length})</button>
                  <button type="button" onClick={() => setActionTab('trank')} className={`px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${actionTab === 'trank' ? 'scifi-btn-primary' : 'text-[#9AA6BE] hover:text-[#F4F6FA]'}`}>Heiltränke & Zellen</button>
                  <button type="button" onClick={() => setActionTab('arsenal')} className={`px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${actionTab === 'arsenal' ? 'scifi-btn-primary' : 'text-[#9AA6BE] hover:text-[#F4F6FA]'}`}>Waffenarsenal ({combat.ownedWeaponIds.length})</button>
                </div>
                <button type="button" onClick={() => dispatchAction({ type: 'guard' })} className="px-4 py-2 scifi-btn-secondary text-xs font-semibold text-[#F4F6FA] cursor-pointer whitespace-nowrap">Deckung (+28 Energie)</button>
              </div>

              {actionTab === 'techniken' && (
                <div className="space-y-3">
                  {activeWeapon.mythicPerk && (<div className="scifi-subpanel border-[#E2B659]/35 px-4 py-2 text-xs text-[#FDE047] flex items-center gap-2"><Sparkles className="w-3.5 h-3.5 shrink-0" /><span>Besonderheit ({activeWeapon.mythicPerk.name}): {activeWeapon.mythicPerk.description}</span></div>)}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {activeWeapon.techniques.map((tech, idx) => {
                      const cdKey = `tech_${activeWeapon.id}_${tech.id}`;
                      const cd = combat.cooldowns[cdKey] ?? 0;
                      const noEnergy = combat.playerEnergy < tech.energyCost;
                      return (
                        <button key={tech.id} type="button" disabled={cd > 0 || noEnergy || isActionLocked} onClick={() => dispatchAction({ type: 'technique', weaponId: activeWeapon.id, techniqueIndex: idx })} className="text-left scifi-panel hover:border-[#E2B659]/60 disabled:opacity-40 disabled:cursor-not-allowed p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-[#F4F6FA]">{tech.name}</span><span className="text-xs font-mono-nums text-[#E2B659]">{tech.energyCost === 0 ? '+14 E' : `-${tech.energyCost} E`}</span></div>
                            <p className="text-xs text-[#9AA6BE] leading-relaxed">{tech.description}</p>
                          </div>
                          <div className="flex items-center justify-between text-xs font-mono-nums text-[#C4CDDF]"><span>{tech.hitCount}x {Math.round(tech.damageMultiplier * 100)}%</span><span>{cd > 0 ? `Abklingzeit: ${cd}` : tech.shieldBreaker ? 'Schildbrecher' : `+${tech.critBonus}% Krit`}</span></div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {actionTab === 'skills' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {combat.equippedSkillIds.map((skillId) => {
                    const skill = getSkillById(skillId); if (!skill) return null;
                    const cd = combat.cooldowns[`skill_${skill.id}`] ?? 0;
                    return (
                      <button key={skill.id} type="button" disabled={cd > 0 || combat.playerEnergy < skill.energyCost || isActionLocked} onClick={() => dispatchAction({ type: 'skill', skillId: skill.id })} className="text-left scifi-panel hover:border-[#E2B659]/60 disabled:opacity-40 disabled:cursor-not-allowed p-4 flex flex-col justify-between gap-2 cursor-pointer">
                        <div className="flex items-center justify-between"><div className="flex items-center gap-2"><ElementEmblem element={skill.element} size={16} /><span className="text-sm font-semibold text-[#F4F6FA]">{skill.name}</span></div><span className="text-xs font-mono-nums text-[#E2B659]">{skill.energyCost === 0 ? '+18 E' : `-${skill.energyCost} E`}</span></div>
                        <p className="text-xs text-[#9AA6BE]">{skill.description}</p>
                        {cd > 0 && (<div className="text-xs text-[#FCA5A5] font-mono-nums">Abklingzeit: {cd} Runden</div>)}
                      </button>
                    );
                  })}
                </div>
              )}

              {actionTab === 'trank' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Object.entries(combat.consumables).filter(([, qty]) => qty > 0).map(([id, qty]) => {
                    const item = getConsumableById(id); if (!item) return null;
                    return (
                      <button key={id} type="button" disabled={isActionLocked} onClick={() => dispatchAction({ type: 'consumable', consumableId: id })} className="text-left scifi-panel hover:border-[#4ADE80]/60 disabled:opacity-40 disabled:cursor-not-allowed p-4 flex items-center justify-between gap-3 cursor-pointer">
                        <div><div className="text-sm font-semibold text-[#F4F6FA]">{item.name}</div><div className="text-xs text-[#9AA6BE]">{item.description}</div></div>
                        <span className="text-sm font-mono-nums font-bold text-[#4ADE80]">{qty}x</span>
                      </button>
                    );
                  })}
                  {Object.values(combat.consumables).every((q) => q <= 0) && (<div className="text-xs text-[#9AA6BE] p-4 scifi-panel">Keine Heiltränke oder Schildzellen im Beutel. Stelle neue an der Werkbank her!</div>)}
                </div>
              )}

              {actionTab === 'arsenal' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                  {combat.ownedWeaponIds.map((wid) => {
                    const w = getWeaponById(wid); const isCurrent = w.id === combat.activeWeaponId;
                    return (
                      <button key={w.id} type="button" disabled={isActionLocked} onClick={() => dispatchAction({ type: 'switch_weapon', weaponId: w.id })} className={`text-left p-3.5 flex items-center justify-between gap-3 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${isCurrent ? 'scifi-panel-gold' : 'scifi-panel'}`}>
                        <div className="min-w-0"><div className="flex items-center gap-2"><WeaponSilhouette category={w.category} /><span className="text-sm font-semibold truncate">{w.name}</span></div><div className="text-xs text-[#9AA6BE] mt-0.5"><span style={{ color: RARITY_COLORS[w.rarity] }}>{RARITY_LABELS[w.rarity]}</span> · {ELEMENT_LABELS[w.element]} · Angriff {w.attack}</div></div>
                        <span className="text-xs text-[#E2B659] shrink-0">{isCurrent ? 'Aktiv' : 'Wechseln'}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="scifi-panel-gold p-6 space-y-4">
              <div className="flex items-center gap-3">
                <Trophy className={`w-6 h-6 ${combat.phase === 'SIEG' ? 'text-[#E2B659]' : 'text-[#FCA5A5]'}`} />
                <h2 className="text-2xl font-bold">{combat.phase === 'SIEG' ? 'Sieg im Kampfsimulator!' : 'Im Gefecht gefallen'}</h2>
              </div>

              {combat.phase === 'SIEG' ? (
                <div className="space-y-2 text-sm text-[#C4CDDF]">
                  <p>Du hast <strong>{combat.enemy.name}</strong> in {combat.turn} Runden bezwungen.</p>
                  <div className="flex flex-wrap items-center gap-6 font-mono-nums text-sm text-[#E2B659] pt-2 pb-2">
                    <span className="flex items-center gap-2 h-8">
                      <img src="/items/glimmer.png" alt="Glimmer" className="w-6 h-6 object-contain drop-shadow-[0_0_4px_rgba(226,182,89,0.6)]" />
                      <span className="font-bold">+{combat.enemy.rewardAstralMark} Glimmer</span>
                    </span>
                    <span className="flex items-center h-8 text-[#C4CDDF]">
                      +{combat.enemy.rewardXp} Erfahrung
                    </span>
                  </div>
                  
                  {combat.droppedItems.length > 0 ? (
                    <div className="pt-3">
                      <div className="text-xs text-[#9AA6BE] mb-3">Erbeutete Rohstoffe (Hover für Details):</div>
                      <div className="flex flex-wrap gap-3">
                        {combat.droppedItems.map((rid) => {
                          return (
                            <div 
                              key={rid} 
                              className="relative w-14 h-14 scifi-subpanel flex items-center justify-center cursor-help hover:border-[#E2B659] transition-colors"
                              onMouseEnter={() => setHoveredDropId(rid)}
                              onMouseLeave={() => setHoveredDropId(null)}
                            >
                              <img src={`/items/${rid}.png`} alt={rid} className="w-10 h-10 object-contain" />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="pt-3 text-xs text-[#9AA6BE] italic">
                      Diesmal wurde keine nennenswerte Beute gefunden.
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#C4CDDF]">William hat dein Licht gesichert und dich aus der Gefahrenzone evakuiert. Heile dich, schmiede bessere Ausrüstung oder braue stärkere Tränke.</p>
              )}

              <button type="button" onClick={() => onFinishCombat({ won: combat.phase === 'SIEG', finalState: combat })} className="px-6 py-2.5 scifi-btn-primary font-semibold text-sm cursor-pointer">Kampf abschließen & Zurückkehren</button>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 scifi-panel p-4 flex flex-col h-[500px]">
          <h3 className="text-sm font-semibold text-[#7DD3FC] uppercase tracking-wider mb-3">Kampfprotokoll</h3>
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-base flex flex-col">
            
            {combat.log.map((entry) => {
              return (
                <div key={entry.id} className="pb-2 border-b border-white/5 text-[#C4CDDF] leading-relaxed">
                  <span className="font-mono-nums text-[#E2B659] mr-2">Runde {entry.turn}:</span>
                  <span>{renderLogText(entry.text, entry.isCrit)}</span>
                </div>
              );
            })}

            {isEnemyThinking && (
              <div className="pb-2 border-b border-white/5 text-[#FCA5A5] leading-relaxed italic animate-pulse">
                <span className="font-mono-nums text-[#E2B659] mr-2">Runde {combat.turn}:</span>
                <span>Der Gegner überlegt seinen nächsten Zug...</span>
              </div>
            )}

            <div className="h-1 w-full flex-shrink-0" ref={(el) => el?.scrollIntoView({ behavior: 'smooth' })} />
          </div>
        </aside>
      </div>

      {hoveredItemDef && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none" style={{ backgroundColor: 'rgba(7, 10, 16, 0.6)', backdropFilter: 'blur(2px)' }}>
          <div className="scifi-panel-gold p-6 w-full max-w-md flex flex-col items-center text-center pointer-events-auto relative animate-float-slow">
            <div className="w-32 h-32 mb-4 relative flex items-center justify-center">
              <div className="absolute inset-0 bg-[#E2B659]/20 rounded-full blur-2xl"></div>
              <img src={`/items/${hoveredItemDef.id}.png`} alt={hoveredItemDef.name} className="w-full h-full object-contain relative z-10 drop-shadow-[0_0_15px_rgba(226,182,89,0.3)]" />
            </div>
            <h3 className="text-2xl font-bold text-[#F4F6FA]">{hoveredItemDef.name}</h3>
            <span className="text-xs text-[#E2B659] uppercase tracking-wider font-semibold mt-1">Rohstoff</span>
            <p className="text-sm text-[#C4CDDF] mt-4 text-center leading-relaxed">{hoveredItemDef.description}</p>
            <div className="w-full mt-6 space-y-3 text-left bg-[#070A10]/50 p-4 rounded-sm border border-white/5">
              <div className="flex items-center gap-2 text-xs text-[#9AA6BE]"><Box className="w-4 h-4 text-[#7DD3FC]" /><span className="text-[#F4F6FA]">Verwendung: {hoveredItemDef.usage}</span></div>
              <div className="flex items-center gap-2 text-xs text-[#9AA6BE]"><Scale className="w-4 h-4 text-[#7DD3FC]" /><span className="text-[#F4F6FA]">Gewicht: {hoveredItemDef.weight.toFixed(2)} kg / Stk</span></div>
              <div className="flex items-center gap-2 text-xs text-[#9AA6BE]"><Info className="w-4 h-4 text-[#7DD3FC]" /><span className="text-[#F4F6FA]">Menge im Lager: {profile.resources[hoveredItemDef.id] ?? 0}x</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}