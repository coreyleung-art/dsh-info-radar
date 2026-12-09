/**
 * Info Radar — Host half.
 *
 * A monitoring panel for the AI one-person-business / attention-economy /
 * creator-economy track. It fetches RSS feeds on an interval, persists a
 * signals state under `.info-radar/state.json` in the active project, exposes
 * read/write routes for the Client panel, and can hand a signal to the live
 * Agent for a deep dive via `sessionController.prompt`.
 */
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { isAbsolute, resolve } from 'node:path'

export const inject = ['tools']

const STATE_DIR = '.info-radar'
const STATE_FILE = 'state.json'
const ROUTE_PREFIX = '/info-radar'
const MAX_BODY_BYTES = 64 * 1024
const MAX_SIGNALS = 200
const FETCH_TIMEOUT_MS = 15000

const DEFAULT_TOPICS = ['AI 一人企业', '注意力经济', 'AI Agent / 智能体', '创作者经济', '品味与策展']

// 同方向精选信息源库：AI × 一人企业 × 创作者经济 × 注意力经济。
const SOURCE_LIBRARY = [
  { name: 'Dan Koe · The Koe Letter', url: 'https://letters.thedankoe.com/feed', topic: 'AI 一人企业' },
  { name: 'Dan Koe · Blog', url: 'https://thedankoe.com/feed', topic: '品味与策展' },
  { name: 'Simon Willison', url: 'https://simonwillison.net/atom/everything/', topic: 'AI Agent / 智能体' },
  { name: 'Seth Godin', url: 'https://seths.blog/feed/', topic: '注意力经济' },
  { name: 'Stratechery · Ben Thompson', url: 'https://stratechery.com/feed/', topic: 'AI 一人企业' },
  { name: 'Paul Graham · Essays', url: 'http://www.aaronsw.com/2002/feeds/pgessays.rss', topic: '创作者经济' },
  { name: 'Lenny Rachitsky', url: 'https://www.lennysnewsletter.com/feed', topic: '创作者经济' },
  { name: 'Nat Eliason', url: 'https://blog.nateliason.com/feed', topic: '创作者经济' },
  { name: 'Wait But Why', url: 'https://waitbutwhy.com/feed', topic: '品味与策展' },
  { name: 'No Mercy No Malice · Scott Galloway', url: 'https://www.profgalloway.com/feed/', topic: '注意力经济' },
]

// 首次默认只登记 Dan Koe 的两个源，其余通过「推荐来源库」一键添加。
const DEFAULT_SOURCES = SOURCE_LIBRARY.slice(0, 2)

const SEED_SIGNALS = [
  { title: 'The One-Human Business: How To Earn In The Age of AI', author: 'Dan Koe', date: '2026-09-06', topic: 'AI 一人企业', insight: '兴趣 + 社媒 + AI = 一人企业。AI 是廉价团队，品味与亲历想法是不可外包的护城河。', url: 'https://letters.thedankoe.com/p/the-one-human-business-how-to-earn' },
  { title: 'The Death of Thoughtful Creation', author: 'Dan Koe', date: '2025-06-19', topic: '品味与策展', insight: '创造免费化后，最伟大的技能是策展；价值从「能不能做」转向「该不该做」。', url: 'https://thedankoe.com/letters/the-death-of-thoughtful-creation-how-to-get-ahead-of-everyone-else/' },
  { title: '一人十亿美元公司的打赌', author: 'Sam Altman', date: '2026', topic: 'AI 一人企业', insight: '没有 AI 不可想象的一人十亿美元公司即将出现，一人企业成为科技圈共识赌局。', url: 'https://letters.thedankoe.com/p/the-one-human-business-how-to-earn' },
  { title: '万亿一人公司不可避免，程序员只剩「分配 AI 预算」', author: 'Guillermo Rauch (Next.js / Vercel)', date: '2026-11-05', topic: 'AI Agent / 智能体', insight: '低代码已死；软件核心客户从人转向 Agent，必须提供 API / CLI / MCP。', url: 'https://eu.36kr.com/en/p/4056179508728708' },
  { title: '先建分发，再建你想建的任何东西', author: 'Jack Butcher', date: '2020', topic: '注意力经济', insight: '注意力 = 杠杆。没有分发，品牌和产品都等于零。', url: 'https://visualizevalue.com' },
  { title: 'Robots Work, Humans Play', author: 'Chris Paik', date: '2024', topic: '注意力经济', insight: '硅负责磨平「必要性」的摩擦，碳负责升维到「意义、叙事与故事」。', url: 'https://thedankoe.com/letters/the-death-of-thoughtful-creation-how-to-get-ahead-of-everyone-else/' },
  { title: 'The Almanack of Naval Ravikant', author: 'Naval Ravikant', date: '2020', topic: '创作者经济', insight: '财富 = 专有知识 + 杠杆 + 无需许可的代码/媒体，而不是出卖时间。', url: 'https://www.navalmanack.com' },
  { title: '$100M Offers（成交四杠杆）', author: 'Alex Hormozi', date: '2021', topic: '创作者经济', insight: '你竞争的不是产品，而是「价值相对价格」这笔交易：结果、载体、速度、保障。', url: 'https://www.acquisition.com' },
  { title: 'Steal Like an Artist', author: 'Austin Kleon', date: '2012', topic: '品味与策展', insight: '收集影响、再混合成自己的声音——对应「先有参照，再生成」的反 AI 垃圾方法论。', url: 'https://austinkleon.com/steal/' },
]

// ------------------------------------------------------------------ noise filter

// 噪音分类：noise = 硬噪音（推盘/割韭菜/暴富/标题党），promo = 软噪音（推广/课程/限时）。
// 关键字为透明、可解释的启发式规则；默认过滤 noise，promo 仅在「严格」模式过滤。
const NOISE_RULES = [
  { category: 'noise', pattern: '推盘' }, { category: 'noise', pattern: '拉盘' }, { category: 'noise', pattern: '洗盘' },
  { category: 'noise', pattern: '割韭菜' }, { category: 'noise', pattern: '梭哈' }, { category: 'noise', pattern: '币圈' },
  { category: 'noise', pattern: '发币' }, { category: 'noise', pattern: '上币' }, { category: 'noise', pattern: '空投' },
  { category: 'noise', pattern: '挖矿' }, { category: 'noise', pattern: '质押' }, { category: 'noise', pattern: '庄家' },
  { category: 'noise', pattern: '控盘' }, { category: 'noise', pattern: '老鼠仓' }, { category: 'noise', pattern: '带单' },
  { category: 'noise', pattern: '喊单' }, { category: 'noise', pattern: '交易所' }, { category: 'noise', pattern: '代币' },
  { category: 'noise', pattern: '加密货币' }, { category: 'noise', pattern: '内幕' },
  { category: 'noise', pattern: '震惊' }, { category: 'noise', pattern: '必看' }, { category: 'noise', pattern: '速看' },
  { category: 'noise', pattern: '独家' }, { category: 'noise', pattern: '秘籍' }, { category: 'noise', pattern: '秘诀' },
  { category: 'noise', pattern: '错过后悔' }, { category: 'noise', pattern: '不看后悔' }, { category: 'noise', pattern: '一夜暴富' },
  { category: 'noise', pattern: '暴富' }, { category: 'noise', pattern: '躺赚' }, { category: 'noise', pattern: '翻倍' },
  { category: 'noise', pattern: '十倍' }, { category: 'noise', pattern: '百倍' }, { category: 'noise', pattern: '千倍' },
  { category: 'noise', pattern: '稳赚' }, { category: 'noise', pattern: '保本' }, { category: 'noise', pattern: '上车' },
  { category: 'noise', pattern: 'crypto' }, { category: 'noise', pattern: 'cryptocurrency' }, { category: 'noise', pattern: 'bitcoin' },
  { category: 'noise', pattern: 'ethereum' }, { category: 'noise', pattern: 'altcoin' }, { category: 'noise', pattern: 'pump' },
  { category: 'noise', pattern: 'dump' }, { category: 'noise', pattern: 'shill' }, { category: 'noise', pattern: 'airdrop' },
  { category: 'noise', pattern: 'hodl' }, { category: 'noise', pattern: 'ponzi' }, { category: 'noise', pattern: 'rug pull' },
  { category: 'noise', pattern: 'presale' }, { category: 'noise', pattern: 'ico' },
  { category: 'noise', pattern: 'you won\'t believe' }, { category: 'noise', pattern: 'this one trick' },
  { category: 'noise', pattern: 'get rich quick' }, { category: 'noise', pattern: 'guaranteed profit' },
  { category: 'promo', pattern: '训练营' }, { category: 'promo', pattern: '报名' }, { category: 'promo', pattern: '招生' },
  { category: 'promo', pattern: '开课' }, { category: 'promo', pattern: '付费' }, { category: 'promo', pattern: '课程' },
  { category: 'promo', pattern: '限时' }, { category: 'promo', pattern: '优惠' }, { category: 'promo', pattern: '折扣' },
  { category: 'promo', pattern: '名额有限' }, { category: 'promo', pattern: '推广' }, { category: 'promo', pattern: '广告' },
  { category: 'promo', pattern: '免费领取' }, { category: 'promo', pattern: '私聊' }, { category: 'promo', pattern: '加微信' },
  { category: 'promo', pattern: '关注公众号' },
  { category: 'promo', pattern: 'bootcamp' }, { category: 'promo', pattern: 'join now' }, { category: 'promo', pattern: 'limited time' },
  { category: 'promo', pattern: 'sponsored' }, { category: 'promo', pattern: 'coupon' }, { category: 'promo', pattern: 'enroll' },
  { category: 'promo', pattern: 'pre-order' }, { category: 'promo', pattern: 'preorder' }, { category: 'promo', pattern: 'discount' },
  { category: 'promo', pattern: 'affiliate' },
]

function classifyNoise(signal, blocked) {
  const author = (signal && signal.author) || ''
  const blockedList = Array.isArray(blocked) ? blocked : []
  const text = String(((signal && signal.title) || '') + ' ' + ((signal && signal.insight) || '') + ' ' + author).toLowerCase()
  const hits = { noise: [], promo: [] }
  for (const rule of NOISE_RULES) {
    if (text.indexOf(rule.pattern) !== -1) hits[rule.category].push(rule.pattern)
  }
  let level
  let score
  if (blockedList.indexOf(author) !== -1 || hits.noise.length > 0) {
    level = 'noise'; score = 75
    if (blockedList.indexOf(author) !== -1) hits.noise.unshift('来源已屏蔽')
  } else if (hits.promo.length > 0) { level = 'promo'; score = 35 }
  else { level = 'clean'; score = 0 }
  return { level, score, reasons: hits.noise.concat(hits.promo).slice(0, 6) }
}

function scoreSignal(signal, noise) {
  const base = noise.level === 'clean' ? 70 : noise.level === 'promo' ? 45 : 10
  const insight = String((signal && signal.insight) || '')
  const substance = insight.length >= 200 ? 30 : insight.length >= 100 ? 20 : insight.length >= 40 ? 10 : 0
  return Math.min(100, base + substance)
}

// ------------------------------------------------------------------ config

const INTERVAL_MINUTES = 60

function defaultConfig() {
  return {
    enabled: true,
    intervalMinutes: INTERVAL_MINUTES,
    topics: DEFAULT_TOPICS.slice(),
    sources: DEFAULT_SOURCES.map((s) => ({ ...s })),
  }
}

// ------------------------------------------------------------------ paths

function resolveProjectDir(ctx) {
  try {
    const agents = typeof ctx.get === 'function' ? ctx.get('agents') : undefined
    const agent = agents !== null && agents !== undefined && typeof agents.currentInitiator === 'function'
      ? agents.currentInitiator()
      : undefined
    const cwd = agent !== null && agent !== undefined ? agent.session?.header?.cwd : undefined
    if (typeof cwd === 'string' && cwd !== '') return cwd
  } catch (error) { /* fall through */ }
  try {
    const directory = typeof ctx.get === 'function' ? ctx.get('workingDirectory') : undefined
    if (directory !== null && directory !== undefined && typeof directory.defaultDirectory === 'string' && directory.defaultDirectory !== '') {
      return directory.defaultDirectory
    }
  } catch (error) { /* fall through */ }
  return process.cwd()
}

function statePath(projectDir) {
  return resolve(projectDir, STATE_DIR, STATE_FILE)
}

// ------------------------------------------------------------------ state

function emptyState(topics, sources) {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    lastFetchAt: null,
    lastFetchError: '',
    topics: topics.slice(),
    sources: sources.map((s) => ({ ...s })),
    signals: SEED_SIGNALS.map((s) => ({ ...s, id: randomUUID(), fetchedAt: null })),
    blockedSources: [],
    sourceStatus: {},
  }
}

function readState(projectDir) {
  const path = statePath(projectDir)
  try {
    if (existsSync(path)) {
      const parsed = JSON.parse(readFileSync(path, 'utf8'))
      if (parsed !== null && typeof parsed === 'object') return parsed
    }
  } catch (error) { /* fall through to a fresh state */ }
  return null
}

function writeState(projectDir, state) {
  const dir = resolve(projectDir, STATE_DIR)
  try { mkdirSync(dir, { recursive: true }) } catch (error) { /* ignore */ }
  state.updatedAt = new Date().toISOString()
  writeFileSync(statePath(projectDir), JSON.stringify(state, null, 2), 'utf8')
  return state
}

function ensureState(ctx, config) {
  const projectDir = resolveProjectDir(ctx)
  let state = readState(projectDir)
  if (state === null) {
    state = emptyState(config.topics, config.sources)
    state = writeState(projectDir, state)
  }
  return { projectDir, state }
}

// ------------------------------------------------------------------ fetch / parse

function stripTags(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function firstMatch(text, re) {
  const match = text.match(re)
  return match === null ? '' : match[1]
}

function parseFeed(xml, source) {
  const blocks = []
  const itemBlocks = String(xml).match(/<item[\s>][\s\S]*?<\/item>/gi)
  const entryBlocks = String(xml).match(/<entry[\s>][\s\S]*?<\/entry>/gi)
  if (itemBlocks !== null) blocks.push(...itemBlocks)
  if (entryBlocks !== null) blocks.push(...entryBlocks)

  const items = []
  for (const block of blocks) {
    const title = stripTags(firstMatch(block, /<title[^>]*>([\s\S]*?)<\/title>/i))
    let link = firstMatch(block, /<link[^>]*href="([^"]+)"/i) || firstMatch(block, /<link[^>]*>([\s\S]*?)<\/link>/i) || firstMatch(block, /<guid[^>]*>([\s\S]*?)<\/guid>/i)
    const date = firstMatch(block, /<pubDate>([\s\S]*?)<\/pubDate>/i) || firstMatch(block, /<updated>([\s\S]*?)<\/updated>/i) || firstMatch(block, /<published>([\s\S]*?)<\/published>/i)
    const description = stripTags(firstMatch(block, /<description[^>]*>([\s\S]*?)<\/description>/i) || firstMatch(block, /<summary[^>]*>([\s\S]*?)<\/summary>/i) || firstMatch(block, /<content[^>]*>([\s\S]*?)<\/content>/i))
    link = stripTags(link)
    if (title === '' && link === '') continue
    items.push({
      title: title === '' ? '（无标题）' : title,
      url: link,
      date: stripTags(date),
      insight: description.slice(0, 280),
      author: source.name,
      topic: source.topic,
    })
  }
  return items
}

async function fetchFeed(url) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { 'user-agent': 'info-radar/1.0 (+harness)', accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' } })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    return await res.text()
  } finally {
    clearTimeout(timer)
  }
}

function mergeSignals(currentSignals, fetchedItems) {
  const known = new Set(currentSignals.map((s) => (s.url || '').trim()).filter((u) => u !== ''))
  const added = []
  for (const item of fetchedItems) {
    const key = (item.url || '').trim()
    if (key === '' || known.has(key)) continue
    known.add(key)
    added.push({ ...item, id: randomUUID(), fetchedAt: new Date().toISOString() })
  }
  return added.concat(currentSignals).slice(0, MAX_SIGNALS)
}

// ------------------------------------------------------------------ deep dive

async function deepDive(ctx, sessionId, signal) {
  const controller = typeof ctx.get === 'function' ? ctx.get('sessionController') : undefined
  if (controller === undefined || typeof controller.prompt !== 'function') {
    return { ok: false, error: '当前部署没有 session 控制器，无法唤醒 Agent。' }
  }
  const text = [
    '深挖这条「信息雷达」信号：',
    '',
    '标题：' + (signal.title || ''),
    '来源：' + (signal.author || ''),
    '日期：' + (signal.date || ''),
    '主题：' + (signal.topic || ''),
    '摘要：' + (signal.insight || ''),
    '链接：' + (signal.url || ''),
    '',
    '请帮我：1) 提取原文与核心思路；2) 探索类似观点与相关文章；3) 给出可执行的洞察。',
  ].join('\n')
  await controller.prompt(
    { sessionId, requestId: randomUUID(), content: [{ type: 'text', text }] },
    new AbortController().signal,
  )
  return { ok: true, message: '已把该信号交给 Agent 深挖。' }
}

// ------------------------------------------------------------------ routes

function sendJson(response, statusCode, value) {
  if (response.headersSent) {
    response.end()
    return
  }
  response.statusCode = statusCode
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.setHeader('x-content-type-options', 'nosniff')
  response.end(JSON.stringify(value))
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let settled = false
    request.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        settled = true
        request.resume()
        const error = new Error('请求体超过上限')
        error.statusCode = 413
        reject(error)
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      if (settled) return
      const raw = Buffer.concat(chunks).toString('utf8')
      if (raw.trim() === '') { resolve({}); return }
      try {
        const parsed = JSON.parse(raw)
        resolve(parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {})
      } catch (error) {
        settled = true
        reject(error)
      }
    })
    request.on('error', (error) => {
      if (settled) return
      settled = true
      reject(error)
    })
  })
}

function publicState(state) {
  const blocked = Array.isArray(state.blockedSources) ? state.blockedSources : []
  const signals = (Array.isArray(state.signals) ? state.signals : []).map((s) => {
    const noise = s.noise || classifyNoise(s, blocked)
    return { ...s, noise, score: scoreSignal(s, noise) }
  })
  signals.sort((a, b) => b.score - a.score)
  return {
    ok: true,
    updatedAt: state.updatedAt || '',
    lastFetchAt: state.lastFetchAt || null,
    lastFetchError: state.lastFetchError || '',
    topics: Array.isArray(state.topics) ? state.topics : [],
    sources: Array.isArray(state.sources) ? state.sources : [],
    signals,
    library: SOURCE_LIBRARY,
    blockedSources: blocked,
    sourceStatus: state.sourceStatus !== null && typeof state.sourceStatus === 'object' ? state.sourceStatus : {},
  }
}

function createRouteHandler(ctx, config) {
  return async function handle(request, response) {
    let pathname = '/'
    try {
      pathname = new URL(String(request?.url ?? '/'), 'http://info-radar.local').pathname
    } catch (error) { /* use '/' */ }
    const method = String(request?.method ?? 'GET').toUpperCase()

    const projectDir = resolveProjectDir(ctx)
    let state = readState(projectDir)
    if (state === null) state = writeState(projectDir, emptyState(config.topics, config.sources))

    try {
      if (pathname === ROUTE_PREFIX + '/state' && (method === 'GET' || method === 'HEAD')) {
        sendJson(response, 200, publicState(state))
        return
      }

      if (pathname === ROUTE_PREFIX + '/refresh' && method === 'POST') {
        state = await refreshOnce(ctx, config, projectDir, state)
        sendJson(response, 200, publicState(state))
        return
      }

      if (pathname === ROUTE_PREFIX + '/dig' && method === 'POST') {
        const body = await readJsonBody(request)
        const sessionId = typeof body.sessionId === 'string' ? body.sessionId : ''
        if (sessionId === '') { sendJson(response, 400, { ok: false, error: '缺少 sessionId（请先打开一个会话）。' }); return }
        const signal = body.signal !== null && typeof body.signal === 'object' ? body.signal : null
        if (signal === null) { sendJson(response, 400, { ok: false, error: '缺少信号。' }); return }
        const result = await deepDive(ctx, sessionId, signal)
        sendJson(response, result.ok === true ? 200 : 400, result)
        return
      }

      if (pathname === ROUTE_PREFIX + '/add-topic' && method === 'POST') {
        const body = await readJsonBody(request)
        const topic = String(body.topic || '').trim()
        if (topic === '') { sendJson(response, 400, { ok: false, error: '主题不能为空。' }); return }
        if (state.topics.indexOf(topic) === -1) state.topics.push(topic)
        state = writeState(projectDir, state)
        sendJson(response, 200, publicState(state))
        return
      }

      if (pathname === ROUTE_PREFIX + '/remove-topic' && method === 'POST') {
        const body = await readJsonBody(request)
        const topic = String(body.topic || '').trim()
        state.topics = state.topics.filter((t) => t !== topic)
        state = writeState(projectDir, state)
        sendJson(response, 200, publicState(state))
        return
      }

      if (pathname === ROUTE_PREFIX + '/add-source' && method === 'POST') {
        const body = await readJsonBody(request)
        const source = body.source !== null && typeof body.source === 'object' ? body.source : {}
        const name = String(source.name || '').trim()
        const url = String(source.url || '').trim()
        const topic = String(source.topic || '').trim()
        if (name === '' || url === '') { sendJson(response, 400, { ok: false, error: '来源需要 name 和 url。' }); return }
        if (!state.sources.some((s) => s.url === url)) state.sources.push({ name, url, topic: topic || state.topics[0] || '' })
        state = writeState(projectDir, state)
        sendJson(response, 200, publicState(state))
        return
      }

      if (pathname === ROUTE_PREFIX + '/remove-source' && method === 'POST') {
        const body = await readJsonBody(request)
        const url = String(body.url || '').trim()
        state.sources = state.sources.filter((s) => s.url !== url)
        state = writeState(projectDir, state)
        sendJson(response, 200, publicState(state))
        return
      }

      if (pathname === ROUTE_PREFIX + '/mark-noise' && method === 'POST') {
        const body = await readJsonBody(request)
        const author = String(body.author || '').trim()
        if (author === '') { sendJson(response, 400, { ok: false, error: '缺少来源。' }); return }
        if (!Array.isArray(state.blockedSources)) state.blockedSources = []
        if (state.blockedSources.indexOf(author) === -1) state.blockedSources.push(author)
        state = writeState(projectDir, state)
        sendJson(response, 200, publicState(state))
        return
      }

      if (pathname === ROUTE_PREFIX + '/unblock' && method === 'POST') {
        const body = await readJsonBody(request)
        const author = String(body.author || '').trim()
        state.blockedSources = (Array.isArray(state.blockedSources) ? state.blockedSources : []).filter((a) => a !== author)
        state = writeState(projectDir, state)
        sendJson(response, 200, publicState(state))
        return
      }

      sendJson(response, 404, { ok: false, error: '未知路由：' + method + ' ' + pathname })
    } catch (error) {
      const statusCode = error !== null && typeof error.statusCode === 'number' ? error.statusCode : 500
      sendJson(response, statusCode, { ok: false, error: error instanceof Error ? error.message : String(error) })
    }
  }
}

async function refreshOnce(ctx, config, projectDir, state) {
  const fetched = []
  const errors = []
  if (state.sourceStatus === null || typeof state.sourceStatus !== 'object') state.sourceStatus = {}
  for (const source of state.sources) {
    try {
      const xml = await fetchFeed(source.url)
      const items = parseFeed(xml, source)
      fetched.push(...items)
      state.sourceStatus[source.url] = { lastFetchAt: new Date().toISOString(), ok: true, itemCount: items.length, error: '' }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      errors.push(source.name + '：' + message)
      state.sourceStatus[source.url] = { lastFetchAt: new Date().toISOString(), ok: false, itemCount: 0, error: message }
    }
  }
  const merged = mergeSignals(state.signals, fetched)
  state.signals = merged
  state.lastFetchAt = new Date().toISOString()
  state.lastFetchError = errors.length > 0 ? errors.join('；') : ''
  return writeState(projectDir, state)
}

// ------------------------------------------------------------------ tool

function radarToolDefinition(ctx, config) {
  return {
    name: 'info_radar',
    description:
      '信息雷达：查看监控主题/信号与来源，触发一次 RSS 抓取刷新，或增删主题与来源。' +
      '数据持久化在项目目录 .info-radar/state.json。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['state', 'refresh', 'add_topic', 'remove_topic', 'add_source', 'remove_source'], description: '操作；默认 state' },
        topic: { type: 'string', description: 'add_topic / remove_topic 的主题' },
        source: {
          type: 'object',
          properties: {
            name: { type: 'string', description: '来源名称，例如 Dan Koe RSS' },
            url: { type: 'string', description: 'RSS/Atom 地址' },
            topic: { type: 'string', description: '归属主题' },
          },
          additionalProperties: false,
          description: 'add_source 的来源',
        },
        url: { type: 'string', description: 'remove_source 的来源 url' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: JSON.stringify(value, null, 2) }]
      },
    },
    async execute(args) {
      const options = args !== null && typeof args === 'object' ? args : {}
      const action = typeof options.action === 'string' ? options.action : 'state'
      try {
        const projectDir = resolveProjectDir(ctx)
        let state = readState(projectDir)
        if (state === null) state = writeState(projectDir, emptyState(config.topics, config.sources))

        if (action === 'state') return publicState(state)
        if (action === 'refresh') {
          state = await refreshOnce(ctx, config, projectDir, state)
          return publicState(state)
        }
        if (action === 'add_topic') {
          const topic = String(options.topic || '').trim()
          if (topic === '') return { ok: false, error: '主题不能为空。' }
          if (state.topics.indexOf(topic) === -1) state.topics.push(topic)
          return publicState(writeState(projectDir, state))
        }
        if (action === 'remove_topic') {
          const topic = String(options.topic || '').trim()
          state.topics = state.topics.filter((t) => t !== topic)
          return publicState(writeState(projectDir, state))
        }
        if (action === 'add_source') {
          const source = options.source !== null && typeof options.source === 'object' ? options.source : {}
          const name = String(source.name || '').trim()
          const url = String(source.url || '').trim()
          const topic = String(source.topic || '').trim()
          if (name === '' || url === '') return { ok: false, error: '来源需要 name 和 url。' }
          if (!state.sources.some((s) => s.url === url)) state.sources.push({ name, url, topic: topic || state.topics[0] || '' })
          return publicState(writeState(projectDir, state))
        }
        if (action === 'remove_source') {
          const url = String(options.url || '').trim()
          state.sources = state.sources.filter((s) => s.url !== url)
          return publicState(writeState(projectDir, state))
        }
        return { ok: false, error: '未知 action：' + action }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

// ------------------------------------------------------------------ apply

export function apply(ctx) {
  const cfg = defaultConfig()

  try {
    ctx.effect(() => ctx.tools.register(radarToolDefinition(ctx, cfg)), 'info-radar: tool info_radar')
  } catch (error) { /* non-fatal */ }

  if (cfg.enabled) {
    ctx.effect(() => {
      const ms = cfg.intervalMinutes * 60 * 1000
      const timer = setInterval(() => {
        try {
          const projectDir = resolveProjectDir(ctx)
          let state = readState(projectDir)
          if (state === null) state = writeState(projectDir, emptyState(cfg.topics, cfg.sources))
          refreshOnce(ctx, cfg, projectDir, state).catch(() => {})
        } catch (error) { /* ignore interval failures */ }
      }, ms)
      return () => clearInterval(timer)
    }, 'info-radar: interval refresh')
  }

  ctx.inject(['webServer'], (webCtx) => {
    try {
      const handler = createRouteHandler(ctx, cfg)
      webCtx.effect(() => webCtx.webServer.register({ kind: 'prefix', path: ROUTE_PREFIX, handler }), 'info-radar: web routes')
    } catch (error) { /* headless profile: no web server */ }
  })
}

export const __internals = { parseFeed, stripTags, mergeSignals, defaultConfig, classifyNoise, scoreSignal, SOURCE_LIBRARY }
