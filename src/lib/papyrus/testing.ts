import { XMLValidator } from 'fast-xml-parser';

/** Wraps a fragment in an `<svg>` root and reports whether it is well-formed XML. */
export function isWellFormed(fragment: string): true | string {
  const result = XMLValidator.validate(`<svg xmlns="http://www.w3.org/2000/svg">${fragment}</svg>`);
  return result === true ? true : `${result.err.msg} (line ${result.err.line})`;
}

/** Reports whether a complete document is well-formed XML. */
export function isWellFormedDocument(document: string): true | string {
  const result = XMLValidator.validate(document);
  return result === true ? true : `${result.err.msg} (line ${result.err.line})`;
}
