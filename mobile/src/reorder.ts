// Pure helpers for putting things in another order by dragging; kept apart from React so they can be tested

/** `list` with the item at `from` taken out and put back at `to` */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const out = [...list]
  const [item] = out.splice(from, 1)
  out.splice(to, 0, item)
  return out
}

/** `songs` (newest first) in the saved `order`: songs not in it are newer and go on top, newest first */
export function arrangeByOrder<S extends { id: number }>(songs: S[], order: readonly number[]): S[] {
  if (!order.length) return songs
  const at = new Map(order.map((id, i) => [id, i]))
  const fresh = songs.filter((s) => !at.has(s.id))
  const placed = songs.filter((s) => at.has(s.id)).sort((a, b) => at.get(a.id)! - at.get(b.id)!)
  return [...fresh, ...placed]
}

/** A list's songs after it was dragged into a new order: `shown` is the list as shown, songs not shown stay at the end */
export const reorderedIds = (songIds: readonly number[], shown: readonly number[]) => [...shown, ...songIds.filter((s) => !shown.includes(s))]

/**
 * The place a carried row is over: `top` is the row's top in the list's content, under a header of `header` and
 * a padding of `pad`, with rows of `stride` (height and gap); kept between the first and the last of `count` rows.
 */
export function slotFor(top: number, pad: number, header: number, stride: number, count: number): number {
  return Math.max(0, Math.min(count - 1, Math.round((top - pad - header) / stride)))
}

/** The row under a finger at `y` in the content (the row it touches, not the nearest), or -1 when it is not on a row */
export function rowAt(y: number, pad: number, header: number, stride: number, count: number): number {
  const index = Math.floor((y - pad - header) / stride)
  return index >= 0 && index < count ? index : -1
}
