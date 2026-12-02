import type { BrandKind } from '../types';

export function AuraPrismLogo({ size = 54 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="auraRibbonA"
          x1="10"
          y1="54"
          x2="50"
          y2="10"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="48%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
        <linearGradient
          id="auraRibbonB"
          x1="31"
          y1="12"
          x2="52"
          y2="54"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
      <path
        d="M32 9L11.5 51.5C10.2 54.2 13 56.9 15.7 55.3L31.1 46.6C31.7 46.3 32.3 46.3 32.9 46.6L48.3 55.3C51 56.9 53.8 54.2 52.5 51.5L32 9Z"
        fill="url(#auraRibbonA)"
      />
      <path
        d="M32 9L39.5 39.8L48.3 55.3C51 56.9 53.8 54.2 52.5 51.5L32 9Z"
        fill="url(#auraRibbonB)"
        opacity="0.9"
      />
      <path
        d="M24.2 39.6L32 23L39.8 39.6L32 35.6L24.2 39.6Z"
        fill="#100E1F"
      />
    </svg>
  );
}

export function ModelBrandBadge({ brand }: { brand: BrandKind }) {
  if (brand === 'nvidia') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="3" y="5" width="22" height="18" rx="5" fill="#76B900" fillOpacity="0.18" stroke="#84CC16" strokeWidth="1.6" />
        <path
          d="M8.5 18.5V9.5H11.1L15.8 15.6V9.5H18.3V18.5H15.8L11 12.3V18.5H8.5Z"
          fill="#A3E635"
        />
      </svg>
    );
  }

  if (brand === 'meta') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path
          d="M5.5 16.8C5.5 12.5 8.1 9.5 10.9 9.5C12.8 9.5 14.3 11 15.8 13.4C17.2 11 18.6 9.5 20.4 9.5C23 9.5 24.8 12.2 24.8 16.2C24.8 18.4 23.5 19.8 21.7 19.8C19.9 19.8 18.5 18.5 16.8 15.8L15.7 14C14.1 17 12.6 19.8 9.8 19.8C7.3 19.8 5.5 18.6 5.5 16.8Z"
          stroke="#60A5FA"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (brand === 'qwen') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="qwenGrad" x1="4" y1="4" x2="24" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A5B4FC" />
            <stop offset="55%" stopColor="#818CF8" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>
        </defs>
        <path
          d="M14 3.5L18.2 8.2L24.2 9.4L21.3 14.8L23.4 20.5L17.3 21.1L14 25.2L10.7 21.1L4.6 20.5L6.7 14.8L3.8 9.4L9.8 8.2L14 3.5Z"
          stroke="url(#qwenGrad)"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <polygon points="14,9 18.2,14 14,19 9.8,14" fill="url(#qwenGrad)" />
      </svg>
    );
  }

  if (brand === 'kimi') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path
          d="M8 6.5H11V13.4L17.6 6.5H21.2L14.3 13.6L21.6 21.5H17.9L11 14V21.5H8V6.5Z"
          fill="#F8FAFC"
        />
        <circle cx="21.2" cy="7.5" r="2.1" fill="#38BDF8" />
      </svg>
    );
  }

  if (brand === 'google') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M21.6 12.23C21.6 11.52 21.54 10.84 21.42 10.18H12V14.06H17.39C17.16 15.31 16.45 16.37 15.39 17.08V19.59H18.62C20.51 17.85 21.6 15.28 21.6 12.23Z"
          fill="#4285F4"
        />
        <path
          d="M12 22C14.7 22 16.96 21.1 18.62 19.59L15.39 17.08C14.49 17.68 13.35 18.04 12 18.04C9.39 18.04 7.18 16.28 6.39 13.91H3.05V16.5C4.7 19.77 8.09 22 12 22Z"
          fill="#34A853"
        />
        <path
          d="M6.39 13.91C6.19 13.31 6.07 12.67 6.07 12C6.07 11.33 6.19 10.69 6.39 10.09V7.5H3.05C2.38 8.85 2 10.38 2 12C2 13.62 2.38 15.15 3.05 16.5L6.39 13.91Z"
          fill="#FBBC05"
        />
        <path
          d="M12 5.96C13.47 5.96 14.79 6.47 15.83 7.46L18.7 4.59C16.96 2.97 14.7 2 12 2C8.09 2 4.7 4.23 3.05 7.5L6.39 10.09C7.18 7.72 9.39 5.96 12 5.96Z"
          fill="#EA4335"
        />
      </svg>
    );
  }

  if (brand === 'baidu') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="3.5" y="4.5" width="21" height="19" rx="5.5" fill="#2563EB" fillOpacity="0.22" stroke="#60A5FA" strokeWidth="1.6" />
        <path
          d="M9.5 9.2H18.5V11.5H12.2V12.9H17.6V15.1H12.2V16.6H18.7V18.9H9.5V9.2Z"
          fill="#93C5FD"
        />
      </svg>
    );
  }

  if (brand === 'mistral') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="5" y="6" width="4" height="4" fill="#FDE047" />
        <rect x="19" y="6" width="4" height="4" fill="#FDE047" />
        <rect x="5" y="10" width="8" height="4" fill="#FB923C" />
        <rect x="15" y="10" width="8" height="4" fill="#FB923C" />
        <rect x="5" y="14" width="18" height="4" fill="#F97316" />
        <rect x="5" y="18" width="4" height="4" fill="#EA580C" />
        <rect x="12" y="18" width="4" height="4" fill="#EA580C" />
        <rect x="19" y="18" width="4" height="4" fill="#EA580C" />
      </svg>
    );
  }

  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"
        fill="#A78BFA"
      />
    </svg>
  );
}

export function GoldCoinsIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <ellipse cx="12" cy="6.5" rx="7.5" ry="3.2" fill="#FDE047" />
      <path
        d="M4.5 6.5V10.5C4.5 12.27 7.86 13.7 12 13.7C16.14 13.7 19.5 12.27 19.5 10.5V6.5C19.5 8.27 16.14 9.7 12 9.7C7.86 9.7 4.5 8.27 4.5 6.5Z"
        fill="#F59E0B"
      />
      <path
        d="M4.5 11.5V15.5C4.5 17.27 7.86 18.7 12 18.7C16.14 18.7 19.5 17.27 19.5 15.5V11.5C19.5 13.27 16.14 14.7 12 14.7C7.86 14.7 4.5 13.27 4.5 11.5Z"
        fill="#D97706"
      />
    </svg>
  );
}

export function HeroWatchAdIllustration() {
  return (
    <svg width="64" height="52" viewBox="0 0 64 52" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="playScreen" x1="6" y1="4" x2="58" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="4"
        width="56"
        height="44"
        rx="14"
        fill="url(#playScreen)"
        stroke="#C4B5FD"
        strokeOpacity="0.45"
        strokeWidth="1.4"
      />
      <path d="M27 17.5L41.5 26L27 34.5V17.5Z" fill="#FFFFFF" />
    </svg>
  );
}

export function HeroCoinsIllustration() {
  return (
    <svg width="64" height="60" viewBox="0 0 64 60" fill="none" aria-hidden="true">
      <ellipse cx="38" cy="16" rx="14" ry="6" fill="#FDE047" />
      <path d="M24 16V24C24 27.3 30.3 30 38 30C45.7 30 52 27.3 52 24V16C52 19.3 45.7 22 38 22C30.3 22 24 19.3 24 16Z" fill="#F59E0B" />
      <path d="M24 25V33C24 36.3 30.3 39 38 39C45.7 39 52 36.3 52 33V25C52 28.3 45.7 31 38 31C30.3 31 24 28.3 24 25Z" fill="#D97706" />
      <path d="M24 34V42C24 45.3 30.3 48 38 48C45.7 48 52 45.3 52 42V34C52 37.3 45.7 40 38 40C30.3 40 24 37.3 24 34Z" fill="#B45309" />
      <ellipse cx="23" cy="34" rx="13" ry="5.8" fill="#FEF08A" />
      <path d="M10 34V43C10 46.2 15.8 48.8 23 48.8C30.2 48.8 36 46.2 36 43V34C36 37.2 30.2 39.8 23 39.8C15.8 39.8 10 37.2 10 34Z" fill="#F59E0B" />
    </svg>
  );
}

export function HeroSparklesIllustration() {
  return (
    <svg width="64" height="60" viewBox="0 0 64 60" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="sparkGrad" x1="14" y1="8" x2="54" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="55%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <path
        d="M36 6L41.4 21.6L57 27L41.4 32.4L36 48L30.6 32.4L15 27L30.6 21.6L36 6Z"
        fill="url(#sparkGrad)"
      />
      <path
        d="M17 34L19.6 41.4L27 44L19.6 46.6L17 54L14.4 46.6L7 44L14.4 41.4L17 34Z"
        fill="#93C5FD"
      />
    </svg>
  );
}
