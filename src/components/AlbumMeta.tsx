import type { Album } from '../data/types'

/** Title over "artist · year". `wrap` lets the title take two lines instead of cutting it short. */
export default function AlbumMeta({ album, wrap = false, size = 'md' }: { album: Album; wrap?: boolean; size?: 'md' | 'lg' }) {
  return (
    <div className="min-w-0">
      <div
        className={`font-medium ${wrap ? 'line-clamp-2 break-words' : 'truncate'} ${size === 'lg' ? 'text-lg leading-snug' : ''}`}
        title={album.title}
      >
        {album.title}
      </div>
      <div className="truncate text-sm text-muted" title={album.artist}>
        {album.artist}
        {album.year && <span> · {album.year}</span>}
        {album.kind === 'ep' && (
          <span className="ml-1.5 rounded bg-surface-2 px-1 py-px text-xs font-semibold uppercase tracking-wide text-fg/80">EP</span>
        )}
      </div>
    </div>
  )
}
