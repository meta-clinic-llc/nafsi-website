import profiles from "../content/therapists.json" with { type: "json" };

const bySlug = new Map(profiles.map(profile => [profile.slug, profile]));
const byId = new Map(profiles.map(profile => [profile.id, profile]));

export const therapistDirectories = { en: "/therapists/", ar: "/ar/المعالجون/" };
export const legacyProfilePaths = { en: "/therapist-profile/", ar: "/ar/المعالج/" };
export const legacyProfileLocales = new Map([
  [legacyProfilePaths.en, "en"],
  [legacyProfilePaths.ar, "ar"],
  ["/المعالج/", "ar"],
]);

export const therapistSlugs = Object.fromEntries(profiles.map(({ id, slug }) => [id, slug]));

export function getTherapist(slug) {
  return bySlug.get(slug);
}

export function getTherapistById(id) {
  return byId.get(id.toLowerCase());
}

export function therapistPath(locale, slug) {
  return therapistDirectories[locale] + slug + "/";
}
