import type { PointerEvent } from 'react'
import { useRef, useState } from 'react'

/**
 * Drag-to-set for a whole element: sliding a finger across it picks a value from 0 to 1 by
 * position, and a touch that never moves counts as a tap. The stage is scaled to fit the window,
 * so positions are measured against the element's on-screen box.
 */
export function useSlide(options: { onTap?: () => void; onSet: (fraction: number) => void }) {
  const start = useRef<{ x: number; moved: boolean } | null>(null)
  const [preview, setPreview] = useState<number | null>(null)

  const fractionAt = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
  }
  const handlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId)
      start.current = { x: event.clientX, moved: false }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const from = start.current
      if (!from) return
      if (!from.moved && Math.abs(event.clientX - from.x) < 10) return
      from.moved = true
      setPreview(fractionAt(event))
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const from = start.current
      start.current = null
      if (!from) return
      if (from.moved) options.onSet(fractionAt(event))
      else options.onTap?.()
      setPreview(null)
    },
    onPointerCancel: () => {
      start.current = null
      setPreview(null)
    },
  }
  return { handlers, preview }
}
