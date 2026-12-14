import { createScribe } from './scribe';

/**
 * The one scribe of this server process. Pages and the image route share it,
 * so a page that has just looked up an account doesn't make the image that
 * follows look it up again.
 */
export const scribe = createScribe({ token: process.env.GITHUB_TOKEN || undefined });
