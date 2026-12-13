import { ELEMENT_COLORS } from '../game/catalog.ts';
import type { ArmorSlot, ElementType, MonsterEnemy, Planet } from '../game/types.ts';

interface GuardianPortraitProps {
  callsign: string;
  element: ElementType;
  equippedArmor: Record<ArmorSlot, string | null>;
  shieldActive?: boolean;
  hitFlash?: boolean;
  compact?: boolean;
}

export function GuardianPortrait({
  callsign,
  element,
  equippedArmor,
  shieldActive = true,
  hitFlash = false,
  compact = false,
}: GuardianPortraitProps) {
  const accent = ELEMENT_COLORS[element] ?? '#E2B659';
  const hasHelm = Boolean(equippedArmor.helm);
  const hasChest = Boolean(equippedArmor.brust);
  const hasArtifact = Boolean(equippedArmor.artefakt);
  const sizeClass = compact ? 'w-32 h-36' : 'w-36 h-40 sm:w-40 sm:h-44';

  return (
    <div
      className={`relative ${sizeClass} shrink-0 scifi-subpanel overflow-hidden flex items-center justify-center select-none ${
        hitFlash ? 'ring-2 ring-[#EF4444]' : ''
      }`}
      aria-label={`Lichthüter ${callsign}`}
    >
      {/* Taktischer Hologramm-Hintergrund */}
      <div
        className="absolute inset-0 opacity-35"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${accent}44 0%, transparent 72%)`,
        }}
      />
      <div className="absolute inset-0 scifi-scanlines pointer-events-none" />

      {/* Schild-Barriere-Schimmer */}
      {shieldActive && (
        <div
          className="absolute inset-1.5 pointer-events-none opacity-45"
          style={{
            border: '1px dashed rgba(125, 211, 252, 0.45)',
            clipPath:
              'polygon(0 10px, 10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px))',
          }}
        />
      )}

      <svg
        viewBox="0 0 180 200"
        className="relative z-10 w-full h-full"
        role="img"
        aria-label={`Aussehen des Lichthüters ${callsign}`}
      >
        <defs>
          <linearGradient id="guardianArmorGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={hasChest ? '#334155' : '#1E293B'} />
            <stop offset="55%" stopColor="#172033" />
            <stop offset="100%" stopColor="#0B0F19" />
          </linearGradient>
          <linearGradient id="guardianGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5D78E" />
            <stop offset="100%" stopColor="#B8862D" />
          </linearGradient>
        </defs>

        {/* Orbitaler Elementar-Ring hinter dem Hüter */}
        <circle
          cx="90"
          cy="94"
          r="66"
          fill="none"
          stroke={accent}
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeDasharray="8 6"
        />
        <circle
          cx="90"
          cy="94"
          r="54"
          fill="none"
          stroke="#E2B659"
          strokeOpacity="0.22"
          strokeWidth="1"
        />

        {/* Umhang / Taktischer Mantel */}
        <path
          d="M52 88 L32 186 L148 186 L128 88 Z"
          fill="#111827"
          stroke="#334155"
          strokeWidth="1.5"
        />
        <path
          d="M54 90 L44 172 M126 90 L136 172"
          stroke={accent}
          strokeOpacity="0.35"
          strokeWidth="1.4"
        />

        {/* Schulterpanzerung */}
        <path
          d="M42 110 L62 84 L74 96 L56 126 Z"
          fill="url(#guardianArmorGrad)"
          stroke={hasChest ? '#E2B659' : '#64748B'}
          strokeWidth="1.6"
        />
        <path
          d="M138 110 L118 84 L106 96 L124 126 Z"
          fill="url(#guardianArmorGrad)"
          stroke={hasChest ? '#E2B659' : '#64748B'}
          strokeWidth="1.6"
        />

        {/* Brustpanzer */}
        <path
          d="M64 90 L116 90 L124 142 L106 184 L74 184 L56 142 Z"
          fill="url(#guardianArmorGrad)"
          stroke={hasChest ? '#E2B659' : '#475569'}
          strokeWidth="1.8"
        />
        {/* Panzerplatten-Linien */}
        <path
          d="M68 112 L90 124 L112 112 M72 136 L90 146 L108 136"
          fill="none"
          stroke="#94A3B8"
          strokeOpacity="0.45"
          strokeWidth="1.3"
        />

        {/* Licht-Kern in der Brust */}
        <polygon
          points="90,104 99,115 90,127 81,115"
          fill={accent}
          fillOpacity="0.88"
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="1"
        />

        {/* Licht-Artefakt (Schulter-Siegel falls ausgerüstet) */}
        {hasArtifact && (
          <g transform="translate(52, 92)">
            <polygon points="0,-8 7,0 0,8 -7,0" fill="#E2B659" opacity="0.9" />
            <circle cx="0" cy="0" r="3" fill={accent} />
          </g>
        )}

        {/* Kapuze / Nackenkragen */}
        <path
          d="M66 76 Q90 60 114 76 L116 94 L64 94 Z"
          fill="#1E293B"
          stroke="#475569"
          strokeWidth="1.4"
        />

        {/* Helm des Lichthüters */}
        <path
          d="M72 44 L90 32 L108 44 L111 72 L99 88 L81 88 L69 72 Z"
          fill="url(#guardianArmorGrad)"
          stroke={hasHelm ? 'url(#guardianGold)' : '#94A3B8'}
          strokeWidth="2"
        />
        {/* Helm-Kamm bei ausgerüstetem Helm */}
        {hasHelm && (
          <path
            d="M90 26 L95 40 L90 52 L85 40 Z"
            fill="url(#guardianGold)"
          />
        )}

        {/* Leuchtendes T-Visier */}
        <path
          d="M74 56 L90 61 L106 56 L103 65 L90 70 L77 65 Z"
          fill={accent}
        />
        <path
          d="M80 59 L90 63 L100 59"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.85"
          strokeWidth="1.3"
        />

        {/* Schwebender Geist-Begleiter William rechts oben */}
        <g transform="translate(142, 42)" className="animate-float-slow">
          <polygon
            points="0,-16 14,-4 9,14 -9,14 -14,-4"
            fill="#1E293B"
            stroke="#E2B659"
            strokeWidth="1.5"
          />
          <polygon points="0,-11 6,-3 0,6 -6,-3" fill="#0F172A" />
          <circle cx="0" cy="0" r="4.2" fill="#38BDF8" />
          <circle cx="0" cy="0" r="2" fill="#FFFFFF" />
        </g>

        {/* Taktische Eck-Fadenkreuze */}
        <path d="M12 22 L12 12 L22 12" stroke="#E2B659" strokeWidth="1.5" fill="none" />
        <path d="M168 22 L168 12 L158 12" stroke="#E2B659" strokeWidth="1.5" fill="none" />
        <path d="M12 178 L12 188 L22 188" stroke="#7DD3FC" strokeOpacity="0.6" strokeWidth="1.5" fill="none" />
        <path d="M168 178 L168 188 L158 188" stroke="#7DD3FC" strokeOpacity="0.6" strokeWidth="1.5" fill="none" />
      </svg>

      {/* Unten links: Hüter-Kürzel */}
      <div className="absolute bottom-2 left-3 right-3 z-20 flex items-center justify-between gap-1 text-[10px] font-mono-nums text-[#C4CDDF]">
        <span className="truncate">{callsign}</span>
        <span style={{ color: accent }} className="shrink-0">William</span>
      </div>
    </div>
  );
}

interface EnemyPortraitProps {
  enemy: MonsterEnemy;
  hitFlash?: boolean;
}

export function EnemyPortrait({ enemy, hitFlash = false }: EnemyPortraitProps) {
  const accent = ELEMENT_COLORS[enemy.element] ?? '#F87171';
  const shieldColor = enemy.shieldElement
    ? ELEMENT_COLORS[enemy.shieldElement]
    : '#38BDF8';

  // Funktion, die den richtigen Bildpfad basierend auf der Lebensform findet
  function getEnemyImagePath(lifeform: string): string {
    if (lifeform.includes('Stations-Drohne')) return '/enemies/drohne.png';
    if (lifeform.includes('Silizium')) return '/enemies/silizium.png';
    if (lifeform.includes('Vex')) return '/enemies/vex.png';
    if (lifeform.includes('Kabal')) return '/enemies/kabal.png';
    if (lifeform.includes('Schar')) return '/enemies/schar.png';
    if (lifeform.includes('Gefallene')) return '/enemies/piraten.png';
    if (lifeform.includes('Kristall')) return '/enemies/golems.png';
    if (lifeform.includes('Besessene') || lifeform.includes('Schatten')) return '/enemies/schatten.png';
    // Fallback, falls ein neuer Gegner-Typ hinzukommt
    return '/enemies/vex.png';
  }

  return (
    <div
      className={`relative w-36 h-40 sm:w-40 sm:h-44 shrink-0 scifi-subpanel overflow-hidden flex items-center justify-center select-none ${
        hitFlash ? 'ring-2 ring-[#E2B659]' : ''
      }`}
      aria-label={`Gegnerbild: ${enemy.name}`}
    >
      {/* Bedrohlicher Elementar-Hintergrund */}
      <div
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${accent}55 0%, transparent 72%)`,
        }}
      />
      <div className="absolute inset-0 scifi-scanlines pointer-events-none" />

      {/* Gegner-Schild-Barriere */}
      {enemy.shield > 0 && (
        <div
          className="absolute inset-1.5 pointer-events-none opacity-65 z-20"
          style={{
            border: `1.5px solid ${shieldColor}`,
            clipPath:
              'polygon(0 10px, 10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px))',
          }}
        />
      )}

      {/* DAS NEUE BILD */}
      <img
        src={getEnemyImagePath(enemy.lifeform)}
        alt={enemy.name}
        className="relative z-10 w-full h-full object-contain drop-shadow-[0_0_15px_rgba(0,0,0,0.8)]"
        style={{
          filter: hitFlash ? 'brightness(1.5) sepia(1) hue-rotate(-50deg) saturate(5)' : 'none',
          transform: hitFlash ? 'scale(1.05)' : 'scale(1)',
          transition: 'all 0.1s ease-in-out'
        }}
      />

      {/* Unten Label */}
      <div className="absolute bottom-2 left-3 right-3 z-20 flex items-center justify-between gap-1 text-[10px] font-mono-nums text-[#C4CDDF]">
        <span className="truncate bg-[#070A12]/80 px-1">{enemy.lifeform}</span>
        {enemy.isBoss && <span className="text-[#E2B659] font-bold shrink-0 bg-[#070A12]/80 px-1">BOSS</span>}
      </div>
    </div>
  );
}

export function PlanetHoloOrb({ planet }: { planet: Planet }) {
  const paletteByBiome: Record<string, [string, string]> = {
    'Verbrannte Aschewüste': ['#EA580C', '#431407'],
    'Kryo-Kristallgletscher': ['#38BDF8', '#0C4A6E'],
    'Ionisiertes Sturmmeer': ['#22D3EE', '#164E63'],
    'Leere-Korallenriff': ['#A855F7', '#3B0764'],
    'Biolumineszenter Urwald': ['#10B981', '#064E3B'],
    'Uralte Maschinenwelt': ['#E2B659', '#3F2E0F'],
    'Schwebende Obsidian-Inseln': ['#818CF8', '#1E1B4B'],
  };
  const [c1, c2] = paletteByBiome[planet.biome] ?? ['#38BDF8', '#0F172A'];
  const gradId = `planetOrb_${planet.id.replace(/[^a-zA-Z0-9_]/g, '_')}`;

  return (
    <svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={c1} />
          <stop offset="70%" stopColor={c2} />
          <stop offset="100%" stopColor="#050810" />
        </radialGradient>
      </defs>
      {/* Orbitalring */}
      <ellipse
        cx="32"
        cy="32"
        rx="28"
        ry="9"
        fill="none"
        stroke={planet.disaster.type !== 'keine' ? '#F97316' : c1}
        strokeOpacity="0.6"
        strokeWidth="1.4"
        transform="rotate(-22 32 32)"
      />
      {/* Planetenkugel */}
      <circle cx="32" cy="32" r="18" fill={`url(#${gradId})`} stroke={c1} strokeOpacity="0.55" />
      {/* Atmosphären-Schimmer */}
      <path d="M20 26 Q32 22 44 28" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1.5" fill="none" />
    </svg>
  );
}
