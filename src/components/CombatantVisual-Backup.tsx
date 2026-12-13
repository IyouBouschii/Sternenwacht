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
  const lf = enemy.lifeform;

  return (
    <div
      className={`relative w-36 h-40 sm:w-40 sm:h-44 shrink-0 scifi-subpanel overflow-hidden flex items-center justify-center select-none ${
        hitFlash ? 'ring-2 ring-[#E2B659]' : ''
      }`}
      aria-label={`Gegnerbild: ${enemy.name}`}
    >
      {/* Bedrohlicher Elementar-Hintergrund */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${accent}55 0%, transparent 72%)`,
        }}
      />
      <div className="absolute inset-0 scifi-scanlines pointer-events-none" />

      {/* Gegner-Schild-Barriere */}
      {enemy.shield > 0 && (
        <div
          className="absolute inset-1.5 pointer-events-none opacity-65"
          style={{
            border: `1.5px solid ${shieldColor}`,
            clipPath:
              'polygon(0 10px, 10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px))',
          }}
        />
      )}

      <svg
        viewBox="0 0 180 200"
        className="relative z-10 w-full h-full"
        role="img"
        aria-label={`${enemy.name} (${enemy.lifeform})`}
      >
        {/* Boss-Orbitalsiegel */}
        {enemy.isBoss && (
          <g>
            <circle
              cx="90"
              cy="92"
              r="72"
              fill="none"
              stroke="#E2B659"
              strokeOpacity="0.5"
              strokeWidth="1.8"
              strokeDasharray="12 5"
            />
            <polygon
              points="72,22 80,10 90,18 100,10 108,22"
              fill="#E2B659"
              stroke="#080B11"
              strokeWidth="1"
            />
          </g>
        )}

        {/* 1. Stations-Drohne (Aegis-7) */}
        {lf === 'Stations-Drohne' && (
          <g>
            {/* Ausleger & Rotoren */}
            <path
              d="M28 76 L58 84 L58 102 L28 110 Z"
              fill="#1E293B"
              stroke="#64748B"
              strokeWidth="1.6"
            />
            <path
              d="M152 76 L122 84 L122 102 L152 110 Z"
              fill="#1E293B"
              stroke="#64748B"
              strokeWidth="1.6"
            />
            <line x1="22" y1="68" x2="46" y2="68" stroke="#38BDF8" strokeWidth="2.4" />
            <line x1="134" y1="68" x2="158" y2="68" stroke="#38BDF8" strokeWidth="2.4" />

            {/* Gepanzerter Drohnen-Kern */}
            <polygon
              points="90,46 130,74 122,126 90,144 58,126 50,74"
              fill="#172033"
              stroke="#94A3B8"
              strokeWidth="2"
            />
            <polygon
              points="90,56 116,78 110,116 90,130 70,116 64,78"
              fill="#0B101B"
              stroke={accent}
              strokeWidth="1.5"
            />
            {/* Zyklopen-Sensorlinse */}
            <circle cx="90" cy="92" r="16" fill="#090D16" stroke="#E2B659" strokeWidth="1.6" />
            <circle cx="90" cy="92" r="9" fill="#EF4444" />
            <circle cx="87" cy="89" r="3" fill="#FFFFFF" />
            {/* Untergeschraubte Laser-Läufe */}
            <rect x="72" y="132" width="8" height="24" rx="2" fill="#334155" stroke="#94A3B8" />
            <rect x="100" y="132" width="8" height="24" rx="2" fill="#334155" stroke="#94A3B8" />
          </g>
        )}

        {/* 2. Vex-Zeitkonstrukte */}
        {lf === 'Vex-Zeitkonstrukte' && (
          <g>
            {/* Vex Fächer-Kopf */}
            <path
              d="M42 54 Q90 18 138 54 L124 74 Q90 52 56 74 Z"
              fill="#926C2C"
              stroke="#E2B659"
              strokeWidth="1.8"
            />
            <path
              d="M72 56 L108 56 L100 84 L80 84 Z"
              fill="#453314"
              stroke="#E2B659"
              strokeWidth="1.5"
            />
            {/* Rotes Vex-Auge */}
            <circle cx="90" cy="69" r="6" fill="#EF4444" />
            <circle cx="90" cy="69" r="2.5" fill="#FCA5A5" />
            {/* Schultern & Brust */}
            <path
              d="M44 98 L68 86 L112 86 L136 98 L124 148 L106 180 L74 180 L56 148 Z"
              fill="#5C441D"
              stroke="#E2B659"
              strokeWidth="1.8"
            />
            {/* Leuchtender Radiolaria-Kern */}
            <ellipse cx="90" cy="122" rx="14" ry="18" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2" />
            <ellipse cx="90" cy="122" rx="7" ry="11" fill="#FFFFFF" />
            {/* Zeit-Ringe */}
            <ellipse
              cx="90"
              cy="122"
              rx="48"
              ry="14"
              fill="none"
              stroke={accent}
              strokeOpacity="0.45"
              strokeWidth="1.2"
              transform="rotate(-18 90 122)"
            />
          </g>
        )}

        {/* 3. Kabal-Sturmtrupps */}
        {lf === 'Kabal-Sturmtrupps' && (
          <g>
            {/* Schwere Schultertanks & Auspuffe */}
            <rect x="30" y="64" width="22" height="54" rx="4" fill="#3F1D20" stroke="#991B1B" strokeWidth="1.8" />
            <rect x="128" y="64" width="22" height="54" rx="4" fill="#3F1D20" stroke="#991B1B" strokeWidth="1.8" />
            {/* Massiver Kabal-Torso */}
            <path
              d="M46 86 L134 86 L142 152 L116 184 L64 184 L38 152 Z"
              fill="#451A1E"
              stroke="#DC2626"
              strokeWidth="2"
            />
            {/* Druck-Helm mit Stoßzähnen */}
            <path
              d="M66 56 Q90 34 114 56 L118 92 L62 92 Z"
              fill="#2B1416"
              stroke="#E2B659"
              strokeWidth="1.8"
            />
            <rect x="74" y="64" width="32" height="10" rx="3" fill={accent} />
            <path d="M68 88 L56 102 L68 98 Z" fill="#CBD5E1" />
            <path d="M112 88 L124 102 L112 98 Z" fill="#CBD5E1" />
            <circle cx="90" cy="128" r="12" fill="#0F172A" stroke="#E2B659" strokeWidth="2" />
            <circle cx="90" cy="128" r="5" fill={accent} />
          </g>
        )}

        {/* 4. Schar-Brutkulte */}
        {lf === 'Schar-Brutkulte' && (
          <g>
            {/* Gezackte Knochenkrone */}
            <path
              d="M54 58 L64 26 L78 46 L90 22 L102 46 L116 26 L126 58 L112 86 L68 86 Z"
              fill="#262930"
              stroke="#94A3B8"
              strokeWidth="1.8"
            />
            {/* Drei leuchtende Schar-Augen */}
            <circle cx="78" cy="64" r="4" fill="#4ADE80" />
            <circle cx="102" cy="64" r="4" fill="#4ADE80" />
            <circle cx="90" cy="54" r="4.5" fill="#A7F3D0" />
            {/* Chitin-Rippenpanzer */}
            <path
              d="M46 98 L68 84 L112 84 L134 98 L120 176 L60 176 Z"
              fill="#191D24"
              stroke="#64748B"
              strokeWidth="1.8"
            />
            <path
              d="M62 108 L90 120 L118 108 M64 128 L90 140 L116 128 M68 148 L90 158 L112 148"
              fill="none"
              stroke="#4ADE80"
              strokeOpacity="0.55"
              strokeWidth="1.6"
            />
            {/* Seelenfeuer-Sigil */}
            <polygon points="90,94 98,108 90,122 82,108" fill={accent} />
          </g>
        )}

        {/* 5. Gefallene Äther-Piraten */}
        {lf === 'Gefallene Äther-Piraten' && (
          <g>
            {/* Zerfledderter Haus-Umhang */}
            <path
              d="M44 82 L24 176 L62 162 L118 162 L156 176 L136 82 Z"
              fill="#1F1630"
              stroke="#7E22CE"
              strokeWidth="1.5"
            />
            {/* Vierarm-Andeutung mit Arkus-Klingen */}
            <path d="M36 126 L18 148" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M144 126 L162 148" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
            {/* Gehörnte Atemmaske mit 4 Augen */}
            <path
              d="M68 50 L90 36 L112 50 L110 88 L90 96 L70 88 Z"
              fill="#29253B"
              stroke="#94A3B8"
              strokeWidth="1.8"
            />
            <circle cx="80" cy="60" r="3.5" fill="#38BDF8" />
            <circle cx="100" cy="60" r="3.5" fill="#38BDF8" />
            <circle cx="82" cy="70" r="2.8" fill="#7DD3FC" />
            <circle cx="98" cy="70" r="2.8" fill="#7DD3FC" />
            {/* Äther-Brustkapsel */}
            <path d="M64 96 L116 96 L110 170 L70 170 Z" fill="#181826" stroke="#64748B" strokeWidth="1.6" />
            <circle cx="90" cy="124" r="10" fill={accent} opacity="0.85" />
          </g>
        )}

        {/* 6. Silizium-Bestien */}
        {lf === 'Silizium-Bestien' && (
          <g>
            {/* Rücken-Kristallstacheln */}
            <polygon points="90,26 102,60 78,60" fill={accent} opacity="0.85" />
            <polygon points="56,42 74,70 50,74" fill={accent} opacity="0.7" />
            <polygon points="124,42 130,74 106,70" fill={accent} opacity="0.7" />
            {/* Bestien-Schädel & Mandibeln */}
            <path
              d="M54 74 L90 52 L126 74 L138 118 L112 152 L90 140 L68 152 L42 118 Z"
              fill="#1E293B"
              stroke="#94A3B8"
              strokeWidth="2"
            />
            {/* Mandibeln */}
            <path d="M58 134 L76 168 L82 140" fill="#CBD5E1" />
            <path d="M122 134 L104 168 L98 140" fill="#CBD5E1" />
            {/* Vier Raubtieraugen */}
            <ellipse cx="75" cy="96" rx="7" ry="4" fill={accent} />
            <ellipse cx="105" cy="96" rx="7" ry="4" fill={accent} />
            <circle cx="90" cy="116" r="12" fill={accent} opacity="0.45" />
          </g>
        )}

        {/* 7. Kristall-Golems */}
        {lf === 'Kristall-Golems' && (
          <g>
            {/* Schwebende Eissplitter */}
            <polygon points="32,68 44,44 50,78" fill="#60A5FA" opacity="0.85" />
            <polygon points="148,68 136,44 130,78" fill="#60A5FA" opacity="0.85" />
            {/* Monolithischer Obsidian-Koloss */}
            <polygon
              points="90,32 136,68 142,148 112,182 68,182 38,148 44,68"
              fill="#0F172A"
              stroke="#60A5FA"
              strokeWidth="2"
            />
            <polygon
              points="90,50 116,74 114,132 90,152 66,132 64,74"
              fill="#1E293B"
              stroke="#93C5FD"
              strokeWidth="1.4"
            />
            {/* Stasis-Herz & Runenauge */}
            <polygon points="90,68 100,80 90,92 80,80" fill="#E0F2FE" />
            <polygon points="90,104 104,124 90,144 76,124" fill={accent} />
          </g>
        )}

        {/* 8. Besessene Schatten (und Fallback) */}
        {(lf === 'Besessene Schatten' ||
          ![
            'Stations-Drohne',
            'Vex-Zeitkonstrukte',
            'Kabal-Sturmtrupps',
            'Schar-Brutkulte',
            'Gefallene Äther-Piraten',
            'Silizium-Bestien',
            'Kristall-Golems',
          ].includes(lf)) && (
          <g>
            {/* Schatten-Riss-Aura */}
            <path
              d="M44 180 Q32 104 64 52 Q90 22 116 52 Q148 104 136 180 Z"
              fill="#090A0F"
              stroke="#C084FC"
              strokeOpacity="0.65"
              strokeWidth="1.8"
            />
            <path
              d="M58 176 Q54 112 74 68 Q90 48 106 68 Q126 112 122 176 Z"
              fill="#1E1B2E"
              opacity="0.7"
            />
            {/* Blendendes Besessenen-Auge */}
            <circle cx="90" cy="76" r="15" fill="#FFFFFF" opacity="0.22" />
            <circle cx="90" cy="76" r="8" fill="#FFFFFF" />
            <path d="M62 76 L118 76" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="1.8" />
            {/* Aufsteigende Leere-Ranken */}
            <path d="M72 152 Q66 122 80 104" stroke="#A855F7" strokeWidth="2" fill="none" />
            <path d="M108 152 Q114 122 100 104" stroke="#A855F7" strokeWidth="2" fill="none" />
          </g>
        )}

        {/* Taktische Ecken */}
        <path d="M12 22 L12 12 L22 12" stroke={accent} strokeWidth="1.5" fill="none" />
        <path d="M168 22 L168 12 L158 12" stroke={accent} strokeWidth="1.5" fill="none" />
        <path d="M12 178 L12 188 L22 188" stroke={accent} strokeOpacity="0.65" strokeWidth="1.5" fill="none" />
        <path d="M168 178 L168 188 L158 188" stroke={accent} strokeOpacity="0.65" strokeWidth="1.5" fill="none" />
      </svg>

      {/* Unten Label */}
      <div className="absolute bottom-2 left-3 right-3 z-20 flex items-center justify-between gap-1 text-[10px] font-mono-nums text-[#C4CDDF]">
        <span className="truncate">{enemy.lifeform}</span>
        {enemy.isBoss && <span className="text-[#E2B659] font-bold shrink-0">BOSS</span>}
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
