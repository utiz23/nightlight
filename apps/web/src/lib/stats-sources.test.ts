import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EA_ONLY_STATS_NOTE,
  liveSource,
  careerSource,
  ARCHIVE_CLUB_MEMBER_SOURCE,
  ARCHIVE_PLAYER_CARD_SOURCE,
} from './stats-sources.ts'

void test('liveSource: All mode is ea-season with the exact roster wording', () => {
  assert.deepEqual(liveSource(null, false), {
    kind: 'ea-season',
    label: 'EA season totals',
    description: 'Official EA club-member totals. Includes games not captured locally.',
  })
})

void test('liveSource: a specific mode is local-tracked with the exact roster wording', () => {
  assert.deepEqual(liveSource('6s', false), {
    kind: 'local-tracked',
    label: 'Local tracked 6s',
    description:
      'Only 6s matches captured here, so totals can be far smaller than EA season totals. Choose All for those.',
  })
})

void test('liveSource: a club-only title says that drop-ins are not counted', () => {
  const all = liveSource(null, true)
  assert.equal(all.label, 'Club games only')
  assert.match(all.description ?? '', /Drop-in games are not counted/)
  assert.deepEqual(all.notes, [EA_ONLY_STATS_NOTE])
  assert.equal(liveSource('3s', true).label, 'Club games only · 3s')
})

void test('careerSource: career kind, caller-supplied label, exact roster description', () => {
  assert.deepEqual(careerSource('Career totals across 6 titles · all clubs'), {
    kind: 'career',
    label: 'Career totals across 6 titles · all clubs',
    description:
      'NHL 27: club games only. Older titles: EA season totals plus reviewed player-card history, which can include drop-in games and other clubs. Title and mode filters do not apply.',
  })
})

void test('ARCHIVE_CLUB_MEMBER_SOURCE: club-scoped wording, never identified as player-card', () => {
  assert.equal(ARCHIVE_CLUB_MEMBER_SOURCE.kind, 'archive-club-member')
  assert.match(ARCHIVE_CLUB_MEMBER_SOURCE.description ?? '', /CLUBS → MEMBERS/)
  assert.doesNotMatch(ARCHIVE_CLUB_MEMBER_SOURCE.description ?? '', /other clubs/)
})

void test('ARCHIVE_PLAYER_CARD_SOURCE: distinct kind, states it may include other clubs', () => {
  assert.equal(ARCHIVE_PLAYER_CARD_SOURCE.kind, 'archive-player-card')
  assert.notEqual(ARCHIVE_PLAYER_CARD_SOURCE.kind, ARCHIVE_CLUB_MEMBER_SOURCE.kind)
  assert.match(ARCHIVE_PLAYER_CARD_SOURCE.description ?? '', /other clubs/)
})
