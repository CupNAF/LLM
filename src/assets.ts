// The standalone export supplies local object URLs, the site uses relative paths.
export function asset(path: string) {
  const bundle = (window as Window & { mayhemFiles?: Record<string, string> }).mayhemFiles
  return bundle?.[path] ?? path
}
