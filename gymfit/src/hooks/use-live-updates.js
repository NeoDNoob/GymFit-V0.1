import { useEffect, useRef } from "react"

const listeners = new Set()
let source = null

// Calls onChange whenever the database changes. All callers share one connection.
export function useLiveUpdates(onChange) {
  const latest = useRef(onChange)
  latest.current = onChange

  useEffect(() => {
    const listener = () => latest.current()
    listeners.add(listener)
    if (!source) {
      source = new EventSource("http://localhost:3002/events")
      source.onmessage = () => listeners.forEach((notify) => notify())
    }
    return () => {
      listeners.delete(listener)
      if (listeners.size === 0) {
        source.close()
        source = null
      }
    }
  }, [])
}