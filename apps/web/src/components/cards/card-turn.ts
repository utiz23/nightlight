/** The card's faces in tap order. */
export const CARD_FACES = ['front', 'skill', 'deal'] as const
export type CardFace = (typeof CARD_FACES)[number]

/** One half turn: how long, and how it speeds up and slows down. */
export const TURN_MS = 650
export const TURN_EASE = [0.3, 0.7, 0.3, 1] as const

/**
 * When the card is edge-on (90°) in that turn. The two faces swap exactly here: Safari can draw a
 * face from behind (mirrored) during the turn, so no face may be visible while it points away.
 */
export const EDGE_ON_MS = 133

/** The faces' visibility transition; the card sets --pcard-swap to 0s when it does not animate. */
export const FACE_SWAP = `visibility 0s linear var(--pcard-swap, ${String(EDGE_ON_MS)}ms)`

/**
 * Three faces on a card that turns half a circle per tap (0°, 180°, 360°, …). A face lies on the side
 * that points at the viewer on the turn it was last shown, so the one leaving and the one arriving
 * are always back to back. `turned` = lies on the far side (rotateY 180°).
 */
export function faceTurn(face: number, turn: number): { shown: boolean; turned: boolean } {
  const since = (((turn - face) % CARD_FACES.length) + CARD_FACES.length) % CARD_FACES.length
  return { shown: since === 0, turned: Math.abs(turn - since) % 2 === 1 }
}
