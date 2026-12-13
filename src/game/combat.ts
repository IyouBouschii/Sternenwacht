import {
  ELEMENT_LABELS,
  getConsumableById,
  getSkillById,
  getWeaponById,
} from './catalog.ts';
import { computeEffectiveStats } from './crafting.ts';
import type {
  ElementType,
  EnvironmentalDisaster,
  MonsterEnemy,
  PlayerProfile,
  StatusEffectType,
} from './types.ts';

export interface ActiveStatus {
  type: StatusEffectType;
  turnsRemaining: number;
  potency: number;
}

export interface CombatLogEntry {
  id: string;
  turn: number;
  actor: 'spieler' | 'gegner' | 'umwelt' | 'system';
  text: string;
  isCrit?: boolean;
}

export interface CombatState {
  turn: number;
  phase: 'SPIELER_ZUG' | 'SIEG' | 'NIEDERLAGE';
  playerHp: number;
  playerMaxHp: number;
  playerShield: number;
  playerMaxShield: number;
  playerEnergy: number;
  playerMaxEnergy: number;
  playerDefense: number;
  playerDodgeChance: number;
  playerGuarding: boolean;
  playerStatuses: ActiveStatus[];
  activeWeaponId: string;
  ownedWeaponIds: string[];
  equippedSkillIds: string[];
  consumables: Record<string, number>;
  cooldowns: Record<string, number>;
  enemy: MonsterEnemy;
  enemyStatuses: ActiveStatus[];
  disaster: EnvironmentalDisaster;
  damageDealtTotal: number;
  damageTakenTotal: number;
  critCount: number;
  droppedItems: string[];
  lastPlayerHit?: {
    damage: number;
    isCrit: boolean;
    label: string;
    heal?: number;
  };
  lastEnemyHit?: {
    damage: number;
    dodged: boolean;
    label: string;
  };
  log: CombatLogEntry[];
}

export type CombatAction =
  | { type: 'technique'; weaponId: string; techniqueIndex: number }
  | { type: 'skill'; skillId: string }
  | { type: 'consumable'; consumableId: string }
  | { type: 'guard' }
  | { type: 'switch_weapon'; weaponId: string };

function elementMultiplier(attackElem: ElementType, defenderShieldElem?: ElementType): number {
  if (!defenderShieldElem) return 1;
  if (attackElem === defenderShieldElem) return 1.35;
  return 1;
}

export function createCombatState(
  profile: PlayerProfile,
  enemy: MonsterEnemy,
  disaster: EnvironmentalDisaster
): CombatState {
  const stats = computeEffectiveStats(profile);
  const startingHp = Math.min(stats.maxHp, profile.currentHp ?? stats.maxHp);

  return {
    turn: 1,
    phase: 'SPIELER_ZUG',
    playerHp: startingHp,
    playerMaxHp: stats.maxHp,
    playerShield: stats.maxShield,
    playerMaxShield: stats.maxShield,
    playerEnergy: 40,
    playerMaxEnergy: 100,
    playerDefense: stats.defense,
    playerDodgeChance: stats.dodgeChance,
    playerGuarding: false,
    playerStatuses: [],
    activeWeaponId: profile.activeWeaponId,
    ownedWeaponIds: [...profile.ownedWeaponIds],
    equippedSkillIds: [...profile.equippedSkillIds],
    consumables: { ...profile.consumables },
    cooldowns: {},
    enemy: { ...enemy, telegraphedHeavy: false },
    enemyStatuses: [],
    disaster,
    damageDealtTotal: 0,
    damageTakenTotal: 0,
    critCount: 0,
    droppedItems: [],
    log: [
      {
        id: 'init_1',
        turn: 1,
        actor: 'system',
        text: `Kampf eröffnet gegen ${enemy.name} (${enemy.faction}, Stufe ${enemy.depth}).`,
      },
      ...(disaster.type !== 'keine'
        ? [
            {
              id: 'init_2',
              turn: 1,
              actor: 'umwelt' as const,
              text: `Umweltkatastrophe aktiv: ${disaster.name}.`,
            },
          ]
        : []),
    ],
  };
}

function calculateDrops(enemy: MonsterEnemy): string[] {
  const dropped: string[] = [];
  const dropChance = enemy.isBoss ? 1.0 : 0.4;
  
  if (Math.random() < dropChance) {
    const poolEntries = Object.entries(enemy.dropPool || {});
    if (poolEntries.length > 0) {
      const numDrops = enemy.isBoss ? 1 + Math.floor(Math.random() * 2) : 1;
      for (let i = 0; i < numDrops; i++) {
        const totalWeight = poolEntries.reduce((sum, [_, weight]) => sum + weight, 0);
        let random = Math.random() * totalWeight;
        for (const [itemId, weight] of poolEntries) {
          random -= weight;
          if (random <= 0) {
            dropped.push(itemId);
            break;
          }
        }
      }
    }
  }
  return dropped;
}

function applyDamageToEnemy(
  state: CombatState,
  rawDamage: number,
  attackElem: ElementType,
  armorPen: number,
  shieldBreaker: boolean
): { nextEnemy: MonsterEnemy; effectiveDamage: number; shieldBroken: boolean } {
  const enemy = { ...state.enemy };
  const effectiveDef = Math.max(0, enemy.defense * (1 - armorPen / 100));
  let dmg = Math.max(4, Math.round(rawDamage - effectiveDef * 0.45));

  let shieldBroken = false;
  if (enemy.shield > 0) {
    const shieldMult = (shieldBreaker ? 1.45 : 1) * elementMultiplier(attackElem, enemy.shieldElement);
    const shieldDamage = Math.round(dmg * shieldMult);
    if (shieldDamage >= enemy.shield) {
      const overflow = Math.max(0, Math.round((shieldDamage - enemy.shield) / shieldMult));
      enemy.shield = 0;
      shieldBroken = true;
      enemy.hp = Math.max(0, enemy.hp - overflow);
      dmg = shieldDamage;
    } else {
      enemy.shield -= shieldDamage;
      dmg = shieldDamage;
    }
  } else {
    enemy.hp = Math.max(0, enemy.hp - dmg);
  }
  return { nextEnemy: enemy, effectiveDamage: dmg, shieldBroken };
}

function applyDamageToPlayer(state: CombatState, rawDamage: number): { hp: number; shield: number; taken: number } {
  let dmg = Math.max(2, Math.round(rawDamage - state.playerDefense * 0.35));
  if (state.playerGuarding) dmg = Math.max(1, Math.round(dmg * 0.45));
  let shield = state.playerShield;
  let hp = state.playerHp;
  if (shield >= dmg) { shield -= dmg; } else { const leftover = dmg - shield; shield = 0; hp = Math.max(0, hp - leftover); }
  return { hp, shield, taken: dmg };
}

function addOrRefreshStatus(list: ActiveStatus[], type: StatusEffectType, turns: number, potency: number): ActiveStatus[] {
  const filtered = list.filter((s) => s.type !== type);
  return [...filtered, { type, turnsRemaining: turns, potency }];
}

// --- SPIELER-AKTION ---
export function executeCombatAction(
  prevState: CombatState,
  profile: PlayerProfile,
  action: CombatAction,
  rng: () => number = Math.random
): CombatState {
  if (prevState.phase !== 'SPIELER_ZUG') return prevState;

  let state: CombatState = {
    ...prevState,
    playerGuarding: false,
    lastPlayerHit: undefined,
    log: [...prevState.log],
    cooldowns: { ...prevState.cooldowns },
  };

  const stats = computeEffectiveStats({ ...profile, activeWeaponId: state.activeWeaponId });

  if (action.type === 'switch_weapon') {
    if (!state.ownedWeaponIds.includes(action.weaponId)) return prevState;
    const newWeapon = getWeaponById(action.weaponId);
    state.activeWeaponId = action.weaponId;
    state.log.push({
      id: `sw_${Date.now()}_${rng()}`,
      turn: state.turn,
      actor: 'spieler',
      text: `${profile.callsign} (Lvl ${profile.level}) wechselt die Waffe auf ${newWeapon.name} (${ELEMENT_LABELS[newWeapon.element]}).`,
    });
  } else if (action.type === 'technique') {
    const weapon = getWeaponById(action.weaponId);
    if (!state.ownedWeaponIds.includes(weapon.id)) return prevState;
    state.activeWeaponId = weapon.id;

    const tech = weapon.techniques[action.techniqueIndex] ?? weapon.techniques[0];
    const cdKey = `tech_${weapon.id}_${tech.id}`;
    if ((state.cooldowns[cdKey] ?? 0) > 0) return prevState;
    if (state.playerEnergy < tech.energyCost) return prevState;

    state.playerEnergy = Math.min(state.playerMaxEnergy, state.playerEnergy - tech.energyCost + (tech.energyCost === 0 ? 14 : 4));
    if (tech.cooldown > 0) state.cooldowns[cdKey] = tech.cooldown + 1;

    let totalDmg = 0;
    let anyCrit = false;
    let armorPen = stats.armorPen;
    let perkHeal = 0;

    if (weapon.mythicPerk?.effectType === 'ruestungs_schmelze') armorPen = Math.min(95, armorPen + weapon.mythicPerk.magnitude);

    for (let h = 0; h < tech.hitCount; h++) {
      const critRoll = rng() * 100 < stats.critChance + tech.critBonus;
      if (critRoll) { anyCrit = true; state.critCount += 1; }
      const baseAttack = weapon.attack + (profile.level - 1) * 4;
      let hitRaw = baseAttack * tech.damageMultiplier * (critRoll ? stats.critDamage : 1);
      if (weapon.mythicPerk?.effectType === 'ueberladung' || weapon.mythicPerk?.effectType === 'kettenblitz' || weapon.mythicPerk?.effectType === 'solar_nova') hitRaw *= 1 + weapon.mythicPerk.magnitude / 100;

      const { nextEnemy, effectiveDamage, shieldBroken } = applyDamageToEnemy(state, hitRaw, weapon.element, armorPen, tech.shieldBreaker);
      state.enemy = nextEnemy;
      totalDmg += effectiveDamage;

      if (shieldBroken) state.log.push({ id: `sb_${state.turn}_${h}_${rng()}`, turn: state.turn, actor: 'spieler', text: `Schildbruch! ${state.enemy.name} verliert seine Energieschild-Deckung.` });
    }

    if (weapon.mythicPerk?.effectType === 'lebensraub' && totalDmg > 0) { perkHeal = Math.max(4, Math.round(totalDmg * (weapon.mythicPerk.magnitude / 100))); state.playerHp = Math.min(state.playerMaxHp, state.playerHp + perkHeal); }
    if (weapon.mythicPerk?.effectType === 'stasis_einfrieren' && rng() * 100 < weapon.mythicPerk.magnitude) {
      state.enemyStatuses = addOrRefreshStatus(state.enemyStatuses, 'frost', 2, 1);
      state.log.push({ id: `fr_${state.turn}_${rng()}`, turn: state.turn, actor: 'spieler', text: `${weapon.mythicPerk.name}: ${state.enemy.name} wird von Stasis-Eis eingefroren!` });
    }
    if (weapon.mythicPerk?.effectType === 'solar_nova') state.enemyStatuses = addOrRefreshStatus(state.enemyStatuses, 'verbrennen', 2, Math.round(totalDmg * 0.14));
    if (tech.statusEffect && rng() < (tech.statusChance ?? 0.65)) state.enemyStatuses = addOrRefreshStatus(state.enemyStatuses, tech.statusEffect, 2, Math.max(8, Math.round(totalDmg * 0.16)));

    state.damageDealtTotal += totalDmg;
    state.lastPlayerHit = { damage: totalDmg, isCrit: anyCrit, label: `${weapon.name} · ${tech.name}`, heal: perkHeal || undefined };
    
    state.log.push({ 
      id: `p_${state.turn}_${rng()}`, 
      turn: state.turn, 
      actor: 'spieler', 
      text: `${profile.callsign} (Lvl ${profile.level}) setzt ${tech.name} mit ${weapon.name} ein und trifft ${state.enemy.name} für ${totalDmg} Schaden${anyCrit ? ' (KRITISCHER TREFFER!)' : ''}${perkHeal ? ` und heilt +${perkHeal} LP` : ''}.`,
      isCrit: anyCrit,
    });
  } else if (action.type === 'skill') {
    const skill = getSkillById(action.skillId);
    if (!skill || !state.equippedSkillIds.includes(skill.id)) return prevState;
    const cdKey = `skill_${skill.id}`;
    if ((state.cooldowns[cdKey] ?? 0) > 0) return prevState;
    if (state.playerEnergy < skill.energyCost) return prevState;

    state.playerEnergy = Math.min(state.playerMaxEnergy, state.playerEnergy - skill.energyCost + (skill.energyCost === 0 ? 18 : 0));
    if (skill.cooldown > 0) state.cooldowns[cdKey] = skill.cooldown + 1;

    let skillDmg = 0;
    if (skill.powerMultiplier > 0) {
      const raw = stats.attack * skill.powerMultiplier;
      const res = applyDamageToEnemy(state, raw, skill.element, stats.armorPen, skill.type === 'super');
      state.enemy = res.nextEnemy;
      skillDmg = res.effectiveDamage;
      state.damageDealtTotal += skillDmg;
    }

    if (skill.healAmount > 0) state.playerHp = Math.min(state.playerMaxHp, state.playerHp + skill.healAmount);
    if (skill.shieldRestore > 0) state.playerShield = Math.min(state.playerMaxShield, state.playerShield + skill.shieldRestore);
    if (skill.statusEffect) {
      if (skill.statusEffect === 'regeneration') state.playerStatuses = addOrRefreshStatus(state.playerStatuses, 'regeneration', 3, 25);
      else state.enemyStatuses = addOrRefreshStatus(state.enemyStatuses, skill.statusEffect, 2, Math.max(10, Math.round((skillDmg || stats.attack) * 0.18)));
    }

    state.lastPlayerHit = { damage: skillDmg, isCrit: skill.type === 'super', label: skill.name, heal: skill.healAmount || undefined };
    
    state.log.push({ 
      id: `sk_${state.turn}_${rng()}`, 
      turn: state.turn, 
      actor: 'spieler', 
      text: `${profile.callsign} (Lvl ${profile.level}) wirkt ${skill.name} auf ${state.enemy.name}${skillDmg > 0 ? ` und verursacht ${skillDmg} Schaden` : ''}${skill.healAmount > 0 ? ` (+${skill.healAmount} LP)` : ''}${skill.shieldRestore > 0 ? ` (+${skill.shieldRestore} Schild)` : ''}.`,
      isCrit: skill.type === 'super',
    });
  } else if (action.type === 'consumable') {
    const item = getConsumableById(action.consumableId);
    const count = state.consumables[action.consumableId] ?? 0;
    if (!item || count <= 0) return prevState;

    state.consumables = { ...state.consumables, [action.consumableId]: count - 1 };
    if (item.type === 'heiltrank' || item.type === 'antidot') state.playerHp = Math.min(state.playerMaxHp, state.playerHp + item.power);
    if (item.type === 'schildzelle') state.playerShield = Math.min(state.playerMaxShield, state.playerShield + item.power);
    if (item.type === 'super_injektor') state.playerEnergy = Math.min(state.playerMaxEnergy, state.playerEnergy + item.power);
    if (item.clearsStatus) state.playerStatuses = state.playerStatuses.filter((s) => s.type === 'regeneration');

    state.lastPlayerHit = { damage: 0, isCrit: false, label: item.name, heal: item.type === 'heiltrank' || item.type === 'antidot' ? item.power : undefined };
    
    state.log.push({ 
      id: `con_${state.turn}_${rng()}`, 
      turn: state.turn, 
      actor: 'spieler', 
      text: `${profile.callsign} (Lvl ${profile.level}) benutzt ${item.name}.` 
    });
  } else if (action.type === 'guard') {
    state.playerGuarding = true;
    state.playerEnergy = Math.min(state.playerMaxEnergy, state.playerEnergy + 28);
    state.playerShield = Math.min(state.playerMaxShield, state.playerShield + 18);
    
    state.log.push({ 
      id: `grd_${state.turn}_${rng()}`, 
      turn: state.turn, 
      actor: 'spieler', 
      text: `${profile.callsign} (Lvl ${profile.level}) geht in Deckung (+28 Energie, +18 Schild, -55 % erlittener Schaden).` 
    });
  }

  // Prüfe Sieg direkt nach Spieleraktion
  if (state.enemy.hp <= 0) {
    state.phase = 'SIEG';
    state.droppedItems = calculateDrops(state.enemy);
    state.log.push({ id: `win_${state.turn}`, turn: state.turn, actor: 'system', text: `${state.enemy.name} wurde bezwungen!` });
    return state;
  }

  // Statuseffekte am Gegner
  const nextEnemyStatuses: ActiveStatus[] = [];
  let enemyFrozen = false;
  for (const st of state.enemyStatuses) {
    if (st.type === 'verbrennen' || st.type === 'schock') {
      state.enemy.hp = Math.max(0, state.enemy.hp - st.potency);
      state.damageDealtTotal += st.potency;
      state.log.push({ id: `est_${state.turn}_${st.type}_${rng()}`, turn: state.turn, actor: 'system', text: `${state.enemy.name} erleidet ${st.potency} Schaden durch ${st.type === 'verbrennen' ? 'Verbrennen' : 'Schock'}.` });
    } else if (st.type === 'frost') enemyFrozen = true;
    if (st.turnsRemaining > 1) nextEnemyStatuses.push({ ...st, turnsRemaining: st.turnsRemaining - 1 });
  }
  state.enemyStatuses = nextEnemyStatuses;

  if (state.enemy.hp <= 0) {
    state.phase = 'SIEG';
    state.droppedItems = calculateDrops(state.enemy);
    state.log.push({ id: `win_dot_${state.turn}`, turn: state.turn, actor: 'system', text: `${state.enemy.name} erliegt den Elementar-Effekten!` });
    return state;
  }

  return state;
}

// --- GEGNER-ZUG ---
export function executeEnemyTurn(
  prevState: CombatState,
  rng: () => number = Math.random
): CombatState {
  if (prevState.phase !== 'SPIELER_ZUG') return prevState;

  let state: CombatState = {
    ...prevState,
    lastEnemyHit: undefined,
    log: [...prevState.log],
  };

  // --- GEGNER-ZUG ---
  const enemyFrozen = state.enemyStatuses.some((s) => s.type === 'frost');
  if (enemyFrozen) {
    state.log.push({ id: `efrz_${state.turn}`, turn: state.turn, actor: 'gegner', text: `${state.enemy.name} ist in Stasis-Kristall eingefroren und setzt diese Runde aus!` });
    state.enemy.telegraphedHeavy = false;
  } else {
    const dodged = rng() * 100 < state.playerDodgeChance;
    if (dodged) {
      state.lastEnemyHit = { damage: 0, dodged: true, label: 'Ausgewichen!' };
      state.log.push({ id: `eddg_${state.turn}`, turn: state.turn, actor: 'gegner', text: `${state.enemy.name} greift an, doch du weichst geschickt aus!` });
      state.enemy.telegraphedHeavy = false;
    } else {
      const suppressed = state.enemyStatuses.some((s) => s.type === 'unterdrueckung');
      const wasTelegraphed = Boolean(state.enemy.telegraphedHeavy);
      let rawEnemyDmg = state.enemy.attack * (wasTelegraphed ? 1.65 : 1);
      if (suppressed) rawEnemyDmg *= 0.72;
      if (rng() * 100 < state.enemy.critChance) rawEnemyDmg *= 1.35;

      const dmgRes = applyDamageToPlayer(state, rawEnemyDmg);
      state.playerHp = dmgRes.hp;
      state.playerShield = dmgRes.shield;
      state.damageTakenTotal += dmgRes.taken;
      state.lastEnemyHit = { damage: dmgRes.taken, dodged: false, label: wasTelegraphed ? 'Schwerer Gegenschlag' : 'Angriff' };
      state.log.push({ id: `ehit_${state.turn}_${rng()}`, turn: state.turn, actor: 'gegner', text: `${state.enemy.name} trifft mit ${wasTelegraphed ? 'Schwerem Schlag' : 'Angriff'} für ${dmgRes.taken} Schaden.` });

      state.enemy.telegraphedHeavy = !wasTelegraphed && (state.enemy.isBoss ? rng() < 0.45 : rng() < 0.22);
      if (state.enemy.telegraphedHeavy) state.log.push({ id: `etel_${state.turn}`, turn: state.turn, actor: 'gegner', text: `Warnung: ${state.enemy.name} lädt für die nächste Runde einen schweren Schlag auf!` });
    }
  }

  // --- SPIELER-REGENERATION & UMWELTKATASTROPHE ---
  const nextPlayerStatuses: ActiveStatus[] = [];
  for (const st of state.playerStatuses) {
    if (st.type === 'regeneration') state.playerHp = Math.min(state.playerMaxHp, state.playerHp + st.potency);
    if (st.turnsRemaining > 1) nextPlayerStatuses.push({ ...st, turnsRemaining: st.turnsRemaining - 1 });
  }
  state.playerStatuses = nextPlayerStatuses;

  if (state.disaster.type !== 'keine' && state.playerHp > 0) {
    const envDmg = Math.max(2, Math.round(state.disaster.damagePerTurn * 0.65));
    const drain = state.disaster.shieldDrainPerTurn;
    if (state.playerShield > 0) state.playerShield = Math.max(0, state.playerShield - drain);
    state.playerHp = Math.max(0, state.playerHp - envDmg);
    state.damageTakenTotal += envDmg;
    state.log.push({ id: `env_${state.turn}_${rng()}`, turn: state.turn, actor: 'umwelt', text: `${state.disaster.name}: -${envDmg} LP${drain > 0 ? ` / -${drain} Schild` : ''}.` });
  }

  // Abklingzeiten herunterzählen
  for (const key of Object.keys(state.cooldowns)) state.cooldowns[key] = Math.max(0, state.cooldowns[key] - 1);

  if (state.playerHp <= 0) {
    state.phase = 'NIEDERLAGE';
    state.log.push({ id: `loss_${state.turn}`, turn: state.turn, actor: 'system', text: 'Dein Licht ist im Gefecht erloschen. William zieht dich aus der Gefahrenzone zurück.' });
    return state;
  }

  state.turn += 1;
  return state;
}