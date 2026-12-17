import { describe, expect, it } from 'vitest';
import { defaultPlanTitle } from './plan';

describe('plan item names', () => {
  it('uses the icon, else the place, else the section (like the app)', () => {
    expect(defaultPlanTitle('transport', 'train', 'Lisbon Oriente')).toBe('Train');
    expect(defaultPlanTitle('transport', null, 'Lisbon Oriente')).toBe('Lisbon Oriente');
    expect(defaultPlanTitle('transport', null, '  ')).toBe('Transport');
    expect(defaultPlanTitle('food', 'nope', null)).toBe('Food & drinks');
  });
});
