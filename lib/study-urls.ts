const shorterSlugs: Record<string, string> = {
  'autonomous-content-geo-pipeline': 'content-automation',
  'whatchimp-routing-architecture': 'whatchimp-routing',
  'regional-intelligence-engine': 'market-intelligence',
};

const renamedSlugs: Record<string, string> = {
  'kavach-gears': 'kavach-gears-paid-ads',
  'aadhar-education': 'aadhar-education-lead-gen',
  'aaska-glamour-academy': 'aaska-glamour-academy-admissions',
  'content-automation': 'daily-aeo-seo-automation-pipeline',
};

export function canonicalStudySlug(slug: string) {
  return Object.hasOwn(shorterSlugs, slug) ? shorterSlugs[slug] : slug;
}

export function legacyStudySlug(slug: string) {
  return Object.keys(shorterSlugs).find((key) => shorterSlugs[key] === slug);
}

export function renamedStudySlug(slug: string) {
  return Object.hasOwn(renamedSlugs, slug) ? renamedSlugs[slug] : undefined;
}
