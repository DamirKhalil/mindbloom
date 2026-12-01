/** Fixed cabinet identity; account ownership is still the authenticated UUID. */
export const CABINET_NAME = "Елена";
export const WEATHER_CITY = "Барселона";
export function fixedProfile<T extends { name: string; city: string }>(settings: T): T {
  return { ...settings, name: CABINET_NAME, city: WEATHER_CITY };
}