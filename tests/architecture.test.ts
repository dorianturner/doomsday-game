/** The rules about which folder may use which. If this fails, move the code. Don't loosen the test. */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const MAY_USE: Record<string, string[]> = {
  sim: [],
  story: ['sim'],
  ui: ['sim', 'app'],
  app: ['sim', 'story', 'ui'],
  scenes: ['sim', 'story', 'ui', 'app'],
};

for (const [folder, allowed] of Object.entries(MAY_USE))
  for (const file of readdirSync(join('src', folder), { recursive: true }).map(String)) {
    if (statSync(join('src', folder, file)).isDirectory()) continue;
    const code = readFileSync(join('src', folder, file), 'utf8');
    it(`${folder}/${file} only uses what it may`, () => {
      for (const [, other] of code.matchAll(/from '(?:\.\.\/)+(\w+)\//g)) expect([folder, ...allowed]).toContain(other);
    });
    if (folder === 'sim' || folder === 'story')
      it(`${folder}/${file} has no screen, clock or loose randomness`, () => {
        const bare = code.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').replace(/'(?:[^'\\]|\\.)*'/g, "''");
        expect(bare).not.toMatch(
          /\b(document|window|localStorage)\.\w|\b(setTimeout|requestAnimationFrame)\(|Math\.random|Date\.now/,
        );
      });
  }
