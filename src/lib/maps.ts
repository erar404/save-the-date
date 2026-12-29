/** Google Maps addresses. Pure, so it can be tested. */

export const isPlaceId = (value: string) => /^[A-Za-z0-9_-]{10,300}$/.test(value);

/** The embedded map of one place. */
export const mapEmbedUrl = (key: string, placeId: string) =>
  `https://www.google.com/maps/embed/v1/place?${new URLSearchParams({ key, q: `place_id:${placeId}` })}`;

/** Opens the place in Google Maps, for directions. Needs no key. */
export const mapLink = (name: string, placeId: string) =>
  `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: name || "Venue", query_place_id: placeId })}`;
