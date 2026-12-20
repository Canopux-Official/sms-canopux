/** Shown when a photo is missing or fails to load. Inline, so it never depends on another site. */
export const NO_IMAGE =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="240" viewBox="0 0 200 240"><rect width="200" height="240" fill="#e8eeec"/><circle cx="100" cy="95" r="34" fill="#b3c4be"/><path d="M36 210c0-40 28-62 64-62s64 22 64 62z" fill="#b3c4be"/></svg>',
  );
