import { useMemo, useState } from 'react';
import {
  BookOpen,
  Coins,
  Compass,
  Hammer,
  Package,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  User,
} from 'lucide-react';
import {
  ARMOR_CATALOG,
  ARMOR_SLOT_LABELS,
  CATEGORY_LABELS,
  CONSUMABLE_CATALOG,
  ELEMENT_LABELS,
  MENTORS,
  RARITY_COLORS,
  RARITY_LABELS,
  RECIPE_CATALOG,
  RESOURCE_CATALOG,
  SKILL_CATALOG,
  WEAPON_CATALOG,
  getArmorById,
  getResourceById,
  getWeaponById,
} from '../game/catalog.ts';
import {
  canCraftRecipe,
  computeEffectiveStats,
  xpRequiredForLevel,
} from '../game/crafting.ts';
import type { ArmorSlot, PlayerProfile, WeaponCategory } from '../game/types.ts';
import { api } from '../utils/api.ts';
import { soundFx } from '../utils/audio.ts';
import { CityHubSocial } from './CityHubSocial.tsx';
import { Inventory } from './Inventory.tsx';
import { GuardianPortrait } from './CombatantVisual.tsx';
import { ElementEmblem, WeaponSilhouette } from './WeaponVisual.tsx';

type CityTab =
  | 'profil'
  | 'inventar' // <--- NEU
  | 'schmiede'
  | 'lehrer'
  | 'markt'
  | 'handel'
  | 'quests'
  | 'sozial'
  | 'rangliste';

interface CityHubProps {
  profile: PlayerProfile;
  isDemoMode: boolean;
  onProfileChanged: (next: PlayerProfile) => void;
  onCraftRecipe: (recipeId: string) => Promise<void>;
  onOpenUniverse: () => void;
  onNotify: (msg: string) => void;
}

export function CityHub({
  profile,
  isDemoMode,
  onProfileChanged,
  onCraftRecipe,
  onOpenUniverse,
  onNotify,
}: CityHubProps) {
  const [tab, setTab] = useState<CityTab>('profil');

  // Marktplatz Filter
  const [marketSection, setMarketSection] = useState<'waffen' | 'ruestung' | 'traenke' | 'ankauf'>('waffen');
  const [weaponSearch, setWeaponSearch] = useState('');
  const [weaponCatFilter, setWeaponCatFilter] = useState<string>('alle');

  // Schmiede Filter
  const [forgeFilter, setForgeFilter] = useState<'alle' | 'hyperraum' | 'trank' | 'treibstoff' | 'ruestung' | 'waffe'>('alle');

  // Profil-Name bearbeiten
  const [callsignDraft, setCallsignDraft] = useState(profile.callsign);

  const stats = useMemo(() => computeEffectiveStats(profile), [profile]);
  const activeWeapon = getWeaponById(profile.activeWeaponId);

  const filteredWeapons = useMemo(() => {
    return WEAPON_CATALOG.filter((w) => {
      if (w.id === 'notfall_karabiner') return false;
      if (weaponCatFilter !== 'alle' && w.category !== weaponCatFilter) return false;
      if (
        weaponSearch.trim() &&
        !w.name.toLowerCase().includes(weaponSearch.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [weaponSearch, weaponCatFilter]);

  const forgeRecipes = useMemo(() => {
    return RECIPE_CATALOG.filter((r) => {
      if (r.category === 'modul') return false;
      if (forgeFilter !== 'alle' && r.category !== forgeFilter) return false;
      return true;
    });
  }, [forgeFilter]);

  const totalBattles = profile.stats.battlesWon + profile.stats.battlesLost;
  const winRate =
    totalBattles > 0 ? Math.round((profile.stats.battlesWon / totalBattles) * 100) : 0;

  return (
    <div className="min-h-screen scifi-grid-bg text-[#F4F6FA]">
      {/* Hub Banner & Primäre Aktion ins Universum */}
      <div className="border-b border-[#7DD3FC]/15 bg-[#0A0F1A]/95">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="text-xs text-[#7DD3FC] font-medium tracking-wider uppercase">
              Die Letzte Stadt · Sozialer & Taktischer Hub
            </div>
            <h1 className="text-2xl font-bold text-[#F4F6FA]">
              Hüter {profile.callsign}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            {/* WÄHRUNGSANZEIGE */}
            <div className="flex items-center gap-2 px-3 py-1.5 scifi-subpanel border-[#E2B659]/30 bg-[#E2B659]/5">
              <img src="/items/glimmer.png" alt="Glimmer" className="w-7 h-7 object-contain drop-shadow-[0_0_5px_rgba(226,182,89,0.5)]" />
              <span className="text-base font-mono-nums font-bold text-[#E2B659]">
                {profile.astralMark.toLocaleString('de-DE')} Glimmer
              </span>
            </div>
            
            <div className="flex items-center gap-4 text-xs font-mono-nums text-[#C4CDDF]">
              <span>Licht {stats.lightLevel}</span>
              <span aria-hidden="true">·</span>
              <span>
                Treibstoff {profile.fuel}/{profile.maxFuel}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onOpenUniverse();
              }}
              className="px-4 py-2.5 scifi-btn-primary font-semibold text-xs flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>Sternenkarte & Universum</span>
            </button>
          </div>
        </div>

        {/* Sub-Navigation der Letzten Stadt */}
        <nav
          aria-label="Bereiche der Letzten Stadt"
          className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto pb-2"
        >
          {[
            { id: 'profil', label: 'Profil & Arsenal', icon: User },
            { id: 'inventar', label: 'Inventar', icon: Package }, // <--- NEU (mit Komma am Ende!)
            { id: 'schmiede', label: 'Schmiede & Herstellung', icon: Hammer },
            { id: 'lehrer', label: 'Klassenlehrer', icon: BookOpen },
            { id: 'markt', label: 'Marktplatz (120+ Waffen)', icon: ShoppingBag },
            { id: 'handel', label: 'Handelsplatz', icon: Coins },
            { id: 'quests', label: 'Quests', icon: Sparkles },
            { id: 'sozial', label: 'Chat & Forum', icon: Swords },
            { id: 'rangliste', label: 'Rangliste', icon: Shield },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setTab(item.id as CityTab);
                }}
                  className={`px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'scifi-btn-primary'
                      : 'text-[#9AA6BE] hover:text-[#F4F6FA] hover:bg-[#181F2E]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          {tab === 'profil' && (
            <div className="space-y-6">
              {/* Charakter-Übersicht & Detaillierte Statistiken */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 scifi-panel-gold p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-stretch">
                    <GuardianPortrait
                      callsign={profile.callsign}
                      element={activeWeapon.element}
                      equippedArmor={profile.equippedArmor}
                      compact
                    />
                    <div className="flex-1 w-full flex flex-col justify-between gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-[#7DD3FC]">
                            Stufe {profile.level} ({profile.xp}/{xpRequiredForLevel(profile.level)} EP)
                          </div>
                          <h2 className="text-xl font-bold">{profile.callsign}</h2>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-[#9AA6BE]">Licht-Level</div>
                          <div className="text-2xl font-mono-nums font-bold text-[#E2B659]">
                            {stats.lightLevel}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs font-mono-nums pt-2 border-t border-white/10">
                        <div>LP: {stats.maxHp}</div>
                        <div>Schild: {stats.maxShield}</div>
                        <div>Angriff: {stats.attack}</div>
                        <div>Vert.: {stats.defense}</div>
                        <div>Krit: {stats.critChance} %</div>
                        <div>Krit-Dmg: {Math.round(stats.critDamage * 100)} %</div>
                        <div>Durchbruch: {stats.armorPen} %</div>
                        <div>Ausw.: {stats.dodgeChance} %</div>
                      </div>
                    </div>
                  </div>

                  {/* Rufzeichen umbenennen */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (callsignDraft.trim().length < 2) return;
                      onProfileChanged({
                        ...profile,
                        callsign: callsignDraft.trim().slice(0, 28),
                        updatedAt: new Date().toISOString(),
                      });
                      onNotify('Hüter-Rufzeichen aktualisiert.');
                    }}
                    className="pt-3 border-t border-white/10 flex gap-2"
                  >
                    <label htmlFor="edit-callsign" className="sr-only">
                      Rufzeichen ändern
                    </label>
                    <input
                      id="edit-callsign"
                      type="text"
                      value={callsignDraft}
                      onChange={(e) => setCallsignDraft(e.target.value)}
                      className="flex-1 px-3 py-1.5 scifi-subpanel text-xs text-[#F4F6FA]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 scifi-btn-secondary text-xs font-semibold text-[#E2B659] cursor-pointer"
                    >
                      Umbenennen
                    </button>
                  </form>
                </div>

                {/* Detaillierte Statistiken */}
                <div className="lg:col-span-7 scifi-panel p-5 space-y-4">
                  <h2 className="text-lg font-bold text-[#F4F6FA]">
                    Detaillierte Kampf- & Erkundungsstatistiken
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    {[
                      { label: 'Siege / Niederlagen', val: `${profile.stats.battlesWon} / ${profile.stats.battlesLost}` },
                      { label: 'Siegrate', val: `${winRate} %` },
                      { label: 'Monster besiegt', val: profile.stats.kills.toLocaleString('de-DE') },
                      { label: 'Sektor-Bosse', val: profile.stats.bossKills.toLocaleString('de-DE') },
                      { label: 'Schaden ausgeteilt', val: profile.stats.damageDealt.toLocaleString('de-DE') },
                      { label: 'Kritische Treffer', val: profile.stats.criticalHits.toLocaleString('de-DE') },
                      { label: 'Planeten erforscht', val: profile.stats.planetsExplored.toLocaleString('de-DE') },
                      { label: 'Max. Sektor-Tiefe', val: `Stufe ${profile.stats.maxDepthReached}` },
                      { label: 'Schmiede-Werke', val: profile.stats.itemsCrafted.toLocaleString('de-DE') },
                      { label: 'Rohstoffe gesammelt', val: profile.stats.resourcesGathered.toLocaleString('de-DE') },
                      { label: 'Astral-Mark verdient', val: profile.stats.astralMarkEarned.toLocaleString('de-DE') },
                      { label: 'Waffen im Arsenal', val: `${profile.ownedWeaponIds.length} / ${WEAPON_CATALOG.length}` },
                    ].map((s) => (
                      <div key={s.label} className="scifi-subpanel p-3">
                        <div className="text-[#9AA6BE]">{s.label}</div>
                        <div className="text-sm font-mono-nums font-bold text-[#F4F6FA] mt-1">
                          {s.val}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

            {/* Waffenarsenal, Rüstung & Skills */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Waffen-Arsenal (Keine 3-Slot-Grenze!) */}
              <div className="lg:col-span-5 scifi-panel p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">
                    Waffenarsenal ({profile.ownedWeaponIds.length})
                  </h2>
                  <span className="text-xs text-[#9AA6BE]">Aktiv: {activeWeapon.name}</span>
                </div>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {profile.ownedWeaponIds.map((wid) => {
                    const w = getWeaponById(wid);
                    const isAct = wid === profile.activeWeaponId;
                    return (
                      <div
                        key={wid}
                        className={`p-3 rounded border flex items-center justify-between gap-3 ${
                          isAct
                            ? 'bg-[#181F2E] border-[#E2B659]'
                            : 'bg-[#0B0E14] border-white/10'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <WeaponSilhouette category={w.category} />
                            <span className="text-xs font-semibold truncate">{w.name}</span>
                          </div>
                          <div className="text-xs text-[#9AA6BE] mt-0.5">
                            <span style={{ color: RARITY_COLORS[w.rarity] }}>
                              {RARITY_LABELS[w.rarity]}
                            </span>{' '}
                            · {ELEMENT_LABELS[w.element]} · Licht {w.lightLevel}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playClick();
                            onProfileChanged({ ...profile, activeWeaponId: wid });
                          }}
                          className="px-3 py-1.5 rounded bg-[#181F2E] border border-white/15 text-xs text-[#E2B659] shrink-0 cursor-pointer"
                        >
                          {isAct ? 'Hauptwaffe' : 'Ausrüsten'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Rüstung & Rohstoffe */}
              <div className="lg:col-span-4 scifi-panel p-5 space-y-3">
                <h2 className="text-base font-bold">Rüstungsslots</h2>
                <div className="space-y-2">
                  {(['helm', 'brust', 'arme', 'beine', 'artefakt'] as ArmorSlot[]).map(
                    (slot) => {
                      const eq = getArmorById(profile.equippedArmor[slot]);
                      const availableForSlot = profile.ownedArmorIds
                        .map((id) => getArmorById(id))
                        .filter((a): a is NonNullable<typeof a> => Boolean(a && a.slot === slot));

                      return (
                        <div
                          key={slot}
                          className="p-2.5 rounded bg-[#0B0E14] border border-white/10 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="text-[#9AA6BE]">{ARMOR_SLOT_LABELS[slot]}</div>
                            <div className="font-semibold text-[#F4F6FA]">
                              {eq ? eq.name : 'Nicht ausgerüstet'}
                            </div>
                          </div>
                          {availableForSlot.length > 0 && (
                            <select
                              aria-label={`${ARMOR_SLOT_LABELS[slot]} wechseln`}
                              value={profile.equippedArmor[slot] ?? ''}
                              onChange={(e) => {
                                onProfileChanged({
                                  ...profile,
                                  equippedArmor: {
                                    ...profile.equippedArmor,
                                    [slot]: e.target.value || null,
                                  },
                                });
                              }}
                              className="px-2 py-1 rounded bg-[#181F2E] border border-white/15 text-xs text-[#F4F6FA] max-w-[140px]"
                            >
                              {availableForSlot.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.name}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Skills & Rohstoff-Lager */}
              <div className="lg:col-span-3 scifi-panel p-5 space-y-3">
                <h2 className="text-base font-bold">
                  Aktive Skills ({profile.equippedSkillIds.length}/6)
                </h2>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {profile.learnedSkillIds.map((sid) => {
                    const sk = SKILL_CATALOG.find((s) => s.id === sid);
                    if (!sk) return null;
                    const active = profile.equippedSkillIds.includes(sid);
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => {
                          if (active && profile.equippedSkillIds.length <= 1) return;
                          const next = active
                            ? profile.equippedSkillIds.filter((id) => id !== sid)
                            : profile.equippedSkillIds.length < 6
                            ? [...profile.equippedSkillIds, sid]
                            : profile.equippedSkillIds;
                          onProfileChanged({ ...profile, equippedSkillIds: next });
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded border text-xs flex items-center justify-between cursor-pointer ${
                          active
                            ? 'bg-[#181F2E] border-[#E2B659] text-[#F4F6FA]'
                            : 'bg-[#0B0E14] border-white/10 text-[#9AA6BE]'
                        }`}
                      >
                        <span className="truncate">{sk.name}</span>
                        <span>{active ? 'Aktiv' : 'Aus'}</span>
                      </button>
                    );
                  })}
                </div>

                <h3 className="text-sm font-bold pt-2 border-t border-white/10 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#E2B659]" />
                  <span>Rohstofflager</span>
                </h3>
                <div className="space-y-1 max-h-36 overflow-y-auto text-xs font-mono-nums">
                  {Object.entries(profile.resources)
                    .filter(([, q]) => q > 0)
                    .map(([rid, qty]) => (
                      <div key={rid} className="flex justify-between text-[#C4CDDF]">
                        <span>{getResourceById(rid)?.name ?? rid}</span>
                        <span className="text-[#E2B659]">{qty}x</span>
                      </div>
                    ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {tab === 'inventar' && (
            <Inventory profile={profile} onUpdateProfile={onProfileChanged} />
          )}

        {tab === 'schmiede' && (
          <section className="space-y-6">
            {/* Illustrierter Schmiede-Banner */}
            <div className="relative h-44 rounded-lg overflow-hidden border border-white/10">
              <img
                src="/src/assets/images/forge_armory_1796994835722.jpg"
                alt="Licht-Schmiede der Letzten Stadt"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-70"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B0E14] via-[#0B0E14]/75 to-transparent flex flex-col justify-center px-6">
                <div className="text-xs text-[#E2B659] font-medium">
                  Herstellungssystem · Werkbank & Mythische Schmiede
                </div>
                <h2 className="text-2xl font-bold text-[#F4F6FA] mt-1">
                  Tränke, Treibstoff & Mythische Elementar-Waffen
                </h2>
                <p className="text-xs text-[#C4CDDF] max-w-xl mt-1">
                  Verarbeite gesammelte Planeten-Rohstoffe zu Heiltränken, Hyperraum-Treibstoff,
                  Rüstungen und mythischen Unikaten mit einzigartigen Kampfeffekten.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111622] border border-white/10 rounded w-fit">
              {[
                { id: 'alle', label: 'Alle Rezepte' },
                { id: 'hyperraum', label: 'Schiffsmodule & Hyperraum' },
                { id: 'trank', label: 'Heiltränke & Zellen' },
                { id: 'treibstoff', label: 'Treibstoff' },
                { id: 'ruestung', label: 'Mythische Rüstungen' },
                { id: 'waffe', label: 'Mythische Waffen' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setForgeFilter(f.id as typeof forgeFilter)}
                  className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    forgeFilter === f.id
                      ? 'bg-[#E2B659] text-[#0B0E14]'
                      : 'text-[#9AA6BE] hover:text-[#F4F6FA]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {forgeRecipes.map((rec) => {
                const check = canCraftRecipe(profile, rec);
                const mythicWeapon =
                  rec.resultType === 'weapon' ? getWeaponById(rec.resultId) : null;
                return (
                  <div
                    key={rec.id}
                    className="scifi-panel p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#9AA6BE]">
                        <span>
                          {rec.category === 'hyperraum'
                            ? 'Schiffsmodul & Hyperraum'
                            : rec.category === 'trank'
                            ? 'Heiltrank & Zelle'
                            : rec.category === 'treibstoff'
                            ? 'Treibstoff'
                            : rec.category === 'ruestung'
                            ? 'Rüstung'
                            : 'Mythische Waffe'}
                        </span>
                        <span className="font-mono-nums">Ab Stufe {rec.requiredLevel}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#F4F6FA]">{rec.name}</h3>
                      <p className="text-xs text-[#C4CDDF]">{rec.description}</p>

                      {mythicWeapon?.mythicPerk && (
                        <div className="text-xs text-[#FDE047] bg-[#181F2E] rounded px-2.5 py-1.5">
                          Besonderheit ({mythicWeapon.mythicPerk.name}):{' '}
                          {mythicWeapon.mythicPerk.description}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono-nums pt-1">
                        {Object.entries(rec.ingredients).map(([rid, qty]) => {
                          const have = profile.resources[rid] ?? 0;
                          return (
                            <span
                              key={rid}
                              className={have >= qty ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'}
                            >
                              {getResourceById(rid)?.name ?? rid}: {have}/{qty}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!check.ok}
                      onClick={async () => {
                        soundFx.playCraft();
                        await onCraftRecipe(rec.id);
                      }}
                      className="w-full py-2.5 px-4 rounded bg-[#E2B659] text-[#0B0E14] font-semibold text-xs disabled:bg-[#181F2E] disabled:text-[#64748B] cursor-pointer"
                    >
                      {check.ok ? 'Jetzt herstellen' : check.reason}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'lehrer' && (
          <section className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#F4F6FA]">
                Akademie der Klassenlehrer (Klassenloses System)
              </h2>
              <p className="text-xs text-[#9AA6BE] mt-1">
                Du bist an keine feste Klasse gebunden. Lerne Fähigkeiten aller vier Meister und
                kombiniere bis zu sechs davon frei im Kampf.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {MENTORS.map((mentor) => {
                const mentorSkills = SKILL_CATALOG.filter(
                  (s) => s.mentorId === mentor.id && s.learnCostAstralMark > 0
                );
                return (
                  <div
                    key={mentor.id}
                    className="scifi-panel p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
                      <div>
                        <div className="text-xs text-[#E2B659]">{mentor.title}</div>
                        <h3 className="text-lg font-bold text-[#F4F6FA]">{mentor.name}</h3>
                        <p className="text-xs text-[#9AA6BE] italic mt-1">{mentor.philosophy}</p>
                      </div>
                      <ElementEmblem element={mentor.element} size={24} />
                    </div>

                    <div className="space-y-3">
                      {mentorSkills.map((sk) => {
                        const learned = profile.learnedSkillIds.includes(sk.id);
                        const canLearn =
                          !learned &&
                          profile.level >= sk.requiredLevel &&
                          profile.astralMark >= sk.learnCostAstralMark;
                        return (
                          <div
                            key={sk.id}
                            className="p-3.5 rounded bg-[#0B0E14] border border-white/10 flex items-center justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="text-sm font-semibold text-[#F4F6FA]">
                                {sk.name}{' '}
                                <span className="text-xs font-normal text-[#9AA6BE]">
                                  ({sk.type === 'super' ? 'Super' : 'Aktiv'} · Ab Stufe{' '}
                                  {sk.requiredLevel})
                                </span>
                              </div>
                              <div className="text-xs text-[#9AA6BE]">{sk.description}</div>
                            </div>

                            <button
                              type="button"
                              disabled={!canLearn}
                              onClick={async () => {
                                if (isDemoMode) {
                                  const next: PlayerProfile = {
                                    ...profile,
                                    astralMark: profile.astralMark - sk.learnCostAstralMark,
                                    learnedSkillIds: [...profile.learnedSkillIds, sk.id],
                                    equippedSkillIds:
                                      profile.equippedSkillIds.length < 6
                                        ? [...profile.equippedSkillIds, sk.id]
                                        : profile.equippedSkillIds,
                                  };
                                  onProfileChanged(next);
                                  soundFx.playCraft();
                                  onNotify(`${sk.name} erlernt!`);
                                  return;
                                }
                                try {
                                  const res = await api.learnSkill(sk.id);
                                  soundFx.playCraft();
                                  onProfileChanged(res.profile);
                                  onNotify(`${sk.name} erlernt!`);
                                } catch (err) {
                                  onNotify(
                                    err instanceof Error ? err.message : 'Fehler beim Lernen.'
                                  );
                                }
                              }}
                              className="px-3.5 py-2 rounded bg-[#E2B659] text-[#0B0E14] font-semibold text-xs disabled:bg-[#181F2E] disabled:text-[#64748B] shrink-0 whitespace-nowrap cursor-pointer"
                            >
                              {learned
                                ? 'Erlernt'
                                : `${sk.learnCostAstralMark} Astral-Mark`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'markt' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111622] border border-white/10 rounded">
                {[
                  { id: 'waffen', label: `Waffen (${WEAPON_CATALOG.length - 1})` },
                  { id: 'ruestung', label: `Rüstungen (${ARMOR_CATALOG.length})` },
                  { id: 'traenke', label: 'Heiltränke & Zellen' },
                  { id: 'ankauf', label: 'Rohstoffe verkaufen' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setMarketSection(s.id as typeof marketSection)}
                    className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      marketSection === s.id
                        ? 'bg-[#E2B659] text-[#0B0E14]'
                        : 'text-[#9AA6BE] hover:text-[#F4F6FA]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="text-sm font-mono-nums text-[#E2B659] font-semibold">
                Guthaben: {profile.astralMark.toLocaleString('de-DE')} Astral-Mark
              </div>
            </div>

            {marketSection === 'waffen' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-3">
                  <label htmlFor="wpn-search" className="sr-only">
                    Waffe suchen
                  </label>
                  <input
                    id="wpn-search"
                    type="text"
                    value={weaponSearch}
                    onChange={(e) => setWeaponSearch(e.target.value)}
                    placeholder="Waffenname suchen …"
                    className="px-3.5 py-2 rounded bg-[#111622] border border-white/15 text-xs text-[#F4F6FA] w-60"
                  />
                  <label htmlFor="wpn-cat" className="sr-only">
                    Waffengattung filtern
                  </label>
                  <select
                    id="wpn-cat"
                    value={weaponCatFilter}
                    onChange={(e) => setWeaponCatFilter(e.target.value)}
                    className="px-3.5 py-2 rounded bg-[#111622] border border-white/15 text-xs text-[#F4F6FA]"
                  >
                    <option value="alle">Alle 12 Waffengattungen</option>
                    {(Object.keys(CATEGORY_LABELS) as WeaponCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredWeapons.map((w) => {
                    const owned = profile.ownedWeaponIds.includes(w.id);
                    const canBuy =
                      !owned &&
                      !w.craftableOnly &&
                      profile.astralMark >= w.priceAstralMark;
                    return (
                      <div
                        key={w.id}
                        className="scifi-panel p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span style={{ color: RARITY_COLORS[w.rarity] }}>
                              {RARITY_LABELS[w.rarity]}
                            </span>
                            <span className="font-mono-nums text-[#9AA6BE]">
                              Licht {w.lightLevel}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <WeaponSilhouette category={w.category} />
                            <h3 className="text-sm font-bold text-[#F4F6FA]">{w.name}</h3>
                          </div>
                          <div className="text-xs text-[#9AA6BE]">
                            {CATEGORY_LABELS[w.category]} · {ELEMENT_LABELS[w.element]} · Angriff{' '}
                            {w.attack} · Krit {w.critChance}%
                          </div>
                          <p className="text-xs text-[#C4CDDF]">{w.description}</p>
                          {w.mythicPerk && (
                            <div className="text-xs text-[#FDE047]">
                              {w.mythicPerk.name}: {w.mythicPerk.description}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={async () => {
                            if (isDemoMode) {
                              onProfileChanged({
                                ...profile,
                                astralMark: profile.astralMark - w.priceAstralMark,
                                ownedWeaponIds: [...profile.ownedWeaponIds, w.id],
                                activeWeaponId: w.id,
                              });
                              soundFx.playCraft();
                              onNotify(`${w.name} erworben!`);
                              return;
                            }
                            try {
                              const res = await api.buyFromShop('weapon', w.id, 1);
                              soundFx.playCraft();
                              onProfileChanged(res.profile);
                              onNotify(`${w.name} gekauft und ausgerüstet!`);
                            } catch (err) {
                              onNotify(err instanceof Error ? err.message : 'Kauf fehlgeschlagen.');
                            }
                          }}
                          className="w-full py-2 px-3 rounded bg-[#E2B659] text-[#0B0E14] font-semibold text-xs disabled:bg-[#181F2E] disabled:text-[#64748B] cursor-pointer"
                        >
                          {owned
                            ? 'Im Arsenal'
                            : w.craftableOnly
                            ? 'Nur in Schmiede herstellbar'
                            : `${w.priceAstralMark.toLocaleString('de-DE')} Astral-Mark`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {marketSection === 'ruestung' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ARMOR_CATALOG.map((a) => {
                  const owned = profile.ownedArmorIds.includes(a.id);
                  const canBuy =
                    !owned && !a.craftableOnly && profile.astralMark >= a.priceAstralMark;
                  return (
                    <div
                      key={a.id}
                      className="scifi-panel p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span style={{ color: RARITY_COLORS[a.rarity] }}>
                            {RARITY_LABELS[a.rarity]} · {ARMOR_SLOT_LABELS[a.slot]}
                          </span>
                          <span className="font-mono-nums text-[#9AA6BE]">
                            Licht {a.lightLevel}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#F4F6FA]">{a.name}</h3>
                        <div className="text-xs font-mono-nums text-[#C4CDDF]">
                          +{a.hpBonus} LP · +{a.shieldBonus} Schild · +{a.defense} Vert. · +
                          {a.dodgeChance}% Ausweichen
                        </div>
                        <p className="text-xs text-[#9AA6BE]">{a.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={async () => {
                          if (isDemoMode) {
                            onProfileChanged({
                              ...profile,
                              astralMark: profile.astralMark - a.priceAstralMark,
                              ownedArmorIds: [...profile.ownedArmorIds, a.id],
                              equippedArmor: { ...profile.equippedArmor, [a.slot]: a.id },
                            });
                            soundFx.playCraft();
                            onNotify(`${a.name} erworben!`);
                            return;
                          }
                          try {
                            const res = await api.buyFromShop('armor', a.id, 1);
                            soundFx.playCraft();
                            onProfileChanged(res.profile);
                            onNotify(`${a.name} gekauft & ausgerüstet!`);
                          } catch (err) {
                            onNotify(err instanceof Error ? err.message : 'Fehler.');
                          }
                        }}
                        className="w-full py-2 px-3 rounded bg-[#E2B659] text-[#0B0E14] font-semibold text-xs disabled:bg-[#181F2E] disabled:text-[#64748B] cursor-pointer"
                      >
                        {owned
                          ? 'Im Besitz'
                          : a.craftableOnly
                          ? 'Nur in Schmiede herstellbar'
                          : `${a.priceAstralMark.toLocaleString('de-DE')} Astral-Mark`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {marketSection === 'traenke' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {CONSUMABLE_CATALOG.map((c) => {
                  const have = profile.consumables[c.id] ?? 0;
                  const canBuy = profile.astralMark >= c.priceAstralMark;
                  return (
                    <div
                      key={c.id}
                      className="scifi-panel p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-[#9AA6BE]">
                          <span style={{ color: RARITY_COLORS[c.rarity] }}>
                            {RARITY_LABELS[c.rarity]}
                          </span>
                          <span className="font-mono-nums">Beutel: {have}x</span>
                        </div>
                        <h3 className="text-sm font-bold">{c.name}</h3>
                        <p className="text-xs text-[#C4CDDF]">{c.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={async () => {
                          if (isDemoMode) {
                            onProfileChanged({
                              ...profile,
                              astralMark: profile.astralMark - c.priceAstralMark,
                              consumables: {
                                ...profile.consumables,
                                [c.id]: (profile.consumables[c.id] ?? 0) + 1,
                              },
                            });
                            soundFx.playClick();
                            onNotify(`1x ${c.name} gekauft.`);
                            return;
                          }
                          try {
                            const res = await api.buyFromShop('consumable', c.id, 1);
                            soundFx.playClick();
                            onProfileChanged(res.profile);
                            onNotify(`1x ${c.name} gekauft.`);
                          } catch (err) {
                            onNotify(err instanceof Error ? err.message : 'Fehler.');
                          }
                        }}
                        className="w-full py-2 px-3 rounded bg-[#E2B659] text-[#0B0E14] font-semibold text-xs disabled:bg-[#181F2E] disabled:text-[#64748B] cursor-pointer"
                      >
                        1x für {c.priceAstralMark} Astral-Mark kaufen
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {marketSection === 'ankauf' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {RESOURCE_CATALOG.map((r) => {
                  const owned = profile.resources[r.id] ?? 0;
                  return (
                    <div
                      key={r.id}
                      className="scifi-panel p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span style={{ color: RARITY_COLORS[r.rarity] }}>
                            {RARITY_LABELS[r.rarity]}
                          </span>
                          <span className="font-mono-nums text-[#E2B659]">
                            {r.sellPrice} Astral-Mark / Stk
                          </span>
                        </div>
                        <h3 className="text-sm font-bold">
                          {r.name}{' '}
                          <span className="font-mono-nums text-xs text-[#9AA6BE]">
                            ({owned}x)
                          </span>
                        </h3>
                        <p className="text-xs text-[#9AA6BE]">{r.description}</p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={owned < 1}
                          onClick={async () => {
                            if (isDemoMode) {
                              onProfileChanged({
                                ...profile,
                                astralMark: profile.astralMark + r.sellPrice,
                                resources: { ...profile.resources, [r.id]: owned - 1 },
                              });
                              soundFx.playClick();
                              return;
                            }
                            try {
                              const res = await api.sellResource(r.id, 1);
                              soundFx.playClick();
                              onProfileChanged(res.profile);
                              onNotify(res.message);
                            } catch (err) {
                              onNotify(err instanceof Error ? err.message : 'Fehler.');
                            }
                          }}
                          className="flex-1 py-2 px-3 rounded bg-[#181F2E] hover:bg-[#222B3E] disabled:opacity-40 border border-white/15 text-xs font-semibold text-[#E2B659] cursor-pointer"
                        >
                          1x verkaufen (+{r.sellPrice})
                        </button>
                        {owned > 1 && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (isDemoMode) {
                                onProfileChanged({
                                  ...profile,
                                  astralMark: profile.astralMark + r.sellPrice * owned,
                                  resources: { ...profile.resources, [r.id]: 0 },
                                });
                                soundFx.playClick();
                                return;
                              }
                              try {
                                const res = await api.sellResource(r.id, owned);
                                soundFx.playClick();
                                onProfileChanged(res.profile);
                                onNotify(res.message);
                              } catch (err) {
                                onNotify(err instanceof Error ? err.message : 'Fehler.');
                              }
                            }}
                            className="py-2 px-3 rounded bg-[#E2B659] text-[#0B0E14] text-xs font-semibold cursor-pointer"
                          >
                            Alle ({owned * r.sellPrice})
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {(tab === 'handel' || tab === 'quests' || tab === 'sozial' || tab === 'rangliste') && (
          <CityHubSocial
            tab={tab}
            profile={profile}
            isDemoMode={isDemoMode}
            onProfileChanged={onProfileChanged}
            onNotify={onNotify}
          />
        )}
      </main>
    </div>
  );
}
