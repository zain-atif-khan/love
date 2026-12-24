import { useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { toggleMute } from '../audio/temporaryMute'

export function TemporaryMute() {
  const [muted, setMuted] = useState(false)
  const Icon = muted ? VolumeX : Volume2
  const label = muted ? 'Unmute sound' : 'Mute sound'
  return (
    <button type="button" aria-label={label} title={label}
      className="fixed z-[99999] grid size-9 place-items-center rounded-full border border-white/20 bg-black/50 text-white/80 hover:text-white cursor-pointer"
      style={{top:'max(12px, env(safe-area-inset-top))', right:'max(12px, env(safe-area-inset-right))'}}
      onPointerDown={event => event.stopPropagation()}
      onClick={event => {
        event.stopPropagation()
        setMuted(toggleMute())
      }}>
      <Icon size={16} aria-hidden="true" />
    </button>
  )
}
