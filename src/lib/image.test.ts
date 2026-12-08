import { describe, expect, it } from 'vitest';
import { avatarProblem, centerSquare, fitWithin, photoProblem } from './image';

describe('profile photos', () => {
  it('accept JPEG, PNG and WebP up to 5 MB', () => {
    expect(avatarProblem({ type: 'image/jpeg', size: 5 * 1024 * 1024 })).toBeNull();
    expect(avatarProblem({ type: 'image/webp', size: 1000 })).toBeNull();
    expect(avatarProblem({ type: 'image/gif', size: 1000 })).toMatch(/JPEG, PNG or WebP/);
    expect(avatarProblem({ type: 'image/png', size: 5 * 1024 * 1024 + 1 })).toMatch(/5 MB/);
  });

  it('crop to the centred square', () => {
    expect(centerSquare(300, 200)).toEqual([50, 0, 200]);
    expect(centerSquare(200, 300)).toEqual([0, 50, 200]);
    expect(centerSquare(512, 512)).toEqual([0, 0, 512]);
  });
});

describe('trip photos', () => {
  it('accepts JPEG, PNG and WebP up to 10 MB', () => {
    expect(photoProblem({ type: 'image/webp', size: 10 * 1024 * 1024 })).toBeNull();
    expect(photoProblem({ type: 'image/jpeg', size: 10 * 1024 * 1024 + 1 })).toMatch(/10 MB/);
    expect(photoProblem({ type: 'image/gif', size: 10 })).toMatch(/JPEG, PNG or WebP/);
  });
  it('scales the longer side down to the limit, never up', () => {
    expect(fitWithin(4000, 3000, 2048)).toEqual([2048, 1536]);
    expect(fitWithin(1080, 1920, 2048)).toEqual([1080, 1920]);
    expect(fitWithin(3000, 6000, 2048)).toEqual([1024, 2048]);
  });
});
