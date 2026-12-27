/** `encodeURIComponent`, or the text as it is when it holds half of a surrogate
 *  pair, which cannot be encoded: it must not take the render down. */
export function encodeOrKeep(text) {
  try {
    return encodeURIComponent(text);
  } catch {
    return text;
  }
}
