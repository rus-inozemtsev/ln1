/** Languages the app is translated to, with their names in that language. */
export const locales = { en: "English", ru: "Русский" } as const;
export type Locale = keyof typeof locales;
