import { useEffect, useState } from 'react'
import { CheckCircle2, Wifi, WifiOff } from 'lucide-react'

export default function SystemBanner() {
  const [online, setOnline] = useState(navigator.onLine)
  const [lastSynced, setLastSynced] = useState(new Date())

  useEffect(() => {
    const updateConnection = () => {
      setOnline(navigator.onLine)
      if (navigator.onLine) setLastSynced(new Date())
    }

    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)
    const syncTimer = window.setInterval(() => {
      if (navigator.onLine) setLastSynced(new Date())
    }, 60_000)

    return () => {
      window.removeEventListener('online', updateConnection)
      window.removeEventListener('offline', updateConnection)
      window.clearInterval(syncTimer)
    }
  }, [])

  const syncLabel = `Synced ${lastSynced.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`

  return (
    <div className={`system-banner ${online ? 'is-online' : 'is-offline'}`} role="status" aria-live="polite">
      <span className="system-message">
        {online ? <CheckCircle2 size={15} /> : <WifiOff size={15} />}
        {online ? 'All systems operational' : 'You’re offline — changes may not sync'}
      </span>
      <span className="system-sync">{online ? <Wifi size={14} /> : null}{online ? syncLabel : 'Waiting for connection'}</span>
    </div>
  )
}
