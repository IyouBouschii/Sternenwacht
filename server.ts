import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  ARMOR_CATALOG,
  CONSUMABLE_CATALOG,
  QUEST_CATALOG,
  SKILL_CATALOG,
  WEAPON_CATALOG,
  getArmorById,
  getConsumableById,
  getResourceById,
  getWeaponById,
} from './src/game/catalog.ts';
import {
  applyCraftRecipe,
  applyXpAndLevelUps,
  getCurrentUniversePosition,
  hasHyperdriveInstalled,
  hasOrbitalScannerInstalled,
  sellResourceForAstralMark,
} from './src/game/crafting.ts';
import { createStarterProfile } from './src/game/defaults.ts';
import { computeEffectiveStats } from './src/game/crafting.ts';
import type { PlayerProfile, Rarity } from './src/game/types.ts';
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  hashPassword,
  parseCookies,
  requireMutationHeader,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './server/security.ts';
import { db } from './server/storage.ts';

const PORT = Number(process.env.PORT ?? 3000);

function getAuthenticatedProfile(req: express.Request): PlayerProfile | null {
  const cookies = parseCookies(req.headers.cookie);
  const payload = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
  if (!payload) return null;
  const profile = db.getState().profiles[payload.uid];
  return profile ?? null;
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/[\u0000-\u001f]/g, '').slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));
  app.use('/api', requireMutationHeader);

  // --- Auth Routes ---
  app.post('/api/auth/register', async (req, res) => {
    const username = sanitizeText(req.body?.username, 24);
    const callsign = sanitizeText(req.body?.callsign, 28);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!/^[a-zA-Z0-9_-]{3,24}$/.test(username)) {
      res.status(400).json({
        error: 'Benutzername muss 3–24 Zeichen (Buchstaben, Zahlen, _ oder -) lang sein.',
      });
      return;
    }
    if (callsign.length < 2) {
      res.status(400).json({ error: 'Hüter-Rufzeichen muss mindestens 2 Zeichen haben.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Passwort muss mindestens 6 Zeichen lang sein.' });
      return;
    }

    const state = db.getState();
    const lower = username.toLowerCase();
    if (state.users.some((u) => u.usernameLower === lower)) {
      res.status(409).json({ error: 'Dieser Benutzername ist bereits vergeben.' });
      return;
    }

    const uid = `hueter_${crypto.randomUUID().slice(0, 12)}`;
    const { salt, hash } = hashPassword(password);
    state.users.push({
      id: uid,
      username,
      usernameLower: lower,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    });

    const profile = createStarterProfile(uid, username, callsign);
    state.profiles[uid] = profile;
    db.syncLeaderboardForProfile(profile);
    await db.persist(['users', 'profiles', 'leaderboard']);

    const token = signSessionToken(uid, username);
    setSessionCookie(req, res, token);
    res.status(201).json({ profile });
  });

  app.post('/api/auth/login', (req, res) => {
    const username = sanitizeText(req.body?.username, 24);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password) {
      res.status(400).json({ error: 'Bitte Benutzername und Passwort eingeben.' });
      return;
    }

    const state = db.getState();
    const user = state.users.find((u) => u.usernameLower === username.toLowerCase());
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Ungültiger Benutzername oder falsches Passwort.' });
      return;
    }

    const profile = state.profiles[user.id];
    if (!profile) {
      res.status(500).json({ error: 'Charakterprofil konnte nicht geladen werden.' });
      return;
    }

    const token = signSessionToken(user.id, user.username);
    setSessionCookie(req, res, token);
    res.json({ profile });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const profile = getAuthenticatedProfile(req);
    res.json({ profile });
  });

  // --- Profile Sync & Settings ---
  app.post('/api/profile/save', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Nicht angemeldet.' });
      return;
    }
    const incoming = req.body?.profile as Partial<PlayerProfile> | undefined;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Ungültige Profildaten.' });
      return;
    }

    const callsign = sanitizeText(incoming.callsign ?? current.callsign, 28) || current.callsign;
    const validWeapon =
      typeof incoming.activeWeaponId === 'string' &&
      current.ownedWeaponIds.includes(incoming.activeWeaponId)
        ? incoming.activeWeaponId
        : current.activeWeaponId;

    const prevPos = getCurrentUniversePosition(current);
    const prevCells = current.resources.hyperraum_zelle ?? 0;
    const incomingCells =
      incoming.resources && typeof incoming.resources === 'object'
        ? incoming.resources.hyperraum_zelle ?? prevCells
        : prevCells;
    const cellSpent = incomingCells < prevCells;

    const requestedMaxDepth =
      incoming.stats && typeof incoming.stats.maxDepthReached === 'number'
        ? Math.max(current.stats.maxDepthReached, Math.floor(incoming.stats.maxDepthReached))
        : current.stats.maxDepthReached;
    const canAdvanceDepth =
      requestedMaxDepth > current.stats.maxDepthReached &&
      hasHyperdriveInstalled(current) &&
      prevCells >= 1 &&
      cellSpent;
    const validatedMaxDepth = canAdvanceDepth
      ? current.stats.maxDepthReached + 1
      : current.stats.maxDepthReached;

    const reqDepth =
      typeof incoming.currentUniverseDepth === 'number'
        ? Math.max(1, Math.min(validatedMaxDepth, Math.floor(incoming.currentUniverseDepth)))
        : prevPos.depth;
    const reqOffset =
      typeof incoming.currentSectorOffset === 'number'
        ? Math.max(0, Math.floor(incoming.currentSectorOffset))
        : prevPos.sectorOffset;

    const systemChanged = reqDepth !== prevPos.depth || reqOffset !== prevPos.sectorOffset;
    const scannerValid =
      reqOffset === prevPos.sectorOffset || reqOffset === 0 || hasOrbitalScannerInstalled(current);
    const travelValid =
      !systemChanged || (hasHyperdriveInstalled(current) && prevCells >= 1 && cellSpent && scannerValid);

    const safeStats = incoming.stats
      ? { ...incoming.stats, maxDepthReached: validatedMaxDepth }
      : { ...current.stats, maxDepthReached: validatedMaxDepth };

    const next: PlayerProfile = {
      ...current,
      callsign,
      level: typeof incoming.level === 'number' ? Math.max(current.level, Math.floor(incoming.level)) : current.level,
      xp: typeof incoming.xp === 'number' ? Math.max(0, Math.floor(incoming.xp)) : current.xp,
      astralMark:
        typeof incoming.astralMark === 'number'
          ? Math.max(0, Math.floor(incoming.astralMark))
          : current.astralMark,
      fuel:
        typeof incoming.fuel === 'number'
          ? Math.max(0, Math.min(current.maxFuel, Math.floor(incoming.fuel)))
          : current.fuel,
      awakeningDone:
        typeof incoming.awakeningDone === 'boolean'
          ? incoming.awakeningDone || current.awakeningDone
          : current.awakeningDone,
     inventorySlotsUnlocked: 
        typeof incoming.inventorySlotsUnlocked === 'number' 
          ? Math.max(current.inventorySlotsUnlocked, Math.floor(incoming.inventorySlotsUnlocked)) 
          : current.inventorySlotsUnlocked,
      upgradePoints:
        typeof incoming.upgradePoints === 'number'
          ? Math.max(0, Math.floor(incoming.upgradePoints))
          : current.upgradePoints,
      exploredSectors: Array.isArray(incoming.exploredSectors)
        ? incoming.exploredSectors.filter((s): s is string => typeof s === 'string').slice(0, 20)
        : current.exploredSectors,
      builtModules: current.builtModules,
      activeWeaponId: validWeapon,
      ownedWeaponIds: Array.isArray(incoming.ownedWeaponIds)
        ? Array.from(
            new Set([
              ...current.ownedWeaponIds,
              ...incoming.ownedWeaponIds.filter((id): id is string =>
                WEAPON_CATALOG.some((w) => w.id === id)
              ),
            ])
          )
        : current.ownedWeaponIds,
      equippedArmor: incoming.equippedArmor ?? current.equippedArmor,
      ownedArmorIds: Array.isArray(incoming.ownedArmorIds)
        ? Array.from(
            new Set([
              ...current.ownedArmorIds,
              ...incoming.ownedArmorIds.filter((id): id is string =>
                ARMOR_CATALOG.some((a) => a.id === id)
              ),
            ])
          )
        : current.ownedArmorIds,
      resources:
        incoming.resources && typeof incoming.resources === 'object'
          ? incoming.resources
          : current.resources,
      consumables:
        incoming.consumables && typeof incoming.consumables === 'object'
          ? incoming.consumables
          : current.consumables,
      equippedSkillIds: Array.isArray(incoming.equippedSkillIds)
        ? incoming.equippedSkillIds
            .filter((id): id is string => current.learnedSkillIds.includes(id))
            .slice(0, 6)
        : current.equippedSkillIds,
      currentUniverseDepth: travelValid ? reqDepth : prevPos.depth,
      currentSectorOffset: travelValid ? reqOffset : prevPos.sectorOffset,
      stats: safeStats,
      updatedAt: new Date().toISOString(),
    };

    const state = db.getState();
    state.profiles[current.id] = next;
    db.syncLeaderboardForProfile(next);
    await db.persist(['profiles', 'leaderboard']);
    res.json({ profile: next });
  });

  // --- Crafting & Economy ---
  app.post('/api/craft', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Nicht angemeldet.' });
      return;
    }
    const recipeId = sanitizeText(req.body?.recipeId, 64);
    const result = applyCraftRecipe(current, recipeId);
    if (!result.ok) {
      res.status(400).json({ error: result.message });
      return;
    }
    const state = db.getState();
    state.profiles[current.id] = result.profile;
    db.syncLeaderboardForProfile(result.profile);
    await db.persist(['profiles', 'leaderboard']);
    res.json({ profile: result.profile, message: result.message });
  });

  app.post('/api/shop/buy', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Nicht angemeldet.' });
      return;
    }
    const itemType = sanitizeText(req.body?.itemType, 20);
    const itemId = sanitizeText(req.body?.itemId, 80);
    const amount = Math.max(1, Math.min(20, Math.floor(Number(req.body?.amount ?? 1))));

    const next: PlayerProfile = {
      ...current,
      ownedWeaponIds: [...current.ownedWeaponIds],
      ownedArmorIds: [...current.ownedArmorIds],
      consumables: { ...current.consumables },
    };

    if (itemType === 'weapon') {
      const w = WEAPON_CATALOG.find((x) => x.id === itemId);
      if (!w || w.craftableOnly || w.priceAstralMark <= 0) {
        res.status(400).json({ error: 'Diese Waffe kann nur geschmiedet oder gefunden werden.' });
        return;
      }
      if (next.ownedWeaponIds.includes(w.id)) {
        res.status(400).json({ error: 'Waffe befindet sich bereits in deinem Arsenal.' });
        return;
      }
      if (next.astralMark < w.priceAstralMark) {
        res.status(400).json({ error: 'Nicht genügend Astral-Mark.' });
        return;
      }
      next.astralMark -= w.priceAstralMark;
      next.ownedWeaponIds.push(w.id);
      next.activeWeaponId = w.id;
    } else if (itemType === 'armor') {
      const a = ARMOR_CATALOG.find((x) => x.id === itemId);
      if (!a || a.craftableOnly || a.priceAstralMark <= 0) {
        res.status(400).json({ error: 'Diese Rüstung ist hier nicht käuflich.' });
        return;
      }
      if (next.ownedArmorIds.includes(a.id)) {
        res.status(400).json({ error: 'Rüstung bereits im Besitz.' });
        return;
      }
      if (next.astralMark < a.priceAstralMark) {
        res.status(400).json({ error: 'Nicht genügend Astral-Mark.' });
        return;
      }
      next.astralMark -= a.priceAstralMark;
      next.ownedArmorIds.push(a.id);
      next.equippedArmor = { ...next.equippedArmor, [a.slot]: a.id };
    } else if (itemType === 'consumable') {
      const c = CONSUMABLE_CATALOG.find((x) => x.id === itemId);
      if (!c) {
        res.status(400).json({ error: 'Verbrauchsgegenstand nicht gefunden.' });
        return;
      }
      const total = c.priceAstralMark * amount;
      if (next.astralMark < total) {
        res.status(400).json({ error: 'Nicht genügend Astral-Mark.' });
        return;
      }
      next.astralMark -= total;
      next.consumables[c.id] = (next.consumables[c.id] ?? 0) + amount;
    } else {
      res.status(400).json({ error: 'Unbekannter Artikeltyp.' });
      return;
    }

    next.updatedAt = new Date().toISOString();
    const state = db.getState();
    state.profiles[current.id] = next;
    db.syncLeaderboardForProfile(next);
    await db.persist(['profiles', 'leaderboard']);
    res.json({ profile: next });
  });

  app.post('/api/shop/sell-resource', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Nicht angemeldet.' });
      return;
    }
    const resourceId = sanitizeText(req.body?.resourceId, 48);
    const amount = Number(req.body?.amount ?? 1);
    const result = sellResourceForAstralMark(current, resourceId, amount);
    if (!result.ok) {
      res.status(400).json({ error: result.message });
      return;
    }
    const state = db.getState();
    state.profiles[current.id] = result.profile;
    await db.persist(['profiles']);
    res.json({ profile: result.profile, message: result.message });
  });

  app.post('/api/skills/learn', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Nicht angemeldet.' });
      return;
    }
    const skillId = sanitizeText(req.body?.skillId, 64);
    const skill = SKILL_CATALOG.find((s) => s.id === skillId);
    if (!skill) {
      res.status(400).json({ error: 'Fähigkeit nicht gefunden.' });
      return;
    }
    if (current.learnedSkillIds.includes(skill.id)) {
      res.status(400).json({ error: 'Fähigkeit bereits erlernt.' });
      return;
    }
    if (current.level < skill.requiredLevel) {
      res.status(400).json({ error: `Benötigt Hüter-Stufe ${skill.requiredLevel}.` });
      return;
    }
    if (current.astralMark < skill.learnCostAstralMark) {
      res.status(400).json({ error: 'Nicht genügend Astral-Mark.' });
      return;
    }

    const next: PlayerProfile = {
      ...current,
      astralMark: current.astralMark - skill.learnCostAstralMark,
      learnedSkillIds: [...current.learnedSkillIds, skill.id],
      equippedSkillIds:
        current.equippedSkillIds.length < 6
          ? [...current.equippedSkillIds, skill.id]
          : current.equippedSkillIds,
      updatedAt: new Date().toISOString(),
    };
    const state = db.getState();
    state.profiles[current.id] = next;
    await db.persist(['profiles']);
    res.json({ profile: next });
  });

  app.post('/api/quests/claim', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Nicht angemeldet.' });
      return;
    }
    const questId = sanitizeText(req.body?.questId, 64);
    const quest = QUEST_CATALOG.find((q) => q.id === questId);
    if (!quest) {
      res.status(404).json({ error: 'Quest nicht gefunden.' });
      return;
    }
    if (current.completedQuestIds.includes(quest.id)) {
      res.status(400).json({ error: 'Quest-Belohnung bereits abgeholt.' });
      return;
    }

    let progress = 0;
    if (quest.objectiveType === 'craft_modules') progress = current.builtModules.length;
    else if (quest.objectiveType === 'kill_monsters') progress = current.stats.kills;
    else if (quest.objectiveType === 'craft_items') progress = current.stats.itemsCrafted;
    else if (quest.objectiveType === 'explore_planets') progress = current.stats.planetsExplored;
    else if (quest.objectiveType === 'reach_depth') progress = current.stats.maxDepthReached;
    else if (quest.objectiveType === 'kill_bosses') progress = current.stats.bossKills;

    if (progress < quest.targetCount) {
      res.status(400).json({ error: 'Quest-Ziel noch nicht erreicht.' });
      return;
    }

    let next: PlayerProfile = {
      ...current,
      astralMark: current.astralMark + quest.rewardAstralMark,
      fuel: Math.min(current.maxFuel, current.fuel + (quest.rewardFuel ?? 0)),
      completedQuestIds: [...current.completedQuestIds, quest.id],
      ownedWeaponIds:
        quest.rewardWeaponId && !current.ownedWeaponIds.includes(quest.rewardWeaponId)
          ? [...current.ownedWeaponIds, quest.rewardWeaponId]
          : current.ownedWeaponIds,
      stats: {
        ...current.stats,
        astralMarkEarned: current.stats.astralMarkEarned + quest.rewardAstralMark,
      },
      updatedAt: new Date().toISOString(),
    };
    next = applyXpAndLevelUps(next, quest.rewardXp);

    const state = db.getState();
    state.profiles[current.id] = next;
    db.syncLeaderboardForProfile(next);
    await db.persist(['profiles', 'leaderboard']);
    res.json({ profile: next });
  });

  // --- Leaderboard ---
  app.get('/api/leaderboard', (req, res) => {
    const sortBy = sanitizeText(req.query.sort, 24) || 'lightLevel';
    const list = [...db.getState().leaderboard];
    list.sort((a, b) => {
      if (sortBy === 'kills') return b.kills - a.kills;
      if (sortBy === 'bossKills') return b.bossKills - a.bossKills;
      if (sortBy === 'maxDepthReached') return b.maxDepthReached - a.maxDepthReached;
      if (sortBy === 'damageDealt') return b.damageDealt - a.damageDealt;
      return b.lightLevel - a.lightLevel;
    });
    res.json({ entries: list.slice(0, 50) });
  });

  // --- Chat & Forum ---
  app.get('/api/chat', (_req, res) => {
    res.json({ messages: db.getState().chat.slice(-50) });
  });

  app.post('/api/chat', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Zum Chatten bitte anmelden.' });
      return;
    }
    const text = sanitizeText(req.body?.text, 280);
    if (text.length < 1) {
      res.status(400).json({ error: 'Nachricht darf nicht leer sein.' });
      return;
    }
    const stats = computeEffectiveStats(current);
    const state = db.getState();
    state.chat.push({
      id: `chat_${crypto.randomUUID().slice(0, 8)}`,
      authorId: current.id,
      callsign: current.callsign,
      lightLevel: stats.lightLevel,
      text,
      createdAt: new Date().toISOString(),
    });
    if (state.chat.length > 80) {
      state.chat = state.chat.slice(-80);
    }
    await db.persist(['chat']);
    res.status(201).json({ messages: state.chat.slice(-50) });
  });

  app.get('/api/forum', (_req, res) => {
    res.json({ posts: db.getState().forum });
  });

  app.post('/api/forum', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Zum Schreiben im Forum bitte anmelden.' });
      return;
    }
    const title = sanitizeText(req.body?.title, 90);
    const body = sanitizeText(req.body?.body, 1200);
    const categoryRaw = sanitizeText(req.body?.category, 24);
    const validCategories = ['Strategie', 'Handel', 'Universum', 'Weltgeschehen'] as const;
    const category = validCategories.includes(categoryRaw as (typeof validCategories)[number])
      ? (categoryRaw as (typeof validCategories)[number])
      : 'Strategie';

    if (title.length < 3 || body.length < 5) {
      res.status(400).json({ error: 'Bitte aussagekräftigen Titel und Text eingeben.' });
      return;
    }
    const state = db.getState();
    state.forum.unshift({
      id: `post_${crypto.randomUUID().slice(0, 8)}`,
      authorId: current.id,
      callsign: current.callsign,
      category,
      title,
      body,
      replies: [],
      createdAt: new Date().toISOString(),
    });
    if (state.forum.length > 60) state.forum = state.forum.slice(0, 60);
    await db.persist(['forum']);
    res.status(201).json({ posts: state.forum });
  });

  app.post('/api/forum/:id/reply', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Zum Antworten bitte anmelden.' });
      return;
    }
    const post = db.getState().forum.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Beitrag nicht gefunden.' });
      return;
    }
    const text = sanitizeText(req.body?.text, 500);
    if (text.length < 2) {
      res.status(400).json({ error: 'Antwort darf nicht leer sein.' });
      return;
    }
    post.replies.push({
      id: `rep_${crypto.randomUUID().slice(0, 8)}`,
      authorId: current.id,
      callsign: current.callsign,
      text,
      createdAt: new Date().toISOString(),
    });
    await db.persist(['forum']);
    res.json({ posts: db.getState().forum });
  });

  // --- Player-to-Player Trading Post (Handelsplatz) ---
  app.get('/api/marketplace', (_req, res) => {
    res.json({ listings: db.getState().marketplace });
  });

  app.post('/api/marketplace/list', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Bitte anmelden, um Angebote einzustellen.' });
      return;
    }
    const itemType = sanitizeText(req.body?.itemType, 20) as 'weapon' | 'armor' | 'resource' | 'consumable';
    const itemId = sanitizeText(req.body?.itemId, 80);
    const amount = Math.max(1, Math.min(50, Math.floor(Number(req.body?.amount ?? 1))));
    const priceAstralMark = Math.max(10, Math.min(250000, Math.floor(Number(req.body?.priceAstralMark ?? 0))));

    const next: PlayerProfile = {
      ...current,
      ownedWeaponIds: [...current.ownedWeaponIds],
      ownedArmorIds: [...current.ownedArmorIds],
      resources: { ...current.resources },
      consumables: { ...current.consumables },
    };

    let itemName = '';
    let rarity: Rarity = 'gewoehnlich';

    if (itemType === 'weapon') {
      if (next.ownedWeaponIds.length <= 1 || next.activeWeaponId === itemId) {
        res.status(400).json({ error: 'Deine aktiv ausgerüstete oder einzige Waffe kann nicht verkauft werden.' });
        return;
      }
      if (!next.ownedWeaponIds.includes(itemId)) {
        res.status(400).json({ error: 'Waffe nicht im Besitz.' });
        return;
      }
      const w = getWeaponById(itemId);
      itemName = w.name;
      rarity = w.rarity;
      next.ownedWeaponIds = next.ownedWeaponIds.filter((id) => id !== itemId);
    } else if (itemType === 'armor') {
      if (!next.ownedArmorIds.includes(itemId)) {
        res.status(400).json({ error: 'Rüstung nicht im Besitz.' });
        return;
      }
      const a = getArmorById(itemId);
      if (!a) {
        res.status(400).json({ error: 'Ungültige Rüstung.' });
        return;
      }
      if (next.equippedArmor[a.slot] === itemId) {
        res.status(400).json({ error: 'Lege die Rüstung zuerst ab, bevor du sie anbietest.' });
        return;
      }
      itemName = a.name;
      rarity = a.rarity;
      next.ownedArmorIds = next.ownedArmorIds.filter((id) => id !== itemId);
    } else if (itemType === 'resource') {
      const def = getResourceById(itemId);
      if (!def || (next.resources[itemId] ?? 0) < amount) {
        res.status(400).json({ error: 'Nicht genügend Rohstoffe im Lager.' });
        return;
      }
      itemName = def.name;
      rarity = def.rarity;
      next.resources[itemId] = (next.resources[itemId] ?? 0) - amount;
    } else if (itemType === 'consumable') {
      const c = getConsumableById(itemId);
      if (!c || (next.consumables[itemId] ?? 0) < amount) {
        res.status(400).json({ error: 'Nicht genügend Gegenstände im Beutel.' });
        return;
      }
      itemName = c.name;
      rarity = c.rarity;
      next.consumables[itemId] = (next.consumables[itemId] ?? 0) - amount;
    } else {
      res.status(400).json({ error: 'Ungültiger Handelstyp.' });
      return;
    }

    const state = db.getState();
    state.profiles[current.id] = next;
    state.marketplace.unshift({
      id: `mkt_${crypto.randomUUID().slice(0, 8)}`,
      sellerId: current.id,
      sellerCallsign: current.callsign,
      itemType,
      itemId,
      itemName,
      rarity,
      amount: itemType === 'weapon' || itemType === 'armor' ? 1 : amount,
      priceAstralMark,
      createdAt: new Date().toISOString(),
    });

    await db.persist(['profiles', 'marketplace']);
    res.status(201).json({ profile: next, listings: state.marketplace });
  });

  app.post('/api/marketplace/buy', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Bitte anmelden, um zu handeln.' });
      return;
    }
    const listingId = sanitizeText(req.body?.listingId, 64);
    const state = db.getState();
    const idx = state.marketplace.findIndex((l) => l.id === listingId);
    if (idx === -1) {
      res.status(404).json({ error: 'Angebot nicht mehr verfügbar.' });
      return;
    }
    const listing = state.marketplace[idx];
    if (listing.sellerId === current.id) {
      res.status(400).json({ error: 'Du kannst dein eigenes Angebot nicht kaufen.' });
      return;
    }
    if (current.astralMark < listing.priceAstralMark) {
      res.status(400).json({ error: 'Nicht genügend Astral-Mark.' });
      return;
    }

    const buyer: PlayerProfile = {
      ...current,
      astralMark: current.astralMark - listing.priceAstralMark,
      ownedWeaponIds: [...current.ownedWeaponIds],
      ownedArmorIds: [...current.ownedArmorIds],
      resources: { ...current.resources },
      consumables: { ...current.consumables },
      updatedAt: new Date().toISOString(),
    };

    if (listing.itemType === 'weapon') {
      if (buyer.ownedWeaponIds.includes(listing.itemId)) {
        res.status(400).json({ error: 'Diese Waffe besitzt du bereits.' });
        return;
      }
      buyer.ownedWeaponIds.push(listing.itemId);
    } else if (listing.itemType === 'armor') {
      if (buyer.ownedArmorIds.includes(listing.itemId)) {
        res.status(400).json({ error: 'Diese Rüstung besitzt du bereits.' });
        return;
      }
      buyer.ownedArmorIds.push(listing.itemId);
    } else if (listing.itemType === 'resource') {
      buyer.resources[listing.itemId] = (buyer.resources[listing.itemId] ?? 0) + listing.amount;
    } else if (listing.itemType === 'consumable') {
      buyer.consumables[listing.itemId] = (buyer.consumables[listing.itemId] ?? 0) + listing.amount;
    }

    // Verkäufer gutschreiben, falls echter Spieler
    if (state.profiles[listing.sellerId]) {
      const seller = state.profiles[listing.sellerId];
      state.profiles[listing.sellerId] = {
        ...seller,
        astralMark: seller.astralMark + listing.priceAstralMark,
        stats: {
          ...seller.stats,
          astralMarkEarned: seller.stats.astralMarkEarned + listing.priceAstralMark,
        },
        updatedAt: new Date().toISOString(),
      };
    }

    state.profiles[buyer.id] = buyer;
    state.marketplace.splice(idx, 1);
    await db.persist(['profiles', 'marketplace']);
    res.json({ profile: buyer, listings: state.marketplace });
  });

  app.post('/api/marketplace/cancel', async (req, res) => {
    const current = getAuthenticatedProfile(req);
    if (!current) {
      res.status(401).json({ error: 'Nicht angemeldet.' });
      return;
    }
    const listingId = sanitizeText(req.body?.listingId, 64);
    const state = db.getState();
    const idx = state.marketplace.findIndex((l) => l.id === listingId);
    if (idx === -1) {
      res.status(404).json({ error: 'Angebot nicht gefunden.' });
      return;
    }
    const listing = state.marketplace[idx];
    if (listing.sellerId !== current.id) {
      res.status(403).json({ error: 'Du kannst nur eigene Angebote zurückziehen.' });
      return;
    }

    const next: PlayerProfile = {
      ...current,
      ownedWeaponIds: [...current.ownedWeaponIds],
      ownedArmorIds: [...current.ownedArmorIds],
      resources: { ...current.resources },
      consumables: { ...current.consumables },
    };

    if (listing.itemType === 'weapon' && !next.ownedWeaponIds.includes(listing.itemId)) {
      next.ownedWeaponIds.push(listing.itemId);
    } else if (listing.itemType === 'armor' && !next.ownedArmorIds.includes(listing.itemId)) {
      next.ownedArmorIds.push(listing.itemId);
    } else if (listing.itemType === 'resource') {
      next.resources[listing.itemId] = (next.resources[listing.itemId] ?? 0) + listing.amount;
    } else if (listing.itemType === 'consumable') {
      next.consumables[listing.itemId] = (next.consumables[listing.itemId] ?? 0) + listing.amount;
    }

    state.profiles[current.id] = next;
    state.marketplace.splice(idx, 1);
    await db.persist(['profiles', 'marketplace']);
    res.json({ profile: next, listings: state.marketplace });
  });

  // --- Vite Dev Middleware / Production Static Serving ---
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build nicht gefunden. Bitte npm run build ausführen.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sternenwacht Server läuft auf Port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server-Startfehler:', err);
  process.exit(1);
});
