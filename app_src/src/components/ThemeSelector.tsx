import React from 'react';
import { Leaf, Moon, Sun } from 'lucide-react';
import { ThemeMode } from '../types/mishiko';

interface ThemeSelectorProps {
  theme: ThemeMode;
  onChange: (next: ThemeMode) => void;
  compact?: boolean;
}

const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  swatch: string;
  title: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}[] = [
  {
    id: 'claro',
    label: 'Claro',
    swatch: '#9F1239',
    title: 'Tema Claro · Blanco y Vino Carmesí',
    Icon: Sun,
  },
  {
    id: 'negro',
    label: 'Negro',
    swatch: '#1B1114',
    title: 'Tema Negro · Negro y Vino Carmesí',
    Icon: Moon,
  },
  {
    id: 'matcha',
    label: 'Matcha',
    swatch: '#1B4D3E',
    title: 'Tema Matcha & Oro · Washi y Verde Kyoto',
    Icon: Leaf,
  },
];

/** Segmented 3-theme switcher supporting Claro, Negro, and Matcha & Oro palettes. */
export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  theme,
  onChange,
  compact = false,
}) => {
  return (
    <div
      role="group"
      aria-label="Selector de tema de color"
      className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-white dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.12] max-w-full"
    >
      {THEME_OPTIONS.map(({ id, label, swatch, title, Icon }) => {
        const active = theme === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            title={title}
            onClick={() => onChange(id)}
            className={`inline-flex items-center gap-1.5 rounded-full transition-colors whitespace-nowrap ${
              compact ? 'px-3 py-1 text-xs min-h-[34px]' : 'px-3.5 py-1.5 text-xs sm:text-sm min-h-[38px]'
            } ${
              active
                ? 'bg-[#9E3304] text-white font-semibold'
                : 'text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-white/[0.08] font-normal'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
            <span>{label}</span>
            <span
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-full border border-black/20 dark:border-white/30 shrink-0"
              style={{ backgroundColor: swatch }}
            />
          </button>
        );
      })}
    </div>
  );
};
