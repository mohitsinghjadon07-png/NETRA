
import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type Theme = 'light' | 'dark';

type SwitchButtonProps = {
  size?: 'sm' | 'default' | 'lg';
  showLabel?: boolean;
  theme?: Theme;
  onThemeChange?: (theme: Theme) => void;
  reveal?: boolean;
  className?: string;
};

export default function SwitchButton({
  size = 'default',
  showLabel = true,
  theme,
  onThemeChange,
  className = '',
}: SwitchButtonProps) {
  const [current, setCurrent] = useState<Theme>(
    theme ?? 'dark',
  );

  useEffect(() => {
    if (theme) setCurrent(theme);
  }, [theme]);

  const toggle = () => {
    const next: Theme = current === 'dark' ? 'light' : 'dark';
    setCurrent(next);
    onThemeChange?.(next);
  };

  const dimensions = {
    sm: { padding: '7px 9px', icon: 14, font: 11 },
    default: { padding: '9px 12px', icon: 16, font: 13 },
    lg: { padding: '11px 14px', icon: 19, font: 15 },
  }[size];

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${current === 'dark' ? 'light' : 'dark'} theme`}
      aria-pressed={current === 'dark'}
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: dimensions.padding,
        borderRadius: 9,
        border: '1px solid rgba(148,163,184,.3)',
        background: current === 'dark' ? '#1d2936' : '#ffffff',
        color: current === 'dark' ? '#dbeafe' : '#334155',
        cursor: 'pointer',
        fontSize: dimensions.font,
        fontWeight: 600,
        transition: 'all .25s ease',
      }}
    >
      {current === 'dark'
        ? <Moon size={dimensions.icon} />
        : <Sun size={dimensions.icon} />}

      {showLabel && (
        <span>{current === 'dark' ? 'Dark' : 'Light'}</span>
      )}
    </button>
  );
}
