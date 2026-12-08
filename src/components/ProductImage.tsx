import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
}

function StudioSvgArtwork({ kind }: { kind: string }) {
  switch (kind) {
    case 'smartphone':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="phoneGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0B162C" />
              <stop offset="100%" stopColor="#1E3A5F" />
            </linearGradient>
          </defs>
          <rect width="320" height="240" fill="transparent" />
          <ellipse cx="160" cy="206" rx="58" ry="10" fill="rgba(11,22,44,0.12)" />
          <rect x="114" y="26" width="92" height="174" rx="16" fill="#1E293B" stroke="#475569" strokeWidth="2" />
          <rect x="120" y="34" width="80" height="158" rx="11" fill="url(#phoneGrad)" />
          <rect x="148" y="40" width="24" height="5" rx="2.5" fill="#0F172A" />
          <circle cx="160" cy="112" r="24" fill="none" stroke="#F97316" strokeWidth="2.5" opacity="0.85" />
          <circle cx="160" cy="112" r="10" fill="#F97316" opacity="0.35" />
          <rect x="132" y="156" width="56" height="4" rx="2" fill="rgba(255,255,255,0.28)" />
        </svg>
      );
    case 'controller':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="188" rx="78" ry="11" fill="rgba(11,22,44,0.12)" />
          <path
            d="M95 88 C74 88 60 120 56 154 C54 172 68 182 82 174 L108 148 L212 148 L238 174 C252 182 266 172 264 154 C260 120 246 88 225 88 Z"
            fill="#0F172A"
            stroke="#334155"
            strokeWidth="2"
          />
          <circle cx="114" cy="116" r="14" fill="#1E293B" stroke="#F97316" strokeWidth="2" />
          <circle cx="186" cy="134" r="12" fill="#1E293B" stroke="#64748B" strokeWidth="2" />
          <circle cx="212" cy="106" r="5" fill="#F97316" />
          <circle cx="226" cy="118" r="5" fill="#E2E8F0" />
          <circle cx="212" cy="130" r="5" fill="#94A3B8" />
          <circle cx="198" cy="118" r="5" fill="#94A3B8" />
          <rect x="148" y="108" width="24" height="6" rx="3" fill="#475569" />
        </svg>
      );
    case 'jacket':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="204" rx="68" ry="10" fill="rgba(11,22,44,0.1)" />
          <path
            d="M126 38 L160 52 L194 38 L234 62 L248 148 L220 156 L212 102 L212 192 L108 192 L108 102 L100 156 L72 148 L86 62 Z"
            fill="#162544"
            stroke="#0B162C"
            strokeWidth="2"
          />
          <line x1="160" y1="52" x2="160" y2="192" stroke="#0B162C" strokeWidth="2" />
          <rect x="120" y="96" width="26" height="28" rx="2" fill="#1E335C" stroke="#334E7D" strokeWidth="1.5" />
          <rect x="174" y="96" width="26" height="28" rx="2" fill="#1E335C" stroke="#334E7D" strokeWidth="1.5" />
          <circle cx="160" cy="76" r="2.5" fill="#F97316" />
          <circle cx="160" cy="108" r="2.5" fill="#F97316" />
          <circle cx="160" cy="140" r="2.5" fill="#F97316" />
        </svg>
      );
    case 'coat':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="212" rx="64" ry="9" fill="rgba(11,22,44,0.1)" />
          <path
            d="M132 30 L160 44 L188 30 L226 56 L240 162 L214 166 L204 100 L214 202 L106 202 L116 100 L106 166 L80 162 L94 56 Z"
            fill="#C8B6A2"
            stroke="#9C8770"
            strokeWidth="2"
          />
          <path d="M132 30 L160 88 L188 30" fill="none" stroke="#85705B" strokeWidth="2" />
          <rect x="112" y="114" width="96" height="10" rx="2" fill="#A6907A" />
          <rect x="150" y="112" width="20" height="14" rx="2" fill="#0B162C" />
        </svg>
      );
    case 'serum':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="202" rx="46" ry="9" fill="rgba(11,22,44,0.12)" />
          <rect x="148" y="34" width="24" height="24" rx="8" fill="#1E293B" />
          <rect x="140" y="56" width="40" height="14" rx="3" fill="#334155" />
          <path d="M142 70 L124 94 L124 190 C124 196 130 200 136 200 L184 200 C190 200 196 196 196 190 L196 94 L178 70 Z" fill="#9A3412" stroke="#7C2D12" strokeWidth="2" />
          <rect x="130" y="108" width="60" height="68" rx="3" fill="#F8FAFC" />
          <line x1="142" y1="126" x2="178" y2="126" stroke="#0B162C" strokeWidth="3" />
          <line x1="142" y1="138" x2="170" y2="138" stroke="#64748B" strokeWidth="2" />
          <line x1="142" y1="158" x2="162" y2="158" stroke="#F97316" strokeWidth="2.5" />
        </svg>
      );
    case 'bag':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="200" rx="86" ry="11" fill="rgba(11,22,44,0.12)" />
          <path d="M124 84 C124 52 196 52 196 84" fill="none" stroke="#451A03" strokeWidth="7" strokeLinecap="round" />
          <rect x="76" y="84" width="168" height="106" rx="18" fill="#78350F" stroke="#451A03" strokeWidth="2.5" />
          <line x1="76" y1="116" x2="244" y2="116" stroke="#92400E" strokeWidth="2" />
          <rect x="116" y="84" width="12" height="106" fill="#451A03" />
          <rect x="192" y="84" width="12" height="106" fill="#451A03" />
          <rect x="150" y="110" width="20" height="12" rx="2" fill="#F59E0B" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="196" rx="64" ry="10" fill="rgba(11,22,44,0.12)" />
          <rect x="88" y="76" width="144" height="84" rx="14" fill="#0F172A" stroke="#334155" strokeWidth="2" />
          <circle cx="150" cy="118" r="32" fill="#1E293B" stroke="#475569" strokeWidth="3" />
          <circle cx="150" cy="118" r="20" fill="#020617" stroke="#F97316" strokeWidth="2" />
          <circle cx="144" cy="112" r="5" fill="rgba(255,255,255,0.35)" />
          <rect x="198" y="92" width="18" height="12" rx="3" fill="#F97316" />
        </svg>
      );
  }
}

export function ProductImage({ src, alt, className = '', priority = false }: ProductImageProps) {
  const [errored, setErrored] = useState(false);

  if (src?.startsWith('studio-svg://')) {
    const kind = src.replace('studio-svg://', '');
    return (
      <div
        className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950 ${className}`}
        role="img"
        aria-label={alt}
      >
        <StudioSvgArtwork kind={kind} />
      </div>
    );
  }

  if (!src || errored) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-8 h-8" />
        <span className="text-xs font-medium line-clamp-2 max-w-[180px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
