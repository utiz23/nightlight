'use client'

import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { PlayerCard } from './player-card'
import type { CardViewModel } from './card-model'
import './card-locker.css'

/**
 * The full card, large, over the player page: opened from the small card on
 * phones, which has no back of its own. A native modal dialog, so the browser
 * keeps the focus inside, closes on Escape and gives the focus back.
 * Portalled to <body>: inside .clk-hero the phone rules would hide or zoom it.
 */
export function CardPopup({ card, onClose }: { card: CardViewModel; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog !== null && !dialog.open) {
      dialog.showModal()
      // Focus the pop-up itself: no focus ring round the X on open.
      dialog.focus()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const close = () => ref.current?.close()

  return createPortal(
    <dialog
      ref={ref}
      className="clk-pop"
      tabIndex={-1}
      aria-label={`${card.front.name} card`}
      onClose={onClose}
      // The dialog fills the screen: a click on itself is a click beside the card.
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <button type="button" className="clk-icon-btn clk-pop-x" aria-label="Close" onClick={close}>
        <X size={20} aria-hidden />
      </button>
      <PlayerCard card={card} context="hero" />
      {card.back !== null && <p className="clk-pop-hint">TAP THE CARD TO TURN IT</p>}
    </dialog>,
    document.body,
  )
}
