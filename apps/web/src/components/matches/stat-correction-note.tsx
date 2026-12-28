interface StatCorrectionNoteProps {
  /** `listMatchStatCorrections`: the club's corrections of this game. */
  corrections: { gamertag: string; stat: string; delta: number; note: string }[]
}

/**
 * Says which numbers of the game are the club's and not EA's (migration 0103). Draws nothing for a
 * game without corrections.
 */
export function StatCorrectionNote({ corrections }: StatCorrectionNoteProps) {
  if (corrections.length === 0) return null
  return (
    <section
      aria-label="Corrected stats"
      className="border border-border bg-surface px-3.5 py-3 text-[13px] text-fg-3"
    >
      <p className="font-condensed text-[12px] font-extrabold uppercase tracking-[0.16em] text-fg-2">
        Corrected by the club
      </p>
      <p className="mt-1">EA did not count these. They are included in the numbers on this site.</p>
      <ul className="mt-1.5 space-y-0.5">
        {corrections.map((c) => (
          <li key={`${c.gamertag}-${c.stat}`}>
            <span className="font-bold text-fg-1">{c.gamertag}</span> {c.delta > 0 ? '+' : '−'}
            {Math.abs(c.delta).toString()} {Math.abs(c.delta) === 1 ? c.stat.slice(0, -1) : c.stat}:{' '}
            {c.note}
          </li>
        ))}
      </ul>
    </section>
  )
}
