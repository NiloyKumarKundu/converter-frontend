# Converter — Frontend

A professional, browser-based file conversion platform built with **Next.js 14**. Provides five purpose-built tools — PDF Merge, PDF Compress, PDF Split, Image Convert, and Image to PDF — backed by a Python API, with a clean theme-aware UI that supports light and dark mode.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Features & Tools](#features--tools)
- [Architecture](#architecture)
- [Theming](#theming)
- [API Integration](#api-integration)

---

## Tech Stack

| Category | Library | Version |
|---|---|---|
| Framework | Next.js | 14.2.29 |
| UI | React | 18.3.1 |
| Styling | Tailwind CSS | 3.4.4 |
| Icons | Lucide React | 0.400.0 |
| Theming | next-themes | 0.3.0 |
| File Upload | react-dropzone | 14.2.3 |
| Drag & Drop | @dnd-kit/core, @dnd-kit/sortable | 6.3 / 10.0 |
| PDF Rendering | pdfjs-dist | 3.11.174 |
| Utilities | clsx | 2.1.1 |

---

## Project Structure

```
frontend/
├── app/                          # Next.js App Router
│   ├── layout.js                 # Root layout — fonts, ThemeProvider
│   ├── page.js                   # Dashboard (/)
│   ├── globals.css               # CSS variables, base styles
│   ├── pdf-merge/
│   │   └── page.js               # PDF Merge tool (/pdf-merge)
│   ├── pdf-compress/
│   │   └── page.js               # PDF Compress tool (/pdf-compress)
│   ├── pdf-split/
│   │   └── page.js               # PDF Split tool (/pdf-split)
│   ├── image-convert/
│   │   └── page.js               # Image Convert tool (/image-convert)
│   └── image-to-pdf/
│       └── page.js               # Image to PDF tool (/image-to-pdf)
│
├── components/
│   ├── layout/
│   │   ├── AppLayout.jsx         # Shell: sidebar + navbar + content area
│   │   ├── Navbar.jsx            # Top bar with breadcrumb and theme toggle
│   │   └── Sidebar.jsx           # Left navigation, mobile-responsive
│   ├── providers/
│   │   └── ThemeProvider.jsx     # next-themes wrapper (class-based dark mode)
│   ├── ui/
│   │   ├── DropZone.jsx          # Generic drag-drop file input
│   │   └── ThemeToggle.jsx       # Light / Dark / System switcher
│   ├── pdf-merge/
│   │   ├── PdfGrid.jsx           # Sortable PDF card grid (@dnd-kit)
│   │   ├── PdfCard.jsx           # PDF card with thumbnail and metadata
│   │   └── MergeResultPanel.jsx  # Post-merge download panel
│   ├── pdf-compress/
│   │   └── CompressResultPanel.jsx # Post-compress download panel
│   ├── pdf-split/
│   │   ├── SplitModeSelector.jsx # Ranges / Fixed / Extract / Every-page tiles
│   │   ├── SplitPreview.jsx      # Live visual preview of the files a split will produce
│   │   ├── PageThumb.jsx         # Lazily rendered page thumbnail
│   │   ├── PartPreviewModal.jsx  # Page-by-page viewer for one output file
│   │   └── SplitResultPanel.jsx  # Post-split download panel
│   ├── image-to-pdf/
│   │   ├── ImageGrid.jsx         # Sortable image card grid (@dnd-kit)
│   │   ├── ImageCard.jsx         # Image card with live preview
│   │   └── ModeSelector.jsx      # Combined vs Individual mode toggle
│   └── tools/
│       └── ImageConvert.jsx      # Image format converter UI
│
├── hooks/
│   ├── usePdfThumbnail.js        # PDF first-page thumbnail (pdfjs-dist)
│   └── usePdfDocument.js         # Loads a PDF once with pdfjs for page rendering
│
├── lib/
│   ├── api.js                    # Typed API client (all backend calls)
│   ├── pdfjs.js                  # Shared pdfjs loader + cached, queued page renderer
│   └── pageRanges.js             # Page-range parser + split planner (mirrors backend rules)
│
├── public/
│   └── favicon.svg
│
├── .env.local                    # Local environment variables (gitignored)
├── .gitignore
├── jsconfig.json                 # Path alias: @/ → ./
├── next.config.mjs               # Webpack canvas alias for pdfjs-dist
├── tailwind.config.js            # Dark mode class, custom animations
├── postcss.config.mjs
└── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20` (see `.nvmrc`)
- **npm** `>= 10`
- Backend API running — see `/backend/README.md`

### Install & Run

```bash
# From the repo root
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The app is available at [http://localhost:3000](http://localhost:3000).

> The backend API must be running at the URL defined in `.env.local` for the tools to function. By default this is `http://localhost:8000`.

---

## Environment Variables

Create a `.env.local` file in the `frontend/` directory (already gitignored):

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

| Variable | Description | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL for the backend API | `http://localhost:8000/api/v1` |

---

## Available Scripts

```bash
npm run dev       # Start development server with hot reload
npm run build     # Compile production build
npm run start     # Serve the production build
npm run lint      # Not configured yet — no ESLint config in this repo
```

---

## Features & Tools

### Dashboard `/`

- Animated entry with staggered fade-in for stat cards and tool cards
- Count-up animation for numeric stats
- Interactive tool cards that expand on hover to reveal key features and supported formats

---

### PDF Merge `/pdf-merge`

Combine multiple PDF files into a single, ordered document.

| Detail | Value |
|---|---|
| Input formats | PDF only |
| File limit | 2 – 20 files |
| Max file size | 50 MB per file |
| Output | Single merged PDF (`merged.pdf`) |

**Workflow:**
1. Drag & drop or click to upload PDF files
2. Generated thumbnails appear in a sortable grid
3. Drag cards to set the final page order
4. Click **Merge PDFs** — result panel shows total pages and file size
5. Download the merged PDF

---

### PDF Compress `/pdf-compress`

Shrink a PDF down to a target size.

| Detail | Value |
|---|---|
| Input formats | PDF only (one file) |
| Max file size | 100 MB |
| Target size | Any value ≥ 10 KB and smaller than the file, in KB / MB / GB |
| Output | `compressed.pdf` |

**Workflow:**
1. Drop a PDF
2. Enter a target size and unit
3. Click **Compress PDF** — the result panel shows original vs compressed size and whether the target was reached
4. Download the compressed PDF

---

### PDF Split `/pdf-split`

Split one PDF into several files, or extract just the pages you need.

| Detail | Value |
|---|---|
| Input formats | PDF only (one file) |
| Max file size | 100 MB, 2–2000 pages |
| Output | One PDF, or a ZIP (`{name}_split.zip`) when several files are produced |

**Modes:**

| Mode | Input | Output |
|---|---|---|
| **Custom ranges** | e.g. `1-3, 5, 8-` | One PDF per range (`{name}_p01-03.pdf`, …) |
| **Fixed size** | Pages per file (N) | A new PDF every N pages |
| **Extract pages** | e.g. `2-3, 8` | One PDF with the selected pages, in document order (`{name}_extracted.pdf`) |
| **Every page** | — | One PDF per page |

`8-` means "page 8 to the end". Ranges are validated as you type, and a **visual preview** shows every file that will be created as a card with its first-page thumbnail (multi-page files appear as a stack). Click a card to see all of that file's pages. Thumbnails render in the browser with pdfjs, lazily as they scroll into view, so even a 2000-page split stays responsive; the first 24 files are shown.

**Workflow:**
1. Drop a PDF — a first-page thumbnail and page count appear
2. Choose a mode and enter ranges / pages per file
3. Check the visual preview (click a file to inspect its pages), then click **Split PDF**
4. Download the PDF or ZIP

---

### Image Convert `/image-convert`

Convert images between formats with optional quality control.

| Detail | Value |
|---|---|
| Input formats | JPEG, PNG, WebP, GIF, BMP, TIFF |
| Output formats | JPEG, PNG, WebP, GIF, BMP |
| Quality control | 10 – 100% (affects lossy formats: JPEG, WebP) |
| Output | Individual files or ZIP archive |

**Workflow:**
1. Upload one or more image files
2. Select the target output format
3. Adjust quality slider if needed
4. Click **Convert** — each file is processed in parallel
5. Download individually or as a ZIP

---

### Image to PDF `/image-to-pdf`

Convert images to PDF in two modes.

| Detail | Value |
|---|---|
| Input formats | JPEG, PNG, WebP, GIF, BMP, TIFF |
| Output — Combined | Single multi-page PDF (`images.pdf`) |
| Output — Individual | One PDF per image; ZIP archive if more than one |

**Modes:**

| Mode | Description |
|---|---|
| **Combined** | All images merged into one PDF; order = drag order |
| **Individual** | Each image saved as a separate PDF file |

**Workflow:**
1. Drag & drop or click to upload images
2. Select mode: Combined or Individual
3. Drag cards to set page order
4. Click **Convert to PDF** — download PDF or ZIP

---

## Architecture

### Routing

The app uses the **Next.js 13+ App Router** exclusively. Each tool lives in its own directory under `app/`.

| Route | Component | Notes |
|---|---|---|
| `/` | `app/page.js` | Dashboard |
| `/pdf-merge` | `app/pdf-merge/page.js` | Client component |
| `/pdf-compress` | `app/pdf-compress/page.js` | Client component |
| `/pdf-split` | `app/pdf-split/page.js` | Client component |
| `/image-convert` | `app/image-convert/page.js` | Client component |
| `/image-to-pdf` | `app/image-to-pdf/page.js` | Client component |

### State Management

All state is local React state (`useState`, `useCallback`, `useRef`). No global store is required — each tool page owns its complete state machine:

```
idle → loading → success
                → error → idle
```

### Drag & Drop

File reordering uses **@dnd-kit** (rather than HTML5 DnD) for pointer-event accuracy, touch support, and accessibility. Both `PdfGrid` and `ImageGrid` are dynamically imported to avoid SSR hydration mismatches:

```js
const PdfGrid = dynamic(() => import('@/components/pdf-merge/PdfGrid'), { ssr: false });
```

### PDF Thumbnails

`usePdfThumbnail(file)` lazily loads `pdfjs-dist` and renders the first page of a PDF to a JPEG data URL at a consistent 320 px width. It also returns `pageCount` (`null` while loading or if the PDF can't be read client-side). The PDF.js worker is loaded from Cloudflare CDN to keep the bundle lean.

### Path Aliases

The `@/` alias (configured in `jsconfig.json`) resolves to the project root:

```js
import AppLayout from '@/components/layout/AppLayout';
import { mergePdfs } from '@/lib/api';
```

---

## Theming

The design system is built on **CSS custom properties** toggled by the `dark` class on `<html>` (managed by `next-themes`).

### CSS Variables

```css
/* Light (default) */
--bg-primary:    #fafafa
--bg-secondary:  #ffffff
--bg-tertiary:   #f4f4f5
--border:        #e4e4e7
--text-primary:  #09090b
--text-secondary:#71717a
--text-tertiary: #a1a1aa
--accent:        #6366f1   /* Indigo */
--accent-hover:  #4f46e5
--accent-light:  #eef2ff

/* Dark (.dark) */
--bg-primary:    #09090b
--bg-secondary:  #18181b
--bg-tertiary:   #27272a
--border:        #3f3f46
--text-primary:  #fafafa
--text-secondary:#a1a1aa
--accent:        #818cf8   /* Lighter indigo */
--accent-light:  #1e1b4b
```

Color transitions are applied globally at 150 ms on `background-color`, `border-color`, `color`, `fill`, and `stroke` to prevent layout jank during theme switches.

The **ThemeToggle** component cycles through `light → dark → system` and is accessible from the Navbar on every page.

---

## API Integration

All backend communication is centralized in `lib/api.js`.

### Base URL

Reads from `NEXT_PUBLIC_API_URL` at build time, falling back to `http://localhost:8000/api/v1`.

### Functions

| Function | Method | Endpoint | Description |
|---|---|---|---|
| `checkHealth()` | GET | `/health` | Verify backend availability |
| `mergePdfs(files)` | POST | `/pdf-merge/merge` | Merge array of PDF `File` objects |
| `compressPdf(file, targetSizeBytes)` | POST | `/pdf-compress/compress` | Compress one PDF to a target size |
| `splitPdf(file, { mode, ranges, everyN })` | POST | `/pdf-split/split` | Split one PDF (`ranges` / `fixed` / `extract` / `burst`) |
| `convertImagesToPdf(files, mode)` | POST | `/image-to-pdf/convert/combined` or `/individual` | Convert images to PDF |
| `convertImage(files, format, quality)` | POST | `/image/convert` | Convert image format and quality |

### Error Handling

The internal `request()` utility parses the backend's structured error format:

```json
{ "detail": { "code": "MERGE_FAILED", "message": "..." } }
```

Errors are thrown as `Error` objects with `.code` and `.status` properties, which each tool page catches and displays inline.

### Response Shape

| Function | Returns |
|---|---|
| `mergePdfs` | `{ blob, downloadUrl, totalPages, fileCount }` |
| `compressPdf` | `{ blob, downloadUrl, originalSize, outputSize, pageCount, targetReached }` |
| `splitPdf` | `{ blob, downloadUrl, filename, mode, sourcePages, outputCount, outputPages, originalSize, outputSize, isZip }` |
| `convertImagesToPdf` | `{ blob, downloadUrl, fileCount, pageCount }` |
| `convertImage` | `Array<{ name, url }>` |

`downloadUrl` is a `blob:` URL created via `URL.createObjectURL()`. It is revoked when the result panel is dismissed to prevent memory leaks.
