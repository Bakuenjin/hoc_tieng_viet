import { useEffect, useRef, useState } from 'react'
import { stop as stopPlaying } from '../lib/audio'

/** Records the learner. Nothing leaves the page, and everything is gone when it closes. */
export function useRecorder() {
  const supported = !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window
  const [active, setActive] = useState<number | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [takes, setTakes] = useState<Record<number, string>>({})
  const [blocked, setBlocked] = useState(false)
  const media = useRef<MediaRecorder | null>(null)
  const mine = useRef<HTMLAudioElement | null>(null)
  const urls = useRef<string[]>([])

  useEffect(
    () => () => {
      if (media.current?.state === 'recording') media.current.stop()
      mine.current?.pause()
      urls.current.forEach((u) => URL.revokeObjectURL(u))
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
    mine.current?.pause()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream)
      const parts: Blob[] = []
      r.ondataavailable = (e) => parts.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const url = URL.createObjectURL(new Blob(parts, { type: r.mimeType }))
        urls.current.push(url)
        setTakes((t) => ({ ...t, [i]: url }))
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
  const listen = (i: number) => {
    stopPlaying()
    mine.current?.pause()
    mine.current = new Audio(takes[i])
    void mine.current.play()
  }
  return { supported, active, seconds, takes, blocked, toggle, listen }
}
