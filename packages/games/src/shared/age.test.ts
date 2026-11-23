// Testes do ajuste de dificuldade pela idade.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, NO_TUNING } from './age';

describe('ageTuning', () => {
  it('sem idade, ou com 7 anos ou mais, as regras ficam como estão', () => {
    for (const age of [undefined, null, 7, 8, 10, 30, Number.NaN]) {
      assert.deepEqual(ageTuning(age), NO_TUNING, String(age));
    }
  });

  it('quanto menor, mais devagar, mais tempo e alvos maiores (4 anos: ~65 % da velocidade)', () => {
    const [four, five, six] = [4, 5, 6].map((a) => ageTuning(a));
    assert.ok(four.pace >= 0.6 && four.pace <= 0.7);
    assert.ok(four.pace < five.pace && five.pace < six.pace && six.pace < 1);
    assert.ok(four.time > five.time && five.time > six.time && six.time > 1);
    assert.ok(four.size > five.size && five.size > six.size && six.size > 1);
    assert.deepEqual(ageTuning(3), four);
    assert.deepEqual(ageTuning(5.9), five);
  });
});
