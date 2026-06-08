import React, { useRef, useState, useEffect, useCallback } from 'react'
import styles from './PreviewPlayer.module.css'

function formatTime(secs) {
  if (!isFinite(secs)) return '00:00:00'
  const h = Math.floor(secs / 3600).toString().padStart(2, '0')
  const m = Math.floor((secs % 3600) / 60).toString().padStart(2, '0')
  const s = Math.floor(secs % 60).toString().padStart(2, '0')
  return `${h}:${m}:${s}`
}

export default function PreviewPlayer({ videos }) {
  const videoRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [segIndex, setSegIndex] = useState(0)

  // Keep segIndex in a ref so handleTimeUpdate always reads fresh value
  const segIndexRef = useRef(0)
  const segmentsRef = useRef([])
  const isPlayingRef = useRef(false)

  const segments = videos.filter(v => v.segment.inPoint != null && v.segment.outPoint != null)
  segmentsRef.current = segments

  const updateSegIndex = (i) => {
    segIndexRef.current = i
    setSegIndex(i)
  }

  const updateIsPlaying = (val) => {
    isPlayingRef.current = val
    setIsPlaying(val)
  }

  const playSegment = useCallback((idx) => {
    const segs = segmentsRef.current
    if (!videoRef.current || idx >= segs.length || idx < 0) return
    const seg = segs[idx]
    updateSegIndex(idx)
    videoRef.current.src = seg.url
    videoRef.current.load()
    videoRef.current.onloadedmetadata = () => {
      videoRef.current.currentTime = seg.segment.inPoint
      videoRef.current.play().catch(() => {})
      updateIsPlaying(true)
    }
  }, [])

  const handleTimeUpdate = useCallback(() => {
    if (!videoRef.current || !isPlayingRef.current) return
    const segs = segmentsRef.current
    const idx = segIndexRef.current
    const seg = segs[idx]
    if (!seg) return
    if (videoRef.current.currentTime >= seg.segment.outPoint) {
      videoRef.current.pause()
      const next = idx + 1
      if (next < segs.length) {
        playSegment(next)
      } else {
        // End — reset to start
        updateSegIndex(0)
        updateIsPlaying(false)
        if (segs.length > 0) {
          videoRef.current.src = segs[0].url
          videoRef.current.load()
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.currentTime = segs[0].segment.inPoint
          }
        }
      }
    }
  }, [playSegment])

  // Reset when video list changes
  useEffect(() => {
    updateSegIndex(0)
    updateIsPlaying(false)
  }, [videos.length])

  const togglePlay = () => {
    if (!segments.length) return
    if (isPlayingRef.current) {
      videoRef.current?.pause()
      updateIsPlaying(false)
    } else {
      playSegment(segIndexRef.current < segments.length ? segIndexRef.current : 0)
    }
  }

  return (
    <div className={styles.preview}>
      <div className={styles.previewHeader}>
        <span className={styles.previewTitle}>Preview</span>
        <span className={styles.segCount}>{segments.length} сегмент{segments.length !== 1 ? 'а' : ''}</span>
      </div>

      <div className={styles.previewBody}>
        <div className={styles.videoWrap}>
          {segments.length === 0 ? (
            <div className={styles.noSegs}>
              <p>Установите <span className={styles.key}>I</span> и <span className={styles.key}>O</span> точки для создания сегментов</p>
            </div>
          ) : (
            <video
              ref={videoRef}
              className={styles.video}
              onTimeUpdate={handleTimeUpdate}
            />
          )}
        </div>

        <div className={styles.controls}>
          <button className={styles.playBtn} onClick={togglePlay} disabled={segments.length === 0}>
            {isPlaying ? '⏸' : '▶'}
          </button>
          <div className={styles.segList}>
            {segments.map((seg, i) => (
              <div
                key={seg.id}
                className={`${styles.segItem} ${i === segIndex ? styles.segActive : ''}`}
                onClick={() => playSegment(i)}
              >
                <span className={styles.segNum}>{i + 1}</span>
                {seg.thumbnail && <img src={seg.thumbnail} className={styles.segThumb} alt="" />}
                <div className={styles.segInfo}>
                  <span className={styles.segName}>{seg.name}</span>
                  <span className={styles.segRange}>
                    {formatTime(seg.segment.inPoint)} → {formatTime(seg.segment.outPoint)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
