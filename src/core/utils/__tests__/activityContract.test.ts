import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  isNightActivityId,
  NIGHT_ACTIVITY_PROFILES,
  type NightActivityId,
} from '@/core/utils/nightActivityProfiles';
import { getActivityProfilesStrings } from '@/core/i18n/activityProfilesStrings';
import { buildNightProfileDescription } from '@/core/utils/gpxNightProfile';
import type { AppLanguage } from '@/core/i18n/translations';

const ROOT = process.cwd();
const readRepoFile = (relPath: string) => readFileSync(resolve(ROOT, relPath), 'utf8');

const ALL_LANGS: readonly AppLanguage[] = ['es', 'ca', 'en', 'no', 'fr', 'de', 'zh', 'ja'];
const ACTIVITY_IDS = Object.keys(NIGHT_ACTIVITY_PROFILES) as NightActivityId[];

describe('Night activity & mw:night-v1 contract', () => {
  it('recognizes every registered activity in isNightActivityId and validates safe numeric specs', () => {
    expect(ACTIVITY_IDS.length).toBeGreaterThanOrEqual(4);
    for (const id of ACTIVITY_IDS) {
      expect(isNightActivityId(id)).toBe(true);
      const spec = NIGHT_ACTIVITY_PROFILES[id];
      expect(spec.id).toBe(id);
      expect(spec.typicalSpeedMs).toBeGreaterThan(0);
      expect(spec.hazardReactionSeconds).toBeGreaterThanOrEqual(0);
      expect(spec.fallbackSpeedMs).toBeGreaterThanOrEqual(0);
      if (spec.hazardReactionSeconds > 0) {
        expect(spec.fallbackSpeedMs).toBeGreaterThan(0);
      }
    }
  });

  it('keeps every activity wired across UI pickers, icons, GPX editor, badges, Home and Settings', () => {
    const requiredFiles = [
      'src/design_system/ActivityProfilePickerModal.tsx',
      'src/design_system/StartActivityModal.tsx',
      'src/design_system/EditGpxMetadataModal.tsx',
      'src/design_system/NightAdvisoryStrip.tsx',
      'src/features/home/HomeScreen.tsx',
      'src/features/settings/SettingsScreen.tsx',
      'src/core/utils/gpxNightProfile.ts',
    ];
    const contents = requiredFiles.map((f) => ({ f, text: readRepoFile(f) }));
    const iconText = readRepoFile('src/design_system/NightActivityIcon.tsx');

    for (const id of ACTIVITY_IDS) {
      for (const { f, text } of contents) {
        expect(text, `Missing '${id}' in ${f}`).toContain(id);
      }
      if (id !== 'hiking') {
        expect(iconText, `Missing custom SVG branch for '${id}' in NightActivityIcon.tsx`).toContain(
          `'${id}'`,
        );
      }
    }
  });

  it('keeps every activity and Risk Matrix metadata documented in both GPX mw:night-v1 spec files', () => {
    const mdDoc = readRepoFile('docs/GPX_NIGHT_STANDARD_V1.md');
    const htmlDoc = readRepoFile('public/gpx/night-v1/index.html');

    for (const id of ACTIVITY_IDS) {
      expect(mdDoc, `Missing '${id}' in docs/GPX_NIGHT_STANDARD_V1.md`).toContain(id);
      expect(htmlDoc, `Missing '${id}' in public/gpx/night-v1/index.html`).toContain(id);
    }
    for (const token of ['mw:intensity', 'mw:experience', 'Risk Matrix v1.0']) {
      expect(mdDoc, `Missing '${token}' in docs/GPX_NIGHT_STANDARD_V1.md`).toContain(token);
      expect(htmlDoc, `Missing '${token}' in public/gpx/night-v1/index.html`).toContain(token);
    }
  });

  it('includes every activity in GPX plain-text <desc> and <keywords>', () => {
    for (const id of ACTIVITY_IDS) {
      const { desc, keywords } = buildNightProfileDescription(
        {
          version: '1.1',
          meta: {
            routeShape: 'linear',
            weatherSource: 'offline',
            activity: id,
            recordedStartUtc: '2026-12-22T20:00:00.000Z',
            recordedEndUtc: '2026-12-22T21:00:00.000Z',
          },
          observed: {},
        },
        { distanceKm: 5, elevationGainM: 100, durationMin: 60 },
      );
      expect(keywords, `Missing '${id}' in keywords`).toContain(id);
      expect(desc, `Missing human activity label for '${id}' in <desc>`).toMatch(/\(.+\)/);
    }
  });

  it('provides localized activity & safety strings across all 8 languages', () => {
    const esStrings = getActivityProfilesStrings('es');
    const enStrings = getActivityProfilesStrings('en');

    for (const lang of ALL_LANGS) {
      const s = getActivityProfilesStrings(lang);
      expect(s.hikingTitle.length).toBeGreaterThan(0);
      expect(s.runningTitle.length).toBeGreaterThan(0);
      expect(s.mushingTitle.length).toBeGreaterThan(0);
      expect(s.auroraTitle.length).toBeGreaterThan(0);
      expect(s.canineVetDisclaimer.length).toBeGreaterThan(0);
      expect(s.canineColdDanger('−30 °C')).toContain('−30 °C');

      // Evita que un idioma distinto de ES/EN herede accidentalmente alertas sin traducir
      if (lang !== 'es' && lang !== 'en') {
        expect(s.canineVetDisclaimer, `${lang} canineVetDisclaimer matches ES`).not.toBe(
          esStrings.canineVetDisclaimer,
        );
        expect(s.canineVetDisclaimer, `${lang} canineVetDisclaimer matches EN`).not.toBe(
          enStrings.canineVetDisclaimer,
        );
        expect(s.runningSlipWarn, `${lang} runningSlipWarn matches ES`).not.toBe(
          esStrings.runningSlipWarn,
        );
        expect(s.runningSlipWarn, `${lang} runningSlipWarn matches EN`).not.toBe(
          enStrings.runningSlipWarn,
        );
      }
    }
  });
});
