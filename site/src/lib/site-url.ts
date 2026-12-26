// Vercel fills in the live address when it builds the site. Sharing cards and
// the sitemap need full addresses, not just "/about".
const live = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl = new URL(
  live ? `https://${live}` : "http://localhost:3000",
);
