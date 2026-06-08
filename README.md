# Cheonan Travel Video Manager

A YouTube-style dark video editing app built with **Vite + React**.

## Tech Stack

- **Vite 5** — lightning-fast dev server and build tool
- **React 18** — UI library
- **CSS Modules** — scoped styles per component

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Components

| Component | Description |
|-----------|-------------|
| `Header` | Sticky top bar with logo and keyboard shortcut hints |
| `Footer` | Bottom bar with branding |
| `VideoEditor` | Main editor: video player, timeline with In/Out markers, snapshot strip |
| `VideoGallery` | Sidebar list of registered videos with thumbnails and drag-and-drop reordering |
| `PreviewPlayer` | Bottom preview player that plays assembled segments in order |

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `F` | Open file picker (add videos) |
| `I` | Set In Point at current position |
| `O` | Set Out Point at current position |
| `R` | Reset In/Out points |
| `D` | Delete current video |

## Features

- Load one or multiple video files via file picker or `F` key
- Navigate between videos with `<` / `>` buttons; counter shows `[1 / 3]`
- **Timeline**: draggable and clickable current_bar (red line), gold In/Out markers, dimmed regions outside selection
- **Snapshots**: auto-generated from 10 equal intervals; adjustable count (5/10/15)
- Clicking a snapshot seeks the video to that timestamp
- **Gallery thumbnails**: second of ten snapshots per video; click to switch; drag to reorder
- **Segments**: In/Out points stored per video and persisted to `localStorage`
- **Preview**: plays only videos with In/Out set, in gallery order; play/pause toggle
- Dark YouTube-inspired design with IBM Plex Mono + Barlow typography

## Using the Provided Videos

Place the provided video files (`clip/1.mp4`, `clip/2.mp4`, `clip/3.mp4`) anywhere and select them with the file picker.

## GitHub Setup

```bash
git init
git add .
git commit -m "Initial commit: Cheonan Travel Video Manager"
gh repo create cheonan-travel-video-manager --public --source=. --push
```
