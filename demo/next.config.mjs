const config = { devIndicators: false };

/** Koodori is a devDependency, so it is only read while developing. */
export default async (phase, context) => {
  if (phase !== 'phase-development-server') return config;
  const { withKoodori } = await import('koodori/next');
  return withKoodori(config, { sources: ['src'] })(phase, context);
};
