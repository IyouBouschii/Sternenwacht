import { useState } from 'react';
import { Package, Info, Scale, Box, Sword, Shield, Gem, FlaskConical, Wrench, KeyRound } from 'lucide-react';
import { getResourceById, getConsumableById, getWeaponById, getArmorById } from '../game/catalog.ts';
import type { PlayerProfile } from '../game/types.ts';

interface InventoryProps {
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
}

type InventoryCategory = 'rohstoffe' | 'verbrauch' | 'upgrade' | 'spezial' | 'waffen' | 'ruestung';

export function Inventory({ profile, onUpdateProfile }: InventoryProps) {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [category, setCategory] = useState<InventoryCategory>('rohstoffe');

  // IDs, die als Upgrade-Materialien gelten und NICHT bei den Rohstoffen auftauchen sollen
  const upgradeMaterialIds = [
  'enhancement_core',
  'enhancement_prism',
  'ascendant_shard',
  'ascendant_alloy',
  ];

  // IDs, die als Spezialgegenstände gelte
  const specialItemIds = [
  'exotic_cipher',
  'deepsight_harmonizer'
  ];

  // 1. Rohstoffe (ohne Upgrade-Materialien)
  const allResources = Object.entries(profile.resources)
    .filter(([id, amount]) => amount > 0 && !upgradeMaterialIds.includes(id) && !specialItemIds.includes(id))
    .map(([id, amount]) => {
      const def = getResourceById(id);
     return {
  	id, name: def?.name ?? id, amount, type: id === 'strange_coins' ? 'Währung' : 'Rohstoff', rarity: def?.rarity ?? 'gewoehnlich',
  	description: def?.description ?? '', usage: def?.usage ?? 'Unbekannt', weight: def?.weight ?? 0,
  	image: `/items/${id}.png`,
	};
    });

  // 2. Verbrauchsgüter
  const allConsumables = Object.entries(profile.consumables)
    .filter(([_, amount]) => amount > 0)
    .map(([id, amount]) => {
      const def = getConsumableById(id);
      return {
        id, name: def?.name ?? id, amount, type: 'Verbrauchsgut', rarity: def?.rarity ?? 'gewoehnlich',
        description: def?.description ?? '', usage: 'Kampf, Heilung', weight: 0.1,
        image: `/items/${id}.png`,
      };
    });

  // 3. Waffen
  const allWeapons = profile.ownedWeaponIds.map((id) => {
    const def = getWeaponById(id);
    return {
      id, name: def?.name ?? id, amount: 1, type: 'Waffe', rarity: def?.rarity ?? 'gewoehnlich',
      description: def?.description ?? '', usage: 'Kampf', weight: 2.5,
      image: `/weapons/${id}.png`,
    };
  });

  // 4. Rüstung
  const allArmor = profile.ownedArmorIds.map((id) => {
    const def = getArmorById(id);
    return {
      id, name: def?.name ?? id, amount: 1, type: 'Rüstung', rarity: def?.rarity ?? 'gewoehnlich',
      description: def?.description ?? '', usage: 'Schutz', weight: 1.8,
      image: `/items/${id}.png`,
    };
  });

  // 5. Upgrade-Materialien (nutzt die gleiche Liste wie oben)
  const allUpgradeMaterials = Object.entries(profile.resources)
    .filter(([id, amount]) => amount > 0 && upgradeMaterialIds.includes(id))
    .map(([id, amount]) => {
      const def = getResourceById(id);
      return {
        id, name: def?.name ?? id, amount, type: 'Upgrade-Material', rarity: def?.rarity ?? 'gewoehnlich',
        description: def?.description ?? '', usage: def?.usage ?? 'Upgrade', weight: def?.weight ?? 0,
        image: `/items/${id}.png`,
      };
    }); 

  
  // 6. Spezialgegenstände
  const allSpecialItems = Object.entries(profile.resources)
    .filter(([id, amount]) => amount > 0 && specialItemIds.includes(id))
    .map(([id, amount]) => {
      const def = getResourceById(id);
      return {
        id,
        name: def?.name ?? id,
        amount,
        type: 'Spezialgegenstand',
        rarity: def?.rarity ?? 'gewoehnlich',
        description: def?.description ?? '',
        usage: def?.usage ?? 'Spezielle Freischaltungen',
        weight: def?.weight ?? 0,
        image: `/items/${id}.png`,
      };
    });

  // Je nach Kategorie die richtigen Items auswählen
  let currentItems = allResources;

if (category === 'verbrauch') {
  currentItems = allConsumables;
} else if (category === 'spezial') {
  currentItems = allSpecialItems;
} else if (category === 'waffen') {
  currentItems = allWeapons;
} else if (category === 'ruestung') {
  currentItems = allArmor;
} else if (category === 'upgrade') {
  currentItems = allUpgradeMaterials;
}

  // Hover hat Vorrang vor Klick
  const displayItem = currentItems.find((i) => i.id === hoveredItemId) || currentItems.find((i) => i.id === selectedItemId);

  // Jeder Bereich hat 50 Slots
  const MAX_SLOTS = 50;
  const slots = Array.from({ length: MAX_SLOTS }, (_, i) => {
    return { type: 'item', index: i };
  });

  return (
    <div className="space-y-4 relative">
      <div className="flex items-center justify-between pb-2 border-b border-[#7DD3FC]/20">
        <div className="flex items-center gap-2">
          <Package className="w-5 h-5 text-[#E2B659]" />
          <h2 className="text-lg font-bold text-[#F4F6FA]">Ausrüstung & Inventar</h2>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono-nums">
          <div className="flex items-center gap-1.5 px-2 py-1 scifi-subpanel border-[#E2B659]/40">
            <img src="/items/glimmer.png" alt="Glimmer" className="w-4 h-4 object-contain" />
            <span className="text-[#E2B659] font-bold">{profile.astralMark.toLocaleString('de-DE')}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        
        {/* LINKE SEITE: Kategorien */}
        <div className="lg:col-span-2 flex flex-col gap-2">
          {[
            { id: 'rohstoffe', label: 'Rohstoffe', icon: Gem },
            { id: 'verbrauch', label: 'Verbrauch', icon: FlaskConical },
            { id: 'upgrade', label: 'Upgrade', icon: Wrench },
            { id: 'spezial', label: 'Spezial', icon: KeyRound },
            { id: 'waffen', label: 'Waffen', icon: Sword },
            { id: 'ruestung', label: 'Rüstung', icon: Shield },
          ].map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id as InventoryCategory)}
                className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                  active
                    ? 'scifi-btn-primary text-[#0B0E14]'
                    : 'scifi-subpanel text-[#9AA6BE] hover:text-[#F4F6FA]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* MITTE: Das Grid */}
        <div className="lg:col-span-5 scifi-panel p-3 min-h-[400px]">
          {currentItems.length === 0 ? (
            <div className="text-sm text-[#9AA6BE] text-center py-10">
              Keine Items in dieser Kategorie.
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {slots.map((slot, idx) => {
                const item = currentItems[idx];
                if (!item) {
                  return (
                    <div key={`empty_${idx}`} className="relative aspect-square scifi-subpanel flex items-center justify-center border-white/5 opacity-50">
                      <span className="text-[10px] text-[#64748B] font-mono-nums">{idx + 1}</span>
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setHoveredItemId(item.id)}
                    onMouseLeave={() => setHoveredItemId(null)}
                    onClick={() => setSelectedItemId(item.id)}
                    className={`relative aspect-square scifi-subpanel p-0 overflow-hidden flex flex-col items-center justify-center transition-all cursor-pointer group ${
                      (hoveredItemId === item.id || selectedItemId === item.id)
                        ? 'border-[#E2B659] bg-[#E2B659]/10 ring-1 ring-[#E2B659]'
                        : 'hover:border-[#7DD3FC]/60 hover:bg-[#181F2E]'
                    }`}
                  >
                    {item.image ? (
                      <img 
                        src={item.image} 
                        alt={item.name} 
                        className="absolute inset-0 w-full h-full object-contain p-1 drop-shadow-md group-hover:scale-110 transition-transform" 
                      />
                    ) : (
                      <div className="text-xs text-[#64748B]">?</div>
                    )}
                    
                    <span className="absolute bottom-0 right-0 px-1.5 py-0.5 bg-[#070A10]/80 text-[10px] font-mono-nums font-bold text-[#F4F6FA] z-10">
                      {item.amount}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* RECHTS: Das Detail-Panel */}
        <div className="lg:col-span-5 scifi-panel-gold p-6 flex flex-col items-center text-center h-full min-h-[500px]">
          {displayItem ? (
            <>
              <div className="w-40 h-40 mb-4 relative flex items-center justify-center">
                <div className="absolute inset-0 bg-[#E2B659]/20 rounded-full blur-3xl"></div>
                {displayItem.image ? (
                  <img src={displayItem.image} alt={displayItem.name} className="w-full h-full object-contain relative z-10 drop-shadow-[0_0_25px_rgba(226,182,89,0.4)]" />
                ) : (
                  <div className="text-6xl text-[#E2B659] relative z-10">?</div>
                )}
              </div>
              
              <h3 className="text-2xl font-bold text-[#F4F6FA]">{displayItem.name}</h3>
              <span className="text-xs text-[#E2B659] uppercase tracking-wider font-semibold mt-1">
                {displayItem.type}
              </span>

              <p className="text-sm text-[#C4CDDF] mt-4 text-center leading-relaxed">
                {displayItem.description}
              </p>

              {/* Waffen-Stats (nur wenn es eine Waffe ist) */}
              {displayItem.type === 'Waffe' && (
                <div className="w-full mt-4 grid grid-cols-2 gap-3 text-left bg-[#070A10]/50 p-4 rounded-sm border border-white/5">
                  {(() => {
                    const weapon = getWeaponById(displayItem.id);
                    if (!weapon) return null;
                    return (
                      <>
                        <div className="text-xs text-[#9AA6BE]">Angriff:</div>
                        <div className="text-xs text-[#F4F6FA] font-mono-nums text-right font-bold">{weapon.attack}</div>
                        <div className="text-xs text-[#9AA6BE]">Krit-Chance:</div>
                        <div className="text-xs text-[#F4F6FA] font-mono-nums text-right font-bold">{weapon.critChance}%</div>
                        <div className="text-xs text-[#9AA6BE]">Krit-Schaden:</div>
                        <div className="text-xs text-[#F4F6FA] font-mono-nums text-right font-bold">{Math.round(weapon.critDamage * 100)}%</div>
                        <div className="text-xs text-[#9AA6BE]">Rüstungsdurchdr.:</div>
                        <div className="text-xs text-[#F4F6FA] font-mono-nums text-right font-bold">{weapon.armorPen}%</div>
                        <div className="text-xs text-[#9AA6BE]">Licht-Level:</div>
                        <div className="text-xs text-[#F4F6FA] font-mono-nums text-right font-bold">{weapon.lightLevel}</div>
                      </>
                    );
                  })()}
                </div>
              )}

              <div className="w-full mt-4 space-y-2 text-left bg-[#070A10]/50 p-4 rounded-sm border border-white/5">
                <div className="flex items-center gap-3 text-xs text-[#9AA6BE]">
                  <Box className="w-4 h-4 text-[#7DD3FC]" />
                  <span className="text-[#F4F6FA]">Verwendung: {displayItem.usage}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-[#9AA6BE]">
                  <Scale className="w-4 h-4 text-[#7DD3FC]" />
                  <span className="text-[#F4F6FA]">Gewicht: {displayItem.weight.toFixed(2)} kg</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-[#9AA6BE]">
                  <Info className="w-4 h-4 text-[#7DD3FC]" />
                  <span className="text-[#F4F6FA]">Anzahl: {displayItem.amount}x</span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-[#9AA6BE]">
              <Package className="w-12 h-12 mb-3 opacity-30" />
              <p className="text-sm">Wähle ein Item aus.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}