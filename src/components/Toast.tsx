import { useEffect } from 'react'

interface Props {
  message: string
  onDone: () => void
  duration?: number
}

export default function Toast({ message, onDone, duration = 2500 }: Props) {
  useEffect(() => {
    const t = setTimeout(onDone, duration)
    return () => clearTimeout(t)
  }, [message, onDone, duration])

  return <div className="toast" role="status" aria-live="polite">{message}</div>
}
