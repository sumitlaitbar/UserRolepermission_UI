export function getThemePath(app: string, palette: string): string {
  // Adjust this path if your public directory is structured differently
  return `/themes/${app}/${palette}/theme.css`;
}
