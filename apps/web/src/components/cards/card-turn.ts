/** The card's faces in tap order. */
export const CARD_FACES = ['front', 'skill', 'deal'] as const
export type CardFace = (typeof CARD_FACES)[number]

/**
 * Three faces on a card that turns half a circle per tap (0°, 180°, 360°, …). A face lies on the side
 * that points at the viewer on the turn it was last shown, so the one leaving and the one arriving
 * are always back to back. `turned` = lies on the far side (rotateY 180°).
 */
export function faceTurn(face: number, turn: number): { shown: boolean; turned: boolean } {
  const since = (((turn - face) % CARD_FACES.length) + CARD_FACES.length) % CARD_FACES.length
  return { shown: since === 0, turned: Math.abs(turn - since) % 2 === 1 }
}
