import { describe, expect, it } from 'vitest';
import { TPP_DISTANCE_DEFAULT, TPP_HEIGHT_DEFAULT, useLabStore } from './useLabStore';

describe('lab settings camera defaults migration', () => {
  const migrate = useLabStore.persist.getOptions().migrate!;

  it('ships the close chase-cam defaults', () => {
    expect(TPP_DISTANCE_DEFAULT).toBe(3.0);
    expect(TPP_HEIGHT_DEFAULT).toBe(0.4);
    expect(useLabStore.persist.getOptions().version).toBe(2);
  });

  it('moves untouched v1 camera defaults to the new defaults and keeps every other saved setting', () => {
    const migrated = migrate(
      { tppDistance: 3.75, tppHeight: 0.56, mouseSensitivity: 1.4, graphicsQuality: 'LOW' },
      1
    ) as Record<string, unknown>;
    expect(migrated.tppDistance).toBe(TPP_DISTANCE_DEFAULT);
    expect(migrated.tppHeight).toBe(TPP_HEIGHT_DEFAULT);
    expect(migrated.mouseSensitivity).toBe(1.4);
    expect(migrated.graphicsQuality).toBe('LOW');
  });

  it('keeps a camera the player customised', () => {
    const migrated = migrate({ tppDistance: 4.6, tppHeight: 0.56 }, 1) as Record<string, unknown>;
    expect(migrated.tppDistance).toBe(4.6);
    expect(migrated.tppHeight).toBe(0.56);
  });
});