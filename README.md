# FRAME

A responsive, dark catalog UI with a same-origin API compatibility layer for HiStream. Built with Next.js App Router, TypeScript, React 19, Tailwind CSS v4 (base), and Lucide icons. The custom styling intentionally sticks to black/graphite and a restrained teal single-hue accent. The interface now takes broad visual cues from Remote Coders: a framed editorial layout, sticky technical labels, square ruled cards, mono HUD typography, and a small ASCII wordmark. It stays dark-first with a single-hue teal accent and includes a light/dark toggle rather than copying the reference palette or content.

## Run locally

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`. Build verification: `npm run build`; type check: `npm run lint`.

## API routes

All requests are same-origin under `/api/v1`:

- `GET /home`
- `GET /browse?type=movie&genre=action` (filters: `type`, `prov`, `genre`, `year`, `lang`, `industry`, `page`)
- `GET /list?src=v&cat=latest&page=1`
- `GET /search?q=dark&page=1`
- `GET /title/{catalogId}`
- `GET /episodes?k={groupKey}`
- `GET /resolve?k={hostKey}`
- `GET /stream?k={optionKey}&bad={failedUrl}` (optional failed source passed through for upstream fallback)
- `GET /go?k={optionKey}&m=u` (returns upstream file URL)

The player resolves source groups → hosts → options, tries the direct file first, then requests the upstream relay with the failed URL for fallback. The download button resolves and opens the upstream file URL (download delivery was smoke-tested). FRAME does not store or proxy video. Some sources are MKV and need the upstream player; relay access can also be rate-limited, so the watch room offers a link to the source title as a final playback fallback.

## Notes

HiStream does not publish a documented API. This is an unofficial compatibility wrapper over its current live `/sapi` routes and public enter/session flow; the upstream can change, block, rate-limit, or withdraw access at any time. It is not an independent content provider. Review the upstream service's terms and applicable copyright law before operating or sharing a deployment. Before public use, add your own rate limits, access controls, monitoring and policy/legal review. Saved titles are stored only in the current browser's local storage.
