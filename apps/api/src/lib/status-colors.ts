/** Preset status colors: 8 Tailwind hues × 8 shades, as `<hue>-<shade>`. Keep in step with `apps/app/lib/status-colors.ts`. */
const hues = [
  "gray",
  "red",
  "orange",
  "yellow",
  "green",
  "teal",
  "blue",
  "violet",
] as const;
const shades = [200, 300, 400, 500, 600, 700, 800, 900] as const;

export type StatusColor = `${(typeof hues)[number]}-${(typeof shades)[number]}`;

export const statusColors: StatusColor[] = hues.flatMap((hue) =>
  shades.map((shade) => `${hue}-${shade}` as const)
);
