import { useState } from 'react'
import { Building2 } from 'lucide-react'

export default function PropertyImage({
  src,
  alt,
  className = '',
  emptyLabel = 'Photos not available',
}) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EAE3D5] text-[#15221B]/55 px-4 text-center ${className}`}
        role="img"
        aria-label={alt || emptyLabel}
      >
        <Building2 className="h-8 w-8 stroke-[1.5]" />
        <span className="mt-2 text-xs font-medium line-clamp-2">{emptyLabel}</span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  )
}
