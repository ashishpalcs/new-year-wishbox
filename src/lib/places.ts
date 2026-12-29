/** Time zones to choose from when the phone is set to another one. */
export const PLACES: [zone: string, name: string][] = [
  ["Asia/Kolkata", "India"],
  ["Asia/Kathmandu", "Nepal"],
  ["Asia/Dubai", "Dubai"],
  ["Asia/Riyadh", "Riyadh"],
  ["Asia/Singapore", "Singapore"],
  ["Asia/Tokyo", "Tokyo"],
  ["Australia/Sydney", "Sydney"],
  ["Pacific/Auckland", "Auckland"],
  ["Europe/London", "London"],
  ["Europe/Berlin", "Berlin"],
  ["America/New_York", "New York"],
  ["America/Toronto", "Toronto"],
  ["America/Chicago", "Chicago"],
  ["America/Los_Angeles", "Los Angeles"],
];

/** Phones in India report either of two names for the same time. */
export const sameZone = (zone: string) => (zone === "Asia/Calcutta" ? "Asia/Kolkata" : zone === "Asia/Katmandu" ? "Asia/Kathmandu" : zone);
export const phoneZone = () => sameZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata");
export const placeName = (zone: string) =>
  PLACES.find(([z]) => z === sameZone(zone))?.[1] ?? zone.split("/").at(-1)!.replaceAll("_", " ");
