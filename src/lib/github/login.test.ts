import { describe, expect, it } from 'vitest';
import { isValidLogin } from './login';

describe('isValidLogin', () => {
  it.each(['a', 'torvalds', 'sk11001100', 'a-b', 'A-1-b', 'x'.repeat(39)])('accepts %s', (login) => {
    expect(isValidLogin(login)).toBe(true);
  });

  it.each([
    '',
    '-a',
    'a-',
    'a--b',
    'a_b',
    'a b',
    'a/b',
    '../etc',
    'a.b',
    'x'.repeat(40),
    '<svg>',
  ])('rejects %j', (login) => {
    expect(isValidLogin(login)).toBe(false);
  });
});
