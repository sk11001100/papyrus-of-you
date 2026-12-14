const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Makes any string safe inside SVG text and inside a double-quoted attribute. */
export function escapeXml(value: string): string {
  return (
    value
      // Characters XML 1.0 forbids outright would make the whole file unreadable.
      .replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd]/g, '')
      .replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char)
  );
}

/** A coordinate with at most two decimals and no trailing zeros, to keep files small. */
export function num(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}
