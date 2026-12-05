import type { CSSProperties } from 'react'
import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import type { ClassificationKey } from '../../analysis/types'
import { BookIcon } from './Icons'

export interface ClassificationBadgeProps {
  classification: ClassificationKey
  size?: 'sm' | 'md' | 'lg'
}

export function ClassificationBadge({ classification, size = 'md' }: ClassificationBadgeProps) {
  const label = MOVE_CLASSIFICATION_CONFIG.labels[classification]
  const style = {
    '--badge-color': label.color,
  } as CSSProperties

  return (
    <span
      className={`classification-badge badge-${size}`}
      style={style}
      title={`${label.name}: ${label.description}`}
    >
      {classification === 'book' ? (
        <BookIcon size={size === 'lg' ? 18 : size === 'md' ? 15 : 11} className="badge-icon" />
      ) : (
        <span className="badge-symbol" aria-hidden="true">
          {label.symbol}
        </span>
      )}
      <span className="sr-only">{label.name}</span>
    </span>
  )
}
