const { createConfig } = require("@techtipshub/theme/tailwind");

/*
 * The admin app's Tailwind config. Everything brand-facing comes from
 * `@techtipshub/theme`, so the palette, the radii and the type scale are the
 * site's, not a second opinion. This file only adds the admin's own sources.
 */
module.exports = createConfig(["./index.html", "./src/**/*.{ts,tsx}"]);
