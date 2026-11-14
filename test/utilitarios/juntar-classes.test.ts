import { describe, expect, it } from 'vitest';

import { juntarClasses } from '@/utilitarios/juntar-classes';

describe('juntarClasses', () => {
  it('junta as classes presentes com um espaço e ignora as ausentes', () => {
    expect(juntarClasses('a', undefined, false, 'b', '')).toBe('a b');
  });
});
