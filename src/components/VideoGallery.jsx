import React, { useRef, useState } from 'react'
import styles from './VideoGallery.module.css'

function formatTime(secs) {
  if (!isFinite(secs)) return '00:00:00'
  const h = Math.floor(secs / 3600).toString().padStart(2, '0')
  const m = Math.floor((secs % 3600) / 60).toString().padStart(2, '0')
  const s = Math.floor(secs % 60).toString().padStart(2, '0')
  return `${h}:${m}:${s}`
}

export default function VideoGallery({ videos, currentIndex, onSelect, onReorder, onDelete }) {
  const dragRef = useRef(null)
  const [dragOver, setDragOver] = useState(null)

  if (!videos.length) return null

  const handleDragStart = (e, i) => {
    dragRef.current = i
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e, i) => {
    e.preventDefault()
    setDragOver(i)
  }

  const handleDrop = (e, i) => {
    e.preventDefault()
    const from = dragRef.current
    if (from == null || from === i) { setDragOver(null); return }
    onReorder(from, i)
    setDragOver(null)
    dragRef.current = null
  }

  const handleDragEnd = () => {
    setDragOver(null)
    dragRef.current = null
  }

  return (
    <div className={styles.gallery}>
      <div className={styles.galleryHeader}>
        <span className={styles.galleryTitle}>Registered Videos</span>
        <span className={styles.galleryCount}>{videos.length} video{videos.length !== 1 ? 's' : ''}</span>
      </div>
      <div className={styles.galleryList}>
        {videos.map((vid, i) => {
          const seg = vid.segment
          const hasSegment = seg.inPoint != null && seg.outPoint != null
          return (
            <div
              key={vid.id}
              className={`${styles.item} ${i === currentIndex ? styles.active : ''} ${dragOver === i ? styles.dragOver : ''}`}
              draggable
              onDragStart={e => handleDragStart(e, i)}
              onDragOver={e => handleDragOver(e, i)}
              onDrop={e => handleDrop(e, i)}
              onDragEnd={handleDragEnd}
              onClick={() => onSelect(i)}
            >
              <div className={styles.thumb}>
                {vid.thumbnail ? (
                  <img src={vid.thumbnail} alt={vid.name} />
                ) : (
                  <div className={styles.thumbPlaceholder}>▶</div>
                )}
                {hasSegment && (
                  <div className={styles.segMark} title={`${formatTime(seg.inPoint)} → ${formatTime(seg.outPoint)}`}>✂</div>
                )}
              </div>
              <div className={styles.info}>
                <span className={styles.name}>{vid.name}</span>
                {hasSegment && (
                  <span className={styles.seg}>{formatTime(seg.inPoint)} → {formatTime(seg.outPoint)}</span>
                )}
              </div>
              <button
                className={styles.deleteBtn}
                onClick={e => { e.stopPropagation(); onDelete(i) }}
                title="Delete video (D)"
              >✕</button>
              <div className={styles.dragHandle} title="Drag to reorder">⠿</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
