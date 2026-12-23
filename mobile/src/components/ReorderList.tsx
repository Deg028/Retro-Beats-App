import { ReactElement, ReactNode, useEffect, useRef, useState } from "react"
import { Animated, Easing, FlatList, FlatListProps, LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from "react-native"
import { GestureDetector, usePanGesture } from "react-native-gesture-handler"
import { tick } from "../haptics"
import { rowAt, slotFor } from "../reorder"

// How long a finger rests on a row before the row lifts and follows it
const HOLD_MS = 320
// Near the top or bottom edge the list scrolls by itself while a row is carried, faster the closer the finger is
const EDGE = 80
const MAX_SPEED = 16

let lastDrop = 0
/**
 * True while a row is carried and just after it is let go. A row's own press can come through at the end of the
 * hold-and-drag, so rows ask this before playing or opening anything.
 */
export const justReordered = () => Date.now() - lastDrop < 400

type Drag = { from: number; to: number }

type Props<T> = Omit<FlatListProps<T>, "data" | "renderItem" | "ListHeaderComponent" | "ItemSeparatorComponent"> & {
  data: readonly T[]
  /** One row; `lifted` is true for the copy that follows the finger */
  renderRow: (item: T, index: number, lifted: boolean) => ReactElement
  /** A row was carried from one place to another (indexes of `data`) */
  onMove: (from: number, to: number) => void
  /** Off while the list is filtered or in an order the person does not set (search, other sections) */
  reorderable: boolean
  header?: ReactNode
  /** Space under each row */
  gap?: number
  /** The list's padding, which the rows sit inside */
  pad?: number
  /** The box around the list (it fills the room it is given unless told otherwise) */
  boxStyle?: StyleProp<ViewStyle>
}

/**
 * A list whose rows can be put in another order: hold a row, it lifts, drag it up or down (the list scrolls by
 * itself at the edges) and let go. A quick touch still plays and a swipe still scrolls; only a finger that rests
 * lifts a row. Rows must all be the same height: the place under the finger is worked out from it.
 */
export default function ReorderList<T>({ data, renderRow, onMove, reorderable, header, gap = 8, pad = 16, boxStyle, ...list }: Props<T>) {
  const ref = useRef<FlatList<T>>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [float] = useState(() => new Animated.Value(0))
  // Sizes read from the layout and the scroll; plain numbers that change without drawing anything again
  const sizes = useRef({ header: 0, height: 0, content: 0, scroll: 0 })
  // The height of one row with its gap, which every row has; drawn rows step aside by it
  const [stride, setStride] = useState(0)
  // What the finger is doing: where the lifted row started, where the finger started and is now
  const finger = useRef({ from: -1, to: -1, rowTop: 0, startY: 0, y: 0, timer: null as ReturnType<typeof setInterval> | null })
  const latest = useRef({ data, onMove })
  useEffect(() => {
    latest.current = { data, onMove }
  })

  const slotAt = (y: number) => {
    // Where the lifted row's top is in the content, as a slot number
    const top = finger.current.rowTop + (y - finger.current.startY) + sizes.current.scroll
    return slotFor(top, pad, sizes.current.header, stride, latest.current.data.length)
  }
  const follow = () => {
    // The copy stays under the finger; when the list scrolls under it, the slot it is over changes instead
    float.setValue(finger.current.rowTop + (finger.current.y - finger.current.startY))
    const to = slotAt(finger.current.y)
    if (to !== finger.current.to) {
      finger.current.to = to
      tick()
      setDrag({ from: finger.current.from, to })
    }
  }
  const stopScrolling = () => {
    if (finger.current.timer) clearInterval(finger.current.timer)
    finger.current.timer = null
  }
  const finish = (drop: boolean) => {
    stopScrolling()
    if (finger.current.from < 0) return
    const { from, to } = finger.current
    finger.current.from = -1
    lastDrop = Date.now()
    if (drop && from !== to) latest.current.onMove(from, to)
    setDrag(null)
  }

  const gesture = usePanGesture({
    enabled: reorderable && data.length > 1,
    activateAfterLongPress: HOLD_MS,
    onActivate: (e) => {
      if (!stride) return
      const index = rowAt(e.y + sizes.current.scroll, pad, sizes.current.header, stride, latest.current.data.length)
      if (index < 0) return
      finger.current.from = finger.current.to = index
      finger.current.rowTop = pad + sizes.current.header + index * stride - sizes.current.scroll
      finger.current.startY = finger.current.y = e.y
      lastDrop = Date.now() + 60_000
      float.setValue(finger.current.rowTop)
      tick()
      setDrag({ from: index, to: index })
      finger.current.timer = setInterval(() => {
        if (finger.current.from < 0) return
        const room = sizes.current.content - sizes.current.height
        const near = finger.current.y < EDGE ? -(1 - finger.current.y / EDGE) : finger.current.y > sizes.current.height - EDGE ? 1 - (sizes.current.height - finger.current.y) / EDGE : 0
        if (!near || room <= 0) return
        const next = Math.max(0, Math.min(room, sizes.current.scroll + near * MAX_SPEED))
        if (next === sizes.current.scroll) return
        sizes.current.scroll = next
        ref.current?.scrollToOffset({ offset: next, animated: false })
        follow()
      }, 16)
    },
    onUpdate: (e) => {
      if (finger.current.from < 0) return
      finger.current.y = e.y
      follow()
    },
    onDeactivate: (e) => finish(!e.canceled),
    onFinalize: () => finish(false),
  })

  useEffect(() => {
    const f = finger.current
    return () => {
      if (f.timer) clearInterval(f.timer)
    }
  }, [])

  const shiftOf = (index: number) => {
    if (!drag || index === drag.from) return 0
    if (drag.from < drag.to && index > drag.from && index <= drag.to) return -stride
    if (drag.to < drag.from && index >= drag.to && index < drag.from) return stride
    return 0
  }

  // The lifted copy sits over the list, where the row's top would be, and follows the finger
  const lifted = drag ? data[drag.from] : undefined

  return (
    <GestureDetector gesture={gesture}>
      <View style={boxStyle ?? { flex: 1 }} onLayout={(e) => (sizes.current.height = e.nativeEvent.layout.height)}>
        <FlatList
          {...list}
          ref={ref}
          data={data}
          extraData={drag}
          scrollEnabled={!drag}
          contentContainerStyle={[{ padding: pad }, list.contentContainerStyle]}
          onScroll={(e) => {
            sizes.current.scroll = e.nativeEvent.contentOffset.y
            list.onScroll?.(e)
          }}
          scrollEventThrottle={16}
          onContentSizeChange={(w, h) => {
            sizes.current.content = h
            list.onContentSizeChange?.(w, h)
          }}
          ListHeaderComponent={header ? <View onLayout={(e: LayoutChangeEvent) => (sizes.current.header = e.nativeEvent.layout.height)}>{header}</View> : undefined}
          renderItem={({ item, index }) => (
            <Shifted
              shift={shiftOf(index)}
              moving={!!drag}
              hidden={drag?.from === index}
              gap={gap}
              onLayout={index === 0 ? (e) => setStride(e.nativeEvent.layout.height) : undefined}
            >
              {renderRow(item, index, false)}
            </Shifted>
          )}
        />
        {lifted !== undefined && drag && (
          <Animated.View pointerEvents="none" style={[styles.float, { left: pad, right: pad, transform: [{ translateY: float }, { scale: 1.03 }] }]}>
            {renderRow(lifted, drag.from, true)}
          </Animated.View>
        )}
      </View>
    </GestureDetector>
  )
}

/** A row that steps out of the way of the lifted one: up or down by one row, gliding */
function Shifted({ shift, moving, hidden, gap, onLayout, children }: { shift: number; moving: boolean; hidden: boolean; gap: number; onLayout?: (e: LayoutChangeEvent) => void; children: ReactNode }) {
  const [y] = useState(() => new Animated.Value(0))
  useEffect(() => {
    // Once the row is let go the list is in its new order, so everything goes back in place at once
    if (!moving) y.setValue(0)
    else Animated.timing(y, { toValue: shift, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }).start()
  }, [shift, moving, y])
  return (
    <Animated.View onLayout={onLayout} style={{ paddingBottom: gap, opacity: hidden ? 0 : 1, transform: [{ translateY: y }] }}>
      {children}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  float: { position: "absolute", top: 0, elevation: 10, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
})
