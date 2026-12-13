import type {
  DisasterType,
  ElementType,
  EnvironmentalDisaster,
  MonsterEnemy,
  Planet,
  PlanetSurfaceState,
  SurfaceTile,
  SurfaceTileType,
} from './types.ts';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR_TYPES = [
  'Goldener Hauptreihenstern', 'Blauer Überriese', 'Roter Zwerg', 'Binärstern-System',
  'Pulsar-Leuchtfeuer', 'Schwarzes Loch-Rand', 'Roter Riese', 'Weißer Zwerg',
  'Neutronenstern', 'Gelber Zwerg', 'Orangener Zwerg', 'Brauner Zwerg',
  'Blauer Riese', 'Roter Überriese', 'Kohlenstoffstern', 'Wolf-Rayet-Stern',
  'Doppelstern-System', 'Dreifachstern-System', 'Magnetar', 'Quasar-Kern',
  'Supernova-Überrest', 'T-Tauri-Stern', 'Sternhaufen-Kern', 'Hyperriese',
  'Protostern', 'Dunkler Stern', 'Antimaterie-Sonne', 'Quanten-Stern',
];

const SYSTEM_PREFIXES = [
  'Aether', 'Vesper', 'Kaelon', 'Solari', 'Nyx', 'Hyperion', 'Orionis', 'Lyra',
  'Thalassa', 'Drakonis', 'Zephyra', 'Astron', 'Kriyos', 'Ignis', 'Umbra', 'Chronos',
  'Vortex', 'Aegis', 'Titan', 'Oberon', 'Erebus', 'Kepler', 'Morrow', 'Oasis',
  'Helios', 'Pandora', 'Proteus', 'Xenon', 'Avalon', 'Boreas', 'Calypso', 'Dune',
  'Eos', 'Astra', 'Caelum', 'Draco', 'Echo', 'Fenix', 'Gaia', 'Haven',
  'Icarus', 'Jade', 'Karma', 'Lumen', 'Mira', 'Nebula', 'Pax', 'Quasar',
  'Rhea', 'Sirius', 'Talon', 'Ursa', 'Vega', 'Wraith', 'Xylo', 'Ymir',
  'Zenith', 'Bane', 'Cinder', 'Dawn', 'Ember', 'Frost', 'Gale', 'Halo',
  'Inferno', 'Jolt', 'Kite', 'Lark', 'Mist', 'Onyx', 'Pulse', 'Quill',
  'Rune', 'Storm', 'Thorn', 'Ultra', 'Void', 'Wild', 'Xerox', 'Yield',
  'Zion', 'Amber', 'Blaze', 'Crest', 'Drift', 'Edge', 'Flint', 'Glow',
  'Haze', 'Iron', 'Jewel', 'Keen', 'Lush', 'Myth', 'Neon', 'Opal'
];

const SYSTEM_SUFFIXES = [
  'Nexus', 'Sektor', 'Abgrund', 'Weite', 'Horizont', 'Zirkel', 'Bogen', 'Krone', 'Riff', 'Kern',
  'Prime', 'Major', 'Minor', 'Point', 'Base', 'Field', 'Ridge', 'Peak', 'Valley', 'Crater',
  'Basin', 'Plateau', 'Mesa', 'Dune', 'Shore', 'Coast', 'Bay', 'Gulf', 'Sea', 'Ocean',
  'Forest', 'Jungle', 'Grove', 'Thicket', 'Wood', 'Marsh', 'Swamp', 'Bog', 'Fen', 'Mire',
  'Glacier', 'Ice', 'Snow', 'Frost', 'Chill', 'Freeze', 'Blizzard', 'Storm', 'Tempest', 'Cyclone',
  'Ash', 'Ember', 'Flame', 'Blaze', 'Inferno', 'Magma', 'Lava', 'Cinder', 'Smoke', 'Fume',
  'Dust', 'Sand', 'Grit', 'Stone', 'Rock', 'Boulder', 'Cliff', 'Crag', 'Tor', 'Pike',
  'Wind', 'Gale', 'Breeze', 'Zephyr', 'Current', 'Flow', 'Stream', 'River', 'Brook', 'Spring',
  'Light', 'Glow', 'Shine', 'Beam', 'Ray', 'Spark', 'Flash', 'Gleam', 'Luster', 'Brilliance',
  'Dark', 'Shadow', 'Shade', 'Gloom', 'Dusk', 'Dawn', 'Twilight', 'Midnight', 'Eclipse', 'Umbra'
];

const PLANET_PREFIXES = [
  'Terra', 'Nova', 'Aegis', 'Zephyr', 'Titan', 'Oberon', 'Erebus', 'Kepler',
  'Vesper', 'Ignis', 'Umbra', 'Krios', 'Morrow', 'Oasis', 'Helios', 'Nyx',
  'Pandora', 'Proteus', 'Xenon', 'Avalon', 'Boreas', 'Calypso', 'Dune', 'Eos',
  'Astra', 'Caelum', 'Draco', 'Echo', 'Fenix', 'Gaia', 'Haven', 'Icarus',
  'Jade', 'Karma', 'Lumen', 'Mira', 'Nebula', 'Orion', 'Pax', 'Quasar',
  'Rhea', 'Sirius', 'Talon', 'Ursa', 'Vega', 'Wraith', 'Xylo', 'Ymir',
  'Zenith', 'Aether', 'Bane', 'Cinder', 'Dawn', 'Ember', 'Frost', 'Gale',
  'Halo', 'Inferno', 'Jolt', 'Kite', 'Lark', 'Mist', 'Nova', 'Onyx',
  'Pulse', 'Quill', 'Rune', 'Storm', 'Thorn', 'Ultra', 'Void', 'Wild',
  'Xerox', 'Yield', 'Zion', 'Amber', 'Blaze', 'Crest', 'Drift', 'Edge',
  'Flint', 'Glow', 'Haze', 'Iron', 'Jewel', 'Keen', 'Lush', 'Myth',
  'Neon', 'Opal', 'Prism', 'Quartz', 'Rust', 'Sage', 'Tide', 'Unity',
  'Valor', 'Wisp', 'Xeno', 'Yonder', 'Zeal', 'Arc', 'Bolt', 'Core'
];

const PLANET_SUFFIXES = [
  'Prime', 'Secundus', 'Minoris', 'Majoris', 'IV', 'VII', 'IX', 'Alpha', 'Beta', 'Gamma', 
  'Delta', 'Outpost', 'Haven', 'Reach', 'Spire', 'Deep', 'Cradle', 'Expanse', 'Rift', 'Vale',
  'Major', 'Minor', 'Nexus', 'Point', 'Base', 'Field', 'Ridge', 'Peak', 'Valley', 'Crater',
  'Basin', 'Plateau', 'Mesa', 'Dune', 'Shore', 'Coast', 'Bay', 'Gulf', 'Sea', 'Ocean',
  'Forest', 'Jungle', 'Grove', 'Thicket', 'Wood', 'Marsh', 'Swamp', 'Bog', 'Fen', 'Mire',
  'Glacier', 'Ice', 'Snow', 'Frost', 'Chill', 'Freeze', 'Blizzard', 'Storm', 'Tempest', 'Cyclone',
  'Ash', 'Ember', 'Flame', 'Blaze', 'Inferno', 'Magma', 'Lava', 'Cinder', 'Smoke', 'Fume',
  'Dust', 'Sand', 'Grit', 'Stone', 'Rock', 'Boulder', 'Cliff', 'Crag', 'Tor', 'Pike',
  'Wind', 'Gale', 'Breeze', 'Zephyr', 'Current', 'Flow', 'Stream', 'River', 'Brook', 'Spring',
  'Light', 'Glow', 'Shine', 'Beam', 'Ray', 'Spark', 'Flash', 'Gleam', 'Luster', 'Brilliance',
  'Dark', 'Shadow', 'Shade', 'Gloom', 'Dusk', 'Dawn', 'Twilight', 'Midnight', 'Eclipse', 'Umbra'
];

const PLANET_BIOMES = [
  { name: 'Verbrannte Aschewüste', element: 'solar' as ElementType, resources: ['solar_asche', 'stern_titan', 'helium_3'] },
  { name: 'Kryo-Kristallgletscher', element: 'stasis' as ElementType, resources: ['stasis_splitter', 'helium_3', 'aether_kristall'] },
  { name: 'Ionisiertes Sturmmeer', element: 'arkus' as ElementType, resources: ['arkus_kondensat', 'aether_kristall', 'stern_titan'] },
  { name: 'Leere-Korallenriff', element: 'leere' as ElementType, resources: ['leere_essenz', 'aether_kraeuter', 'dunkle_materie'] },
  { name: 'Biolumineszenter Urwald', element: 'kinetik' as ElementType, resources: ['aether_kraeuter', 'helium_3', 'aether_kristall'] },
  { name: 'Uralte Maschinenwelt', element: 'arkus' as ElementType, resources: ['stern_titan', 'arkus_kondensat', 'dunkle_materie'] },
  { name: 'Schwebende Obsidian-Inseln', element: 'leere' as ElementType, resources: ['leere_essenz', 'stern_titan', 'solar_asche'] },
];

const ATMOSPHERES = [
  'Dünner Sauerstoff-Stickstoff-Schleier',
  'Dichtes Methan-Neon-Gemisch',
  'Elektrisch geladene Argon-Schicht',
  'Kristalliner Eisnebel',
  'Atembare Terra-Atmosphäre',
  'Ionisiertes Plasma-Dunstfeld',
];

const LIFEFORMS = [
  { name: 'Silizium-Bestien', faction: 'Wilder Schwarm' },
  { name: 'Vex-Zeitkonstrukte', faction: 'Vex-Kollektiv' },
  { name: 'Kabal-Sturmtrupps', faction: 'Rote Legion' },
  { name: 'Schar-Brutkulte', faction: 'Dunkle Schar' },
  { name: 'Gefallene Äther-Piraten', faction: 'Haus des Zwielichts' },
  { name: 'Kristall-Golems', faction: 'Stasis-Wächter' },
  { name: 'Besessene Schatten', faction: 'Abgrund-Riss' },
];

const LIFE_FORM_NAMES: Record<string, string[]> = {
  'Silizium-Bestien': ['Kristall-Läufer', 'Scherben-Bestie', 'Kies-Kriecher', 'Silikat-Wächter'],
  'Vex-Zeitkonstrukte': ['Zeit-Späher', 'Bronze-Konstrukt', 'Chronos-Wächter', 'Datensammler'],
  'Kabal-Sturmtrupps': ['Sturm-Soldat', 'Legionär', 'Schildträger', 'Blutwache'],
  'Schar-Brutkulte': ['Brut-Kultist', 'Knochen-Priester', 'Akolyth', 'Dunkel-Jäger'],
  'Gefallene Äther-Piraten': ['Äther-Pirat', 'Plünderer', 'Klingen-Schwinger', 'Korsar'],
  'Kristall-Golems': ['Eis-Golem', 'Obsidian-Wächter', 'Frost-Koloss', 'Stasis-Kern'],
  'Besessene Schatten': ['Schatten-Wächter', 'Leeren-Klinge', 'Umbra-Diener', 'Dunkel-Riss'],
  'Stations-Drohne': ['Sicherheits-Drohne', 'Wartungs-Einheit', 'Aegis-Wächter', 'Schutz-Drohne'],
};

const BOSS_NAMES: Record<string, string[]> = {
  'Silizium-Bestien': ['Silizium-Titan', 'Scherben-Königin', 'Kristall-Archon'],
  'Vex-Zeitkonstrukte': ['Vex-Overlord', 'Zeit-Knoten', 'Chronos-Primus'],
  'Kabal-Sturmtrupps': ['Legions-Fürst', 'Blut-General', 'Kabal-Tyrann'],
  'Schar-Brutkulte': ['Brut-Lord', 'Knochen-Zar', 'Schar-Hohepriester'],
  'Gefallene Äther-Piraten': ['Piraten-König', 'Äther-Kapitän', 'Korsaren-Fürst'],
  'Kristall-Golems': ['Gletscher-Koloss', 'Obsidian-Titan', 'Eis-Archon'],
  'Besessene Schatten': ['Schatten-Fürst', 'Umbra-Overlord', 'Leeren-Archon'],
  'Stations-Drohne': ['Schwere Wartungs-Drohne', 'Aegis-Kommandant'],
};

const DISASTERS: Record<DisasterType, Omit<EnvironmentalDisaster, 'damagePerTurn' | 'shieldDrainPerTurn'>> = {
  keine: { type: 'keine', name: 'Stabile Atmosphäre', description: 'Keine aktiven Umweltkatastrophen gemeldet.', favoredElement: 'kinetik' },
  solarsturm: { type: 'solarsturm', name: 'Heftiger Solarsturm', description: 'Sonneneruptionen versengen ungeschützte Kämpfer jede Runde.', favoredElement: 'solar' },
  ionengewitter: { type: 'ionengewitter', name: 'Arkus-Ionengewitter', description: 'Elektromagnetische Blitze entladen Energieschilde pro Runde.', favoredElement: 'arkus' },
  kryo_orkan: { type: 'kryo_orkan', name: 'Kryo-Kälteorkan', description: 'Eisige Böen verursachen Frostschaden in jeder Kampfrunde.', favoredElement: 'stasis' },
  gravitationsriss: { type: 'gravitationsriss', name: 'Gravitations-Anomalie', description: 'Schwankende Schwerkraft belastet Körper und Schilde zugleich.', favoredElement: 'kinetik' },
  leere_beben: { type: 'leere_beben', name: 'Leere-Tektonikbeben', description: 'Dunkle Risse im Boden schwächen alle Kämpfer kontinuierlich.', favoredElement: 'leere' },
};

export interface StarSystem {
  id: string;
  name: string;
  starType: string;
  depth: number;
  coordinates: string;
  planets: Planet[];
}

export function getDangerLabel(depth: number): string {
  if (depth <= 2) return `Stufe ${depth} · Äußerer Rand`;
  if (depth <= 5) return `Stufe ${depth} · Gefahrenzone`;
  if (depth <= 12) return `Stufe ${depth} · Tiefer Sektor`;
  if (depth <= 30) return `Stufe ${depth} · Verfluchte Weite`;
  return `Stufe ${depth} · Unendlicher Abgrund`;
}

export function generateStarSystem(depthInput: number, sectorOffset = 0, username: string = 'default'): StarSystem {
  const depth = Math.max(1, Math.floor(depthInput));
  let playerHash = 0;
  for (let i = 0; i < username.length; i++) {
    playerHash = (playerHash << 5) - playerHash + username.charCodeAt(i);
    playerHash |= 0; 
  }

  const systemSeed = (depth * 7919 + sectorOffset * 104729 + 4242) ^ Math.abs(playerHash);
  const rng = mulberry32(systemSeed);

  const prefix = SYSTEM_PREFIXES[Math.floor(rng() * SYSTEM_PREFIXES.length)];
  const suffix = SYSTEM_SUFFIXES[Math.floor(rng() * SYSTEM_SUFFIXES.length)];
  const starType = STAR_TYPES[Math.floor(rng() * STAR_TYPES.length)];
  const systemName = `${prefix}-${suffix} ${depth}`;
  const coordA = Math.floor(rng() * 900 + 100);
  const coordB = Math.floor(rng() * 900 + 100);
  const coordinates = `${coordA}.${depth}.${coordB}`;

  const planetCount = 3 + Math.floor(rng() * 8);
  const planets: Planet[] = [];
  const disasterKeys: DisasterType[] = ['keine', 'solarsturm', 'ionengewitter', 'kryo_orkan', 'gravitationsriss', 'leere_beben'];

  for (let i = 0; i < planetCount; i++) {
    const planetSeed = systemSeed + (i + 1) * 31337;
    const prng = mulberry32(planetSeed);
    prng(); prng(); prng();
    const biome = PLANET_BIOMES[(Math.floor(prng() * PLANET_BIOMES.length) + i) % PLANET_BIOMES.length];
    const lifeform = LIFEFORMS[(Math.floor(prng() * LIFEFORMS.length) + i * 2) % LIFEFORMS.length];
    const atmosphere = ATMOSPHERES[Math.floor(prng() * ATMOSPHERES.length)];
    const gravityG = Number((0.45 + prng() * 1.45).toFixed(2));

    const disasterIdx = depth === 1 && prng() < 0.55 ? 0 : Math.floor(prng() * disasterKeys.length);
    const disasterKey = disasterKeys[disasterIdx];
    const baseDisaster = DISASTERS[disasterKey];

    const disasterDamage = disasterKey === 'keine' ? 0 : Math.round(6 + depth * 3.5);
    const shieldDrain = disasterKey === 'ionengewitter' || disasterKey === 'gravitationsriss' ? Math.round(8 + depth * 3) : disasterKey === 'keine' ? 0 : Math.round(3 + depth * 1.5);

    const planetResources = [...biome.resources];
    if (depth >= 4 && !planetResources.includes('dunkle_materie')) planetResources.push('dunkle_materie');
    if (depth >= 8 && !planetResources.includes('mythisches_relikt')) planetResources.push('mythisches_relikt');

    const fuelCost = Math.min(45, 6 + Math.floor(depth * 0.9) + i * 2);

    const pPrefix = PLANET_PREFIXES[Math.floor(prng() * PLANET_PREFIXES.length)];
    const pSuffix = PLANET_SUFFIXES[Math.floor(prng() * PLANET_SUFFIXES.length)];
    const planetName = `${pPrefix}-${pSuffix}`;

    planets.push({
      id: `planet_${depth}_${sectorOffset}_${i}`,
      seed: planetSeed,
      name: planetName,
      systemName,
      starType,
      depth,
      biome: biome.name,
      atmosphere,
      gravityG,
      dominantLifeform: lifeform.name,
      fuelCost,
      disaster: { ...baseDisaster, damagePerTurn: disasterDamage, shieldDrainPerTurn: shieldDrain },
      resourceIds: planetResources,
      dangerLabel: getDangerLabel(depth),
    });
  }

  return {
    id: `sys_${depth}_${sectorOffset}`,
    name: systemName,
    starType,
    depth,
    coordinates,
    planets,
  };
}

export function generateMonsterForPlanet(
  planet: Planet,
  forceBoss = false,
  rollSeed = Date.now()
): MonsterEnemy {
  const rng = mulberry32(planet.seed ^ rollSeed);
  const isBoss = forceBoss || rng() < 0.24;
  const lifeform = LIFEFORMS.find((l) => l.name === planet.dominantLifeform) ?? LIFEFORMS[0];
  const elements: ElementType[] = ['kinetik', 'solar', 'arkus', 'leere', 'stasis'];
  const element = elements[Math.floor(rng() * elements.length)];
  const shieldElement = elements[Math.floor(rng() * elements.length)];

  const liformKey = LIFEFORMS.find((l) => l.name === planet.dominantLifeform)?.name ?? 'Silizium-Bestien';
  const namePool = isBoss 
    ? (BOSS_NAMES[liformKey] ?? ['Overlord', 'Titan', 'Archon'])
    : (LIFE_FORM_NAMES[liformKey] ?? ['Jäger', 'Plünderer', 'Späher']);
  const baseName = namePool[Math.floor(rng() * namePool.length)];

  const depthFactor = 1 + (planet.depth - 1) * 0.42 + Math.pow(Math.max(0, planet.depth - 1), 1.15) * 0.14;
  const bossScale = isBoss ? 1.85 : 1;

  const maxHp = Math.round(135 * depthFactor * bossScale);
  const maxShield = Math.round((planet.depth >= 2 || isBoss ? 55 : 25) * depthFactor * (isBoss ? 1.5 : 1));
  const attack = Math.round(18 * Math.pow(depthFactor, 0.85) * (isBoss ? 1.3 : 1));
  const defense = Math.round(6 + planet.depth * 2.4 + (isBoss ? 8 : 0));

  const rewardAstralMark = Math.round((isBoss ? 220 : 85) * (1 + (planet.depth - 1) * 0.35));
  const rewardXp = Math.round((isBoss ? 140 : 55) * (1 + (planet.depth - 1) * 0.3));

  // DROP POOL LOGIK
  const dropPool: Record<string, number> = {
    helium_3: 5,
    stern_titan: 3,
    titan_schrott: 2,
  };
  if (planet.depth >= 2) dropPool.aether_kristall = 2;
  if (planet.depth >= 3) dropPool.solar_asche = 1;
  if (isBoss) {
    dropPool.dunkle_materie = 2;
    if (planet.depth >= 5) dropPool.mythisches_relikt = 1;
  }

  const lootResourceIds = Object.keys(dropPool);

  return {
    id: `enemy_${planet.id}_${Math.floor(rng() * 99999)}`,
    name: baseName,
    faction: lifeform.faction,
    lifeform: lifeform.name,
    element,
    shieldElement: maxShield > 0 ? shieldElement : undefined,
    isBoss,
    depth: planet.depth,
    maxHp, hp: maxHp, maxShield, shield: maxShield, attack, defense,
    critChance: Math.min(35, 8 + planet.depth),
    rewardAstralMark,
    rewardXp,
    lootResourceIds,
    dropPool,
  };
}

export function generateStationDrone(sectorId: string, rollSeed = Date.now()): MonsterEnemy {
  const rng = mulberry32(rollSeed + sectorId.length * 97);
  const isHeavy = sectorId === 'wartungsdeck';
  const dropPool = { titan_schrott: 5, plasma_zelle: 2, quanten_kabel: 1 };
  return {
    id: `drone_${sectorId}_${Math.floor(rng() * 9999)}`,
    name: isHeavy ? 'Schwere Wartungs-Drohne' : 'Beschädigte Sicherheits-Drohne',
    faction: 'Aegis-7 Automatik',
    lifeform: 'Stations-Drohne',
    element: 'arkus',
    shieldElement: isHeavy ? 'arkus' : undefined,
    isBoss: false,
    depth: 1,
    maxHp: isHeavy ? 115 : 82,
    hp: isHeavy ? 115 : 82,
    maxShield: isHeavy ? 35 : 15,
    shield: isHeavy ? 35 : 15,
    attack: isHeavy ? 15 : 11,
    defense: isHeavy ? 5 : 3,
    critChance: 6,
    rewardAstralMark: isHeavy ? 65 : 42,
    rewardXp: isHeavy ? 45 : 30,
    lootResourceIds: Object.keys(dropPool),
    dropPool,
  };
}

export function getStationSectorRisk(sectorId: string, builtModulesCount = 0, exploredSectorsCount = 0): number {
  const baseBySector: Record<string, number> = { kryo_kammer: 0.28, kommandobruecke: 0.38, hangar_bucht: 0.44, reaktor_gang: 0.54, wartungsdeck: 0.66 };
  const base = baseBySector[sectorId] ?? 0.42;
  const moduleAlert = Math.min(0.18, Math.max(0, builtModulesCount) * 0.045);
  const firstScanGrace = exploredSectorsCount === 0 ? -0.1 : 0;
  return Math.max(0.18, Math.min(0.86, Number((base + moduleAlert + firstScanGrace).toFixed(2))));
}

export interface StationExplorationOutcome {
  headline: string;
  description: string;
  foundResources: Record<string, number>;
  foundAstralMark: number;
  encounterChance: number;
  encounterTriggered: boolean;
  enemy?: MonsterEnemy;
}

export function exploreStationSector(
  sectorId: string,
  builtModulesCount = 0,
  exploredSectorsCount = 0,
  rollSeed = Date.now()
): StationExplorationOutcome {
  const rng = mulberry32(rollSeed ^ (sectorId.length * 4099 + 131));
  
  // 20% Chance auf leeren Sektor
  if (rng() < 0.2) {
    return {
      headline: 'Sektor leer',
      description: 'William meldet: "Hier gibt es nur Schrott und Staub. Wir sollten woanders suchen."',
      foundResources: {},
      foundAstralMark: 0,
      encounterChance: getStationSectorRisk(sectorId, builtModulesCount, exploredSectorsCount),
      encounterTriggered: false,
    };
  }

  const neededOrder = ['titan_schrott', 'quanten_kabel', 'plasma_zelle', 'nav_fragment'];
  const sectorResMap: Record<string, string[]> = {
    kryo_kammer: ['titan_schrott', 'quanten_kabel'],
    reaktor_gang: ['plasma_zelle', 'titan_schrott'],
    kommandobruecke: ['nav_fragment', 'quanten_kabel'],
    wartungsdeck: ['titan_schrott', 'plasma_zelle'],
    hangar_bucht: ['quanten_kabel', 'helium_3'],
  };
  const pool = sectorResMap[sectorId] ?? neededOrder;
  const pickedA = pool[Math.floor(rng() * pool.length)];
  const pickedB = neededOrder[Math.floor(rng() * neededOrder.length)];

  const foundResources: Record<string, number> = { [pickedA]: 2 };
  foundResources[pickedB] = (foundResources[pickedB] ?? 0) + 1;

  const encounterChance = getStationSectorRisk(sectorId, builtModulesCount, exploredSectorsCount);
  const encounterTriggered = rng() < encounterChance;
  const foundAstralMark = encounterTriggered ? 15 : 22;

  if (encounterTriggered) {
    const enemy = generateStationDrone(sectorId, rollSeed + 53);
    return {
      headline: `Sicherheits-Alarm: ${enemy.name}`,
      description: 'Beim Durchsuchen der Trümmer wurde ein automatischer Bewegungsmelder ausgelöst!',
      foundResources, foundAstralMark, encounterChance, encounterTriggered: true, enemy,
    };
  }

  return {
    headline: 'Sektor ungestört geborgen',
    description: 'Keine feindlichen Signale erkannt. William sichert brauchbare Schiffskomponenten.',
    foundResources, foundAstralMark, encounterChance, encounterTriggered: false,
  };
}

export interface PlanetEncounterRates {
  encounterChance: number;
  bossChanceWithinEncounter: number;
}

export function getPlanetEncounterRates(planet: Planet, consecutiveScans = 0): PlanetEncounterRates {
  const depthBonus = Math.min(0.22, Math.max(0, planet.depth - 1) * 0.025);
  const disasterBonus = planet.disaster.type !== 'keine' ? 0.14 : 0;
  const gravityBonus = planet.gravityG > 1.35 ? 0.06 : 0;
  const scanAlert = Math.min(0.14, Math.max(0, consecutiveScans) * 0.04);

  const encounterChance = Math.max(0.38, Math.min(0.88, Number((0.42 + depthBonus + disasterBonus + gravityBonus + scanAlert).toFixed(2))));
  const bossChanceWithinEncounter = consecutiveScans >= 3 ? 1 : Math.min(0.68, Number((0.16 + Math.min(0.22, Math.max(0, planet.depth - 1) * 0.02) + (planet.disaster.type !== 'keine' ? 0.12 : 0) + Math.max(0, consecutiveScans) * 0.12).toFixed(2)));

  return { encounterChance, bossChanceWithinEncounter };
}

export interface PlanetExplorationOutcome {
  headline: string;
  description: string;
  eventType: 'ressourcen' | 'katastrophe' | 'kampf' | 'schatz';
  foundResources: Record<string, number>;
  foundAstralMark: number;
  disasterTriggered: boolean;
  encounterChance: number;
  enemy?: MonsterEnemy;
}

export function explorePlanetEvent(planet: Planet, rollSeed = Date.now(), consecutiveScans = 0): PlanetExplorationOutcome {
  const rng = mulberry32(planet.seed ^ rollSeed);
  const rates = getPlanetEncounterRates(planet, consecutiveScans);
  const roll = rng();

  const foundResources: Record<string, number> = {};
  const primaryRes = planet.resourceIds[Math.floor(rng() * planet.resourceIds.length)];
  foundResources[primaryRes] = 1 + Math.floor(rng() * (1 + Math.min(3, Math.floor(planet.depth / 3))));

  if (rng() < 0.45 && planet.resourceIds.length > 1) {
    const secondaryRes = planet.resourceIds[Math.floor(rng() * planet.resourceIds.length)];
    foundResources[secondaryRes] = (foundResources[secondaryRes] ?? 0) + 1;
  }

  if (roll < rates.encounterChance) {
    const isBoss = rng() < rates.bossChanceWithinEncounter;
    const enemy = generateMonsterForPlanet(planet, isBoss, rollSeed + 17);
    const isDisasterAmbush = planet.disaster.type !== 'keine' && rng() < 0.35;

    if (isDisasterAmbush) {
      return {
        headline: `${isBoss ? 'Boss-Anomalie' : 'Umweltkatastrophe'}: ${planet.disaster.name}`,
        description: `${planet.disaster.description} Durch die Erschütterung greift ${enemy.name} (${enemy.lifeform}) an!`,
        eventType: 'katastrophe', foundResources, foundAstralMark: 25, disasterTriggered: true, encounterChance: rates.encounterChance, enemy,
      };
    }

    return {
      headline: `${enemy.isBoss ? 'Sektor-Boss aufgespürt' : 'Feindkontakt'}: ${enemy.name}`,
      description: `Während des Scans nach ${planet.biome}-Vorkommen greift eine Lebensform (${enemy.lifeform}) an.`,
      eventType: 'kampf', foundResources, foundAstralMark: 0, disasterTriggered: planet.disaster.type !== 'keine', encounterChance: rates.encounterChance, enemy,
    };
  }

  if (rng() < 0.68) {
    const bonusMark = Math.round(35 + planet.depth * 18);
    return {
      headline: 'Reiche Rohstoffader entdeckt',
      description: `William lokalisiert hochreine Ablagerungen auf ${planet.name} und sichert wertvolle Vorräte ohne Feindkontakt.`,
      eventType: 'ressourcen', foundResources, foundAstralMark: bonusMark, disasterTriggered: false, encounterChance: rates.encounterChance,
    };
  }

  const treasureMark = Math.round(95 + planet.depth * 35);
  return {
    headline: 'Verschollenes Versorgungs-Wrack',
    description: 'Zwischen uralten Trümmern bergen du und William einen versiegelten Astral-Mark-Behälter.',
    eventType: 'schatz', foundResources, foundAstralMark: treasureMark, disasterTriggered: false, encounterChance: rates.encounterChance,
  };
}

export interface SurfaceMoveOutcome {
  surface: PlanetSurfaceState;
  moved: boolean;
  headline: string;
  description: string;
  eventType: 'schritt' | 'vorkommen_bereit' | 'ressourcen' | 'wrack' | 'anomalie' | 'kampf' | 'blockiert';
  foundResources: Record<string, number>;
  foundAstralMark: number;
  foundFuel: number;
  enemy?: MonsterEnemy;
}

export interface SurfaceHarvestOutcome {
  surface: PlanetSurfaceState;
  harvested: boolean;
  headline: string;
  description: string;
  eventType: 'ressourcen' | 'wrack' | 'anomalie' | 'kampf' | 'blockiert';
  foundResources: Record<string, number>;
  foundAstralMark: number;
  foundFuel: number;
  enemy?: MonsterEnemy;
}

function getBiomeTerrainLabel(biome: string, terrain: SurfaceTileType, rng: () => number): string {
  if (terrain === 'landezone') return 'Landeplatz Sternenläufer';
  if (terrain === 'ressource') return 'Rohstoff-Vorkommen';
  if (terrain === 'wrack') return 'Abgestürzte Kapsel';
  if (terrain === 'anomalie') return 'Antimaterie-Anomalie';
  if (terrain === 'gefahrenzone') return 'Feind-Patrouille';
  if (terrain === 'fels') {
    if (biome.includes('Gletscher')) return 'Eis-Gletscherwand';
    if (biome.includes('Maschinen')) return 'Vex-Monolith';
    if (biome.includes('Urwald')) return 'Riesen-Wurzeldickicht';
    if (biome.includes('Korallen')) return 'Leere-Korallensäule';
    return 'Schroffe Felsklippe';
  }
  const openNames: Record<string, string[]> = {
    'Verbrannte Aschewüste': ['Asche-Düne', 'Glutschlucht', 'Basalt-Ebene'],
    'Kryo-Kristallgletscher': ['Frost-Plateau', 'Eisspalte', 'Schneefeld'],
    'Ionisiertes Sturmmeer': ['Arkus-Küste', 'Sturm-Riff', 'Geladene Ebene'],
    'Leere-Korallenriff': ['Schatten-Tal', 'Riff-Pfad', 'Quarz-Senke'],
    'Biolumineszenter Urwald': ['Leucht-Lichtung', 'Sporen-Pfad', 'Moos-Ebene'],
    'Uralte Maschinenwelt': ['Schaltkreis-Deck', 'Titan-Brücke', 'Daten-Korridor'],
    'Schwebende Obsidian-Inseln': ['Obsidian-Grat', 'Schwebesteig', 'Äther-Klippe'],
  };
  const choices = openNames[biome] ?? ['Offenes Gelände', 'Kratersenke', 'Felsplateau'];
  return choices[Math.floor(rng() * choices.length)];
}

export function generatePlanetSurface(planet: Planet): PlanetSurfaceState {
  const width = 9;
  const height = 5;
  const startX = 1;
  const startY = 2;
  const rng = mulberry32(planet.seed ^ 0x9e3779b9);

  const tiles: SurfaceTile[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isStart = x === startX && y === startY;
      const elevation = Number((0.15 + rng() * 0.85).toFixed(2));
      tiles.push({
        x, y,
        terrain: isStart ? 'landezone' : 'ebene',
        label: getBiomeTerrainLabel(planet.biome, isStart ? 'landezone' : 'ebene', rng),
        elevation,
        discovered: Math.abs(x - startX) <= 1 && Math.abs(y - startY) <= 1,
        cleared: isStart,
        passable: true,
      });
    }
  }

  const getTile = (x: number, y: number) => tiles[y * width + x];

  const rockCandidates = tiles.filter((t) => !(t.x === startX && t.y === startY) && t.y !== startY && Math.abs(t.x - startX) + Math.abs(t.y - startY) >= 2 && t.x > 0 && t.x < width - 1);
  for (let i = 0; i < 4 && rockCandidates.length > 0; i++) {
    const idx = Math.floor(rng() * rockCandidates.length);
    const chosen = rockCandidates.splice(idx, 1)[0];
    chosen.terrain = 'fels';
    chosen.passable = false;
    chosen.label = getBiomeTerrainLabel(planet.biome, 'fels', rng);
  }

  const poiPool = tiles.filter((t) => t.passable && !(t.x === startX && t.y === startY));
  const pickPoiTile = (minDist: number): SurfaceTile | undefined => {
    const filtered = poiPool.filter((t) => t.terrain === 'ebene' && Math.abs(t.x - startX) + Math.abs(t.y - startY) >= minDist);
    if (filtered.length === 0) return undefined;
    return filtered[Math.floor(rng() * filtered.length)];
  };

  const guaranteedResources = [ planet.resourceIds[0] ?? 'helium_3', planet.resourceIds[1] ?? 'stern_titan', planet.resourceIds[2] ?? 'aether_kristall', 'helium_3', 'stern_titan' ];
  for (let i = 0; i < guaranteedResources.length; i++) {
    const tile = pickPoiTile(i < 2 ? 1 : 2);
    if (tile) {
      tile.terrain = 'ressource';
      tile.resourceId = guaranteedResources[i];
      tile.label = `Vorkommen: ${tile.resourceId}`;
    }
  }

  for (let i = 0; i < 2; i++) {
    const tile = pickPoiTile(2);
    if (tile) {
      tile.terrain = 'wrack';
      tile.label = getBiomeTerrainLabel(planet.biome, 'wrack', rng);
    }
  }

  for (let i = 0; i < 2; i++) {
    const tile = pickPoiTile(3);
    if (tile) {
      tile.terrain = 'anomalie';
      tile.label = getBiomeTerrainLabel(planet.biome, 'anomalie', rng);
    }
  }

  const patrolCount = planet.depth >= 3 ? 4 : 3;
  for (let i = 0; i < patrolCount; i++) {
    const tile = pickPoiTile(i === 0 ? 4 : 2);
    if (tile) {
      tile.terrain = 'gefahrenzone';
      tile.isBossLair = i === 0;
      tile.label = i === 0 ? 'Sektor-Boss-Horst' : 'Feind-Patrouille';
    }
  }

  const nearTile = getTile(startX + 1, startY);
  if (nearTile && nearTile.terrain === 'ebene') {
    nearTile.terrain = 'ressource';
    nearTile.resourceId = planet.resourceIds[0] ?? 'helium_3';
    nearTile.label = 'Nahe Rohstoffader';
  }

  return { planet, width, height, playerX: startX, playerY: startY, stepsTaken: 0, tiles };
}

export function findNextStepOnSurface(surface: PlanetSurfaceState, targetX: number, targetY: number): { x: number; y: number } | null {
  if (targetX < 0 || targetX >= surface.width || targetY < 0 || targetY >= surface.height) return null;
  if (targetX === surface.playerX && targetY === surface.playerY) return null;

  const targetTile = surface.tiles[targetY * surface.width + targetX];
  if (!targetTile || !targetTile.passable) return null;

  if (Math.abs(targetX - surface.playerX) + Math.abs(targetY - surface.playerY) === 1) return { x: targetX, y: targetY };

  const queue: Array<{ x: number; y: number; firstStep: { x: number; y: number } | null }> = [{ x: surface.playerX, y: surface.playerY, firstStep: null }];
  const visited = new Set<string>([`${surface.playerX},${surface.playerY}`]);
  const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= surface.width || ny < 0 || ny >= surface.height || visited.has(key)) continue;
      const tile = surface.tiles[ny * surface.width + nx];
      if (!tile || !tile.passable) continue;
      const firstStep = cur.firstStep ?? { x: nx, y: ny };
      if (nx === targetX && ny === targetY) return firstStep;
      visited.add(key);
      queue.push({ x: nx, y: ny, firstStep });
    }
  }
  return null;
}

export function moveOnPlanetSurface(surface: PlanetSurfaceState, targetX: number, targetY: number, rollSeed = Date.now()): SurfaceMoveOutcome {
  if (targetX < 0 || targetX >= surface.width || targetY < 0 || targetY >= surface.height) {
    return { surface, moved: false, headline: 'Sektor-Grenze erreicht', description: 'Weiter draußen blockiert tödliche Strahlung das Gelände.', eventType: 'blockiert', foundResources: {}, foundAstralMark: 0, foundFuel: 0 };
  }

  const dist = Math.abs(targetX - surface.playerX) + Math.abs(targetY - surface.playerY);
  const dest = surface.tiles[targetY * surface.width + targetX];
  if (dist !== 1 || !dest || !dest.passable) {
    return { surface, moved: false, headline: 'Unpassierbares Gelände', description: 'Eine massive Formation versperrt diesen Weg. Wähle ein benachbartes begehbares Feld.', eventType: 'blockiert', foundResources: {}, foundAstralMark: 0, foundFuel: 0 };
  }

  const wasDiscovered = dest.discovered;
  const wasCleared = dest.cleared;
  const isGatherable = dest.terrain === 'ressource' || dest.terrain === 'wrack' || dest.terrain === 'anomalie';

  const nextTiles = surface.tiles.map((tile) => {
    const inSight = Math.abs(tile.x - targetX) <= 1 && Math.abs(tile.y - targetY) <= 1;
    const isDest = tile.x === targetX && tile.y === targetY;
    return { ...tile, discovered: tile.discovered || inSight, cleared: isDest && !isGatherable ? true : tile.cleared };
  });

  const nextSurface: PlanetSurfaceState = { ...surface, playerX: targetX, playerY: targetY, stepsTaken: surface.stepsTaken + 1, tiles: nextTiles };
  const rng = mulberry32(surface.planet.seed ^ rollSeed ^ (targetX * 73 + targetY * 199));
  const foundResources: Record<string, number> = {};

  if (wasCleared) {
    return { surface: nextSurface, moved: true, headline: `Erkundetes Gebiet (${dest.label})`, description: 'William bestätigt: Dieser Abschnitt der Oberfläche ist bereits gesichert.', eventType: 'schritt', foundResources, foundAstralMark: 0, foundFuel: 0 };
  }

  if (dest.terrain === 'gefahrenzone') {
    const enemy = generateMonsterForPlanet(surface.planet, Boolean(dest.isBossLair), rollSeed + 31);
    return { surface: nextSurface, moved: true, headline: `${enemy.isBoss ? 'Sektor-Boss entdeckt' : 'Feind-Patrouille gestellt'}: ${enemy.name}`, description: `Du stößt im Sektor (${targetX + 1}|${targetY + 1}) auf ${enemy.name} (${enemy.lifeform})!`, eventType: 'kampf', foundResources, foundAstralMark: 0, foundFuel: 0, enemy };
  }

  if (dest.terrain === 'ressource') {
    return { surface: nextSurface, moved: true, headline: 'Rohstoffader lokalisiert', description: 'Du stehst direkt über einem aktiven Vorkommen. Klicke auf „Abbauen“ oder drücke [E], um die Rohstoffe zu extrahieren.', eventType: 'vorkommen_bereit', foundResources, foundAstralMark: 0, foundFuel: 0 };
  }

  if (dest.terrain === 'wrack') {
    return { surface: nextSurface, moved: true, headline: 'Versorgungskapsel erreicht', description: 'Zwischen den Trümmern schimmert verwertbares Material. Starte die Bergung über den Button oder mit [E].', eventType: 'vorkommen_bereit', foundResources, foundAstralMark: 0, foundFuel: 0 };
  }

  if (dest.terrain === 'anomalie') {
    return { surface: nextSurface, moved: true, headline: 'Antimaterie-Riss in Reichweite', description: 'Instabile Partikel knistern in der Luft. Erfasse die Anomalie über den Button oder mit [E].', eventType: 'vorkommen_bereit', foundResources, foundAstralMark: 0, foundFuel: 0 };
  }

  if (!wasDiscovered) {
    const openAmbushChance = surface.planet.disaster.type !== 'keine' ? 0.24 : 0.14;
    if (rng() < openAmbushChance) {
      const enemy = generateMonsterForPlanet(surface.planet, false, rollSeed + 101);
      return { surface: nextSurface, moved: true, headline: `Überfall im Gelände: ${enemy.name}!`, description: `Auf dem Weg durch ${dest.label} bricht eine feindliche Kreatur (${enemy.lifeform}) aus der Deckung!`, eventType: 'kampf', foundResources: {}, foundAstralMark: 0, foundFuel: 0, enemy };
    }
    if (rng() < 0.3) {
      const stray = surface.planet.resourceIds[Math.floor(rng() * surface.planet.resourceIds.length)] ?? 'aether_kraeuter';
      foundResources[stray] = 1;
    }
  }

  return { surface: nextSurface, moved: true, headline: `Sektor erkundet: ${dest.label}`, description: Object.keys(foundResources).length > 0 ? 'Am Wegesrand findest du vereinzelte verwertbare Spuren.' : 'Ruhiger Marsch durch unbekanntes Terrain. Die Sensoren erweitern die Oberflächenkarte.', eventType: 'schritt', foundResources, foundAstralMark: 0, foundFuel: 0 };
}

export function harvestCurrentSurfaceTile(surface: PlanetSurfaceState, rollSeed = Date.now()): SurfaceHarvestOutcome {
  const current = surface.tiles[surface.playerY * surface.width + surface.playerX];
  if (!current || current.cleared || (current.terrain !== 'ressource' && current.terrain !== 'wrack' && current.terrain !== 'anomalie')) {
    return { surface, harvested: false, headline: 'Kein aktives Vorkommen', description: 'An deiner aktuellen Position gibt es nichts weiter abzubauen.', eventType: 'blockiert', foundResources: {}, foundAstralMark: 0, foundFuel: 0 };
  }

  const nextTiles = surface.tiles.map((t) => t.x === current.x && t.y === current.y ? { ...t, cleared: true } : t);
  const nextSurface: PlanetSurfaceState = { ...surface, tiles: nextTiles };
  const rng = mulberry32(surface.planet.seed ^ rollSeed ^ (current.x * 137 + current.y * 293 + 17));
  const rates = getPlanetEncounterRates(surface.planet, Math.min(2, Math.floor(surface.stepsTaken / 4)));
  const foundResources: Record<string, number> = {};
  let foundAstralMark = 0;
  let foundFuel = 0;

  if (current.terrain === 'ressource') {
    const primary = current.resourceId ?? surface.planet.resourceIds[0] ?? 'helium_3';
    foundResources[primary] = 1 + Math.floor(rng() * 2);
    if (rng() < 0.45) {
      const sec = surface.planet.resourceIds[Math.floor(rng() * surface.planet.resourceIds.length)] ?? 'stern_titan';
      foundResources[sec] = (foundResources[sec] ?? 0) + 1;
    }
    foundAstralMark = 20 + surface.planet.depth * 10;

    const ambushChance = Math.min(0.45, rates.encounterChance * 0.42);
    if (rng() < ambushChance) {
      const enemy = generateMonsterForPlanet(surface.planet, false, rollSeed + 41);
      return { surface: nextSurface, harvested: true, headline: `Vorkommen abgebaut – Hinterhalt durch ${enemy.name}!`, description: `Die Abbau-Vibrationen auf ${surface.planet.name} haben ${enemy.name} angelockt!`, eventType: 'kampf', foundResources, foundAstralMark, foundFuel: 0, enemy };
    }
    return { surface: nextSurface, harvested: true, headline: 'Rohstoffader erfolgreich abgebaut', description: `William extrahiert reine Ablagerungen direkt aus dem ${surface.planet.biome}-Boden.`, eventType: 'ressourcen', foundResources, foundAstralMark, foundFuel: 0 };
  }

  if (current.terrain === 'wrack') {
    foundResources.stern_titan = 1;
    if (rng() < 0.65) foundResources.helium_3 = 1;
    foundAstralMark = 45 + surface.planet.depth * 22;
    foundFuel = rng() < 0.55 ? 8 : 0;

    const ambushChance = Math.min(0.32, rates.encounterChance * 0.32);
    if (rng() < ambushChance) {
      const enemy = generateMonsterForPlanet(surface.planet, false, rollSeed + 67);
      return { surface: nextSurface, harvested: true, headline: `Wrack geborgen – Plünderer ${enemy.name} greift an!`, description: `Zwischen den Trümmern der Kapsel lauert ${enemy.name}!`, eventType: 'kampf', foundResources, foundAstralMark, foundFuel, enemy };
    }
    return { surface: nextSurface, harvested: true, headline: 'Abgestürzte Versorgungskapsel geborgen', description: 'Zwischen verbogenen Platten sichert William brauchbares Titan, Mark und Resttreibstoff.', eventType: 'wrack', foundResources, foundAstralMark, foundFuel };
  }

  foundResources.aether_kristall = 1;
  if (rng() < 0.65) foundResources.antimaterie = 1;
  foundAstralMark = 60 + surface.planet.depth * 25;

  const anomalyAmbush = Math.min(0.62, rates.encounterChance * 0.68);
  if (rng() < anomalyAmbush) {
    const isBoss = rng() < 0.35;
    const enemy = generateMonsterForPlanet(surface.planet, isBoss, rollSeed + 89);
    return { surface: nextSurface, harvested: true, headline: `Anomalie-Riss: ${enemy.name} erscheint!`, description: `Die kosmische Energie zieht ${enemy.name} (${enemy.lifeform}) direkt an deinen Standort!`, eventType: 'kampf', foundResources, foundAstralMark, foundFuel: 0, enemy };
  }

  return { surface: nextSurface, harvested: true, headline: 'Antimaterie-Anomalie erfasst', description: 'William fängt flüchtige Antimaterie-Partikel und Kristall-Resonanzen aus dem Riss ein.', eventType: 'anomalie', foundResources, foundAstralMark, foundFuel: 0 };
}