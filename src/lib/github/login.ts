/**
 * GitHub logins: 1 to 39 characters, letters, digits and single hyphens,
 * and no hyphen at the start or the end.
 */
const LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export function isValidLogin(value: string): boolean {
  return LOGIN.test(value);
}
