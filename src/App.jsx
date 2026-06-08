import React, { useState, useEffect, useCallback, useRef } from 'react'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import VideoEditor from './components/VideoEditor.jsx'
import VideoGallery from './components/VideoGallery.jsx'
import PreviewPlayer from './components/PreviewPlayer.jsx'
import styles from './App.module.css'

const STORAGE_KEY = 'cheonan_video_manager'

// Load metadata (segments, order) from localStorage. Not blob URLs — those are session-only.
function loadStoredMeta() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch { return {} }
}

function saveMeta(videos) {
  const meta = {}
  videos.forEach(v => {
    meta[v.id] = { segment: v.segment }
  })
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(meta)) } catch {}
}

// Generate snapshot for thumbnail (second of ten = index 1)
async function generateThumbnail(url) {
  return new Promise(resolve => {
    const vid = document.createElement('video')
    vid.src = url
    vid.muted = true
    vid.crossOrigin = 'anonymous'
    vid.onloadedmetadata = () => {
      const t = vid.duration / 10 * 1   // second of 10
      vid.currentTime = t
    }
    vid.onseeked = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 160
      canvas.height = 90
      canvas.getContext('2d').drawImage(vid, 0, 0, 160, 90)
      resolve(canvas.toDataURL('image/jpeg', 0.7))
    }
    vid.onerror = () => resolve(null)
  })
}

let idCounter = Date.now()

export default function App() {
  const [videos, setVideos] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [snapshotCount, setSnapshotCount] = useState(10)
  const fileInputRef = useRef(null)

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      // Don't fire on inputs/selects
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return

      if (e.key === 'f') {
        fileInputRef.current?.click()
      } else if (e.key === 'i') {
        handleSetSegment(currentIndex, 'in')
      } else if (e.key === 'o') {
        handleSetSegment(currentIndex, 'out')
      } else if (e.key === 'r') {
        handleSetSegment(currentIndex, 'reset')
      } else if (e.key === 'd') {
        handleDelete(currentIndex)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [currentIndex, videos])

  // Segment logic needs currentTime from VideoEditor — we expose it via a ref
  const currentTimeRef = useRef(0)
  const handleCurrentTimeChange = (t) => { currentTimeRef.current = t }

  const handleSetSegment = useCallback((idx, type, time) => {
    const t = time !== undefined ? time : currentTimeRef.current
    setVideos(prev => {
      const updated = [...prev]
      const vid = { ...updated[idx] }
      const seg = { ...vid.segment }

      if (type === 'reset') {
        seg.inPoint = null
        seg.outPoint = null
      } else if (type === 'in') {
        if (seg.outPoint != null && t >= seg.outPoint) return prev   // invalid
        seg.inPoint = t
      } else if (type === 'out') {
        if (seg.inPoint != null && t <= seg.inPoint) return prev   // invalid
        seg.outPoint = t
      }

      vid.segment = seg
      updated[idx] = vid
      saveMeta(updated)
      return updated
    })
  }, [])

  const handleDelete = useCallback((idx) => {
    setVideos(prev => {
      const updated = prev.filter((_, i) => i !== idx)
      const newIdx = Math.min(idx, updated.length - 1)
      setCurrentIndex(Math.max(0, newIdx))
      saveMeta(updated)
      return updated
    })
  }, [])

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files)
    if (!files.length) return

    const storedMeta = loadStoredMeta()
    const newVideos = []

    for (const file of files) {
      const url = URL.createObjectURL(file)
      const id = `vid_${idCounter++}_${file.name}`
      const storedSeg = storedMeta[id]?.segment || { inPoint: null, outPoint: null }
      const thumbnail = await generateThumbnail(url)
      newVideos.push({
        id,
        name: file.name,
        url,
        thumbnail,
        segment: storedSeg,
        file,
      })
    }

    setVideos(prev => {
      const updated = [...prev, ...newVideos]
      setCurrentIndex(prev.length > 0 ? prev.length : 0)   // jump to first new
      saveMeta(updated)
      return updated
    })

    e.target.value = ''
  }

  const handleReorder = (from, to) => {
    setVideos(prev => {
      const updated = [...prev]
      const [item] = updated.splice(from, 1)
      updated.splice(to, 0, item)
      // Update current index to follow the active item
      if (currentIndex === from) setCurrentIndex(to)
      saveMeta(updated)
      return updated
    })
  }

  return (
    <div className={styles.app}>
      <Header />

      <main className={styles.main}>
        <div className={styles.layout}>
          {/* Left: Editor */}
          <div className={styles.editorCol}>
            <div className={styles.panel}>
              <VideoEditor
                videos={videos}
                currentIndex={currentIndex}
                onIndexChange={(i) => setCurrentIndex(Math.max(0, Math.min(videos.length - 1, i)))}
                onSegmentChange={handleSetSegment}
                snapshotCount={snapshotCount}
                onSnapshotCountChange={setSnapshotCount}
                onCurrentTimeChange={handleCurrentTimeChange}
              />
            </div>
          </div>

          {/* Right: Gallery */}
          <div className={styles.galleryCol}>
            <VideoGallery
              videos={videos}
              currentIndex={currentIndex}
              onSelect={setCurrentIndex}
              onReorder={handleReorder}
              onDelete={handleDelete}
            />
            <button className={styles.addBtn} onClick={() => fileInputRef.current?.click()}>
              <span>+</span> Add Videos (F)
            </button>
          </div>
        </div>

        {/* Preview */}
        <div className={styles.previewSection}>
          <PreviewPlayer videos={videos} />
        </div>
      </main>

      <Footer />

      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleFileSelect}
      />
    </div>
  )
}
