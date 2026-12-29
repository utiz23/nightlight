import { goalieOfNight, goalieParagraph, type GoalieNight, type NewsFacts } from '@eanhl/db/news'
import type { Usage } from './cost.ts'
import { crudeHit } from './crude.ts'
import { numberTokens } from './fact-check.ts'
import type { ModelCall } from './writer.ts'

/**
 * The AI goalie's quote at the end of the night recap (task goalie-quote; characters:
 * docs/planning/2026-12-28-goalie-characters.md). One call writes five lines, the code throws out
 * the ones that break a rule, one call picks the best that fits the night. Any failure = no quote:
 * the recap never waits for it and never fails on it.
 */

const CHARACTERS: Record<string, { voice: string }> = {
  'Matteo Lehmann': {
    voice: [
      'Matteo Lehmann, "the showman". He plays the home games. He thinks the crowd comes for him. Every save is art; every goal against has a culprit, and it is never him. He wants to be called the number one goalie.',
      'He talks big, warm and dramatic, one or two short sentences. He calls the net "my house". After a win he takes a bow. After a loss he opens an investigation, but he never says who did it. He never admits a soft goal.',
      'Examples of the tone (never copy them): "They came to my house and left with nothing. Not even a souvenir." / "I saw every puck. I simply disagreed with some of them." / "The people came for a show. I also allowed some hockey."',
    ].join('\n'),
  },
  'Jonas Wagner': {
    voice: [
      'Jonas Wagner, "the professional". He plays the away games. Deadpan, unimpressed, precise. He treats a shutout like a finished chore and a bad loss like a dripping tap. He hates fuss, compliments and small talk. He likes quiet, coffee and going to bed. Secretly he would like one home game; he will not say it.',
      'He talks short and flat, one or two short sentences, no exclamation marks. The joke is in what he leaves out. He never boasts, never blames anyone, never sounds excited.',
      'Travel (bus, hotel, airport, suitcase) is NOT his theme: at most a rare aside.',
      'Examples of the tone (never copy them): "It went well. Please do not make a thing of it." / "Somebody clapped. I asked them to stop." / "I have reviewed the goals. I was present for all of them."',
    ].join('\n'),
  },
}

export const GOALIE_QUOTE_MAX_CHARS = 160
export const GOALIE_QUOTES_SCHEMA = {
  type: 'object',
  properties: { lines: { type: 'array', items: { type: 'string' } } },
  required: ['lines'],
  additionalProperties: false,
} as const
export const GOALIE_PICK_SCHEMA = {
  type: 'object',
  properties: { pick: { type: 'integer' } },
  required: ['pick'],
  additionalProperties: false,
} as const

const SYSTEM =
  "You write one-line jokes for two fictional hockey goalies in the news of a small club of friends who play a hockey video game together. The goalies are the club's AI goalies and everyone knows it. The humour is dry and kind. Answer only in the JSON format you are given."

/** The night as the goalie knows it: his own games, one line each. */
export function nightLines(night: GoalieNight): string {
  const games = night.games.map((g) => {
    const how = g.result === 'WIN' ? 'won' : g.result === 'OTL' ? 'lost in overtime' : 'lost'
    return `- ${how} ${String(g.scoreFor)}-${String(g.scoreAgainst)} against ${g.opponent ?? 'an unnamed club'}${g.mode === null ? '' : ` (${g.mode})`}: ${String(g.saves)} saves on ${String(g.shotsAgainst)} shots, ${String(g.goalsAgainst)} goals against`
  })
  const others =
    night.otherGames === 0
      ? ''
      : `\nIn ${String(night.otherGames)} other game(s) tonight a human teammate was in net instead of an AI goalie.`
  return `His games tonight, in order:\n${games.join('\n')}${others}`
}

export function goalieQuotePrompt(night: GoalieNight, recent: readonly string[]): string | null {
  const c = CHARACTERS[night.name]
  if (c === undefined) return null
  return [
    c.voice,
    nightLines(night),
    ...(recent.length === 0
      ? []
      : [`His last lines (use another joke and another subject):\n${recent.join('\n')}`]),
    `Write five different lines he says after tonight, each about something different (not two about sleep, coffee, praise, his house or an investigation). Each at most ${String(GOALIE_QUOTE_MAX_CHARS)} characters.`,
    'Each line must fit the results above. Do not describe a play, a save or a moment as if it happened. No numbers in digits or words and no counting (not "two", "three games", "four wins"), no scores. No names of players, and no blame on one person ("the defence" is fine). Nothing about nationality, accent, looks, health or real life. No swearing. Plain text without quote marks, emoji, links or @.',
  ].join('\n\n')
}

export function goaliePickPrompt(night: GoalieNight, lines: readonly string[]): string {
  return [
    `After tonight's games one of these lines is printed as a quote of ${night.name}.`,
    CHARACTERS[night.name]?.voice ?? '',
    nightLines(night),
    lines.map((l, i) => `${String(i + 1)}. ${l}`).join('\n'),
    'Give the number of the funniest line that sounds like him. A line is out when it contradicts the results, claims a certain play happened, blames or mocks one person, or is hard to understand. Answer 0 when every line is out.',
  ].join('\n\n')
}

const words = (s: string): string[] => s.toLowerCase().match(/[\p{L}']+/gu) ?? []
/** Pet subjects: fine once, dull twice in a row. One used in the last `THEME_REST` quotes rests. */
const THEME_REST = 4
const THEMES: readonly [string, RegExp][] = [
  ['travel', /\b(bus|buses|hotels?|airports?|suitcases?|flights?|planes?|parking lot|road)\b/i],
  ['bed', /\b(beds?|bedtime|sleep\w*|slept|asleep|pillows?|naps?)\b/i],
  ['coffee', /\bcoffees?\b/i],
  ['praise', /\b(clapp\w*|compliments?|well done|congratulat\w*|celebrat\w*)\b/i],
  ['inquiry', /\b(investigat\w*|inquir\w*|findings|culprits?|under review|reviewing)\b/i],
  ['guests', /\b(guests?|souvenirs?|doors?|doorman)\b/i],
  ['number one', /\bnumber one\b/i],
]

/** Two lines tell the same joke when most of the longer words of the shorter one are in the other. */
function sameJoke(a: string, b: string): boolean {
  const long = (s: string) => new Set(words(s).filter((w) => w.length > 3))
  const x = long(a)
  const y = long(b)
  const small = Math.min(x.size, y.size)
  return small > 0 && [...x].filter((w) => y.has(w)).length / small >= 0.6
}

/** Why a line may not be printed, or null when it may. */
export function goalieLineProblem(
  line: string,
  facts: Pick<NewsFacts, 'people'>,
  forbiddenNames: readonly string[],
  recent: readonly string[],
): string | null {
  if (line === '') return 'empty'
  if (Array.from(line).length > GOALIE_QUOTE_MAX_CHARS) return 'too long'
  if (crudeHit(line)) return 'crude'
  if (numberTokens(line) > 0) return 'numbers'
  if (/["“”\n@#]|https?:|www\.|[*_`~]|<[^>]*>|\p{Extended_Pictographic}/u.test(line))
    return 'format'
  const said = ` ${words(line).join(' ')} `
  const names = [...facts.people.map((p) => p.name), ...forbiddenNames]
  if (names.some((n) => words(n).length > 0 && said.includes(` ${words(n).join(' ')} `)))
    return 'names a player'
  if (recent.some((r) => sameJoke(line, r))) return 'repeats a recent line'
  const rested = recent.slice(0, THEME_REST)
  const again = THEMES.find(([, re]) => re.test(line) && rested.some((r) => re.test(r)))
  if (again !== undefined) return `${again[0]} again`
  return null
}

export interface GoalieQuoteResult {
  paragraph: string | null
  reason: string
  /** Every line of the model with its problem (null = passed): for the dry run. */
  lines: { line: string; problem: string | null }[]
}

/** The recap's goalie paragraph, or null with the reason. Throws only what `call` or `record` throws. */
export async function writeGoalieQuote(args: {
  call: ModelCall
  facts: NewsFacts
  forbiddenNames: readonly string[]
  recent: (name: string) => Promise<string[]>
  record: (purpose: 'write' | 'review', model: string, usage: Usage) => Promise<void>
}): Promise<GoalieQuoteResult> {
  const none = (reason: string, lines: GoalieQuoteResult['lines'] = []): GoalieQuoteResult => ({
    paragraph: null,
    reason,
    lines,
  })
  const night = goalieOfNight(args.facts)
  if (night === null) return none('no AI goalie in net')
  const recent = await args.recent(night.name)
  const user = goalieQuotePrompt(night, recent)
  if (user === null) return none(`no character for ${night.name}`)

  const wrote = await args.call({
    purpose: 'write',
    system: SYSTEM,
    user,
    schema: GOALIE_QUOTES_SCHEMA,
    effort: 'low',
  })
  await args.record('write', wrote.model, wrote.usage)
  const raw = (wrote.json as { lines?: unknown } | null)?.lines
  if (wrote.refused || !Array.isArray(raw)) return none('no readable lines')
  const lines = raw
    .filter((l): l is string => typeof l === 'string')
    .slice(0, 5)
    .map((l) => l.trim().replace(/^["“]|["”]$/g, ''))
    .map((line) => ({
      line,
      problem: goalieLineProblem(line, args.facts, args.forbiddenNames, recent),
    }))
  const good = lines.filter((l) => l.problem === null).map((l) => l.line)
  if (good.length === 0) return none('every line broke a rule', lines)

  const picked = await args.call({
    purpose: 'review',
    system: SYSTEM,
    user: goaliePickPrompt(night, good),
    schema: GOALIE_PICK_SCHEMA,
    effort: 'low',
  })
  await args.record('review', picked.model, picked.usage)
  const pick = (picked.json as { pick?: unknown } | null)?.pick
  const line = !picked.refused && typeof pick === 'number' ? good[pick - 1] : undefined
  if (line === undefined) return none('no line was good enough', lines)
  return { paragraph: goalieParagraph(night, line), reason: 'ok', lines }
}
