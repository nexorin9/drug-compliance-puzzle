import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { LevelGenerator } from './LevelGenerator.js';

describe('LevelGenerator', () => {
  let generator: LevelGenerator;

  beforeEach(() => {
    generator = new LevelGenerator();
  });

  describe('generateLevel', () => {
    it('should generate easy level with 3 items', () => {
      const level = generator.generateLevel('easy');

      assert.strictEqual(level.difficulty, 'easy');
      assert.ok(level.availableItems.length >= 3, 'Easy level should have at least 3 items');
      assert.ok(level.correctItems.length >= 1, 'Should have at least 1 correct item');
      assert.ok(level.trapItems.length >= 1, 'Should have at least 1 trap item');
      assert.ok(level.diagnose !== undefined, 'Should have a diagnose');
      assert.ok(level.exclusionMap !== undefined, 'Should have exclusion map');
    });

    it('should generate medium level with 5 items', () => {
      const level = generator.generateLevel('medium');

      assert.strictEqual(level.difficulty, 'medium');
      assert.ok(level.availableItems.length >= 5, 'Medium level should have at least 5 items');
      assert.ok(level.correctItems.length >= 2, 'Should have at least 2 correct items');
    });

    it('should generate hard level with 7 items', () => {
      const level = generator.generateLevel('hard');

      assert.strictEqual(level.difficulty, 'hard');
      assert.ok(level.availableItems.length >= 7, 'Hard level should have at least 7 items');
      assert.ok(level.correctItems.length >= 2, 'Should have at least 2 correct items');
    });

    it('should increment level ID on each generation', () => {
      const level1 = generator.generateLevel('easy');
      const level2 = generator.generateLevel('easy');

      assert.ok(level2.id > level1.id, 'Second level should have higher ID');
    });
  });

  describe('buildExclusionMap', () => {
    it('should build correct exclusion map', () => {
      const level = generator.generateLevel('medium');
      const map = level.exclusionMap;

      assert.ok(map instanceof Map, 'Should return a Map');
      // Map should contain exclusion relationships for items in the level
    });
  });

  describe('reset', () => {
    it('should reset level counter', () => {
      generator.generateLevel('easy');
      generator.generateLevel('easy');
      generator.reset();

      const level = generator.generateLevel('easy');
      assert.strictEqual(level.id, 1, 'Should start from ID 1 after reset');
    });
  });

  describe('getCurrentLevelCount', () => {
    it('should return correct level count', () => {
      assert.strictEqual(generator.getCurrentLevelCount(), 0);

      generator.generateLevel('easy');
      assert.strictEqual(generator.getCurrentLevelCount(), 1);

      generator.generateLevel('medium');
      assert.strictEqual(generator.getCurrentLevelCount(), 2);
    });
  });
});