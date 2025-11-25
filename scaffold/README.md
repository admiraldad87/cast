# Ourcasts Scaffold (Ethical Clone)

This directory contains a clean-room scaffold inspired by publicly observable layout patterns (header with logo, navigation, hero section, feature grid, sample list, auth forms) from the OurCasts homepage. No proprietary text, images, trademarks, or source code were copied.

## What Was NOT Copied
- No original images, logos, or graphics.
- No verbatim marketing copy.
- No underlying server/client code, scripts, or data.

## What Was Recreated (Placeholder Form)
- Basic page structure: header, navigation, hero, sections.
- Generic component placeholders (features, episode list, auth forms).
- Modern styling using CSS variables to give you a starting point.

## Replace These Immediately
- `logo` text in the header.
- All placeholder headings and paragraphs.
- Color palette and brand accents to match your own identity.
- Episode samples (currently fabricated).

## Extending the Scaffold
1. Add routing or SPA behavior (React/Vue/Svelte/Next.js) if needed.
2. Replace forms with real authentication flows (e.g., OAuth, custom backend).
3. Introduce a build system (Vite, Next.js) if you need dynamic features.
4. Optimize assets and add favicons / social meta tags.

## Running Locally
Static preview options:

### Option A: VS Code Live Server Extension
Install the Live Server extension and click "Go Live" from this folder.

### Option B: Simple Python HTTP Server
```bash
python -m http.server 8000
```
Open http://localhost:8000/scaffold/ (adjust path if serving from workspace root).

### Option C: Node http-server (install globally if desired)
```bash
npm install -g http-server
http-server . -p 8000
```
Navigate to http://localhost:8000/scaffold/

## Next Ideas
- Add a real episodes feed (JSON -> rendered list).
- Introduce accessibility checks (aria labels, contrast).
- Add dark/light theme toggle with `prefers-color-scheme` fallback.

## Licensing & Ethics
This scaffold is provided without any proprietary OurCasts content. Ensure all future additions are either original, licensed, or open-source materials.
