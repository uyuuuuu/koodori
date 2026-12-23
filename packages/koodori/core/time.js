/** The time an element's motion takes, with the page's own `duration-*` or `--anim-duration`. */
export function durationOf(el, fallback) {
  const style = getComputedStyle(el);
  for (const name of ['--tw-duration', '--anim-duration']) {
    const [, value, unit] = style.getPropertyValue(name).trim().match(/^([\d.]+)(ms|s)$/) ?? [];
    if (value) return Number(value) * (unit === 's' ? 1000 : 1);
  }
  return fallback;
}
