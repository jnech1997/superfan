/**
 * True for a plain numeric id. Any app or web page can open a `superfan://` link, and route ids
 * go into API URLs. This check stops an id such as `../x` from changing the request path.
 */
export const isNumericId = (id: unknown): id is string => typeof id === 'string' && /^\d{1,20}$/.test(id);
