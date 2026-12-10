/** A mask's CSS url, quoted so a space in the name stays one token. */
export function markUrl(icon: string): string {
  return `url("/${icon}")`;
}

/** The box a mask reserves before its file arrives: square unless sized. */
export function markRatio(mark: { width?: number; height?: number }): string {
  return mark.width && mark.height ? `${mark.width} / ${mark.height}` : '1';
}
