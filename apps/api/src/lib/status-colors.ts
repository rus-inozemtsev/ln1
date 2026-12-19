/** Preset status colors: 8 Tailwind hues × 8 shades, as `<hue>-<shade>`. Keep in step with `apps/app/lib/status-colors.ts`. */
export const statusColors = [
  "gray",
  "red",
  "orange",
  "yellow",
  "green",
  "teal",
  "blue",
  "violet",
].flatMap((hue) =>
  [200, 300, 400, 500, 600, 700, 800, 900].map((shade) => `${hue}-${shade}`)
);
