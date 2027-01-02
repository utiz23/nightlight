import { Events, MessageFlags, type Client } from 'discord.js'
import type { Usage } from '../news/cost.ts'
import { sendBotMessage, triggerTyping } from '../bot-rest.ts'
import type { ModelCall } from '../news/writer.ts'
import { SCREEN_SCHEMA, parseScreen, screenPrompt } from '../press/hard-lines.ts'
import { messageFromRaw } from '../press/replies-raw.ts'
import { extrasBudgetLeft } from '../press/rules.ts'
import {
  DM_HISTORY_MESSAGES,
  MEETING_TEXT,
  PRIVACY_NOTE,
  RECORDED_NOTE,
  createAgentDm,
  routeDmButton,
  type AgentDm,
  type DmDeps,
  type DmLine,
  type DmPlayer,
} from './agent-dm.ts'
import { buildDossier } from './cards/dossier.ts'
import { loadDossierBundle } from './cards/dossier-load.ts'
import { createCardLoader } from './cards/load.ts'
import type { FoConfig } from './config.ts'
import { FO_SCREEN_SYSTEM } from './screen-context.ts'
import { foRecorder, spendGate } from './spend.ts'
import type { FoTalkStore } from './store.ts'

/** The Discord and database side of Sully's private messages (agent-dm.ts holds the logic). */

const API = 'https://discord.com/api/v10'

/** `FO_DM_MODE`: `live` = every linked player; `trial` = the operator only; anything else = off. */
export type DmMode = 'off' | 'trial' | 'live'
export function dmMode(env: Record<string, string | undefined>): DmMode {
  const v = env['FO_DM_MODE']
  return v === 'live' || v === 'trial' ? v : 'off'
}

/** The fixed lines under an answer are for the reader, not part of the chat. */
const withoutNotes = (t: string): string =>
  t.replaceAll(PRIVACY_NOTE, '').replaceAll(RECORDED_NOTE, '').trim()

interface RawMessage {
  id?: unknown
  content?: unknown
  timestamp?: unknown
  author?: { id?: unknown; bot?: unknown }
}

/** Reads of one DM channel over REST. Errors name the status only: never the token or any text. */
export function dmReads(token: string, fetchImpl: typeof fetch = fetch) {
  const get = async (path: string): Promise<unknown> => {
    const res = await fetchImpl(`${API}${path}`, {
      headers: { Authorization: `Bot ${token}` },
      signal: AbortSignal.timeout(15_000),
    })
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`Discord bot HTTP ${String(res.status)}`)
    return res.json()
  }
  return {
    history: async (channelId: string, beforeId: string): Promise<DmLine[]> => {
      const list = await get(
        `/channels/${encodeURIComponent(channelId)}/messages?limit=${String(DM_HISTORY_MESSAGES)}&before=${encodeURIComponent(beforeId)}`,
      )
      if (!Array.isArray(list)) return []
      return (list as RawMessage[])
        .flatMap((m) => {
          const text = typeof m.content === 'string' ? withoutNotes(m.content) : ''
          const at = new Date(String(m.timestamp))
          return text === '' || Number.isNaN(at.getTime())
            ? []
            : [{ fromPlayer: m.author?.bot !== true, text, at }]
        })
        .reverse()
    },
    message: async (
      channelId: string,
      id: string,
    ): Promise<{ authorId: string; text: string } | null> => {
      const m = (await get(
        `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(id)}`,
      )) as RawMessage | null
      return typeof m?.author?.id === 'string' && typeof m.content === 'string'
        ? { authorId: m.author.id, text: m.content }
        : null
    },
  }
}

const totalsLine = (
  t: {
    title: string
    games: number
    goals: number
    assists: number
    giveaways: number
    plusMinus: number
    pim: number
    gamesInGoal: number
  } | null,
): string =>
  t === null
    ? 'No club games saved yet.'
    : `${t.title}, club games: ${String(t.games)} games as a skater, ${String(t.goals)} goals, ${String(t.assists)} assists, ${String(t.goals + t.assists)} points, ${String(t.giveaways)} giveaways, plus/minus ${String(t.plusMinus)}, ${String(t.pim)} penalty minutes. Games in goal: ${String(t.gamesInGoal)}.`

/** The player's fact sheet: his totals and the dossier, without the contract talk part. */
export async function dmSheet(
  store: FoTalkStore,
  q: Pick<typeof import('@eanhl/db/queries'), 'getClubTotals'>,
  p: DmPlayer,
  now: Date,
  log: (m: string) => void,
): Promise<string> {
  const [player, season, totals] = await Promise.all([
    store.getPlayer(p.playerId),
    store.getClubSeason(),
    q.getClubTotals(p.playerId),
  ])
  const head = `## His totals\n- ${totalsLine(totals)}`
  if (player === null || season === null) return head
  const bundle = await loadDossierBundle({
    src: store,
    player,
    name: p.name,
    season,
    snapshotInputs: null,
    talk: {
      mode: 'agent',
      turns: 0,
      table: [],
      sheetOpen: null,
      latestAsk: null,
      finalGiven: false,
      rudeMessages: 0,
    },
    now,
    onError: (part) => {
      log(`[frontoffice] sully dm: fact part "${part}" not read`)
    },
  })
  const dossier = buildDossier(bundle)
    .split('\n\n')
    .filter((s) => !s.startsWith('## This talk'))
    .join('\n\n')
  return `${head}\n\n${dossier}`
}

export interface WireArgs {
  config: FoConfig
  store: FoTalkStore
  call: ModelCall
  fastCall: ModelCall
  log: (m: string) => void
  now: () => Date
}

export async function dmDeps(a: WireArgs): Promise<DmDeps> {
  const q = await import('@eanhl/db/queries')
  const token = a.config.tokens.sully
  const record = foRecorder(a.store)
  // Kind `dot`: a question to the front office outside a contract talk (no talk id, month cap).
  const spend = (purpose: 'write' | 'review', model: string, usage: Usage): Promise<number> =>
    record({ kind: 'dot', refId: null, purpose, model, usage })
  return {
    player: async (userId) => {
      const me = await q.getPlayerForDiscordUser(userId)
      if (me === null) return null
      const p = (await q.listPressRoster()).find((r) => r.playerId === me.playerId)
      return p === undefined
        ? null
        : {
            playerId: p.playerId,
            name: p.name,
            gamertag: p.gamertag,
            pressLevel: p.pressLevel,
          }
    },
    facts: async (p) => {
      const [sheet, roster] = await Promise.all([
        dmSheet(a.store, q, p, a.now(), a.log),
        q.listPressRoster(),
      ])
      return {
        sheet,
        rosterNames: roster
          .filter((r) => r.playerId !== p.playerId)
          .flatMap((r) => [r.name, r.gamertag, ...r.aliases]),
      }
    },
    ...dmReads(token),
    send: async (channelId, content, components) => {
      await sendBotMessage(token, channelId, {
        content,
        allowed_mentions: { parse: [] },
        flags: 4,
        ...(components === undefined ? {} : { components }),
      })
    },
    typing: (channelId) => triggerTyping(token, channelId, fetch, a.log),
    budget: async (estimate) => {
      const now = a.now()
      if (!(await spendGate({ store: a.store, now: a.now }, null, estimate)).ok) return false
      const news = await a.store.newsMonthSpend()
      return extrasBudgetLeft(news.usd + estimate, news.limitUsd, now)
    },
    call: a.call,
    record: spend,
    screen: async (text, asker) => {
      const res = await a.fastCall({
        purpose: 'review',
        system: FO_SCREEN_SYSTEM,
        user: screenPrompt(text, asker),
        schema: SCREEN_SCHEMA,
        effort: 'low',
      })
      await spend('review', res.model, res.usage)
      if (res.refused || res.json === null) throw new Error('no usable answer')
      return parseScreen(res.json)
    },
    card: createCardLoader({ log: a.log }).card('sully'),
    leftOutNames: async () =>
      (await q.listPressRoster())
        .filter((r) => r.pressLevel === 'out')
        .flatMap((r) => [r.name, r.gamertag, ...r.aliases]),
    saveQuote: async (e) => {
      await q.insertMemoryEvents([e])
    },
    withdrawQuote: q.withdrawDmQuote,
    log: a.log,
    now: a.now,
  }
}

/** Receives Sully's private messages and the two buttons. Never logs text or a user id. */
export function attachAgentDm(
  sully: Client,
  a: { mode: DmMode; gmUserId: string; dm: AgentDm; log: (m: string) => void },
): void {
  const allowed = (userId: string): boolean =>
    a.mode === 'live' || (a.mode === 'trial' && userId === a.gmUserId)
  sully.on(Events.Raw, (packet: { t?: unknown; d?: unknown }) => {
    if (packet.t !== 'MESSAGE_CREATE') return
    const m = messageFromRaw(packet.d, () => false)
    if (m === null || m.guildId !== null || m.userIsBot || !m.isPlain) return
    if (m.messageId === undefined || !allowed(m.userId)) return
    void a.dm.onMessage({
      userId: m.userId,
      channelId: m.channelId,
      messageId: m.messageId,
      text: m.text,
    })
  })
  sully.on(Events.InteractionCreate, (i) => {
    if (!i.isButton() || i.guildId !== null) return
    const route = routeDmButton(i.customId)
    if (route === null || !allowed(i.user.id)) return
    void (async () => {
      try {
        await i.deferUpdate()
        const out = await a.dm.onButton(route, i.user.id, i.channelId)
        if (out.kind === 'note') {
          await i.followUp({ content: out.text, flags: MessageFlags.Ephemeral })
          return
        }
        const shown = i.message.content.replaceAll(`\n${RECORDED_NOTE}`, '')
        if (out.kind === 'recorded') {
          await i.editReply({
            content: `${shown}\n${RECORDED_NOTE}`,
            components: out.components as never,
          })
          return
        }
        await i.editReply({ content: shown, components: [] })
        await i.followUp({ content: out.text, flags: MessageFlags.Ephemeral })
      } catch (err: unknown) {
        a.log(`[frontoffice] sully dm button: ${err instanceof Error ? err.name : 'Error'}`)
        await i
          .followUp({ content: MEETING_TEXT, flags: MessageFlags.Ephemeral })
          .catch(() => undefined)
      }
    })()
  })
}

export async function startAgentDm(
  sully: Client,
  env: Record<string, string | undefined>,
  a: WireArgs,
): Promise<void> {
  const mode = dmMode(env)
  if (mode === 'off') return
  attachAgentDm(sully, {
    mode,
    gmUserId: a.config.gmUserId,
    dm: createAgentDm(await dmDeps(a)),
    log: a.log,
  })
  a.log(`[frontoffice] sully dm on (${mode})`)
}
