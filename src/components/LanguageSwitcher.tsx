import React from 'react';
import { motion } from 'motion/react';
import type { LanguagePreference } from '../types/domain';

interface LanguageSwitcherProps {
  lang: LanguagePreference;
  onChange: (next: LanguagePreference) => void;
  layoutPrefix?: string;
}

const OPTIONS: Array<{ id: LanguagePreference; label: string; title: string }> = [
  { id: 'urdu', label: 'اردو', title: 'Urdu Script' },
  { id: 'roman_urdu', label: 'Roman', title: 'Roman Urdu' },
  { id: 'english', label: 'EN', title: 'English' },
];

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  lang,
  onChange,
  layoutPrefix = 'lang-pill',
}) => {
  return (
    <div
      role="group"
      aria-label="Select language: Urdu, Roman Urdu, or English"
      className="inline-flex items-center rounded-full border border-[#ececec] dark:border-white/15 bg-[#f2f2f3] dark:bg-[#191b1f] p-0.5 transition-colors"
    >
      {OPTIONS.map((opt) => {
        const active = lang === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            title={opt.title}
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`relative rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              active
                ? 'text-[#17191c] dark:text-[#f5f5f6]'
                : 'text-[#777b86] dark:text-[#9aa0ab] hover:text-[#17191c] dark:hover:text-[#f5f5f6]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutPrefix}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-white dark:bg-[#2a2d35] shadow-xs"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
