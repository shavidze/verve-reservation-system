# 008 - PWA Implementation

**Status**: Completed
**Priority**: High
**Created**: 2026-02-19

## Context

TLine Reservation არის ესთეტიკური ცენტრის ჯავშნის სისტემა (Vite + React SPA), რომელიც deployed-ია Vercel-ზე. მომხმარებლები (ადმინისტრატორები) მობილურიდანაც იყენებენ. PWA გახდის აპს installable-ს, offline-capable-ს და native-ლუქს მობილურზე.

არსებული მდგომარეობა:
- `public/icon-192.png` და `public/icon-512.png` უკვე არსებობს
- `public/sw.js` — Next.js/Serwist-ის ნაშთი, გამოუსადეგარია
- არ არის `manifest.json`, `vite-plugin-pwa`, PWA meta tags, SW registration

## Approach

**vite-plugin-pwa** (VitePWA) — Vite-ის სტანდარტული PWA plugin:
- აგენერირებს `manifest.webmanifest`
- აგენერირებს service worker-ს (Workbox-ით)
- ინჯექტავს manifest link-ს HTML-ში
- მართავს precaching + runtime caching
- რეჟიმი: `autoUpdate` — ავტომატური განახლება prompt-ის გარეშე

Steps:
1. Install vite-plugin-pwa
2. Delete old public/sw.js
3. Configure VitePWA in vite.config.ts
4. Add PWA meta tags to index.html
5. Add TypeScript types to vite-env.d.ts

## Key Files

| ფაილი | მოქმედება |
|-------|----------|
| `package.json` | `vite-plugin-pwa` dev dependency |
| `vite.config.ts` | VitePWA plugin config |
| `index.html` | PWA meta tags |
| `public/sw.js` | **წაშლა** (Next.js ნაშთი) |
| `vite-env.d.ts` | PWA client types |

## Verification

1. `npm run build` — წარმატებით build-ობს, `dist/` შეიცავს `sw.js` და `manifest.webmanifest`
2. `npm run preview` — DevTools → Application → Manifest/Service Workers
3. Vercel deploy: "Add to Home Screen" prompt + Lighthouse PWA audit
