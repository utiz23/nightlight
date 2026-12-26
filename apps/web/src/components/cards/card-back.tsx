import type { ReactNode } from 'react'
import type { CardBack as CardBackModel, CardContract, CardFront } from './card-model'
import type { CardLook } from './card-style'
import type { CardTheme } from './card-theme-types'
import { CardBadge } from './card-badge'
import { FACE_SWAP } from './card-turn'
import { MeanderBand } from './fx/olympus'

/** State colour on the contract panel: amber in a contract year, red for a free agent. */
const STATE_COLOR = { active: null, 'contract-year': '#fbbf4b', 'free-agent': '#ef6a5e' } as const

const POSITION_COLOR = { W: 'var(--pos-lw)', C: '#ef5a6a', D: 'var(--pos-ld)' } as const

/**
 * The two back faces (design K3): "skill" (the Overall, its parts, the season table), then "deal"
 * (the contract and up to 8 badges).
 */
export function CardBack({
  page,
  front,
  back,
  theme: th,
  look,
  hidden = false,
  turned,
}: {
  page: 'skill' | 'deal'
  front: CardFront
  back: CardBackModel
  theme: CardTheme
  look: CardLook
  /** Another face is showing: hide this face from the turn's midpoint. */
  hidden?: boolean
  /** This face lies on the far side of the card (see card-turn.ts). */
  turned: boolean
}) {
  const tk = th.tk
  const panel = {
    background: look.ledgerBg,
    boxShadow: look.ledgerSh,
    border: look.ledgerBorder,
    clipPath: look.ledgerClip,
    borderRadius: look.plateR,
  } as const
  return (
    <div
      aria-hidden={hidden}
      style={{
        position: 'absolute',
        inset: 0,
        border: look.border,
        borderRadius: '18px',
        background: look.cardBg,
        overflow: 'hidden',
        boxShadow: look.shadow,
        color: tk.ink,
        transform: turned ? 'rotateY(180deg)' : 'rotateY(0deg)',
        visibility: hidden ? 'hidden' : 'visible',
        transition: FACE_SWAP,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ height: '3px', background: look.ruleBg, flexShrink: 0 }} />
      <div
        style={{
          padding: '14px 16px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '11px',
          background: look.backHeadBg,
          borderBottom: `1px solid ${look.backHeadLine}`,
          boxShadow: look.backHeadSh,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span
            style={{
              fontSize: '36px',
              fontWeight: 900,
              lineHeight: 0.85,
              color: look.backNum,
              textShadow: look.numShadow,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.03em',
            }}
          >
            {front.jersey}
          </span>
          <span
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: '20px',
              fontWeight: 900,
              textTransform: 'uppercase',
              lineHeight: 1,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {front.name}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: '3px' }}
          >
            {look.pips.map((pip, i) => (
              <span
                key={i}
                style={{
                  height: '3px',
                  borderRadius: '1px',
                  background: pip,
                  boxShadow: look.barGlow,
                }}
              />
            ))}
          </div>
          <span
            style={{
              fontSize: '9px',
              fontWeight: 700,
              letterSpacing: '0.2em',
              color: look.backSubC,
              lineHeight: 1,
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {look.chipText.toUpperCase()} {front.level} / 10
          </span>
        </div>
      </div>

      {th.backMeander === true && th.meander !== undefined && (
        <MeanderBand image={th.meander} back />
      )}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          padding: '11px 16px 0',
        }}
      >
        {page === 'skill' ? (
          <>
            {front.overall && (
              <div style={{ ...panel, padding: '9px 10px' }}>
                <OverallPanel
                  overall={front.overall}
                  look={look}
                  ink={tk.ink}
                  label={tk.backHead}
                />
              </div>
            )}
            <div style={{ ...panel, padding: '8px 10px 4px' }}>
              <Ledger ledger={back.ledger} look={look} theme={th} />
            </div>
          </>
        ) : (
          <>
            {front.contract && (
              <div style={{ ...panel, padding: '11px 10px' }} aria-label="Contract">
                <ContractPanel contract={front.contract} ink={tk.ink} label={tk.backHead} />
              </div>
            )}
            <Badges badges={back.badges} theme={th} />
          </>
        )}
        <div
          style={{
            marginTop: 'auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.04em',
            lineHeight: 1,
            paddingBottom: '13px',
            color: tk.ink,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span style={{ whiteSpace: 'nowrap' }}>
            {page === 'skill'
              ? `${front.record} · ${front.winPct.toUpperCase()}`
              : 'TAP FOR THE FRONT'}
          </span>
          <span aria-hidden style={{ display: 'inline-flex', gap: '5px' }}>
            {(['skill', 'deal'] as const).map((p) => (
              <span
                key={p}
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: tk.ink,
                  opacity: p === page ? 1 : 0.35,
                }}
              />
            ))}
          </span>
        </div>
      </div>
      {th.innerRim !== undefined && (
        <div
          className="pcard-layer"
          style={{ inset: '4px', border: `1px solid ${th.innerRim}`, borderRadius: '14px' }}
        />
      )}
      {th.gloss === true && (
        <div
          className="pcard-layer"
          style={{
            inset: 0,
            borderRadius: '17px',
            background:
              'linear-gradient(100deg, transparent 60%, rgba(255,255,255,0.05) 72%, transparent 80%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25), inset 0 -1px 0 rgba(0,0,0,0.4)',
          }}
        />
      )}
    </div>
  )
}

function Labelled({
  label,
  color,
  children,
}: {
  label: string
  color: string
  children: ReactNode
}) {
  return (
    <span style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
      <span
        style={{
          fontSize: '10px',
          fontWeight: 700,
          letterSpacing: '0.1em',
          color,
          lineHeight: 1,
        }}
      >
        {label}
      </span>
      {children}
    </span>
  )
}

/** The Overall, its three parts, one number per position and the rank; or the countdown. */
function OverallPanel({
  overall,
  look,
  ink,
  label,
}: {
  overall: NonNullable<CardFront['overall']>
  look: CardLook
  ink: string
  label: string
}) {
  const n = overall.numbers
  if (n === null) {
    return (
      <span style={{ fontSize: '12px', fontWeight: 700, lineHeight: 1.35, display: 'block' }}>
        The Overall starts at {overall.minGames} games.
        <br />
        {overall.games} so far.
      </span>
    )
  }
  const at = (p: 'W' | 'C' | 'D') => overall.positions.find((x) => x.position === p)?.overall
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '62px repeat(3, minmax(0, 1fr))',
          alignItems: 'center',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span
          aria-label={`Overall ${String(n.overall)}`}
          style={{
            fontSize: '40px',
            fontWeight: 900,
            lineHeight: 0.85,
            color: look.ledgerLead,
            letterSpacing: '-0.03em',
          }}
        >
          {n.overall}
        </span>
        {(
          [
            ['OFF', n.offence],
            ['DEF', n.defence],
            ['POSS', n.possession],
          ] as const
        ).map(([k, v]) => (
          <span key={k} style={{ textAlign: 'center' }}>
            <Labelled label={k} color={label}>
              <span style={{ fontSize: '18px', fontWeight: 900, lineHeight: 1 }}>{v}</span>
            </Labelled>
          </span>
        ))}
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          fontSize: '12px',
          fontWeight: 800,
          borderTop: `1px solid ${look.ledgerHeadLine}`,
          paddingTop: '7px',
          lineHeight: 1,
          whiteSpace: 'nowrap',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {overall.start ? (
          <>
            <span>STARTING OVERALL</span>
            <span>
              {overall.games} / {overall.minGames} GAMES
            </span>
          </>
        ) : (
          <>
            {(['W', 'C', 'D'] as const).map((p) => (
              <span key={p} style={{ color: POSITION_COLOR[p] }}>
                {p} <span style={{ color: ink, fontSize: '14px' }}>{at(p) ?? '–'}</span>
              </span>
            ))}
            {overall.rankText !== null && <span>{overall.rankText}</span>}
          </>
        )}
      </div>
    </div>
  )
}

function Ledger({
  ledger,
  look,
  theme: th,
}: {
  ledger: CardBackModel['ledger']
  look: CardLook
  theme: CardTheme
}) {
  const tk = th.tk
  const goalie = ledger.head.length === 6
  return (
    <div
      style={{
        display: 'grid',
        columnGap: goalie ? '5px' : '6px',
        gridTemplateColumns: goalie ? 'repeat(6, auto)' : '56px repeat(4, minmax(0, 1fr))',
        fontVariantNumeric: 'tabular-nums',
        alignItems: 'center',
      }}
    >
      {ledger.head.map((h, i) => (
        <span
          key={`h${String(i)}`}
          style={{
            fontSize: '9px',
            fontWeight: 700,
            letterSpacing: goalie ? '0' : '0.1em',
            color: i === ledger.leadCol ? look.ledgerLead : tk.backHead,
            textAlign: 'right',
            paddingBottom: '6px',
            borderBottom: `1px solid ${look.ledgerHeadLine}`,
          }}
        >
          {h}
        </span>
      ))}
      {ledger.rows.map((row, ri) => {
        const last = ri === ledger.rows.length - 1
        const bb = last ? '0' : look.ledgerRowLine
        return [
          <span
            key={`r${String(ri)}`}
            style={{
              fontSize: goalie ? '10px' : '11px',
              fontWeight: 800,
              letterSpacing: goalie ? '0' : '0.08em',
              lineHeight: 1.1,
              whiteSpace: 'nowrap',
              padding: '9px 0',
              borderBottom: bb,
            }}
          >
            {row.label}
          </span>,
          ...row.cells.map((cell, ci) => {
            const col = ci + 1
            const lead = col === ledger.leadCol
            return (
              <span
                key={`r${String(ri)}c${String(ci)}`}
                style={{
                  fontSize: goalie ? '11.5px' : '14px',
                  fontWeight: last || lead ? 900 : 700,
                  color: lead ? look.ledgerLead : last ? tk.ink : tk.sv,
                  textAlign: 'right',
                  whiteSpace: 'nowrap',
                  padding: '9px 0',
                  borderBottom: bb,
                }}
              >
                {cell}
              </span>
            )
          }),
        ]
      })}
    </div>
  )
}

function ContractPanel({
  contract,
  ink,
  label,
}: {
  contract: CardContract
  ink: string
  label: string
}) {
  const value = (v: string) => (
    <span
      style={{
        fontSize: '15px',
        fontWeight: 900,
        letterSpacing: '-0.01em',
        lineHeight: 1,
        whiteSpace: 'nowrap',
        textTransform: 'uppercase',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {v}
    </span>
  )
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '10px',
          fontWeight: 800,
          lineHeight: 1,
          textTransform: 'uppercase',
        }}
      >
        <span style={{ letterSpacing: '0.2em' }}>Contract</span>
        <span style={{ color: STATE_COLOR[contract.state] ?? ink, letterSpacing: '0.08em' }}>
          {contract.stateText}
        </span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
        <Labelled label="CAP HIT" color={label}>
          {value(contract.capText)}
        </Labelled>
        <Labelled label="TYPE" color={label}>
          {value(contract.typeText)}
        </Labelled>
        <Labelled label="TERM" color={label}>
          {value(contract.termText)}
        </Labelled>
      </div>
      <span style={{ fontSize: '11px', color: label, lineHeight: 1.2 }}>{contract.signedText}</span>
    </div>
  )
}

function Badges({ badges, theme: th }: { badges: CardBackModel['badges']; theme: CardTheme }) {
  const tk = th.tk
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '10px',
          fontWeight: 700,
          lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span style={{ letterSpacing: '0.2em' }}>BADGES</span>
        <span>
          {badges.earned} / {badges.pool} EARNED
        </span>
      </div>
      {badges.top.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            rowGap: '9px',
            justifyItems: 'center',
          }}
        >
          {badges.top.map((b) => (
            <CardBadge
              key={b.familyId}
              badge={b}
              size={34}
              labelSize={9}
              labelColor={tk.ink}
              labelTracking="0"
              stacked
            />
          ))}
        </div>
      ) : (
        <span style={{ fontSize: '11px' }}>No badges earned yet.</span>
      )}
    </div>
  )
}
