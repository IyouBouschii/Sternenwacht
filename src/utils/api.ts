import type {
  ChatMessage,
  ForumPost,
  LeaderboardEntry,
  MarketListing,
  PlayerProfile,
} from '../game/types.ts';

async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Anfrage fehlgeschlagen (${res.status})`);
  }
  return data;
}

export const api = {
  me: () => apiRequest<{ profile: PlayerProfile | null }>('/api/auth/me'),
  register: (username: string, callsign: string, password: string) =>
    apiRequest<{ profile: PlayerProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, callsign, password }),
    }),
  login: (username: string, password: string) =>
    apiRequest<{ profile: PlayerProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  logout: () =>
    apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  saveProfile: (profile: PlayerProfile) =>
    apiRequest<{ profile: PlayerProfile }>('/api/profile/save', {
      method: 'POST',
      body: JSON.stringify({ profile }),
    }),
  craft: (recipeId: string) =>
    apiRequest<{ profile: PlayerProfile; message: string }>('/api/craft', {
      method: 'POST',
      body: JSON.stringify({ recipeId }),
    }),
  buyFromShop: (itemType: 'weapon' | 'armor' | 'consumable', itemId: string, amount = 1) =>
    apiRequest<{ profile: PlayerProfile }>('/api/shop/buy', {
      method: 'POST',
      body: JSON.stringify({ itemType, itemId, amount }),
    }),
  sellResource: (resourceId: string, amount: number) =>
    apiRequest<{ profile: PlayerProfile; message: string }>('/api/shop/sell-resource', {
      method: 'POST',
      body: JSON.stringify({ resourceId, amount }),
    }),
  learnSkill: (skillId: string) =>
    apiRequest<{ profile: PlayerProfile }>('/api/skills/learn', {
      method: 'POST',
      body: JSON.stringify({ skillId }),
    }),
  claimQuest: (questId: string) =>
    apiRequest<{ profile: PlayerProfile }>('/api/quests/claim', {
      method: 'POST',
      body: JSON.stringify({ questId }),
    }),
  getLeaderboard: (sort = 'lightLevel') =>
    apiRequest<{ entries: LeaderboardEntry[] }>(`/api/leaderboard?sort=${encodeURIComponent(sort)}`),
  getChat: () => apiRequest<{ messages: ChatMessage[] }>('/api/chat'),
  sendChat: (text: string) =>
    apiRequest<{ messages: ChatMessage[] }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  getForum: () => apiRequest<{ posts: ForumPost[] }>('/api/forum'),
  createForumPost: (category: string, title: string, body: string) =>
    apiRequest<{ posts: ForumPost[] }>('/api/forum', {
      method: 'POST',
      body: JSON.stringify({ category, title, body }),
    }),
  replyForumPost: (postId: string, text: string) =>
    apiRequest<{ posts: ForumPost[] }>(`/api/forum/${encodeURIComponent(postId)}/reply`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  getMarketplace: () => apiRequest<{ listings: MarketListing[] }>('/api/marketplace'),
  listOnMarket: (
    itemType: 'weapon' | 'armor' | 'resource' | 'consumable',
    itemId: string,
    amount: number,
    priceAstralMark: number
  ) =>
    apiRequest<{ profile: PlayerProfile; listings: MarketListing[] }>('/api/marketplace/list', {
      method: 'POST',
      body: JSON.stringify({ itemType, itemId, amount, priceAstralMark }),
    }),
  buyFromMarket: (listingId: string) =>
    apiRequest<{ profile: PlayerProfile; listings: MarketListing[] }>('/api/marketplace/buy', {
      method: 'POST',
      body: JSON.stringify({ listingId }),
    }),
  cancelMarketListing: (listingId: string) =>
    apiRequest<{ profile: PlayerProfile; listings: MarketListing[] }>('/api/marketplace/cancel', {
      method: 'POST',
      body: JSON.stringify({ listingId }),
    }),
};
