import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  MessageSquare,
  Send,
  Trophy,
} from 'lucide-react';
import {
  QUEST_CATALOG,
  RARITY_COLORS,
  RARITY_LABELS,
  getArmorById,
  getConsumableById,
  getResourceById,
  getWeaponById,
} from '../game/catalog.ts';
import type {
  ChatMessage,
  ForumPost,
  LeaderboardEntry,
  MarketListing,
  PlayerProfile,
} from '../game/types.ts';
import { api } from '../utils/api.ts';
import { soundFx } from '../utils/audio.ts';

interface CityHubSocialProps {
  tab: 'handel' | 'quests' | 'sozial' | 'rangliste';
  profile: PlayerProfile;
  isDemoMode: boolean;
  onProfileChanged: (next: PlayerProfile) => void;
  onNotify: (msg: string) => void;
}

export function CityHubSocial({
  tab,
  profile,
  isDemoMode,
  onProfileChanged,
  onNotify,
}: CityHubSocialProps) {
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [forumPosts, setForumPosts] = useState<ForumPost[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [sortBy, setSortBy] = useState<string>('lightLevel');

  // Handelsplatz Angebot erstellen
  const [listItemType, setListItemType] = useState<'resource' | 'weapon' | 'armor' | 'consumable'>('resource');
  const [listItemId, setListItemId] = useState<string>('');
  const [listAmount, setListAmount] = useState<number>(1);
  const [listPrice, setListPrice] = useState<number>(120);

  // Chat & Forum
  const [chatInput, setChatInput] = useState('');
  const [forumCat, setForumCat] = useState<'Strategie' | 'Handel' | 'Universum' | 'Weltgeschehen'>('Strategie');
  const [forumTitle, setForumTitle] = useState('');
  const [forumBody, setForumBody] = useState('');
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  useEffect(() => {
    if (tab === 'handel') {
      void api.getMarketplace().then((r) => setListings(r.listings)).catch(() => {});
    } else if (tab === 'sozial') {
      void api.getChat().then((r) => setChatMessages(r.messages)).catch(() => {});
      void api.getForum().then((r) => setForumPosts(r.posts)).catch(() => {});
    } else if (tab === 'rangliste') {
      void api.getLeaderboard(sortBy).then((r) => setLeaderboard(r.entries)).catch(() => {});
    }
  }, [tab, sortBy]);

  if (tab === 'quests') {
    return (
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[#F4F6FA]">Quest-Terminal der Letzten Stadt</h2>
          <span className="text-xs text-[#9AA6BE] font-mono-nums">
            Abgeschlossen: {profile.completedQuestIds.length} / {QUEST_CATALOG.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {QUEST_CATALOG.map((q) => {
            const claimed = profile.completedQuestIds.includes(q.id);
            let progress = 0;
            if (q.objectiveType === 'craft_modules') progress = profile.builtModules.length;
            else if (q.objectiveType === 'kill_monsters') progress = profile.stats.kills;
            else if (q.objectiveType === 'craft_items') progress = profile.stats.itemsCrafted;
            else if (q.objectiveType === 'explore_planets') progress = profile.stats.planetsExplored;
            else if (q.objectiveType === 'reach_depth') progress = profile.stats.maxDepthReached;
            else if (q.objectiveType === 'kill_bosses') progress = profile.stats.bossKills;

            const pct = Math.min(100, Math.round((progress / q.targetCount) * 100));
            const ready = !claimed && progress >= q.targetCount;

            return (
              <div
                key={q.id}
                className="scifi-panel p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#9AA6BE]">
                    <span>Auftraggeber: {q.giver}</span>
                    <span className="capitalize">{q.category}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#F4F6FA]">{q.title}</h3>
                  <p className="text-xs text-[#C4CDDF] leading-relaxed">{q.description}</p>
                  <div className="pt-1">
                    <div className="flex justify-between text-xs font-mono-nums mb-1 text-[#9AA6BE]">
                      <span>Fortschritt</span>
                      <span>
                        {Math.min(progress, q.targetCount)} / {q.targetCount}
                      </span>
                    </div>
                    <div className="h-2 bg-[#0B0E14] rounded overflow-hidden border border-white/10">
                      <div
                        className="h-full bg-[#E2B659] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/5">
                  <div className="text-xs font-mono-nums text-[#E2B659]">
                    +{q.rewardAstralMark} Astral-Mark · +{q.rewardXp} EP
                    {q.rewardFuel ? ` · +${q.rewardFuel} Treibstoff` : ''}
                  </div>
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={async () => {
                      if (isDemoMode) {
                        onNotify('Quest-Einlösung erfordert ein registriertes Konto.');
                        return;
                      }
                      try {
                        const res = await api.claimQuest(q.id);
                        soundFx.playVictory();
                        onProfileChanged(res.profile);
                        onNotify(`Quest abgeschlossen: ${q.title}`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Fehler beim Einlösen.');
                      }
                    }}
                    className="px-3.5 py-2 rounded bg-[#E2B659] text-[#0B0E14] font-semibold text-xs disabled:bg-[#181F2E] disabled:text-[#64748B] whitespace-nowrap cursor-pointer"
                  >
                    {claimed ? 'Abgeschlossen' : ready ? 'Belohnung abholen' : 'Offen'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  if (tab === 'handel') {
    const ownedResources = Object.entries(profile.resources).filter(([, q]) => q > 0);
    const sellableWeapons = profile.ownedWeaponIds.filter((id) => id !== profile.activeWeaponId);
    const sellableArmor = profile.ownedArmorIds.filter(
      (id) => !Object.values(profile.equippedArmor).includes(id)
    );
    const ownedConsumables = Object.entries(profile.consumables).filter(([, q]) => q > 0);

    const optionsForType =
      listItemType === 'resource'
        ? ownedResources.map(([id, q]) => ({
            id,
            label: `${getResourceById(id)?.name ?? id} (${q}x)`,
          }))
        : listItemType === 'weapon'
        ? sellableWeapons.map((id) => ({
            id,
            label: getWeaponById(id).name,
          }))
        : listItemType === 'armor'
        ? sellableArmor.map((id) => ({
            id,
            label: getArmorById(id)?.name ?? id,
          }))
        : ownedConsumables.map(([id, q]) => ({
            id,
            label: `${getConsumableById(id)?.name ?? id} (${q}x)`,
          }));

    const selectedId =
      optionsForType.find((o) => o.id === listItemId)?.id ?? optionsForType[0]?.id ?? '';

    return (
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#F4F6FA]">
              Spieler-Handelsplatz ({listings.length} Angebote)
            </h2>
            <button
              type="button"
              onClick={() => api.getMarketplace().then((r) => setListings(r.listings))}
              className="text-xs text-[#E2B659] hover:underline cursor-pointer"
            >
              Aktualisieren
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {listings.map((item) => {
              const isMine = item.sellerId === profile.id;
              return (
                <div
                  key={item.id}
                  className="scifi-panel p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#9AA6BE]">
                      <span>Anbieter: {item.sellerCallsign}</span>
                      <span style={{ color: RARITY_COLORS[item.rarity] }}>
                        {RARITY_LABELS[item.rarity]}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#F4F6FA] mt-1">
                      {item.amount > 1 ? `${item.amount}x ` : ''}
                      {item.itemName}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <span className="text-sm font-mono-nums font-bold text-[#E2B659]">
                      {item.priceAstralMark} Astral-Mark
                    </span>
                    {isMine ? (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await api.cancelMarketListing(item.id);
                            onProfileChanged(res.profile);
                            setListings(res.listings);
                            onNotify('Angebot zurückgezogen.');
                          } catch (err) {
                            onNotify(err instanceof Error ? err.message : 'Fehler.');
                          }
                        }}
                        className="px-3 py-1.5 rounded bg-[#181F2E] border border-white/15 text-xs text-[#FCA5A5] cursor-pointer"
                      >
                        Zurückziehen
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isDemoMode || profile.astralMark < item.priceAstralMark}
                        onClick={async () => {
                          try {
                            const res = await api.buyFromMarket(item.id);
                            soundFx.playCraft();
                            onProfileChanged(res.profile);
                            setListings(res.listings);
                            onNotify(`${item.itemName} auf dem Handelsplatz gekauft.`);
                          } catch (err) {
                            onNotify(err instanceof Error ? err.message : 'Kauf fehlgeschlagen.');
                          }
                        }}
                        className="px-3.5 py-1.5 rounded bg-[#E2B659] text-[#0B0E14] font-semibold text-xs disabled:bg-[#181F2E] disabled:text-[#64748B] cursor-pointer"
                      >
                        Kaufen
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="lg:col-span-4 scifi-panel p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2 text-base font-bold text-[#F4F6FA]">
            <ArrowLeftRight className="w-4 h-4 text-[#E2B659]" />
            <span>Eigenes Angebot einstellen</span>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="mkt-type" className="block text-xs text-[#C4CDDF] mb-1">
                Kategorie
              </label>
              <select
                id="mkt-type"
                value={listItemType}
                onChange={(e) => {
                  setListItemType(e.target.value as typeof listItemType);
                  setListItemId('');
                }}
                className="w-full px-3 py-2 rounded bg-[#0B0E14] border border-white/15 text-xs text-[#F4F6FA]"
              >
                <option value="resource">Rohstoff</option>
                <option value="weapon">Waffe</option>
                <option value="armor">Rüstung</option>
                <option value="consumable">Heiltrank / Zelle</option>
              </select>
            </div>

            <div>
              <label htmlFor="mkt-item" className="block text-xs text-[#C4CDDF] mb-1">
                Gegenstand aus Inventar
              </label>
              <select
                id="mkt-item"
                value={selectedId}
                onChange={(e) => setListItemId(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#0B0E14] border border-white/15 text-xs text-[#F4F6FA]"
              >
                {optionsForType.length === 0 ? (
                  <option value="">Kein passender Gegenstand verfügbar</option>
                ) : (
                  optionsForType.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))
                )}
              </select>
            </div>

            {(listItemType === 'resource' || listItemType === 'consumable') && (
              <div>
                <label htmlFor="mkt-amount" className="block text-xs text-[#C4CDDF] mb-1">
                  Menge
                </label>
                <input
                  id="mkt-amount"
                  type="number"
                  min={1}
                  max={50}
                  value={listAmount}
                  onChange={(e) => setListAmount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded bg-[#0B0E14] border border-white/15 text-xs font-mono-nums text-[#F4F6FA]"
                />
              </div>
            )}

            <div>
              <label htmlFor="mkt-price" className="block text-xs text-[#C4CDDF] mb-1">
                Preis in Astral-Mark
              </label>
              <input
                id="mkt-price"
                type="number"
                min={10}
                value={listPrice}
                onChange={(e) => setListPrice(Math.max(10, Number(e.target.value) || 10))}
                className="w-full px-3 py-2 rounded bg-[#0B0E14] border border-white/15 text-xs font-mono-nums text-[#F4F6FA]"
              />
            </div>

            <button
              type="button"
              disabled={isDemoMode || !selectedId}
              onClick={async () => {
                try {
                  const res = await api.listOnMarket(
                    listItemType,
                    selectedId,
                    listAmount,
                    listPrice
                  );
                  soundFx.playClick();
                  onProfileChanged(res.profile);
                  setListings(res.listings);
                  onNotify('Angebot auf dem Handelsplatz eingestellt.');
                } catch (err) {
                  onNotify(err instanceof Error ? err.message : 'Einstellen fehlgeschlagen.');
                }
              }}
              className="w-full py-2.5 px-4 rounded bg-[#E2B659] text-[#0B0E14] font-semibold text-xs disabled:bg-[#181F2E] disabled:text-[#64748B] cursor-pointer"
            >
              Angebot veröffentlichen
            </button>
          </div>
        </aside>
      </section>
    );
  }

  if (tab === 'sozial') {
    return (
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Stadt-Chat */}
        <div className="lg:col-span-5 scifi-panel p-5 flex flex-col h-[520px]">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h2 className="text-base font-bold text-[#F4F6FA] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#E2B659]" />
              <span>Stadt-Chat</span>
            </h2>
            <button
              type="button"
              onClick={() => api.getChat().then((r) => setChatMessages(r.messages))}
              className="text-xs text-[#E2B659] hover:underline cursor-pointer"
            >
              Neu laden
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-1">
            {chatMessages.map((msg) => (
              <div key={msg.id} className="text-xs space-y-0.5">
                <div className="flex items-center gap-2 text-[#E2B659]">
                  <span className="font-semibold">{msg.callsign}</span>
                  <span className="text-[#64748B] font-mono-nums">
                    Licht {msg.lightLevel}
                  </span>
                </div>
                <p className="text-[#DCE3F0] leading-relaxed">{msg.text}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              if (isDemoMode) {
                onNotify('Zum Senden im Chat bitte ein Konto registrieren.');
                return;
              }
              try {
                const res = await api.sendChat(chatInput);
                setChatMessages(res.messages);
                setChatInput('');
                soundFx.playClick();
              } catch (err) {
                onNotify(err instanceof Error ? err.message : 'Fehler beim Senden.');
              }
            }}
            className="pt-3 border-t border-white/10 flex gap-2"
          >
            <label htmlFor="chat-msg" className="sr-only">
              Chat-Nachricht eingeben
            </label>
            <input
              id="chat-msg"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Nachricht an alle Hüter …"
              className="flex-1 px-3 py-2 rounded bg-[#0B0E14] border border-white/15 text-xs text-[#F4F6FA]"
            />
            <button
              type="submit"
              aria-label="Nachricht senden"
              className="px-3.5 py-2 rounded bg-[#E2B659] text-[#0B0E14] font-semibold text-xs cursor-pointer flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Turm-Forum */}
        <div className="lg:col-span-7 space-y-4">
          <div className="scifi-panel p-5 space-y-3">
            <h2 className="text-base font-bold text-[#F4F6FA]">Neuen Forumsbeitrag verfassen</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (isDemoMode) {
                  onNotify('Für Forumsbeiträge bitte anmelden.');
                  return;
                }
                try {
                  const res = await api.createForumPost(forumCat, forumTitle, forumBody);
                  setForumPosts(res.posts);
                  setForumTitle('');
                  setForumBody('');
                  soundFx.playClick();
                } catch (err) {
                  onNotify(err instanceof Error ? err.message : 'Fehler beim Erstellen.');
                }
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="forum-cat" className="sr-only">
                    Kategorie
                  </label>
                  <select
                    id="forum-cat"
                    value={forumCat}
                    onChange={(e) => setForumCat(e.target.value as typeof forumCat)}
                    className="w-full px-3 py-2 rounded bg-[#0B0E14] border border-white/15 text-xs text-[#F4F6FA]"
                  >
                    <option value="Strategie">Strategie</option>
                    <option value="Handel">Handel</option>
                    <option value="Universum">Universum</option>
                    <option value="Weltgeschehen">Weltgeschehen</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="forum-title" className="sr-only">
                    Titel des Beitrags
                  </label>
                  <input
                    id="forum-title"
                    type="text"
                    required
                    value={forumTitle}
                    onChange={(e) => setForumTitle(e.target.value)}
                    placeholder="Thema / Überschrift"
                    className="w-full px-3 py-2 rounded bg-[#0B0E14] border border-white/15 text-xs text-[#F4F6FA]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="forum-body" className="sr-only">
                  Beitragstext
                </label>
                <textarea
                  id="forum-body"
                  required
                  rows={2}
                  value={forumBody}
                  onChange={(e) => setForumBody(e.target.value)}
                  placeholder="Teile Taktiken, Planetenkoordinaten oder Handelsgesuche …"
                  className="w-full px-3 py-2 rounded bg-[#0B0E14] border border-white/15 text-xs text-[#F4F6FA]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-[#E2B659] text-[#0B0E14] font-semibold text-xs cursor-pointer"
              >
                Beitrag veröffentlichen
              </button>
            </form>
          </div>

          <div className="space-y-3">
            {forumPosts.map((post) => (
              <article
                key={post.id}
                className="scifi-panel p-5 space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-[#9AA6BE]">
                  <span>
                    {post.category} · {post.callsign}
                  </span>
                  <span className="font-mono-nums">{post.replies.length} Antworten</span>
                </div>
                <h3 className="text-base font-bold text-[#F4F6FA]">{post.title}</h3>
                <p className="text-xs text-[#C4CDDF] leading-relaxed">{post.body}</p>

                {post.replies.length > 0 && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    {post.replies.map((rep) => (
                      <div key={rep.id} className="text-xs text-[#DCE3F0] pl-3">
                        <span className="font-semibold text-[#E2B659]">{rep.callsign}: </span>
                        <span>{rep.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <label htmlFor={`rep-${post.id}`} className="sr-only">
                    Antwort verfassen
                  </label>
                  <input
                    id={`rep-${post.id}`}
                    type="text"
                    value={replyText[post.id] ?? ''}
                    onChange={(e) =>
                      setReplyText((prev) => ({ ...prev, [post.id]: e.target.value }))
                    }
                    placeholder="Antwort schreiben …"
                    className="flex-1 px-3 py-1.5 rounded bg-[#0B0E14] border border-white/15 text-xs text-[#F4F6FA]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const val = (replyText[post.id] ?? '').trim();
                      if (!val) return;
                      if (isDemoMode) {
                        onNotify('Zum Antworten bitte anmelden.');
                        return;
                      }
                      try {
                        const res = await api.replyForumPost(post.id, val);
                        setForumPosts(res.posts);
                        setReplyText((prev) => ({ ...prev, [post.id]: '' }));
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Fehler.');
                      }
                    }}
                    className="px-3 py-1.5 rounded bg-[#181F2E] border border-white/15 text-xs text-[#E2B659] cursor-pointer"
                  >
                    Antworten
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  /* Rangliste */
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-[#F4F6FA] flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#E2B659]" />
          <span>Globale Hüter-Rangliste</span>
        </h2>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111622] border border-white/10 rounded">
          {[
            { key: 'lightLevel', label: 'Licht-Level' },
            { key: 'kills', label: 'Besiegte Monster' },
            { key: 'bossKills', label: 'Boss-Siege' },
            { key: 'maxDepthReached', label: 'Höchste Stufe' },
            { key: 'damageDealt', label: 'Gesamtschaden' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSortBy(opt.key)}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                sortBy === opt.key
                  ? 'bg-[#E2B659] text-[#0B0E14]'
                  : 'text-[#9AA6BE] hover:text-[#F4F6FA]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="scifi-panel overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-[#9AA6BE]">
            <tr>
              <th className="py-3 px-4 font-semibold">Rang</th>
              <th className="py-3 px-4 font-semibold">Hüter</th>
              <th className="py-3 px-4 font-semibold">Stufe</th>
              <th className="py-3 px-4 font-semibold">Licht</th>
              <th className="py-3 px-4 font-semibold">Monster</th>
              <th className="py-3 px-4 font-semibold">Bosse</th>
              <th className="py-3 px-4 font-semibold">Max. Sektor</th>
              <th className="py-3 px-4 font-semibold">Schaden</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 font-mono-nums">
            {leaderboard.map((entry, idx) => {
              const isMe = entry.id === profile.id;
              return (
                <tr key={entry.id} className={isMe ? 'bg-[#E2B659]/10' : ''}>
                  <td className="py-3 px-4 font-bold text-[#E2B659]">#{idx + 1}</td>
                  <td className="py-3 px-4 font-sans font-semibold text-[#F4F6FA]">
                    <span className="inline-flex items-center gap-1.5">
                      {idx === 0 && <Award className="w-3.5 h-3.5 text-[#E2B659]" />}
                      {entry.callsign}
                    </span>
                  </td>
                  <td className="py-3 px-4">{entry.level}</td>
                  <td className="py-3 px-4 text-[#E2B659]">{entry.lightLevel}</td>
                  <td className="py-3 px-4">{entry.kills}</td>
                  <td className="py-3 px-4">{entry.bossKills}</td>
                  <td className="py-3 px-4">Stufe {entry.maxDepthReached}</td>
                  <td className="py-3 px-4">{entry.damageDealt.toLocaleString('de-DE')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
