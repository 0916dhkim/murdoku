import type { TileFeature } from '../game/types';

interface FeatureIconProps {
  feature: TileFeature;
  size?: number;
}

export const FEATURE_LABELS: Record<TileFeature, string> = {
  chair: 'Chair',
  rug: 'Rug',
  fireplace: 'Fireplace',
  fountain: 'Fountain',
  desk: 'Desk',
  table: 'Dining Table',
};

export function FeatureIcon(props: FeatureIconProps) {
  const size = () => props.size ?? 22;

  return (
    <svg
      width={size()}
      height={size()}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {props.feature === 'chair' && (
        <>
          <path d="M7 12V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v6" />
          <path d="M5 12h14v3a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-3Z" />
          <path d="M7 16v4" />
          <path d="M17 16v4" />
        </>
      )}
      {props.feature === 'rug' && (
        <>
          <rect x="4" y="6" width="16" height="12" rx="1.5" />
          <rect x="7.5" y="9" width="9" height="6" rx="0.5" />
          <path d="M2 8h2M2 12h2M2 16h2M20 8h2M20 12h2M20 16h2" />
        </>
      )}
      {props.feature === 'fireplace' && (
        <>
          <path d="M3 6h18" />
          <path d="M5 6v14h14V6" />
          <path d="M9 20v-5a3 3 0 0 1 6 0v5" />
          <path d="M12 14c.8 1 1 2 0 3-1-1-.8-2 0-3Z" />
        </>
      )}
      {props.feature === 'fountain' && (
        <>
          <path d="M12 4v7" />
          <path d="M12 6c-2-2-4-1-4 1" />
          <path d="M12 6c2-2 4-1 4 1" />
          <path d="M5 12h14l-1.5 5a2 2 0 0 1-1.9 1.4H8.4A2 2 0 0 1 6.5 17L5 12Z" />
          <path d="M7 20h10" />
        </>
      )}
      {props.feature === 'desk' && (
        <>
          <rect x="3" y="6" width="18" height="4" rx="1" />
          <path d="M5 10v9" />
          <path d="M19 10v9" />
          <path d="M13 10v6h6" />
          <path d="M15.5 13h1" />
        </>
      )}
      {props.feature === 'table' && (
        <>
          <rect x="3" y="7" width="18" height="10" rx="1.5" />
          <path d="M7 7V5M17 7V5M7 17v2M17 17v2" />
          <circle cx="9" cy="12" r="1.2" />
          <circle cx="15" cy="12" r="1.2" />
        </>
      )}
    </svg>
  );
}
