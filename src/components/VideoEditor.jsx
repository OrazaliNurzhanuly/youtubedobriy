import React, { useRef, useEffect, useState, useCallback } from 'react'
import styles from './VideoEditor.module.css'

function formatTime(secs) {
  if (!isFinite(secs)) return '00:00:00'
  const h = Math.floor(secs / 3600).toString().padStart(2, '0')
  const m = Math.floor((secs % 3600) / 60).toString().padStart(2, '0')
  const s = Math.floor(secs % 60).toString().padStart(2, '0')
  return `${h}:${m}:${s}`
}

export default function VideoEditor({ videos, currentIndex, onIndexChange, onSegmentChange, snapshotCount, onSnapshotCountChange }) {
  const videoRef = useRef(null)
  const timelineRef = useRef(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [snapshots, setSnapshots] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const offscreenRef = useRef(null)

  const video = videos[currentIndex]
  const segment = video?.segment || { inPoint: null, outPoint: null }

  // Generate snapshots when video changes
  const generateSnapshots = useCallback(async (vid) => {
    if (!vid) return
    const canvas = offscreenRef.current || document.createElement('canvas')
    offscreenRef.current = canvas
    canvas.width = 160
    canvas.height = 90
    const ctx = canvas.getContext('2d')
    const totalParts = 10
    const snaps = []

    const el = document.createElement('video')
    el.src = vid.url
    el.crossOrigin = 'anonymous'
    el.muted = true

    await new Promise(res => {
      el.onloadedmetadata = res
      el.onerror = res
    })

    const dur = el.duration
    if (!isFinite(dur) || dur === 0) return

    for (let i = 0; i < totalParts; i++) {
      const t = (dur / totalParts) * i
      el.currentTime = t
      await new Promise(res => {
        el.onseeked = res
        el.onerror = res
      })
      ctx.drawImage(el, 0, 0, 160, 90)
      snaps.push({ time: t, dataUrl: canvas.toDataURL('image/jpeg', 0.7) })
    }
    setSnapshots(snaps)
  }, [])

  useEffect(() => {
    if (video) {
      setCurrentTime(0)
      setDuration(0)
      setSnapshots([])
      generateSnapshots(video)
    }
  }, [video, generateSnapshots])

  const handleTimeUpdate = () => {
    if (videoRef.current) setCurrentTime(videoRef.current.currentTime)
  }

  const handleLoadedMetadata = () => {
    if (videoRef.current) setDuration(videoRef.current.duration)
  }

  const seekTo = useCallback((ratio) => {
    if (!videoRef.current || !duration) return
    const t = ratio * duration
    videoRef.current.currentTime = t
    setCurrentTime(t)
  }, [duration])

  const handleTimelineClick = (e) => {
    if (!timelineRef.current) return
    const rect = timelineRef.current.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    seekTo(ratio)
  }

  const handleMouseDown = (e) => {
    setIsDragging(true)
    handleTimelineClick(e)
  }

  useEffect(() => {
    if (!isDragging) return
    const move = (e) => {
      if (!timelineRef.current) return
      const rect = timelineRef.current.getBoundingClientRect()
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
      seekTo(ratio)
    }
    const up = () => setIsDragging(false)
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
    return () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up) }
  }, [isDragging, seekTo])

  const handleSnapshotClick = (snap) => {
    if (!videoRef.current) return
    videoRef.current.currentTime = snap.time
    setCurrentTime(snap.time)
  }

  const barPercent = duration ? (currentTime / duration) * 100 : 0
  const inPercent = (segment.inPoint != null && duration) ? (segment.inPoint / duration) * 100 : null
  const outPercent = (segment.outPoint != null && duration) ? (segment.outPoint / duration) * 100 : null

  const displaySnapshots = snapshots.slice(0, snapshotCount)

  if (!video) {
    return (
      <div className={styles.empty}>
        <div className={styles.emptyIcon}>▶</div>
        <p className={styles.emptyTitle}>No video loaded</p>
        <p className={styles.emptyHint}>Press <span className={styles.key}>F</span> to add video files</p>
      </div>
    )
  }

  return (
    <div className={styles.editor}>
      {/* Top bar */}
      <div className={styles.topBar}>
        <div className={styles.fileInfo}>
          <span className={styles.counter}>[{currentIndex + 1} / {videos.length}]</span>
          <span className={styles.fileName}>{video.name}</span>
        </div>
        <div className={styles.timeDisplay}>
          <span className={styles.timeCurrent}>{formatTime(currentTime)}</span>
          <span className={styles.timeSep}>/</span>
          <span className={styles.timeDuration}>{formatTime(duration)}</span>
        </div>
        <div className={styles.navButtons}>
          <button
            className={styles.navBtn}
            onClick={() => onIndexChange(currentIndex - 1)}
            disabled={currentIndex === 0}
            title="Previous video"
          >‹</button>
          <button
            className={styles.navBtn}
            onClick={() => onIndexChange(currentIndex + 1)}
            disabled={currentIndex >= videos.length - 1}
            title="Next video"
          >›</button>
        </div>
      </div>

      {/* Video element */}
      <div className={styles.videoWrapper}>
        <video
          ref={videoRef}
          className={styles.video}
          src={video.url}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          controls
        />
        {segment.inPoint != null && segment.outPoint != null && (
          <div className={styles.segmentBadge}>
            ✂ {formatTime(segment.inPoint)} → {formatTime(segment.outPoint)}
          </div>
        )}
      </div>

      {/* Segment info row */}
      <div className={styles.segmentRow}>
        <div className={styles.segmentInfo}>
          <span className={styles.inOutLabel}>IN</span>
          <span className={segment.inPoint != null ? styles.inOutValue : styles.inOutNone}>
            {segment.inPoint != null ? formatTime(segment.inPoint) : '—'}
          </span>
          <span className={styles.inOutLabel}>OUT</span>
          <span className={segment.outPoint != null ? styles.inOutValue : styles.inOutNone}>
            {segment.outPoint != null ? formatTime(segment.outPoint) : '—'}
          </span>
        </div>
        <div className={styles.segmentActions}>
          <button className={styles.segBtn} onClick={() => onSegmentChange(currentIndex, 'in', currentTime)} title="Set In Point (I)">
            ⟦ IN
          </button>
          <button className={styles.segBtn} onClick={() => onSegmentChange(currentIndex, 'out', currentTime)} title="Set Out Point (O)">
            OUT ⟧
          </button>
          <button className={`${styles.segBtn} ${styles.segReset}`} onClick={() => onSegmentChange(currentIndex, 'reset')} title="Reset (R)">
            ✕ Reset
          </button>
        </div>
      </div>

      {/* Timeline */}
      <div className={styles.timelineSection}>
        <div
          ref={timelineRef}
          className={styles.timeline}
          onMouseDown={handleMouseDown}
          onClick={handleTimelineClick}
        >
          {/* Dimmed left */}
          {inPercent != null && (
            <div className={styles.dimLeft} style={{ width: `${inPercent}%` }} />
          )}
          {/* Selected region */}
          {inPercent != null && outPercent != null && (
            <div className={styles.selectedRegion} style={{ left: `${inPercent}%`, width: `${outPercent - inPercent}%` }} />
          )}
          {/* Dimmed right */}
          {outPercent != null && (
            <div className={styles.dimRight} style={{ left: `${outPercent}%` }} />
          )}

          {/* In / Out markers */}
          {inPercent != null && (
            <div className={styles.markerIn} style={{ left: `${inPercent}%` }} title="In Point" />
          )}
          {outPercent != null && (
            <div className={styles.markerOut} style={{ left: `${outPercent}%` }} title="Out Point" />
          )}

          {/* Current bar */}
          <div className={styles.currentBar} style={{ left: `${barPercent}%` }} />
        </div>
      </div>

      {/* Snapshots */}
      <div className={styles.snapshotSection}>
        <div className={styles.snapshotHeader}>
          <span className={styles.snapshotTitle}>Snapshots</span>
          <select
            value={snapshotCount}
            onChange={e => onSnapshotCountChange(Number(e.target.value))}
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={15}>15</option>
          </select>
        </div>
        <div className={styles.snapshotRow}>
          {displaySnapshots.map((snap, i) => (
            <div
              key={i}
              className={styles.snapshot}
              onClick={() => handleSnapshotClick(snap)}
              title={formatTime(snap.time)}
            >
              <img src={snap.dataUrl} alt={`frame ${i}`} />
              <span className={styles.snapTime}>{formatTime(snap.time)}</span>
            </div>
          ))}
          {displaySnapshots.length === 0 && (
            <span className={styles.snapshotLoading}>Generating snapshots…</span>
          )}
        </div>
      </div>
    </div>
  )
}
