import type { NextConfig } from 'next';
type ConfigFunction = (phase: string, context: { defaultConfig: NextConfig }) => NextConfig | Promise<NextConfig>;
export function withKoodori(config?: NextConfig | ConfigFunction, options?: { sources?: string[] }): ConfigFunction;
