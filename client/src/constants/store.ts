/** DONE TECH 2 shop location (from its Google Maps page). */
export const STORE_LOCATION = {
    name: "DONE TECH 2",
    address: "Yasser Arafet, rond-point mosquée Errahmen, Sahloul, Sousse",
    lat: 35.835909,
    lng: 10.5949996,
};

const coords = `${STORE_LOCATION.lat},${STORE_LOCATION.lng}`;

/** Opens the shop's page in Google Maps (app on phones). */
export const STORE_MAPS_URL =
    "https://www.google.com/maps/place/DONE+TECH+2/@35.835909,10.5949996,18z/data=!4m6!3m5!1s0x12fd8b003b25c13f:0xf4f24b089d10109b!8m2!3d35.835909!4d10.5949996";

/** Directions from the visitor's position, through the free Google Maps URLs (no key). */
export const STORE_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${coords}`;

/**
 * Map shown in an iframe. With NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY set, the official Maps Embed API
 * (free, unlimited) is used; without it, Google's classic embed link, which needs no key.
 */
const embedKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY;
export const STORE_EMBED_URL = embedKey
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(embedKey)}&q=${coords}&zoom=18`
    : `https://maps.google.com/maps?q=${coords}&z=18&hl=fr&output=embed`;
