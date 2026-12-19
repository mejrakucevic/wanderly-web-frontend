import { setThemeChoice, useTheme, type ThemeChoice } from '../lib/theme';
import { Card } from './card';
import { Segmented } from './ui';

const CHOICES = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
] as const;

/** Dark, light, or like the computer. Remembered in this browser. */
export function Appearance() {
  const { choice, resolved } = useTheme();
  return (
    <Card style={{ padding: 24, gap: 12 }}>
      <span className="small-bold primary-text">Appearance</span>
      <Segmented segments={CHOICES} value={choice} onChange={(next: ThemeChoice) => setThemeChoice(next)} />
      <span className="small muted">
        {choice === 'system' ? `Follows your computer’s setting (now ${resolved}).` : `Always ${choice}.`} Saved in this browser.
      </span>
    </Card>
  );
}
