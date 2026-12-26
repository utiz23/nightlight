'use client'

import Link from 'next/link'
import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { useReducedMotion } from '@/components/matches/motion'
import { CARD_THEMES } from './card-themes'
import { cardLook, resolveFx } from './card-style'
import type { CardViewModel } from './card-model'
import { CardFront } from './card-front'
import { CardBack } from './card-back'
import { CARD_FACES, faceTurn, TURN_EASE, TURN_MS } from './card-turn'
import { useInView } from './use-in-view'
import { useStormStrike } from './fx/use-storm-strike'
import './card-fx.css'
import './player-card.css'

const FACE_LABEL = {
  front: 'front',
  skill: 'skill and stats',
  deal: 'contract and badges',
} as const

interface PlayerCardProps {
  card: CardViewModel
  /** 'hero' animates while on screen and flips; 'list' animates only when hot. */
  context: 'hero' | 'list'
  /** List cards link to the player page. */
  href?: string
  /** Carousel centre card: counts as hot (red rule, glow, effects). */
  active?: boolean
  /** Dev preview: start on the back face. */
  initialFace?: 'front' | 'back'
}

/**
 * The collectible player card (PlayerCard.dc.html port): 264px, a front and two backs,
 * themed by tier. Effects run only while motion is allowed: not reduced, on
 * screen, and (in lists) only on the hovered or active card.
 */
export function PlayerCard({
  card,
  context,
  href,
  active = false,
  initialFace = 'front',
}: PlayerCardProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState(false)
  const flippable = context === 'hero' && card.back !== null
  // Half turns made: front, skill, deal, front… (card-turn.ts).
  const [turn, setTurn] = useState(flippable && initialFace === 'back' ? 1 : 0)
  const shown = CARD_FACES[turn % CARD_FACES.length] ?? 'front'
  const face = shown === 'front' ? 'front' : 'back'
  const reduced = useReducedMotion()
  const inView = useInView(rootRef)
  const uid = `pc${useId().replace(/[^\w-]/g, '')}`

  const hot = hover || active
  const motionAllowed = !reduced && inView
  const motionOn = motionAllowed && (context === 'hero' || hot)
  const theme = CARD_THEMES[card.front.theme]
  const look = cardLook(theme, {
    tier: card.front.tier,
    level: card.front.level,
    hot,
    role: card.front.role,
    position: card.front.position,
  })
  const faceFront = face === 'front'
  const fx = resolveFx(theme, card.front.tier, { motionOn, hot, motionAllowed, faceFront })
  const strike = useStormStrike(fx.themeFx && theme.storm === true)

  const resetTilt = () => {
    if (tiltRef.current) tiltRef.current.style.transform = ''
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = tiltRef.current
    if (el === null || !fx.tilt || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.transform = `perspective(900px) rotateX(${(-y * 10).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg) scale(1.02)`
  }
  const flip = () => {
    if (flippable) setTurn((t) => t + 1)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!flippable || (e.key !== 'Enter' && e.key !== ' ')) return
    e.preventDefault()
    flip()
  }

  const body = (
    <div
      ref={rootRef}
      className="pcard"
      data-motion={motionOn ? 'on' : 'off'}
      data-hot={hot}
      data-flippable={flippable}
      data-face={face}
      data-theme={card.front.theme}
      style={{ transform: hot && !fx.tilt && !active ? 'translateY(-3px)' : 'none' }}
      onPointerEnter={() => {
        setHover(true)
      }}
      onPointerLeave={() => {
        setHover(false)
        resetTilt()
      }}
      onPointerMove={onPointerMove}
      onClick={flippable ? flip : undefined}
      onKeyDown={flippable ? onKeyDown : undefined}
      role={flippable ? 'button' : undefined}
      tabIndex={flippable ? 0 : undefined}
      aria-label={
        flippable ? `${card.front.name} card, ${FACE_LABEL[shown]}. Press to turn.` : undefined
      }
    >
      <div ref={tiltRef} className="pcard-tilt">
        <div
          className="pcard-flip"
          data-face={face}
          style={
            {
              transform: `rotateY(${String(turn * 180)}deg)`,
              transition: reduced
                ? 'none'
                : `transform ${String(TURN_MS)}ms cubic-bezier(${TURN_EASE.join(',')})`,
              ...(reduced && { '--pcard-swap': '0s' }),
            } as CSSProperties
          }
        >
          <CardFront
            card={card.front}
            hidden={!faceFront}
            turned={faceTurn(0, turn).turned}
            theme={theme}
            look={look}
            fx={fx}
            uid={uid}
            hover={hover}
            strike={strike}
          />
          {flippable &&
            card.back !== null &&
            (['skill', 'deal'] as const).map((page, i) => {
              const at = faceTurn(i + 1, turn)
              return card.back === null ? null : (
                <CardBack
                  key={page}
                  page={page}
                  front={card.front}
                  hidden={!at.shown}
                  turned={at.turned}
                  back={card.back}
                  theme={theme}
                  look={look}
                />
              )
            })}
        </div>
      </div>
    </div>
  )

  if (href !== undefined && !flippable) {
    return (
      <Link
        prefetch
        href={href}
        className="pcard-link"
        aria-label={`${card.front.name} — player page`}
      >
        {body}
      </Link>
    )
  }
  return body
}
