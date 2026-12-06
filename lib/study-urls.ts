const shorterSlugs: Record<string, string> = {
  'autonomous-content-geo-pipeline': 'content-automation',
  'whatchimp-routing-architecture': 'whatchimp-routing',
  'regional-intelligence-engine': 'market-intelligence',
};

export function canonicalStudySlug(slug: string) {
  return Object.hasOwn(shorterSlugs, slug) ? shorterSlugs[slug] : slug;
}

export function legacyStudySlug(slug: string) {
  return Object.keys(shorterSlugs).find((key) => shorterSlugs[key] === slug);
}
