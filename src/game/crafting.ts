import {
  HYPERDRIVE_MODULE_ID,
  ORBITAL_SCANNER_MODULE_ID,
  PROLOGUE_MODULES,
  RECIPE_CATALOG,
  getArmorById,
  getResourceById,
  getWeaponById,
} from './catalog.ts';
import type { ArmorSlot, PlayerProfile, Recipe } from './types.ts';

export interface EffectiveStats {
  maxHp: number;
  maxShield: number;
  attack: number;
  defense: number;
  critChance: number;
  critDamage: number;
  armorPen: number;
  dodgeChance: number;
  lightLevel: number;
}

export function xpRequiredForLevel(level: number): number {
  return Math.round(100 * Math.pow(level, 1.35));
}

export function applyXpAndLevelUps(profile: PlayerProfile, gainedXp: number): PlayerProfile {
  let level = profile.level;
  let xp = profile.xp + Math.max(0, gainedXp);
  while (xp >= xpRequiredForLevel(level)) {
    xp -= xpRequiredForLevel(level);
    level += 1;
  }
  return { ...profile, level, xp };
}

export function computeEffectiveStats(profile: PlayerProfile): EffectiveStats {
  const activeWeapon = getWeaponById(profile.activeWeaponId);
  const slots: ArmorSlot[] = ['helm', 'brust', 'arme', 'beine', 'artefakt'];

  let hpBonus = 0;
  let shieldBonus = 0;
  let defense = 4 + profile.level * 2;
  let dodgeChance = 3;
  let armorLightSum = 0;
  let equippedCount = 0;

  for (const slot of slots) {
    const armor = getArmorById(profile.equippedArmor[slot]);
    if (armor) {
      hpBonus += armor.hpBonus;
      shieldBonus += armor.shieldBonus;
      defense += armor.defense;
      dodgeChance += armor.dodgeChance;
      armorLightSum += armor.lightLevel;
      equippedCount += 1;
    }
  }

  const avgArmorLight = equippedCount > 0 ? armorLightSum / 5 : 40;
  const lightLevel = Math.round(
    activeWeapon.lightLevel * 0.45 + avgArmorLight * 0.45 + profile.level * 18
  );

  return {
    maxHp: 140 + (profile.level - 1) * 24 + hpBonus,
    maxShield: 65 + (profile.level - 1) * 12 + shieldBonus,
    attack: activeWeapon.attack + (profile.level - 1) * 4,
    defense,
    critChance: Math.min(75, activeWeapon.critChance + Math.floor(profile.level * 0.5)),
    critDamage: activeWeapon.critDamage,
    armorPen: activeWeapon.armorPen,
    dodgeChance: Math.min(45, dodgeChance),
    lightLevel,
  };
}

export function canCraftRecipe(
  profile: PlayerProfile,
  recipe: Recipe
): { ok: boolean; reason?: string } {
  if (profile.level < recipe.requiredLevel) {
    return { ok: false, reason: `Benötigt Stufe ${recipe.requiredLevel}` };
  }
  if (recipe.resultType === 'module' && profile.builtModules.includes(recipe.resultId)) {
    return { ok: false, reason: 'Schiffsmodul bereits gebaut' };
  }
  if (recipe.resultType === 'weapon' && profile.ownedWeaponIds.includes(recipe.resultId)) {
    return { ok: false, reason: 'Waffe bereits im Arsenal' };
  }
  if (recipe.resultType === 'armor' && profile.ownedArmorIds.includes(recipe.resultId)) {
    return { ok: false, reason: 'Rüstung bereits im Besitz' };
  }
  for (const [resId, needed] of Object.entries(recipe.ingredients)) {
    const have = profile.resources[resId] ?? 0;
    if (have < needed) {
      const def = getResourceById(resId);
      return {
        ok: false,
        reason: `Es fehlt: ${def?.name ?? resId} (${have}/${needed})`,
      };
    }
  }
  return { ok: true };
}

export function applyCraftRecipe(
  profile: PlayerProfile,
  recipeId: string
): { ok: boolean; message: string; profile: PlayerProfile } {
  const recipe = RECIPE_CATALOG.find((r) => r.id === recipeId);
  if (!recipe) {
    return { ok: false, message: 'Rezept nicht gefunden.', profile };
  }

  const check = canCraftRecipe(profile, recipe);
  if (!check.ok) {
    return { ok: false, message: check.reason ?? 'Herstellung nicht möglich.', profile };
  }

  const nextResources = { ...profile.resources };
  for (const [resId, needed] of Object.entries(recipe.ingredients)) {
    nextResources[resId] = Math.max(0, (nextResources[resId] ?? 0) - needed);
  }

  let next: PlayerProfile = {
    ...profile,
    resources: nextResources,
    stats: {
      ...profile.stats,
      itemsCrafted: profile.stats.itemsCrafted + 1,
    },
    updatedAt: new Date().toISOString(),
  };

  if (recipe.resultType === 'module') {
    next.builtModules = [...next.builtModules, recipe.resultId];
    return { ok: true, message: `${recipe.name} abgeschlossen!`, profile: next };
  }

  if (recipe.resultType === 'fuel') {
    next.fuel = Math.min(next.maxFuel, next.fuel + recipe.resultAmount);
    return {
      ok: true,
      message: `+${recipe.resultAmount} Treibstoff hergestellt.`,
      profile: next,
    };
  }

  if (recipe.resultType === 'consumable') {
    next.consumables = {
      ...next.consumables,
      [recipe.resultId]: (next.consumables[recipe.resultId] ?? 0) + recipe.resultAmount,
    };
    return {
      ok: true,
      message: `${recipe.resultAmount}x ${recipe.name} hergestellt.`,
      profile: next,
    };
  }

  if (recipe.resultType === 'resource') {
    next.resources = {
      ...next.resources,
      [recipe.resultId]: (next.resources[recipe.resultId] ?? 0) + recipe.resultAmount,
    };
    return {
      ok: true,
      message: `${recipe.resultAmount}x ${getResourceById(recipe.resultId)?.name ?? recipe.name} hergestellt.`,
      profile: next,
    };
  }

  if (recipe.resultType === 'weapon') {
    next.ownedWeaponIds = [...next.ownedWeaponIds, recipe.resultId];
    next.activeWeaponId = recipe.resultId;
    return {
      ok: true,
      message: `Mythische Waffe geschmiedet: ${recipe.name}!`,
      profile: next,
    };
  }

  if (recipe.resultType === 'armor') {
    next.ownedArmorIds = [...next.ownedArmorIds, recipe.resultId];
    const armor = getArmorById(recipe.resultId);
    if (armor) {
      next.equippedArmor = {
        ...next.equippedArmor,
        [armor.slot]: armor.id,
      };
    }
    return {
      ok: true,
      message: `Rüstung geschmiedet & ausgerüstet: ${recipe.name}!`,
      profile: next,
    };
  }

  return { ok: false, message: 'Unbekannter Rezept-Typ.', profile };
}

export function sellResourceForAstralMark(
  profile: PlayerProfile,
  resourceId: string,
  amount: number
): { ok: boolean; gained: number; message: string; profile: PlayerProfile } {
  const def = getResourceById(resourceId);
  const qty = Math.floor(amount);
  if (!def || qty <= 0) {
    return { ok: false, gained: 0, message: 'Ungültige Verkaufsmenge.', profile };
  }
  const owned = profile.resources[resourceId] ?? 0;
  if (owned < qty) {
    return { ok: false, gained: 0, message: 'Nicht genügend Rohstoffe im Lager.', profile };
  }

  const gained = def.sellPrice * qty;
  const nextProfile: PlayerProfile = {
    ...profile,
    astralMark: profile.astralMark + gained,
    resources: {
      ...profile.resources,
      [resourceId]: owned - qty,
    },
    stats: {
      ...profile.stats,
      astralMarkEarned: profile.stats.astralMarkEarned + gained,
    },
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    gained,
    message: `${qty}x ${def.name} für ${gained} Astral-Mark verkauft.`,
    profile: nextProfile,
  };
}

export function isShipRepaired(profile: PlayerProfile): boolean {
  return PROLOGUE_MODULES.every((m) => profile.builtModules.includes(m.id));
}

export function hasOrbitalScannerInstalled(profile: PlayerProfile): boolean {
  return profile.builtModules.includes(ORBITAL_SCANNER_MODULE_ID);
}

export function hasHyperdriveInstalled(profile: PlayerProfile): boolean {
  return profile.builtModules.includes(HYPERDRIVE_MODULE_ID);
}

export function getHypercellCount(profile: PlayerProfile): number {
  return Math.max(0, profile.resources.hyperraum_zelle ?? 0);
}

export function getUnlockedUniverseDepth(profile: PlayerProfile): number {
  return Math.max(1, profile.stats.maxDepthReached || 1);
}

export function getCurrentUniversePosition(profile: PlayerProfile): {
  depth: number;
  sectorOffset: number;
} {
  const unlocked = getUnlockedUniverseDepth(profile);
  const rawDepth = profile.currentUniverseDepth ?? unlocked;
  const depth = Math.max(1, Math.min(unlocked, Math.floor(rawDepth)));
  const sectorOffset = Math.max(0, Math.floor(profile.currentSectorOffset ?? 0));
  return { depth, sectorOffset };
}

export function canScanNeighborSystem(profile: PlayerProfile): {
  ok: boolean;
  reason?: string;
} {
  if (!hasOrbitalScannerInstalled(profile)) {
    return {
      ok: false,
      reason:
        'Fehlendes Schiffsmodul: Orbitaler Scanner. Du kannst benachbarte Systeme nicht scannen.',
    };
  }
  return { ok: true };
}

export function canTravelToSystem(profile: PlayerProfile): {
  ok: boolean;
  reason?: string;
} {
  if (!hasHyperdriveInstalled(profile) || getHypercellCount(profile) < 1) {
    return {
      ok: false,
      reason: 'Ohne Hyperraumantrieb und Hyperraumzelle bist du in diesem System gefangen.',
    };
  }
  return { ok: true };
}

export function isSystemPrisonZone(profile: PlayerProfile): {
  isPrison: boolean;
  missingModules: string[];
} {
  const missingModules: string[] = [];
  if (!hasOrbitalScannerInstalled(profile)) missingModules.push('Orbitaler Scanner');
  if (!hasHyperdriveInstalled(profile)) missingModules.push('Hyperraumantrieb MK-I');
  if (getHypercellCount(profile) < 1) missingModules.push('Hyperraumzelle');
  return {
    isPrison: !canTravelToSystem(profile).ok,
    missingModules,
  };
}

export function canPerformHyperjump(profile: PlayerProfile): {
  ok: boolean;
  nextDepth: number;
  reason?: string;
} {
  const currentUnlocked = getUnlockedUniverseDepth(profile);
  const nextDepth = currentUnlocked + 1;
  const travel = canTravelToSystem(profile);
  if (!travel.ok) {
    return {
      ok: false,
      nextDepth,
      reason: travel.reason,
    };
  }
  return { ok: true, nextDepth };
}

export function applySystemTravel(
  profile: PlayerProfile,
  targetDepth: number,
  targetSectorOffset: number
): {
  ok: boolean;
  message: string;
  profile: PlayerProfile;
} {
  const unlocked = getUnlockedUniverseDepth(profile);
  const safeDepth = Math.floor(targetDepth);
  const safeOffset = Math.max(0, Math.floor(targetSectorOffset));
  const current = getCurrentUniversePosition(profile);

  if (safeDepth < 1 || safeDepth > unlocked) {
    return {
      ok: false,
      message: 'Diese Gefahrenstufe wurde noch nicht über einen Hyperraum-Sprung freigeschaltet.',
      profile,
    };
  }

  if (safeDepth === current.depth && safeOffset === current.sectorOffset) {
    return {
      ok: false,
      message: 'Du befindest dich bereits in diesem Sternensystem.',
      profile,
    };
  }

  if (safeOffset !== current.sectorOffset && safeOffset > 0 && !hasOrbitalScannerInstalled(profile)) {
    return {
      ok: false,
      message:
        'Fehlendes Schiffsmodul: Orbitaler Scanner. Du kannst benachbarte Systeme nicht scannen.',
      profile,
    };
  }

  const travelCheck = canTravelToSystem(profile);
  if (!travelCheck.ok) {
    return {
      ok: false,
      message: travelCheck.reason ?? 'Ohne Hyperraumantrieb und Hyperraumzelle bist du in diesem System gefangen.',
      profile,
    };
  }

  const nextResources = {
    ...profile.resources,
    hyperraum_zelle: Math.max(0, getHypercellCount(profile) - 1),
  };

  const nextProfile: PlayerProfile = {
    ...profile,
    resources: nextResources,
    currentUniverseDepth: safeDepth,
    currentSectorOffset: safeOffset,
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    message: `Hyperraum-Reise abgeschlossen! Sternensystem auf Gefahrenstufe ${safeDepth} (Sektor #${safeOffset + 1}) erreicht.`,
    profile: nextProfile,
  };
}

export function applyHyperjump(profile: PlayerProfile): {
  ok: boolean;
  newDepth: number;
  message: string;
  profile: PlayerProfile;
} {
  const check = canPerformHyperjump(profile);
  if (!check.ok) {
    return {
      ok: false,
      newDepth: getUnlockedUniverseDepth(profile),
      message: check.reason ?? 'Ohne Hyperraumantrieb und Hyperraumzelle bist du in diesem System gefangen.',
      profile,
    };
  }

  const nextResources = {
    ...profile.resources,
    hyperraum_zelle: Math.max(0, getHypercellCount(profile) - 1),
  };

  const nextProfile: PlayerProfile = {
    ...profile,
    resources: nextResources,
    currentUniverseDepth: check.nextDepth,
    currentSectorOffset: 0,
    stats: {
      ...profile.stats,
      maxDepthReached: check.nextDepth,
    },
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    newDepth: check.nextDepth,
    message: `Hyperraum-Sprung erfolgreich! Gefahrenstufe ${check.nextDepth} im Universum freigeschaltet.`,
    profile: nextProfile,
  };
}

