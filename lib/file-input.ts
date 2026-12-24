/** Accept only Figma file links; never fetch a user-supplied URL directly. */
export function parseFileLinks(input: unknown): string[] {
  if (typeof input !== 'string' || input.length > 10000) throw new Error('Paste one or more Figma file links, one per line.');
  const lines = input.split(/[\n,]+/).map(line => line.trim()).filter(Boolean);
  if (!lines.length || lines.length > 20) throw new Error('Paste between 1 and 20 Figma file links, one per line.');
  const keys = lines.map(line => {
    try {
      const url = new URL(line);
      const match = url.pathname.match(/^\/(?:design|file|board|slides)\/([a-zA-Z0-9]{10,128})(?:\/|$)/);
      if (url.protocol !== 'https:' || url.hostname !== 'www.figma.com' || !match) throw new Error();
      return match[1];
    } catch {
      throw new Error('Use Figma file links such as https://www.figma.com/design/… (not a folder link).');
    }
  });
  return [...new Set(keys)];
}
