export type ElementType = 'kinetik' | 'solar' | 'arkus' | 'leere' | 'stasis';

export type Rarity =
  | 'gewoehnlich'
  | 'ungewoehnlich'
  | 'selten'
  | 'legendaer'
  | 'exotisch'
  | 'mythisch';

export type WeaponCategory =
  | 'handfeuerwaffe'
  | 'automatikgewehr'
  | 'impulsgewehr'
  | 'scoutgewehr'
  | 'scharfschuetze'
  | 'fusionsgewehr'
  | 'schrotflinte'
  | 'energieschwert'
  | 'bogen'
  | 'granatwerfer'
  | 'raketenwerfer'
  | 'spurengewehr';

export type ArmorSlot = 'helm' | 'brust' | 'arme' | 'beine' | 'artefakt';

export type StatusEffectType =
  | 'verbrennen'
  | 'schock'
  | 'unterdrueckung'
  | 'frost'
  | 'schildbruch'
  | 'regeneration';

export interface WeaponTechnique {
  id: string;
  name: string;
  description: string;
  damageMultiplier: number;
  energyCost: number;
  cooldown: number;
  hitCount: number;
  critBonus: number;
  shieldBreaker: boolean;
  statusEffect?: StatusEffectType;
  statusChance?: number;
}

export interface MythicPerk {
  id: string;
  name: string;
  description: string;
  effectType: 'kettenblitz' | 'lebensraub' | 'solar_nova' | 'stasis_einfrieren' | 'ruestungs_schmelze' | 'ueberladung';
  magnitude: number;
}

export interface Weapon {
  id: string;
  name: string;
  category: WeaponCategory;
  rarity: Rarity;
  element: ElementType;
  attack: number;
  critChance: number;
  critDamage: number;
  armorPen: number;
  lightLevel: number;
  priceAstralMark: number;
  craftableOnly: boolean;
  mythicPerk?: MythicPerk;
  description: string;
  techniques: WeaponTechnique[];
}

export interface Armor {
  id: string;
  name: string;
  slot: ArmorSlot;
  rarity: Rarity;
  element: ElementType;
  hpBonus: number;
  shieldBonus: number;
  defense: number;
  dodgeChance: number;
  lightLevel: number;
  priceAstralMark: number;
  craftableOnly: boolean;
  description: string;
}

export interface Consumable {
  id: string;
  name: string;
  type: 'heiltrank' | 'schildzelle' | 'super_injektor' | 'antidot';
  rarity: Rarity;
  power: number;
  clearsStatus?: boolean;
  priceAstralMark: number;
  description: string;
}

export interface ResourceDef {
  id: string;
  name: string;
  rarity: Rarity;
  sellPrice: number;
  source: 'station' | 'universum' | 'boss';
  description: string;
  usage: string;
  weight: number;
}

export interface Recipe {
  id: string;
  name: string;
  category: 'modul' | 'trank' | 'treibstoff' | 'hyperraum' | 'ruestung' | 'waffe';
  resultType: 'module' | 'consumable' | 'fuel' | 'resource' | 'armor' | 'weapon';
  resultId: string;
  resultAmount: number;
  ingredients: Record<string, number>;
  requiredLevel: number;
  description: string;
}

export interface MentorDef {
  id: string;
  name: string;
  title: string;
  element: ElementType;
  philosophy: string;
}

export interface SkillDef {
  id: string;
  name: string;
  mentorId: string;
  element: ElementType;
  type: 'aktiv' | 'super' | 'passiv';
  energyCost: number;
  cooldown: number;
  powerMultiplier: number;
  healAmount: number;
  shieldRestore: number;
  statusEffect?: StatusEffectType;
  learnCostAstralMark: number;
  requiredLevel: number;
  description: string;
}

export interface QuestDef {
  id: string;
  title: string;
  giver: string;
  category: 'story' | 'kopfgeld' | 'forschung';
  description: string;
  objectiveType:
    | 'station_sectors'
    | 'craft_modules'
    | 'visit_city'
    | 'kill_monsters'
    | 'explore_planets'
    | 'reach_depth'
    | 'craft_items'
    | 'kill_bosses';
  targetCount: number;
  rewardAstralMark: number;
  rewardXp: number;
  rewardFuel?: number;
  rewardWeaponId?: string;
}

export interface PlayerStats {
  kills: number;
  bossKills: number;
  battlesWon: number;
  battlesLost: number;
  damageDealt: number;
  damageTaken: number;
  criticalHits: number;
  planetsExplored: number;
  maxDepthReached: number;
  itemsCrafted: number;
  resourcesGathered: number;
  astralMarkEarned: number;
}

export interface PlayerProfile {
  id: string;
  username: string;
  callsign: string;
  level: number;
  xp: number;
  currentHp: number;
  astralMark: number;
  inventorySlotsUnlocked: number;
  upgradePoints: number;
  fuel: number;
  maxFuel: number;
  awakeningDone: boolean;
  exploredSectors: string[];
  scannedPlanets: string[];
  builtModules: string[];
  activeWeaponId: string;
  ownedWeaponIds: string[];
  equippedArmor: Record<ArmorSlot, string | null>;
  ownedArmorIds: string[];
  resources: Record<string, number>;
  consumables: Record<string, number>;
  learnedSkillIds: string[];
  equippedSkillIds: string[];
  completedQuestIds: string[];
  currentUniverseDepth?: number;
  currentSectorOffset?: number;
  stats: PlayerStats;
  updatedAt: string;
}

export interface LeaderboardEntry {
  id: string;
  callsign: string;
  level: number;
  lightLevel: number;
  kills: number;
  bossKills: number;
  maxDepthReached: number;
  damageDealt: number;
  isNpc?: boolean;
}

export interface MarketListing {
  id: string;
  sellerId: string;
  sellerCallsign: string;
  itemType: 'weapon' | 'armor' | 'resource' | 'consumable';
  itemId: string;
  itemName: string;
  rarity: Rarity;
  amount: number;
  priceAstralMark: number;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  authorId: string;
  callsign: string;
  lightLevel: number;
  text: string;
  createdAt: string;
}

export interface ForumReply {
  id: string;
  authorId: string;
  callsign: string;
  text: string;
  createdAt: string;
}

export interface ForumPost {
  id: string;
  authorId: string;
  callsign: string;
  category: 'Strategie' | 'Handel' | 'Universum' | 'Weltgeschehen';
  title: string;
  body: string;
  replies: ForumReply[];
  createdAt: string;
}

export type DisasterType =
  | 'keine'
  | 'solarsturm'
  | 'ionengewitter'
  | 'kryo_orkan'
  | 'gravitationsriss'
  | 'leere_beben';

export interface EnvironmentalDisaster {
  type: DisasterType;
  name: string;
  description: string;
  damagePerTurn: number;
  favoredElement: ElementType;
  shieldDrainPerTurn: number;
}

export interface Planet {
  id: string;
  seed: number;
  name: string;
  systemName: string;
  starType: string;
  depth: number;
  biome: string;
  atmosphere: string;
  gravityG: number;
  dominantLifeform: string;
  fuelCost: number;
  disaster: EnvironmentalDisaster;
  resourceIds: string[];
  dangerLabel: string;
}

export interface MonsterEnemy {
  id: string;
  name: string;
  faction: string;
  lifeform: string;
  element: ElementType;
  shieldElement?: ElementType;
  isBoss: boolean;
  depth: number;
  maxHp: number;
  hp: number;
  maxShield: number;
  shield: number;
  attack: number;
  defense: number;
  critChance: number;
  telegraphedHeavy?: boolean;
  rewardAstralMark: number;
  rewardXp: number;
  lootResourceIds: string[];
  dropPool: Record<string, number>; // NEU: z.B. { 'helium_3': 5, 'stern_titan': 1 }
}

export type SurfaceTileType =
  | 'landezone'
  | 'ebene'
  | 'fels'
  | 'ressource'
  | 'wrack'
  | 'anomalie'
  | 'gefahrenzone';

export interface SurfaceTile {
  x: number;
  y: number;
  terrain: SurfaceTileType;
  label: string;
  elevation: number;
  discovered: boolean;
  cleared: boolean;
  passable: boolean;
  isBossLair?: boolean;
  resourceId?: string;
}

export interface PlanetSurfaceState {
  planet: Planet;
  width: number;
  height: number;
  playerX: number;
  playerY: number;
  stepsTaken: number;
  tiles: SurfaceTile[];
}