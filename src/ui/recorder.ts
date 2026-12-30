import { useEffect, useRef, useState } from 'react'
import { playTake, stop as stopPlaying } from '../lib/audio'

/** Records the learner. Nothing leaves the page, and everything is gone when it closes. */
export function useRecorder() {
  const supported = !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window
  const [active, setActive] = useState<number | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [takes, setTakes] = useState<Record<number, Blob>>({})
  const [blocked, setBlocked] = useState(false)
  const media = useRef<MediaRecorder | null>(null)

  useEffect(
    () => () => {
      if (media.current?.state === 'recording') media.current.stop()
      stopPlaying()
    },
    [],
  )
  useEffect(() => {
    if (active === null) return
    setSeconds(0)
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [active])

  const toggle = async (i: number) => {
    if (media.current?.state === 'recording') {
      media.current.stop()
      return
    }
    stopPlaying()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream)
      const parts: Blob[] = []
      r.ondataavailable = (e) => parts.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const take = new Blob(parts, { type: r.mimeType })
        setTakes((t) => ({ ...t, [i]: take }))
        setActive(null)
      }
      media.current = r
      r.start()
      setActive(i)
      setBlocked(false)
    } catch {
      setBlocked(true)
    }
  }
  const listen = (i: number) => void playTake(takes[i]).catch(() => {})
  return { supported, active, seconds, takes, blocked, toggle, listen }
}
