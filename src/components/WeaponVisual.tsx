import type { ElementType, WeaponCategory } from '../game/types.ts';
import { ELEMENT_COLORS } from '../game/catalog.ts';

export function ElementEmblem({
  element,
  size = 18,
}: {
  element: ElementType;
  size?: number;
}) {
  const color = ELEMENT_COLORS[element];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {element === 'solar' && (
        <>
          <circle cx="12" cy="12" r="5" stroke={color} strokeWidth="2" />
          <path
            d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2.2 2.2M16.8 16.8L19 19M19 5l-2.2 2.2M7.2 16.8L5 19"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
      {element === 'arkus' && (
        <path
          d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"
          stroke={color}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      )}
      {element === 'leere' && (
        <>
          <circle cx="12" cy="12" r="8" stroke={color} strokeWidth="1.8" />
          <circle cx="12" cy="12" r="3" fill={color} />
          <path d="M4 12h4M16 12h4" stroke={color} strokeWidth="1.6" />
        </>
      )}
      {element === 'stasis' && (
        <path
          d="M12 2v20M4.9 6.5l14.2 11M19.1 6.5L4.9 17.5M12 2l2.5 3M12 22l-2.5-3"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
      {element === 'kinetik' && (
        <polygon
          points="12,3 20,12 12,21 4,12"
          stroke={color}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function WeaponSilhouette({ category }: { category: WeaponCategory }) {
  const isMelee = category === 'energieschwert';
  const isBow = category === 'bogen';
  const isHeavy = category === 'raketenwerfer' || category === 'granatwerfer';
  return (
    <svg width="28" height="20" viewBox="0 0 28 20" fill="none" aria-hidden="true" className="shrink-0 opacity-85">
      {isMelee ? (
        <path d="M4 16L18 2l3 3L7 19H4v-3zM14 6l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : isBow ? (
        <path d="M8 2c6 4 6 12 0 16M8 2l10 8-10 8M4 10h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      ) : isHeavy ? (
        <path d="M2 7h20l3 3-3 3H2V7zM7 13v4M14 13v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M2 8h18l4 2-2 2h-6l-2 5H9l2-5H2V8zM10 5h5v3h-5z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}
