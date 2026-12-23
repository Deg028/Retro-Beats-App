import { moved } from "./reorder"

type Repeat = "off" | "all" | "one"

/**
 * The queue's songs in a preferred order (a shuffle, or the order the person dragged them into): the songs of
 * `base` that are in `preferred` come first and in its order, the rest of `base` after them; removed songs are left out.
 */
export function arrangeOrder(base: readonly number[], preferred: readonly number[], gone: ReadonlySet<number>): number[] {
  const inBase = new Set(base)
  const inPreferred = new Set(preferred)
  return [...preferred.filter((id) => inBase.has(id)), ...base.filter((id) => !inPreferred.has(id))].filter((id) => !gone.has(id))
}

/** The songs that come after the current one; with «repeat all» the queue goes round to its start */
export function nextUp(order: readonly number[], currentId: number | null, repeat: Repeat): number[] {
  const idx = currentId === null ? -1 : order.indexOf(currentId)
  if (idx === -1) return [...order]
  return [...order.slice(idx + 1), ...(repeat === "all" ? order.slice(0, idx) : [])]
}

/**
 * The whole queue after the person carried one of the coming songs from `from` to `to` (places in `nextUp`). The
 * songs before the current one stay before it, unless «repeat all» already shows them as coming up.
 */
export function orderAfterMove(order: readonly number[], currentId: number | null, repeat: Repeat, from: number, to: number): number[] {
  const coming = moved(nextUp(order, currentId, repeat), from, to)
  const idx = currentId === null ? -1 : order.indexOf(currentId)
  if (idx === -1) return coming
  const before = repeat === "all" ? [] : order.slice(0, idx)
  return [...before, currentId as number, ...coming]
}
