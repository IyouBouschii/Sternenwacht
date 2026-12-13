import fs from 'node:fs';
import path from 'node:path';
import type {
  ChatMessage,
  ForumPost,
  LeaderboardEntry,
  MarketListing,
  PlayerProfile,
} from '../src/game/types.ts';
import { computeEffectiveStats } from '../src/game/crafting.ts';

export interface UserAccount {
  id: string;
  username: string;
  usernameLower: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

export interface DatabaseState {
  users: UserAccount[];
  profiles: Record<string, PlayerProfile>;
  leaderboard: LeaderboardEntry[];
  marketplace: MarketListing[];
  chat: ChatMessage[];
  forum: ForumPost[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');

const FILES = {
  users: path.join(DATA_DIR, 'users.json'),
  profiles: path.join(DATA_DIR, 'profiles.json'),
  leaderboard: path.join(DATA_DIR, 'leaderboard.json'),
  marketplace: path.join(DATA_DIR, 'marketplace.json'),
  chat: path.join(DATA_DIR, 'chat.json'),
  forum: path.join(DATA_DIR, 'forum.json'),
};

function createInitialSeedData(): DatabaseState {
  const now = new Date().toISOString();
  return {
    users: [],
    profiles: {},
    leaderboard: [
      {
        id: 'npc_valkyrie',
        callsign: 'Kommandant Vaelen',
        level: 14,
        lightLevel: 1090,
        kills: 342,
        bossKills: 41,
        maxDepthReached: 28,
        damageDealt: 184500,
        isNpc: true,
      },
      {
        id: 'npc_solara',
        callsign: 'Meisterin Solara',
        level: 12,
        lightLevel: 980,
        kills: 289,
        bossKills: 33,
        maxDepthReached: 22,
        damageDealt: 149200,
        isNpc: true,
      },
      {
        id: 'npc_nyx',
        callsign: 'Gelehrte Nyx',
        level: 10,
        lightLevel: 845,
        kills: 214,
        bossKills: 24,
        maxDepthReached: 17,
        damageDealt: 112400,
        isNpc: true,
      },
      {
        id: 'npc_kael',
        callsign: 'Wächter Kael',
        level: 8,
        lightLevel: 690,
        kills: 158,
        bossKills: 15,
        maxDepthReached: 11,
        damageDealt: 78900,
        isNpc: true,
      },
    ],
    marketplace: [
      {
        id: 'seed_mkt_1',
        sellerId: 'npc_solara',
        sellerCallsign: 'Meisterin Solara',
        itemType: 'weapon',
        itemId: 'handfeuerwaffe_4_daemmerungseid',
        itemName: 'Dämmerungseid',
        rarity: 'selten',
        amount: 1,
        priceAstralMark: 740,
        createdAt: now,
      },
      {
        id: 'seed_mkt_2',
        sellerId: 'npc_kael',
        sellerCallsign: 'Wächter Kael',
        itemType: 'resource',
        itemId: 'aether_kristall',
        itemName: 'Äther-Kristall',
        rarity: 'selten',
        amount: 4,
        priceAstralMark: 290,
        createdAt: now,
      },
      {
        id: 'seed_mkt_3',
        sellerId: 'npc_nyx',
        sellerCallsign: 'Gelehrte Nyx',
        itemType: 'consumable',
        itemId: 'trank_stark',
        itemName: 'Starker Äther-Heiltrank',
        rarity: 'selten',
        amount: 2,
        priceAstralMark: 280,
        createdAt: now,
      },
    ],
    chat: [
      {
        id: 'seed_chat_1',
        authorId: 'npc_valkyrie',
        callsign: 'Kommandant Vaelen',
        lightLevel: 1090,
        text: 'Willkommen in der Letzten Stadt, Hüter. Prüft eure Treibstoffreserven, bevor ihr in tiefe Sektoren springt!',
        createdAt: now,
      },
      {
        id: 'seed_chat_2',
        authorId: 'npc_solara',
        callsign: 'Meisterin Solara',
        lightLevel: 980,
        text: 'Neue Baupläne für Heiltränke und mythische Solar-Waffen stehen an der Schmiede bereit.',
        createdAt: now,
      },
    ],
    forum: [
      {
        id: 'seed_forum_1',
        authorId: 'npc_valkyrie',
        callsign: 'Kommandant Vaelen',
        category: 'Strategie',
        title: 'Überleben in hohen Gefahrenstufen (Stufe 10+)',
        body: 'Vergesst nicht, bei starken Gegnern Schilde mit dem passenden Element zu brechen und immer genügend Äther-Heiltränke aus der Schmiede mitzuführen.',
        replies: [
          {
            id: 'seed_rep_1',
            authorId: 'npc_kael',
            callsign: 'Wächter Kael',
            text: 'Und Stasis-Frost verschafft euch oft eine ganze kostenlose Runde gegen Sektor-Bosse!',
            createdAt: now,
          },
        ],
        createdAt: now,
      },
      {
        id: 'seed_forum_2',
        authorId: 'npc_nyx',
        callsign: 'Gelehrte Nyx',
        category: 'Universum',
        title: 'Seltene Dunkelmaterie-Kerne im tiefen Raum',
        body: 'Ab Gefahrenstufe 4 tauchen verstärkt Dunkelmaterie-Kerne und ab Stufe 8 sogar Mythische Licht-Relikte auf den Planeten auf.',
        replies: [],
        createdAt: now,
      },
    ],
  };
}

function readJsonOrDefault<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) {
      writeJsonAtomic(filePath, fallback);
      return fallback;
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

class LocalFileDatabase {
  private state: DatabaseState;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const seed = createInitialSeedData();
    this.state = {
      users: readJsonOrDefault(FILES.users, seed.users),
      profiles: readJsonOrDefault(FILES.profiles, seed.profiles),
      leaderboard: readJsonOrDefault(FILES.leaderboard, seed.leaderboard),
      marketplace: readJsonOrDefault(FILES.marketplace, seed.marketplace),
      chat: readJsonOrDefault(FILES.chat, seed.chat),
      forum: readJsonOrDefault(FILES.forum, seed.forum),
    };
  }

  getState(): DatabaseState {
    return this.state;
  }

  persist(keys: Array<keyof DatabaseState>): Promise<void> {
    this.writeQueue = this.writeQueue.then(() => {
      for (const key of keys) {
        writeJsonAtomic(FILES[key], this.state[key]);
      }
    });
    return this.writeQueue;
  }

  syncLeaderboardForProfile(profile: PlayerProfile): void {
    const stats = computeEffectiveStats(profile);
    const entry: LeaderboardEntry = {
      id: profile.id,
      callsign: profile.callsign,
      level: profile.level,
      lightLevel: stats.lightLevel,
      kills: profile.stats.kills,
      bossKills: profile.stats.bossKills,
      maxDepthReached: profile.stats.maxDepthReached,
      damageDealt: profile.stats.damageDealt,
      isNpc: false,
    };
    const idx = this.state.leaderboard.findIndex((e) => e.id === profile.id);
    if (idx >= 0) {
      this.state.leaderboard[idx] = entry;
    } else {
      this.state.leaderboard.push(entry);
    }
  }
}

export const db = new LocalFileDatabase();
