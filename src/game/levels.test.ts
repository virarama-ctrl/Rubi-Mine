import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAllBonusVaultLevels,
  getAllLevels,
  getDailyChallengeLevel,
  getLevelById,
  getLevelsForChapter,
  getLevelSignature,
  getWeeklyChallengeLevel,
} from './levels';
import { validateLevelDefinition } from './rules';
import { CHAPTERS } from './chapters';
import {
  DIFFICULTY_RANGES,
  TOTAL_BONUS_VAULT_LEVELS,
  TOTAL_CAMPAIGN_LEVELS,
  TOTAL_CHAPTERS,
} from './monetizationConfig';

test('all 100 chapters, 1,000 campaign levels, and 20 Bonus Vault levels generate cleanly', () => {
  assert.equal(CHAPTERS.length, TOTAL_CHAPTERS);
  assert.equal(CHAPTERS.length, 100);

  const levels = getAllLevels();
  assert.equal(levels.length, TOTAL_CAMPAIGN_LEVELS);
  assert.equal(levels.length, 1000);
  assert.equal(levels[0].id, 1);
  assert.equal(levels[999].id, 1000);

  // Verify chapter slicing matches level IDs
  const ch1 = getLevelsForChapter(1);
  assert.equal(ch1.length, 10);
  assert.equal(ch1[0].id, 1);
  assert.equal(ch1[9].id, 10);

  const ch100 = getLevelsForChapter(100);
  assert.equal(ch100.length, 10);
  assert.equal(ch100[0].id, 991);
  assert.equal(ch100[9].id, 1000);

  const bonusLevels = getAllBonusVaultLevels();
  assert.equal(bonusLevels.length, TOTAL_BONUS_VAULT_LEVELS);
  assert.equal(bonusLevels[0].id, -101);
  assert.equal(bonusLevels[19].id, -120);
  assert.equal(getLevelById(-105).id, -105);
});

test('every single one of the 1,000 campaign levels and 20 Bonus Vault levels passes solvability validation', () => {
  const levels = getAllLevels();
  for (const level of levels) {
    const result = validateLevelDefinition(level);
    assert.equal(
      result.valid,
      true,
      `Level ${level.id} failed validation: ${result.errors.join('; ')}`
    );
  }

  const bonusLevels = getAllBonusVaultLevels();
  for (const bonus of bonusLevels) {
    const result = validateLevelDefinition(bonus);
    assert.equal(
      result.valid,
      true,
      `Bonus Vault level ${bonus.id} failed validation: ${result.errors.join('; ')}`
    );
  }
});

test('all 1,000 campaign levels and 20 Bonus Vault levels have unique puzzle configurations', () => {
  const seen = new Map<string, number>();
  const duplicates: string[] = [];

  for (const level of getAllLevels()) {
    const sig = getLevelSignature(level);
    const existing = seen.get(sig);
    if (existing !== undefined) {
      duplicates.push(`Level ${level.id} duplicates Level ${existing}`);
    } else {
      seen.set(sig, level.id);
    }
  }

  for (const bonus of getAllBonusVaultLevels()) {
    const sig = getLevelSignature(bonus);
    const existing = seen.get(sig);
    if (existing !== undefined) {
      duplicates.push(`Bonus ${bonus.id} duplicates Level ${existing}`);
    } else {
      seen.set(sig, bonus.id);
    }
  }

  assert.equal(
    duplicates.length,
    0,
    `Found ${duplicates.length} duplicate puzzle layouts: ${duplicates.slice(0, 10).join(', ')}`
  );
});

test('exact 6-tier difficulty progression boundaries across 1,000 levels', () => {
  const checks: Array<[number, keyof typeof DIFFICULTY_RANGES]> = [
    [1, 'Beginner'],
    [100, 'Beginner'],
    [101, 'Easy'],
    [250, 'Easy'],
    [251, 'Medium'],
    [450, 'Medium'],
    [451, 'Hard'],
    [650, 'Hard'],
    [651, 'Expert'],
    [850, 'Expert'],
    [851, 'Master'],
    [1000, 'Master'],
  ];

  for (const [id, expectedTier] of checks) {
    const level = getLevelById(id);
    assert.equal(
      level.difficulty,
      expectedTier,
      `Expected Level ${id} to be ${expectedTier}, got ${level.difficulty}`
    );
  }

  // Verify chapter tier mapping matches level ranges
  assert.equal(CHAPTERS[0].difficulty, 'Beginner');
  assert.equal(CHAPTERS[9].difficulty, 'Beginner');
  assert.equal(CHAPTERS[10].difficulty, 'Easy');
  assert.equal(CHAPTERS[24].difficulty, 'Easy');
  assert.equal(CHAPTERS[25].difficulty, 'Medium');
  assert.equal(CHAPTERS[44].difficulty, 'Medium');
  assert.equal(CHAPTERS[45].difficulty, 'Hard');
  assert.equal(CHAPTERS[64].difficulty, 'Hard');
  assert.equal(CHAPTERS[65].difficulty, 'Expert');
  assert.equal(CHAPTERS[84].difficulty, 'Expert');
  assert.equal(CHAPTERS[85].difficulty, 'Master');
  assert.equal(CHAPTERS[99].difficulty, 'Master');
});

test('daily and weekly challenge levels are deterministic and valid', () => {
  const daily1 = getDailyChallengeLevel('2026-11-13');
  const daily2 = getDailyChallengeLevel('2026-11-13');
  assert.deepEqual(daily1.pairs, daily2.pairs);
  assert.equal(validateLevelDefinition(daily1).valid, true);

  const weekly = getWeeklyChallengeLevel('2026-W46');
  assert.equal(validateLevelDefinition(weekly).valid, true);
});
