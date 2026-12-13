import test from 'node:test';
import assert from 'node:assert/strict';
import { WEAPON_CATALOG } from './catalog.ts';
import { createCombatState, executeCombatAction } from './combat.ts';
import {
  applyCraftRecipe,
  applyHyperjump,
  applySystemTravel,
  canCraftRecipe,
  canPerformHyperjump,
  canScanNeighborSystem,
  canTravelToSystem,
  getCurrentUniversePosition,
  getUnlockedUniverseDepth,
  isShipRepaired,
  isSystemPrisonZone,
  sellResourceForAstralMark,
} from './crafting.ts';
import { createStarterProfile } from './defaults.ts';
import {
  explorePlanetEvent,
  exploreStationSector,
  findNextStepOnSurface,
  generateMonsterForPlanet,
  generatePlanetSurface,
  generateStarSystem,
  getPlanetEncounterRates,
  getStationSectorRisk,
  harvestCurrentSurfaceTile,
  moveOnPlanetSurface,
} from './universe.ts';

test('Waffenkatalog enthält mehr als 100 einzigartige Waffen', () => {
  assert.ok(
    WEAPON_CATALOG.length > 100,
    `Erwartet > 100 Waffen, gefunden: ${WEAPON_CATALOG.length}`
  );
  const ids = new Set(WEAPON_CATALOG.map((w) => w.id));
  assert.equal(ids.size, WEAPON_CATALOG.length, 'Alle Waffen-IDs müssen eindeutig sein');
  for (const weapon of WEAPON_CATALOG) {
    assert.equal(weapon.techniques.length, 3, `${weapon.name} muss 3 Techniken besitzen`);
  }
});

test('Prozedurales Universum skaliert unendlich (Stufe 1 bis Stufe 500)', () => {
  const sys1 = generateStarSystem(1, 0);
  const sys500 = generateStarSystem(500, 3);
  assert.equal(sys1.depth, 1);
  assert.equal(sys500.depth, 500);
  assert.ok(sys1.planets.length >= 3);
  assert.ok(sys500.planets.length >= 3);

  const enemy1 = generateMonsterForPlanet(sys1.planets[0], false, 123);
  const enemy500 = generateMonsterForPlanet(sys500.planets[0], false, 123);
  assert.ok(enemy500.maxHp > enemy1.maxHp * 10);
  assert.ok(enemy500.rewardAstralMark > enemy1.rewardAstralMark * 5);

  const event = explorePlanetEvent(sys500.planets[0], 777);
  assert.ok(Object.keys(event.foundResources).length >= 1);
});

test('Stationserkundung und Planeten-Zufallskämpfe nutzen bedingungsbasierte Wahrscheinlichkeiten', () => {
  const lowRisk = getStationSectorRisk('kryo_kammer', 0, 0);
  const highRisk = getStationSectorRisk('wartungsdeck', 4, 3);
  assert.ok(lowRisk >= 0.18 && lowRisk < highRisk);
  assert.ok(highRisk <= 0.86);

  let triggered = 0;
  let peaceful = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const res = exploreStationSector('reaktor_gang', 1, 1, seed * 997);
    assert.ok(Object.keys(res.foundResources).length >= 1);
    if (res.encounterTriggered && res.enemy) triggered++;
    else peaceful++;
  }
  assert.ok(triggered > 0 && peaceful > 0, 'Stationserkundung muss Zufallskämpfe und ruhige Bergungen liefern');

  const sys = generateStarSystem(3, 1);
  const planet = sys.planets[0];
  const baseRates = getPlanetEncounterRates(planet, 0);
  const escalatedRates = getPlanetEncounterRates(planet, 3);
  assert.ok(escalatedRates.encounterChance > baseRates.encounterChance);
  assert.equal(escalatedRates.bossChanceWithinEncounter, 1);
});

test('Prolog-Schiffsmodule und Heiltränke lassen sich über Rezepte herstellen', () => {
  let profile = createStarterProfile('u1', 'spieler1', 'Valkyrie');
  profile.resources = {
    titan_schrott: 5,
    quanten_kabel: 3,
    plasma_zelle: 2,
    nav_fragment: 1,
    aether_kraeuter: 2,
    helium_3: 1,
  };

  assert.equal(isShipRepaired(profile), false);

  for (const recId of [
    'rec_modul_antrieb',
    'rec_modul_huelle',
    'rec_modul_navigation',
    'rec_modul_schild',
  ]) {
    const res = applyCraftRecipe(profile, recId);
    assert.equal(res.ok, true, res.message);
    profile = res.profile;
  }

  assert.equal(isShipRepaired(profile), true);

  const potionRes = applyCraftRecipe(profile, 'rec_trank_klein');
  assert.equal(potionRes.ok, true);
  assert.equal(potionRes.profile.consumables.trank_klein, 4);
});

test('Rohstoff-Verkauf liefert Astral-Mark und aktualisiert Lagerbestand', () => {
  const profile = createStarterProfile('u2', 'spieler2', 'Nova');
  profile.resources.aether_kristall = 3;

  const sale = sellResourceForAstralMark(profile, 'aether_kristall', 2);
  assert.equal(sale.ok, true);
  assert.equal(sale.gained, 170);
  assert.equal(sale.profile.astralMark, 290);
  assert.equal(sale.profile.resources.aether_kristall, 1);
});

test('Rundenkampf unterstützt freien Waffenwechsel, Waffentechnik und Heiltrank', () => {
  const profile = createStarterProfile('u3', 'spieler3', 'Orion');
  const mythicWeapon = WEAPON_CATALOG.find((w) => w.rarity === 'mythisch')!;
  profile.ownedWeaponIds.push(mythicWeapon.id);
  profile.consumables.trank_klein = 2;

  const sys = generateStarSystem(1, 0);
  const enemy = generateMonsterForPlanet(sys.planets[0], false, 99);
  let state = createCombatState(profile, enemy, sys.planets[0].disaster);

  // Waffenwechsel im Kampf kostet keinen Zug
  state = executeCombatAction(
    state,
    profile,
    { type: 'switch_weapon', weaponId: mythicWeapon.id },
    () => 0.5
  );
  assert.equal(state.activeWeaponId, mythicWeapon.id);
  assert.equal(state.turn, 1);

  // Technik ausführen
  state = executeCombatAction(
    state,
    profile,
    { type: 'technique', weaponId: mythicWeapon.id, techniqueIndex: 0 },
    () => 0.1
  );
  assert.ok(state.damageDealtTotal > 0);

  if (state.phase === 'SPIELER_ZUG') {
    const prevHp = state.playerHp;
    state = executeCombatAction(
      state,
      profile,
      { type: 'consumable', consumableId: 'trank_klein' },
      () => 0.9
    );
    assert.equal(state.consumables.trank_klein, 1);
    assert.ok(state.playerHp >= prevHp || state.playerHp <= state.playerMaxHp);
  }
});

test('Rezept-Prüfung verhindert doppeltes Bauen einzigartiger Module', () => {
  let profile = createStarterProfile('u4', 'spieler4', 'Kestrel');
  profile.resources = { titan_schrott: 10, plasma_zelle: 5 };
  const first = applyCraftRecipe(profile, 'rec_modul_antrieb');
  assert.equal(first.ok, true);
  const check = canCraftRecipe(first.profile, {
    id: 'rec_modul_antrieb',
    name: 'Antriebs-Konverter fertigen',
    category: 'modul',
    resultType: 'module',
    resultId: 'modul_antrieb',
    resultAmount: 1,
    ingredients: { titan_schrott: 2, plasma_zelle: 1 },
    requiredLevel: 1,
    description: '',
  });
  assert.equal(check.ok, false);
});

test('Planetenoberfläche lässt freie Bewegung zu, deckt Nebel auf und löst Gefahren kontextbezogen aus', () => {
  const sys = generateStarSystem(1, 0);
  const planet = sys.planets[0];
  const surface = generatePlanetSurface(planet);

  assert.equal(surface.width, 9);
  assert.equal(surface.height, 5);
  assert.equal(surface.playerX, 1);
  assert.equal(surface.playerY, 2);

  // Nachbarfeld rechts vom Startplatz ist begehbar (nahe Rohstoffader), wird aber nicht automatisch abgebaut
  const step1 = moveOnPlanetSurface(surface, 2, 2, 12345);
  assert.equal(step1.moved, true);
  assert.equal(step1.eventType, 'vorkommen_bereit');
  assert.equal(Object.keys(step1.foundResources).length, 0);
  assert.equal(step1.surface.playerX, 2);
  assert.equal(step1.surface.playerY, 2);
  assert.ok(step1.surface.stepsTaken === 1);
  assert.ok(step1.surface.tiles.filter((t) => t.discovered).length > 9);
  assert.equal(step1.surface.tiles[2 * 9 + 2].cleared, false);

  // Expliziter Abbau auf dem Feld (2,2) liefert Rohstoffe & markiert Feld als geleert
  const harvest = harvestCurrentSurfaceTile(step1.surface, 12345);
  assert.equal(harvest.harvested, true);
  assert.ok(Object.keys(harvest.foundResources).length >= 1);
  assert.ok(harvest.foundAstralMark > 0);
  assert.equal(harvest.surface.tiles[2 * 9 + 2].cleared, true);

  // Zweiter Abbauversuch auf demselben Feld wird blockiert
  const secondHarvest = harvestCurrentSurfaceTile(harvest.surface, 12345);
  assert.equal(secondHarvest.harvested, false);

  // Rückkehr auf Startfeld (bereits gesichert -> kein Zufallskampf)
  const back = moveOnPlanetSurface(harvest.surface, 1, 2, 12345);
  assert.equal(back.moved, true);
  assert.equal(back.eventType, 'schritt');
  assert.equal(back.enemy, undefined);

  // Pfadfinder findet nächsten Schritt zu einem entfernten Gefahrenfeld
  const dangerTile = surface.tiles.find((t) => t.terrain === 'gefahrenzone')!;
  const nextStep = findNextStepOnSurface(surface, dangerTile.x, dangerTile.y);
  assert.ok(nextStep !== null);
});

test('Hyperraum-Antrieb, Antimaterie und Hyperraumzelle schalten nächste Gefahrenstufen sequenziell frei', () => {
  let profile = createStarterProfile('u5', 'pionier', 'Pathfinder');
  assert.equal(getUnlockedUniverseDepth(profile), 1);

  // Ohne Hyperraum-Antrieb blockiert
  const blockedNoDrive = canPerformHyperjump(profile);
  assert.equal(blockedNoDrive.ok, false);

  profile.resources = {
    stern_titan: 4,
    aether_kristall: 4,
    helium_3: 6,
    aether_kraeuter: 2,
  };

  // 1. Hyperraum-Antrieb installieren
  const driveRes = applyCraftRecipe(profile, 'rec_modul_hyperraum');
  assert.equal(driveRes.ok, true);
  profile = driveRes.profile;
  assert.equal(canPerformHyperjump(profile).ok, false); // noch keine Hyperraumzelle

  // 2. Antimaterie synthetisieren
  const antiRes = applyCraftRecipe(profile, 'rec_antimaterie');
  assert.equal(antiRes.ok, true);
  profile = antiRes.profile;
  assert.equal(profile.resources.antimaterie, 1);

  // 3. Hyperraumzelle laden
  const cellRes = applyCraftRecipe(profile, 'rec_hyperraum_zelle');
  assert.equal(cellRes.ok, true);
  profile = cellRes.profile;
  assert.equal(profile.resources.hyperraum_zelle, 1);

  // 4. Hyperraum-Sprung ausführen -> Stufe 2 freigeschaltet, Zelle verbraucht
  const jumpRes = applyHyperjump(profile);
  assert.equal(jumpRes.ok, true);
  assert.equal(jumpRes.newDepth, 2);
  assert.equal(getUnlockedUniverseDepth(jumpRes.profile), 2);
  assert.equal(jumpRes.profile.resources.hyperraum_zelle, 0);
});

test('Gatekeeper-Logik sperrt System-Scans ohne Orbitalen Scanner und Systemreisen ohne Hyperraumantrieb + Zelle', () => {
  let profile = createStarterProfile('u6', 'gatekeeper', 'Sentinel');

  // Start: Gefängnis-Zone — weder Scan noch Reise möglich
  assert.equal(isSystemPrisonZone(profile).isPrison, true);
  const scanBlocked = canScanNeighborSystem(profile);
  assert.equal(scanBlocked.ok, false);
  assert.equal(
    scanBlocked.reason,
    'Fehlendes Schiffsmodul: Orbitaler Scanner. Du kannst benachbarte Systeme nicht scannen.'
  );

  const travelBlocked = canTravelToSystem(profile);
  assert.equal(travelBlocked.ok, false);
  assert.equal(
    travelBlocked.reason,
    'Ohne Hyperraumantrieb und Hyperraumzelle bist du in diesem System gefangen.'
  );

  const deniedJump = applySystemTravel(profile, 1, 1);
  assert.equal(deniedJump.ok, false);
  assert.equal(getCurrentUniversePosition(deniedJump.profile).sectorOffset, 0);

  // Orbitaler Scanner wird gebaut -> Scannen frei, aber Reise bleibt blockiert!
  profile.resources = {
    stern_titan: 10,
    helium_3: 12,
    aether_kristall: 8,
    aether_kraeuter: 4,
  };
  const scannerRes = applyCraftRecipe(profile, 'rec_modul_orbital_scanner');
  assert.equal(scannerRes.ok, true);
  profile = scannerRes.profile;
  assert.equal(canScanNeighborSystem(profile).ok, true);
  assert.equal(canTravelToSystem(profile).ok, false);
  assert.equal(applySystemTravel(profile, 1, 1).ok, false);

  // Hyperraumantrieb MK-I bauen (ohne Zelle immer noch Gefängnis-Zone)
  const driveRes = applyCraftRecipe(profile, 'rec_modul_hyperraum');
  assert.equal(driveRes.ok, true);
  profile = driveRes.profile;
  assert.equal(canTravelToSystem(profile).ok, false);
  assert.equal(isSystemPrisonZone(profile).isPrison, true);

  // Antimaterie + Hyperraumzelle herstellen -> Reise erlaubt
  profile = applyCraftRecipe(profile, 'rec_antimaterie').profile;
  profile = applyCraftRecipe(profile, 'rec_hyperraum_zelle').profile;
  assert.equal(canTravelToSystem(profile).ok, true);
  assert.equal(isSystemPrisonZone(profile).isPrison, false);

  // Reise ins Nachbarsystem verbraucht 1 Hyperraumzelle und aktualisiert Sektor-Offset
  const neighborRes = applySystemTravel(profile, 1, 1);
  assert.equal(neighborRes.ok, true);
  assert.equal(getCurrentUniversePosition(neighborRes.profile).sectorOffset, 1);
  assert.equal(neighborRes.profile.resources.hyperraum_zelle, 0);

  // Ohne weitere Hyperraumzelle ist nächste Reise wieder gesperrt
  const secondTravel = applySystemTravel(neighborRes.profile, 1, 2);
  assert.equal(secondTravel.ok, false);
  assert.equal(
    secondTravel.message,
    'Ohne Hyperraumantrieb und Hyperraumzelle bist du in diesem System gefangen.'
  );
});


