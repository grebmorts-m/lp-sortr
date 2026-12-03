import { useAlbums } from "../data/AlbumsContext";
import type { Album } from "../data/types";
import Icon from "./Icon";
import { useRankDialog } from "./RankDialog";

/**
 * "Rank it" / "Shortlist" pair, reflecting which list the album is already in. Quiet until hovered,
 * so a grid of covers isn't a grid of lime buttons.
 */
export default function ListButtons({
  album,
  className = "",
}: {
  album: Album;
  className?: string;
}) {
  const { listOf, rankOf, addTo } = useAlbums();
  const { openRank } = useRankDialog();
  const inList = listOf(album);
  const rank = rankOf(album);
  return (
    <div className={`flex flex-col gap-1.5 min-[480px]:flex-row ${className}`}>
      {inList === "ranked" ? (
        <button
          className="btn flex-1 whitespace-nowrap bg-surface-2 tabular-nums text-muted hover:text-fg"
          onClick={() => openRank(album)}
          title="Move it to another rank"
        >
          Ranked #{rank}
        </button>
      ) : (
        <button
          className="btn btn-quiet flex-1 whitespace-nowrap"
          onClick={() => openRank(album)}
        >
          Rank it
        </button>
      )}
      {inList !== "ranked" && (
        <button
          className={`btn btn-ghost flex-1 whitespace-nowrap ring-1 ring-line ${inList === "shortlist" ? "disabled:cursor-default! disabled:opacity-100!" : ""}`}
          disabled={inList === "shortlist"}
          onClick={() => addTo(album, "shortlist")}
        >
          {inList === "shortlist" ? (
            <>
              <Icon name="check" className="size-3.5 text-lime" />
              Shortlisted
            </>
          ) : (
            "Shortlist"
          )}
        </button>
      )}
    </div>
  );
}
