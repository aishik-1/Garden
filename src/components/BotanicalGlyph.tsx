import type { SpeciesId } from '../garden/types';

interface BotanicalGlyphProps {
  speciesId: SpeciesId;
  className?: string;
}

export function BotanicalGlyph({ speciesId, className = 'w-6 h-6' }: BotanicalGlyphProps) {
  switch (speciesId) {
    case 'cherry_blossom':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 21v-8" stroke="#8a624a" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="8" r="4" fill="#f6b8c9" />
          <circle cx="7.5" cy="10.5" r="3" fill="#ffe3ec" />
          <circle cx="16.5" cy="10.5" r="3" fill="#f6b8c9" />
        </svg>
      );
    case 'weeping_willow':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 21v-9" stroke="#7c5b43" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M5 14c0-5 3-9 7-9s7 4 7 9" fill="#6ea35a" />
          <path d="M7 13v5M10 12v6M14 12v6M17 13v5" stroke="#9ac97b" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'cypress':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 21v-3" stroke="#6c4d39" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 3l4.5 15h-9L12 3z" fill="#2e5d3b" />
          <path d="M12 6l2.8 9.5h-5.6L12 6z" fill="#4b7d53" />
        </svg>
      );
    case 'english_rose':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 20v-7" stroke="#48763a" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 16c-3 0-4.5-2-4.5-2s2-.8 4.5 0c2.5-.8 4.5 0 4.5 0S15 16 12 16z" fill="#396332" />
          <circle cx="12" cy="9" r="4.2" fill="#d94862" />
          <path d="M10 8.5a2 2 0 0 1 4 0c0 1.3-2 2.2-2 2.2s-2-.9-2-2.2z" fill="#f78da7" />
        </svg>
      );
    case 'lavender':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 21v-8M8.5 21l1.5-7M15.5 21L14 14" stroke="#678a5d" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="12" cy="7.5" rx="2" ry="4.5" fill="#8465c9" />
          <ellipse cx="9.2" cy="9.8" rx="1.4" ry="3.2" fill="#b299eb" />
          <ellipse cx="14.8" cy="9.8" rx="1.4" ry="3.2" fill="#b299eb" />
        </svg>
      );
    case 'sunflower':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 21v-8" stroke="#48763a" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="9" r="5.5" fill="#f2b729" />
          <circle cx="12" cy="9" r="2.7" fill="#4b2d18" />
        </svg>
      );
    case 'tulip':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 21v-9" stroke="#48763a" strokeWidth="2" strokeLinecap="round" />
          <path d="M8 7c0 4 1.8 6 4 6s4-2 4-6l-2 2-2-2.5L10 9 8 7z" fill="#ea6c48" />
        </svg>
      );
    case 'sacred_lotus':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <ellipse cx="12" cy="17.5" rx="7.5" ry="2.2" fill="#49854c" />
          <path d="M12 6c2 2.5 2.6 5.5 2.6 7.8H9.4C9.4 11.5 10 8.5 12 6z" fill="#fff3f7" />
          <path d="M6.8 11c2.2 0 4 1.8 4.4 3.5H7.8C6.6 13.6 6.2 12 6.8 11z" fill="#f7a8c4" />
          <path d="M17.2 11c-2.2 0-4 1.8-4.4 3.5h3.4c1.2-.9 1.6-2.5 1-3.5z" fill="#f7a8c4" />
        </svg>
      );
    case 'woodland_fern':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 20c0-6-3-11-6-13M12 20c0-7 0-12 0-15M12 20c0-6 3-11 6-13" stroke="#4f8f47" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M8 10l2 1M16 10l-2 1M10 7l2 1M14 7l-2 1" stroke="#84c269" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'forest_mushroom':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M9.5 20v-6h3v6" fill="#efe2cb" />
          <path d="M5.5 14c0-3.2 2.5-5.5 5.5-5.5s5.5 2.3 5.5 5.5H5.5z" fill="#d98c3f" />
          <path d="M15.5 20v-4h2v4" fill="#efe2cb" />
          <path d="M13.5 16c0-2 1.4-3.3 3-3.3s3 1.3 3 3.3h-6z" fill="#f4c57b" />
        </svg>
      );
  }
}
