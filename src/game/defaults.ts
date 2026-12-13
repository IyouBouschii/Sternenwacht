import { STARTER_WEAPON } from './catalog.ts';
import type { PlayerProfile } from './types.ts';

export function createStarterProfile(
  id: string,
  username: string,
  callsign: string
): PlayerProfile {
  return {
    id,
    username,
    callsign,
    level: 1,
    xp: 0,
    currentHp: 140,
    astralMark: 120,
    inventorySlotsUnlocked: 5, // Startet mit 5 Slots
    upgradePoints: 0, // Startet mit 0 Erweiterungspunkten
    fuel: 30,
    maxFuel: 160,
    awakeningDone: false,
    exploredSectors: [],
    scannedPlanets: [],
    builtModules: [],
    activeWeaponId: STARTER_WEAPON.id,
    ownedWeaponIds: [STARTER_WEAPON.id],
    equippedArmor: {
      helm: null,
      brust: null,
      arme: null,
      beine: null,
      artefakt: null,
    },
    ownedArmorIds: [],
    resources: {
      titan_schrott: 1,
      enhancement_core: 5, // TEST
      enhancement_prism: 2, // TEST
      ascendant_shard: 1, // TEST
      ascendant_alloy: 1, // TEST
      exotic_cipher: 1, // TEST
      spoils_of_conquest: 1, // TEST
      deepsight_harmonizer: 1, // TEST
      strange_coins: 1, // TEST
    },
    consumables: {
      trank_klein: 2,
    },
    learnedSkillIds: ['skill_basisschlag'],
    equippedSkillIds: ['skill_basisschlag'],
    completedQuestIds: [],
    currentUniverseDepth: 1,
    currentSectorOffset: 0,
    stats: {
      kills: 0,
      bossKills: 0,
      battlesWon: 0,
      battlesLost: 0,
      damageDealt: 0,
      damageTaken: 0,
      criticalHits: 0,
      planetsExplored: 0,
      maxDepthReached: 1,
      itemsCrafted: 0,
      resourcesGathered: 1,
      astralMarkEarned: 120,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function createDemoAwakenedProfile(): PlayerProfile {
  const base = createStarterProfile('demo_hueter', 'test_hueter', 'Astra-Vanguard');
  return {
    ...base,
    level: 2,
    currentHp: 164,
    astralMark: 650,
    fuel: 65,
    awakeningDone: false,
    exploredSectors: ['kryo_kammer', 'reaktor_gang'],
    builtModules: ['modul_antrieb', 'modul_huelle'],
    resources: {
      titan_schrott: 3,
      quanten_kabel: 4,
      plasma_zelle: 3,
      nav_fragment: 2,
      helium_3: 4,
      aether_kraeuter: 4,
      aether_kristall: 2,
    },
    consumables: {
      trank_klein: 3,
      schild_zelle: 1,
    },
    learnedSkillIds: ['skill_basisschlag', 'skill_solar_granate'],
    equippedSkillIds: ['skill_basisschlag', 'skill_solar_granate'],
  };
}