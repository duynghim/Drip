/** The Drip app icon (drop on a card). Decorative, so no alt text. */
export function DripMark({ size = 36 }: { size?: number }) {
  return <img src="/drip-icon.svg" alt="" width={size} height={size} className="shrink-0 rounded-[28%]" draggable={false} />
}
