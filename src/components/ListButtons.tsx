import { useAlbums } from '../data/AlbumsContext'
import type { Album } from '../data/types'
import Icon from './Icon'
import { useRankDialog } from './RankDialog'

/**
 * "Rank it" / "Shortlist" pair, reflecting which list the album is already in. Quiet until hovered,
 * so a grid of covers isn't a grid of lime buttons. Side by side even on narrow cards, so every
 * card in a grid has the same footer.
 */
export default function ListButtons({ album, className = '' }: { album: Album; className?: string }) {
  const { listOf, rankOf, addTo } = useAlbums()
  const { openRank } = useRankDialog()
  const inList = listOf(album)
  const rank = rankOf(album)

  if (inList === 'ranked') {
    return (
      <div className={`flex ${className}`}>
        <button
          className="btn btn-quiet group flex-1 whitespace-nowrap px-2 tabular-nums"
          onClick={() => openRank(album)}
          aria-label={`Ranked #${rank}. Move it`}
        >
          <Icon name="check" className="size-3.5 text-lime group-hover:text-bg" />
          <span>
            Ranked #{rank}
            <span className="hidden group-hover:inline group-focus-visible:inline"> · Move</span>
          </span>
        </button>
      </div>
    )
  }

  return (
    <div className={`flex gap-1.5 ${className}`}>
      <button className="btn btn-quiet flex-1 whitespace-nowrap px-2" onClick={() => openRank(album)}>
        Rank it
      </button>
      {/* Icon only on narrow cards, where two labelled buttons don't fit side by side. */}
      <button
        className={`btn btn-ghost shrink-0 whitespace-nowrap px-2 ring-1 ring-line max-[420px]:size-9 max-[420px]:p-0 min-[421px]:flex-1 ${
          inList === 'shortlist' ? 'disabled:cursor-default! disabled:opacity-100!' : ''
        }`}
        disabled={inList === 'shortlist'}
        onClick={() => addTo(album, 'shortlist')}
        aria-label={inList === 'shortlist' ? 'Shortlisted' : `Shortlist ${album.title}`}
        title={inList === 'shortlist' ? 'On your shortlist' : 'Shortlist: save it to listen to later'}
      >
        <Icon name={inList === 'shortlist' ? 'check' : 'bookmark'} className={`min-[421px]:hidden ${inList === 'shortlist' ? 'text-lime' : ''}`} />
        {inList === 'shortlist' && <Icon name="check" className="size-3.5 text-lime max-[420px]:hidden" />}
        <span className="max-[420px]:hidden">{inList === 'shortlist' ? 'Shortlisted' : 'Shortlist'}</span>
      </button>
    </div>
  )
}
