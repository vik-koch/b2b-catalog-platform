/**
 * Code copied into the repository rather than installed: the build's notice
 * file lists only packages esbuild bundled from node_modules, so these would
 * ship unattributed. Each `asset` is copied into the browser output by the
 * web build's `assets` (project.json).
 */
export const OWNED_NOTICES = [
  // Lucide's, for the glyphs in libs/ui/src/icons/glyphs/
  { name: 'lucide-static', license: 'ISC', asset: 'notices/lucide/LICENSE' },
] as const;

const RULE = '-'.repeat(80);

/** Appends owned notices to the build's notice file in its own format, so
 * the page's parser reads them like any other entry. */
export function appendOwnedNotices(
  built: string,
  owned: readonly { name: string; license: string; text: string }[],
): string {
  const body = built.trimEnd().replace(/\n-{10,}$/, '');
  const blocks = owned.map(
    (notice) =>
      `${RULE}\nPackage: ${notice.name}\nLicense: "${notice.license}"\n\n${notice.text.trim()}\n`,
  );
  return [body, ...blocks].join('\n\n') + `\n${RULE}\n`;
}
