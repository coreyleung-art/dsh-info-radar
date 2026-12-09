window.__ModuleLoader__.load({
  id: 'dsh-info-radar',
  factory(require) {
    'use strict'
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback } = React

    const NS = 'infoRadar'
    const PANEL_ID = 'info-radar'
    const STATE_URL = '/info-radar/state'
    const REFRESH_URL = '/info-radar/refresh'
    const DIG_URL = '/info-radar/dig'
    const ADD_TOPIC_URL = '/info-radar/add-topic'
    const REMOVE_TOPIC_URL = '/info-radar/remove-topic'
    const ADD_SOURCE_URL = '/info-radar/add-source'
    const REMOVE_SOURCE_URL = '/info-radar/remove-source'
    const MARK_NOISE_URL = '/info-radar/mark-noise'
    const UNBLOCK_URL = '/info-radar/unblock'

    // 只消费宿主语义令牌，明暗自适应。
    const C = {
      bg: 'var(--dsw-alias-bg-base, #ffffff)',
      layer: 'var(--dsw-alias-bg-layer-1, #f7f7f8)',
      layer2: 'var(--dsw-alias-bg-layer-2, #ffffff)',
      overlay: 'var(--dsw-alias-bg-overlay, #ffffff)',
      border: 'var(--dsw-alias-border-l1, rgba(0,0,0,0.08))',
      border2: 'var(--dsw-alias-border-l2, rgba(0,0,0,0.16))',
      text: 'var(--dsw-alias-label-primary, #1a1a1a)',
      text2: 'var(--dsw-alias-label-secondary, #6b6b6b)',
      brand: 'var(--dsw-alias-brand-primary, #4d6bfe)',
      ok: 'var(--dsw-alias-state-success-primary, #17a673)',
      warn: 'var(--dsw-alias-state-warn-primary, #b7791f)',
      err: 'var(--dsw-alias-state-error-primary, #d64545)',
      idle: 'var(--dsw-alias-state-idle-primary, #8a8a8a)',
    }

    const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'

    const ZH = {
      'nav.title': '信息雷达',
      'panel.kicker': 'INFO RADAR',
      'panel.title': '信息雷达',
      'panel.subtitle': '监控 AI 一人企业、注意力经济与创作者经济赛道；定时抓取 RSS，点信号即可让 Agent 深挖。',
      'panel.refresh': '立即刷新',
      'panel.refreshing': '刷新中…',
      'panel.monitoring': '监控中',
      'panel.status': '{topics} 主题 · {signals} 信号 · {sources} 来源',
      'panel.lastFetch': '最近抓取 {time}',
      'panel.never': '尚未抓取',
      'panel.fetchError': '抓取失败：{error}',
      'tab.signals': '信号流',
      'tab.sources': '信息来源管理器',
      'section.topics': '主题',
      'section.signals': '信号',
      'section.sources': '来源',
      'section.register': '登记来源',
      'topic.addPlaceholder': '添加主题，回车确认',
      'topic.remove': '移除主题',
      'topic.all': '全部',
      'topic.manage': '管理',
      'topic.done': '完成',
      'signal.dig': '让 Agent 深挖',
      'signal.digging': '提交中…',
      'signal.digDone': '已交给 Agent 深挖',
      'signal.open': '打开原文',
      'signal.needSession': '请先打开一个会话',
      'signal.empty': '还没有信号',
      'signal.emptyHint': '点击右上角「立即刷新」抓取 RSS，或先登记一个来源。',
      'source.name': '名称',
      'source.url': 'RSS 地址',
      'source.topic': '主题',
      'source.register': '登记',
      'source.remove': '删除来源',
      'source.empty': '还没有登记来源',
      'source.emptyHint': '在上方登记一个 RSS 来源，信号雷达就会开始抓取它。',
      'source.count': '{n} 个来源',
      'common.loading': '加载中…',
      'common.retry': '重试',
      'toast.refreshed': '已刷新',
      'toast.registered': '已登记来源',
      'toast.removed': '已删除',
      'toast.failed': '操作失败',
      'toast.loadFailed': '读取状态失败',
      'filter.label': '噪音过滤',
      'filter.soft': '过滤噪音',
      'filter.strict': '严格',
      'filter.off': '全部',
      'filter.hidden': '已隐藏 {n} 条',
      'noise.badge.noise': '噪音',
      'noise.badge.promo': '推广',
      'source.library': '推荐来源库',
      'source.libraryHint': '同方向精选源，一键添加',
      'source.add': '添加',
      'source.added': '已添加',
      'signal.score': '质量 {score}',
      'signal.markNoise': '标记噪音',
      'signal.marked': '已屏蔽',
      'blocked.title': '已屏蔽来源',
      'blocked.unblock': '解除屏蔽',
      'source.status.ok': '正常',
      'source.status.err': '抓取失败',
      'source.status.never': '未抓取',
    }

    const EN = {
      'nav.title': 'Info radar',
      'panel.kicker': 'INFO RADAR',
      'panel.title': 'Info radar',
      'panel.subtitle': 'Tracks the AI one-person-business, attention-economy and creator-economy track; fetches RSS and hands a signal to the Agent.',
      'panel.refresh': 'Refresh',
      'panel.refreshing': 'Refreshing…',
      'panel.monitoring': 'Monitoring',
      'panel.status': '{topics} topics · {signals} signals · {sources} sources',
      'panel.lastFetch': 'Fetched {time}',
      'panel.never': 'Not fetched yet',
      'panel.fetchError': 'Fetch error: {error}',
      'tab.signals': 'Signals',
      'tab.sources': 'Source manager',
      'section.topics': 'Topics',
      'section.signals': 'Signals',
      'section.sources': 'Sources',
      'section.register': 'Register source',
      'topic.addPlaceholder': 'Add a topic, Enter to confirm',
      'topic.remove': 'Remove topic',
      'topic.all': 'All',
      'topic.manage': 'Manage',
      'topic.done': 'Done',
      'signal.dig': 'Dig with Agent',
      'signal.digging': 'Submitting…',
      'signal.digDone': 'Handed to the Agent',
      'signal.open': 'Open',
      'signal.needSession': 'Open a session first',
      'signal.empty': 'No signals yet',
      'signal.emptyHint': 'Refresh to fetch RSS, or register a source first.',
      'source.name': 'Name',
      'source.url': 'RSS URL',
      'source.topic': 'Topic',
      'source.register': 'Register',
      'source.remove': 'Remove source',
      'source.empty': 'No sources registered',
      'source.emptyHint': 'Register an RSS source above and the radar will start fetching it.',
      'source.count': '{n} sources',
      'common.loading': 'Loading…',
      'common.retry': 'Retry',
      'toast.refreshed': 'Refreshed',
      'toast.registered': 'Source registered',
      'toast.removed': 'Removed',
      'toast.failed': 'Operation failed',
      'toast.loadFailed': 'Could not load state',
      'filter.label': 'Noise filter',
      'filter.soft': 'Filter noise',
      'filter.strict': 'Strict',
      'filter.off': 'All',
      'filter.hidden': '{n} hidden',
      'noise.badge.noise': 'Noise',
      'noise.badge.promo': 'Promo',
      'source.library': 'Recommended sources',
      'source.libraryHint': 'Curated feeds in a similar direction',
      'source.add': 'Add',
      'source.added': 'Added',
      'signal.score': 'Quality {score}',
      'signal.markNoise': 'Mark noise',
      'signal.marked': 'Blocked',
      'blocked.title': 'Blocked sources',
      'blocked.unblock': 'Unblock',
      'source.status.ok': 'OK',
      'source.status.err': 'Failed',
      'source.status.never': 'Not fetched',
    }

    function fmt(template, vars) {
      return String(template || '').replace(/\{(\w+)\}/g, function (_m, key) { return vars[key] === undefined ? '' : String(vars[key]) })
    }

    function RadarIcon(props) {
      const size = props && props.size ? props.size : 24
      const active = props && props.active
      const accent = C.brand
      const faint = active ? C.brand : C.text2
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true, focusable: 'false', style: { display: 'block' } },
        h('circle', { cx: 12, cy: 12, r: 9, fill: 'none', stroke: faint, strokeWidth: 1.5 }),
        h('circle', { cx: 12, cy: 12, r: 5, fill: 'none', stroke: accent, strokeWidth: 1, opacity: 0.8 }),
        h('circle', { cx: 12, cy: 12, r: 1.6, fill: accent }),
        h('path', { d: 'M12 12 L19 5', stroke: accent, strokeWidth: 1.5, strokeLinecap: 'round' }),
      )
    }

    const ICON_PATHS = {
      refresh: 'M20 11a8 8 0 1 0-2.4 6.4M20 5v6h-6',
      external: 'M14 4h6v6M20 4l-9 9M19 14v5H5V5h5',
      arrow: 'M5 12h14m0 0-5-5m5 5-5 5',
      spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8',
    }

    function Icon(props) {
      const name = props.name
      const size = props.size === undefined ? 14 : props.size
      const d = ICON_PATHS[name] === undefined ? ICON_PATHS.spark : ICON_PATHS[name]
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: 'false',
        style: { flex: '0 0 auto', display: 'block' },
      }, h('path', { d: d }))
    }

    const S = {
      root: { height: '100%', overflowY: 'auto', padding: '24px 28px 40px', background: C.bg, color: C.text, fontFamily: 'inherit', boxSizing: 'border-box' },
      inner: { maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 },
      head: { display: 'flex', flexDirection: 'column', gap: 6 },
      kicker: { margin: 0, fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', color: C.text2, textTransform: 'uppercase' },
      titleRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
      title: { margin: 0, fontSize: 20, fontWeight: 700, lineHeight: 1.3 },
      subtitle: { margin: 0, fontSize: 13, color: C.text2, lineHeight: 1.55, maxWidth: '62ch' },
      statusRow: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
      status: { display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px', borderRadius: 999, fontSize: 12, color: C.text2, background: C.layer, border: '1px solid ' + C.border },
      dot: { width: 8, height: 8, borderRadius: '50%', background: C.ok, flexShrink: 0, boxShadow: '0 0 0 3px ' + 'var(--dsw-alias-bg-layer-1, #f7f7f8)' },
      fetchMeta: { margin: 0, fontSize: 12, color: C.text2 },
      errText: { margin: 0, fontSize: 12, color: C.err, lineHeight: 1.5 },
      toast: { margin: 0, fontSize: 12, color: C.ok },
      btn: { display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid ' + C.border, background: C.layer, color: C.text, borderRadius: 8, padding: '6px 12px', fontSize: 12.5, fontWeight: 500, font: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' },
      btnPrimary: { display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid ' + C.brand, background: C.brand, color: '#ffffff', borderRadius: 8, padding: '6px 12px', fontSize: 12.5, fontWeight: 500, font: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' },
      iconBtn: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: '1px solid ' + C.border, background: 'transparent', color: C.text2, borderRadius: 6, width: 26, height: 26, cursor: 'pointer', font: 'inherit', fontSize: 14, padding: 0, lineHeight: 1 },
      tabs: { display: 'flex', gap: 4, padding: 3, background: C.layer, border: '1px solid ' + C.border, borderRadius: 10, alignSelf: 'flex-start' },
      tab: function (active) { return { display: 'inline-flex', alignItems: 'center', gap: 6, border: 'none', background: active ? C.layer2 : 'transparent', color: active ? C.text : C.text2, borderRadius: 7, padding: '6px 12px', fontSize: 12.5, fontWeight: active ? 600 : 500, font: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap', boxShadow: active ? '0 1px 2px rgba(0,0,0,0.06)' : 'none' } },
      badge: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 18, height: 18, padding: '0 5px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: C.layer2, color: C.text2, border: '1px solid ' + C.border },
      sectionHead: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginTop: 4 },
      sectionTitle: { margin: 0, fontSize: 13, fontWeight: 600, color: C.text2 },
      sectionCount: { margin: 0, fontSize: 12, color: C.text2 },
      chips: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
      chip: function (active) { return { display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 999, fontSize: 12, cursor: 'pointer', border: '1px solid ' + (active ? C.brand : C.border), color: active ? C.brand : C.text2, background: active ? C.layer2 : 'transparent', font: 'inherit' } },
      chipX: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginLeft: 4, width: 16, height: 16, borderRadius: '50%', border: 'none', background: 'transparent', color: 'currentColor', opacity: 0.65, cursor: 'pointer', font: 'inherit', fontSize: 12, padding: 0, lineHeight: 1 },
      manageBtn: { border: 'none', background: 'transparent', color: C.text2, font: 'inherit', fontSize: 12, cursor: 'pointer', padding: 0, textDecoration: 'underline', textUnderlineOffset: 2 },
      input: { border: '1px solid ' + C.border, borderRadius: 8, background: C.layer2, color: C.text, font: 'inherit', fontSize: 12, padding: '7px 10px', boxSizing: 'border-box', width: '100%' },
      list: { display: 'flex', flexDirection: 'column', gap: 10 },
      card: { padding: '14px 16px', borderRadius: 12, background: C.layer, border: '1px solid ' + C.border, display: 'flex', flexDirection: 'column', gap: 6 },
      cardHead: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 },
      cardTitle: { margin: 0, fontSize: 14, fontWeight: 600, lineHeight: 1.4, color: C.text, textDecoration: 'none' },
      cardMeta: { margin: 0, fontSize: 12, color: C.text2, whiteSpace: 'nowrap' },
      insight: { margin: 0, fontSize: 13, lineHeight: 1.6, color: C.text2 },
      cardFoot: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
      tag: { fontSize: 11, padding: '2px 8px', borderRadius: 6, background: C.layer2, color: C.brand, border: '1px solid ' + C.border },
      digBtn: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: C.brand, textDecoration: 'none', background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit' },
      open: { fontSize: 12, color: C.brand, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 },
      sourceRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, background: C.layer, border: '1px solid ' + C.border },
      sourceInfo: { flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 },
      sourceName: { margin: 0, fontSize: 13, fontWeight: 500, color: C.text, display: 'flex', alignItems: 'center', gap: 8 },
      sourceUrl: { margin: 0, fontSize: 11.5, color: C.text2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: MONO },
      empty: { display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start', padding: '20px 16px', borderRadius: 12, border: '1px dashed ' + C.border2, background: 'transparent' },
      emptyTitle: { margin: 0, fontSize: 13.5, fontWeight: 600, color: C.text },
      emptyHint: { margin: 0, fontSize: 12.5, color: C.text2, lineHeight: 1.55 },
      form: { display: 'flex', flexDirection: 'column', gap: 10, padding: '14px 16px', borderRadius: 12, background: C.layer, border: '1px solid ' + C.border },
      formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 10, alignItems: 'end' },
      field: { display: 'flex', flexDirection: 'column', gap: 5 },
      fieldLabel: { margin: 0, fontSize: 11.5, fontWeight: 500, color: C.text2 },
      noiseBadge: function (level) { return { fontSize: 11, padding: '2px 8px', borderRadius: 6, border: '1px solid ' + (level === 'noise' ? C.err : C.warn), color: level === 'noise' ? C.err : C.warn, fontWeight: 600, background: 'transparent' } },
      filterRow: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
      filterLabel: { margin: 0, fontSize: 12, fontWeight: 500, color: C.text2 },
      filterSeg: { display: 'inline-flex', gap: 2, padding: 2, background: C.layer, border: '1px solid ' + C.border, borderRadius: 8 },
      filterSegBtn: function (active) { return { border: 'none', background: active ? C.layer2 : 'transparent', color: active ? C.text : C.text2, borderRadius: 6, padding: '4px 10px', fontSize: 12, fontWeight: active ? 600 : 500, font: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' } },
      filterCount: { margin: 0, fontSize: 12, color: C.text2 },
      scoreDot: function (score) { const color = score >= 70 ? C.ok : score >= 40 ? C.warn : C.err; return { width: 7, height: 7, borderRadius: '50%', background: color, flexShrink: 0 } },
      scoreText: { fontSize: 11.5, color: C.text2, fontWeight: 500 },
      markBtn: { display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11.5, color: C.text2, background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit' },
      markedText: { fontSize: 11.5, color: C.err, fontWeight: 500 },
      statusDot: function (status) { const color = status && status.ok ? C.ok : status && status.ok === false ? C.err : C.idle; return { width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 } },
      // 无障碍：键盘焦点可见 + reduced-motion 降级，经类作用域注入。
      focusCss: '.dsh-ir :focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}@media (prefers-reduced-motion:reduce){.dsh-ir *,.dsh-ir *::before,.dsh-ir *::after{transition:none!important;animation:none!important}}',
    }

    function Panel(props) {
      const t = props.t
      const getSessionId = props.getSessionId
      const [data, setData] = useState({ topics: [], sources: [], signals: [], library: [], blockedSources: [], sourceStatus: {}, lastFetchAt: null, lastFetchError: '' })
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState(false)
      const [refreshing, setRefreshing] = useState(false)
      const [digging, setDigging] = useState(null)
      const [toast, setToast] = useState('')
      const [tab, setTab] = useState('signals')
      const [activeTopic, setActiveTopic] = useState(null)
      const [noiseFilter, setNoiseFilter] = useState('soft')
      const [manageTopics, setManageTopics] = useState(false)
      const [newTopic, setNewTopic] = useState('')
      const [newSource, setNewSource] = useState({ name: '', url: '', topic: '' })

      function applyState(value) {
        if (value && value.ok) {
          setData({ topics: value.topics || [], sources: value.sources || [], signals: value.signals || [], library: value.library || [], blockedSources: value.blockedSources || [], sourceStatus: value.sourceStatus || {}, lastFetchAt: value.lastFetchAt, lastFetchError: value.lastFetchError })
        }
      }

      const load = useCallback(function () {
        fetch(STATE_URL, { headers: { accept: 'application/json' }, cache: 'no-store' })
          .then(function (r) { return r.json() })
          .then(function (value) { applyState(value); setLoadError(false) })
          .catch(function () { setLoadError(true) })
          .finally(function () { setLoading(false) })
      }, [])

      useEffect(function () { load() }, [load])

      function showToast(text) {
        setToast(text)
        setTimeout(function () { setToast('') }, 3200)
      }

      function post(url, body) {
        return fetch(url, {
          method: 'POST',
          headers: { accept: 'application/json', 'content-type': 'application/json' },
          body: JSON.stringify(body || {}),
        }).then(function (r) { return r.json() })
      }

      function onRefresh() {
        setRefreshing(true)
        post(REFRESH_URL).then(function (value) {
          setRefreshing(false)
          if (value && value.ok) { applyState(value); showToast(t('toast.refreshed')) }
          else showToast(t('toast.failed') + (value && value.error ? '：' + value.error : ''))
        }).catch(function () { setRefreshing(false); showToast(t('toast.failed')) })
      }

      function onDig(signal) {
        const sessionId = getSessionId()
        if (!sessionId) { showToast(t('signal.needSession')); return }
        setDigging(signal.id)
        post(DIG_URL, { sessionId: sessionId, signal: signal }).then(function (value) {
          setDigging(null)
          showToast(value && value.ok ? t('signal.digDone') : t('toast.failed') + (value && value.error ? '：' + value.error : ''))
        }).catch(function () { setDigging(null); showToast(t('toast.failed')) })
      }

      function onAddTopic() {
        const topic = newTopic.trim()
        if (!topic) return
        post(ADD_TOPIC_URL, { topic: topic }).then(function (value) { applyState(value); setNewTopic('') }).catch(function () {})
      }

      function onRemoveTopic(topic) {
        post(REMOVE_TOPIC_URL, { topic: topic }).then(applyState).catch(function () {})
      }

      function addSource(source) {
        return post(ADD_SOURCE_URL, { source: source }).then(function (value) {
          applyState(value); showToast(t('toast.registered'))
        })
      }

      function onRegisterSource() {
        const source = { name: newSource.name.trim(), url: newSource.url.trim(), topic: newSource.topic.trim() || (data.topics[0] || '') }
        if (!source.name || !source.url) return
        addSource(source).then(function () { setNewSource({ name: '', url: '', topic: '' }) }).catch(function () {})
      }

      function onRemoveSource(url) {
        post(REMOVE_SOURCE_URL, { url: url }).then(function (value) { applyState(value); showToast(t('toast.removed')) }).catch(function () {})
      }

      function onMarkNoise(signal) {
        post(MARK_NOISE_URL, { author: signal.author }).then(applyState).catch(function () {})
      }

      function onUnblock(author) {
        post(UNBLOCK_URL, { author: author }).then(applyState).catch(function () {})
      }

      function passesNoise(signal, mode) {
        const level = signal.noise && signal.noise.level ? signal.noise.level : 'clean'
        if (mode === 'off') return true
        if (mode === 'strict') return level === 'clean'
        return level !== 'noise'
      }
      const inTopic = data.signals.filter(function (s) { return activeTopic === null || s.topic === activeTopic })
      const shown = inTopic.filter(function (s) { return passesNoise(s, noiseFilter) })
      const hiddenCount = inTopic.length - shown.length
      const recommendedSources = (data.library || []).filter(function (src) { return !data.sources.some(function (s) { return s.url === src.url }) })
      const lastFetchLabel = data.lastFetchAt ? fmt(t('panel.lastFetch'), { time: new Date(data.lastFetchAt).toLocaleString() }) : t('panel.never')

      return h('div', { className: 'dsh-ir', style: S.root },
        h('style', null, S.focusCss),
        h('div', { style: S.inner },

          // 页头（始终可见）
          h('div', { style: S.head },
            h('p', { style: S.kicker }, t('panel.kicker')),
            h('div', { style: S.titleRow },
              h('h1', { style: S.title }, t('panel.title')),
              h('button', { type: 'button', style: S.btnPrimary, onClick: onRefresh, disabled: refreshing }, h(Icon, { name: 'refresh', size: 14 }), refreshing ? t('panel.refreshing') : t('panel.refresh')),
            ),
            h('p', { style: S.subtitle }, t('panel.subtitle')),
            h('div', { style: S.statusRow },
              h('div', { style: S.status },
                h('span', { style: S.dot }),
                h('span', null, t('panel.monitoring')),
                h('span', { style: { opacity: 0.7 } }, fmt(t('panel.status'), { topics: data.topics.length, signals: data.signals.length, sources: data.sources.length })),
              ),
              h('p', { style: S.fetchMeta }, lastFetchLabel),
            ),
            data.lastFetchError ? h('p', { style: S.errText }, fmt(t('panel.fetchError'), { error: data.lastFetchError })) : null,
            toast === '' ? null : h('p', { style: S.toast, role: 'status', 'aria-live': 'polite' }, toast),
          ),

          // Tab
          h('div', { role: 'tablist', 'aria-label': t('panel.title'), style: S.tabs },
            h('button', { type: 'button', role: 'tab', 'aria-selected': tab === 'signals', style: S.tab(tab === 'signals'), onClick: function () { setTab('signals') } }, t('tab.signals')),
            h('button', { type: 'button', role: 'tab', 'aria-selected': tab === 'sources', style: S.tab(tab === 'sources'), onClick: function () { setTab('sources') } }, t('tab.sources'), h('span', { style: S.badge }, String(data.sources.length))),
          ),

          tab === 'signals' ? h('div', { role: 'tabpanel', style: { display: 'flex', flexDirection: 'column', gap: 14 } },
            // 主题筛选（默认纯筛选，点「管理」才进入可删除模式，避免误删）
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
              h('div', { style: S.sectionHead },
                h('h2', { style: S.sectionTitle }, t('section.topics')),
                h('button', { type: 'button', style: S.manageBtn, 'aria-pressed': manageTopics, onClick: function () { setManageTopics(!manageTopics) } }, manageTopics ? t('topic.done') : t('topic.manage')),
              ),
              h('div', { style: S.chips },
                manageTopics
                  ? null
                  : h('button', { key: 'all', type: 'button', style: S.chip(activeTopic === null), onClick: function () { setActiveTopic(null) } }, t('topic.all')),
                data.topics.map(function (topic) {
                  if (manageTopics) {
                    return h('span', { key: topic, style: S.chip(false) },
                      h('span', null, topic),
                      h('button', { type: 'button', style: S.chipX, 'aria-label': t('topic.remove') + ' ' + topic, title: t('topic.remove'), onClick: function () { onRemoveTopic(topic) } }, '×'),
                    )
                  }
                  return h('button', { key: topic, type: 'button', style: S.chip(activeTopic === topic), onClick: function () { setActiveTopic(activeTopic === topic ? null : topic) } }, topic)
                }),
              ),
              h('div', { style: { display: 'flex', gap: 6 } },
                h('input', { type: 'text', value: newTopic, placeholder: t('topic.addPlaceholder'), 'aria-label': t('topic.addPlaceholder'), onChange: function (e) { setNewTopic(e.target.value) }, onKeyDown: function (e) { if (e.key === 'Enter') onAddTopic() }, style: Object.assign({}, S.input, { flex: '1 1 auto', maxWidth: 260 }) }),
                h('button', { type: 'button', style: S.btn, onClick: onAddTopic }, '+'),
              ),
            ),

            // 信号流
            h('div', { style: S.sectionHead },
              h('h2', { style: S.sectionTitle }, t('section.signals')),
              h('p', { style: S.sectionCount }, String(shown.length)),
            ),
            h('div', { style: S.filterRow },
              h('span', { style: S.filterLabel }, t('filter.label')),
              h('div', { role: 'group', 'aria-label': t('filter.label'), style: S.filterSeg },
                ['soft', 'strict', 'off'].map(function (mode) {
                  const label = mode === 'soft' ? t('filter.soft') : mode === 'strict' ? t('filter.strict') : t('filter.off')
                  return h('button', { key: mode, type: 'button', 'aria-pressed': noiseFilter === mode, style: S.filterSegBtn(noiseFilter === mode), onClick: function () { setNoiseFilter(mode) } }, label)
                }),
              ),
              hiddenCount > 0 && noiseFilter !== 'off' ? h('span', { style: S.filterCount }, fmt(t('filter.hidden'), { n: hiddenCount })) : null,
            ),
            loading
              ? h('p', { style: S.emptyHint }, t('common.loading'))
              : loadError
                ? h('div', { style: S.empty },
                    h('p', { style: S.emptyTitle }, t('toast.loadFailed')),
                    h('button', { type: 'button', style: S.btn, onClick: load }, t('common.retry')),
                  )
                : shown.length === 0
                  ? h('div', { style: S.empty },
                      h('p', { style: S.emptyTitle }, t('signal.empty')),
                      h('p', { style: S.emptyHint }, t('signal.emptyHint')),
                      h('button', { type: 'button', style: S.btn, onClick: onRefresh }, h(Icon, { name: 'refresh', size: 13 }), t('panel.refresh')),
                    )
                  : h('div', { style: S.list },
                      shown.map(function (signal) {
                        return h('div', { key: signal.id, style: S.card },
                          h('div', { style: S.cardHead },
                            h('a', { href: signal.url, target: '_blank', rel: 'noopener noreferrer', style: S.cardTitle }, signal.title),
                            h('p', { style: S.cardMeta }, (signal.author || '') + (signal.date ? ' · ' + signal.date : '')),
                          ),
                          h('p', { style: S.insight }, signal.insight || ''),
                          h('div', { style: S.cardFoot },
                            h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 8 } },
                              h('span', { style: S.scoreDot(signal.score), title: fmt(t('signal.score'), { score: signal.score }) }),
                              h('span', { style: S.scoreText }, fmt(t('signal.score'), { score: signal.score })),
                              h('span', { style: S.tag }, signal.topic || ''),
                              signal.noise && signal.noise.level !== 'clean' ? h('span', { style: S.noiseBadge(signal.noise.level), title: (signal.noise.reasons || []).join('、') }, signal.noise.level === 'noise' ? t('noise.badge.noise') : t('noise.badge.promo')) : null,
                            ),
                            h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 12 } },
                              data.blockedSources.indexOf(signal.author) !== -1
                                ? h('span', { style: S.markedText }, t('signal.marked'))
                                : h('button', { type: 'button', style: S.markBtn, onClick: function () { onMarkNoise(signal) } }, t('signal.markNoise')),
                              h('button', { type: 'button', style: S.digBtn, onClick: function () { onDig(signal) }, disabled: digging === signal.id }, h(Icon, { name: 'arrow', size: 13 }), digging === signal.id ? t('signal.digging') : t('signal.dig')),
                              h('a', { href: signal.url, target: '_blank', rel: 'noopener noreferrer', style: S.open }, t('signal.open'), h(Icon, { name: 'external', size: 12 })),
                            ),
                          ),
                        )
                      }),
                    ),
          ) : h('div', { role: 'tabpanel', style: { display: 'flex', flexDirection: 'column', gap: 14 } },
            // 信息来源管理器
            h('div', { style: S.form },
              h('div', { style: S.sectionHead },
                h('h2', { style: S.sectionTitle }, t('section.register')),
              ),
              h('div', { style: S.formGrid },
                h('div', { style: S.field },
                  h('label', { style: S.fieldLabel, htmlFor: 'dsh-ir-src-name' }, t('source.name')),
                  h('input', { id: 'dsh-ir-src-name', type: 'text', value: newSource.name, onChange: function (e) { setNewSource({ name: e.target.value, url: newSource.url, topic: newSource.topic }) }, style: S.input }),
                ),
                h('div', { style: S.field },
                  h('label', { style: S.fieldLabel, htmlFor: 'dsh-ir-src-url' }, t('source.url')),
                  h('input', { id: 'dsh-ir-src-url', type: 'text', placeholder: 'https://…/feed', value: newSource.url, onChange: function (e) { setNewSource({ name: newSource.name, url: e.target.value, topic: newSource.topic }) }, style: S.input }),
                ),
                h('div', { style: S.field },
                  h('label', { style: S.fieldLabel, htmlFor: 'dsh-ir-src-topic' }, t('source.topic')),
                  h('input', { id: 'dsh-ir-src-topic', type: 'text', placeholder: data.topics[0] || '', value: newSource.topic, onChange: function (e) { setNewSource({ name: newSource.name, url: newSource.url, topic: e.target.value }) }, style: S.input }),
                ),
                h('button', { type: 'button', style: Object.assign({}, S.btnPrimary, { height: 32 }), onClick: onRegisterSource }, t('source.register')),
              ),
            ),

            h('div', { style: S.sectionHead },
              h('h2', { style: S.sectionTitle }, t('section.sources')),
              h('p', { style: S.sectionCount }, fmt(t('source.count'), { n: data.sources.length })),
            ),
            data.sources.length === 0
              ? h('div', { style: S.empty },
                  h('p', { style: S.emptyTitle }, t('source.empty')),
                  h('p', { style: S.emptyHint }, t('source.emptyHint')),
                )
              : h('div', { style: S.list },
                  data.sources.map(function (source) {
                    const status = data.sourceStatus && data.sourceStatus[source.url]
                    return h('div', { key: source.url, style: S.sourceRow },
                      h('span', { style: S.statusDot(status), title: status && status.ok ? t('source.status.ok') : status && status.ok === false ? t('source.status.err') : t('source.status.never') }),
                      h('div', { style: S.sourceInfo },
                        h('p', { style: S.sourceName },
                          h('span', null, source.name),
                          source.topic ? h('span', { style: S.tag }, source.topic) : null,
                        ),
                        h('p', { style: S.sourceUrl, title: source.url }, source.url),
                      ),
                      h('button', { type: 'button', style: S.iconBtn, title: t('source.remove'), 'aria-label': t('source.remove') + ' ' + source.name, onClick: function () { onRemoveSource(source.url) } }, '×'),
                    )
                  }),
                ),

            data.blockedSources.length > 0 ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
              h('div', { style: S.sectionHead },
                h('h2', { style: S.sectionTitle }, t('blocked.title')),
              ),
              h('div', { style: S.chips },
                data.blockedSources.map(function (author) {
                  return h('span', { key: author, style: S.chip(false) },
                    h('span', null, author),
                    h('button', { type: 'button', style: S.chipX, 'aria-label': t('blocked.unblock') + ' ' + author, title: t('blocked.unblock'), onClick: function () { onUnblock(author) } }, '×'),
                  )
                }),
              ),
            ) : null,

            recommendedSources.length > 0 ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
              h('div', { style: S.sectionHead },
                h('h2', { style: S.sectionTitle }, t('source.library')),
                h('p', { style: S.sectionCount }, t('source.libraryHint')),
              ),
              h('div', { style: S.list },
                recommendedSources.map(function (src) {
                  return h('div', { key: src.url, style: S.sourceRow },
                    h('div', { style: S.sourceInfo },
                      h('p', { style: S.sourceName },
                        h('span', null, src.name),
                        src.topic ? h('span', { style: S.tag }, src.topic) : null,
                      ),
                      h('p', { style: S.sourceUrl, title: src.url }, src.url),
                    ),
                    h('button', { type: 'button', style: S.btn, onClick: function () { addSource(src) } }, t('source.add')),
                  )
                }),
              ),
            ) : null,
          ),
        ),
      )
    }

    function apply(ctx) {
      try {
        ctx.effect(function () { return ctx.locale.register(NS, { zh: ZH, en: EN }) }, 'info-radar: dictionaries')
      } catch (error) { /* locale optional */ }

      let t = function (key) { return key }
      try {
        if (ctx.locale !== undefined && typeof ctx.locale.bind === 'function') t = ctx.locale.bind(NS)
      } catch (error) { void error }

      function getSessionId() {
        try {
          const sidebarRight = typeof ctx.get === 'function' ? ctx.get('sidebarRight') : undefined
          const mounted = sidebarRight !== null && sidebarRight !== undefined ? sidebarRight.mounted : undefined
          const sessionId = mounted !== null && mounted !== undefined && typeof mounted.getSnapshot === 'function' ? mounted.getSnapshot() : undefined
          return sessionId === undefined || sessionId === null ? '' : String(sessionId)
        } catch (error) { return '' }
      }

      function RadarPanel(props) {
        return h(Panel, Object.assign({}, props, { t: t, getSessionId: getSessionId }))
      }

      try {
        ctx.effect(function () {
          return ctx.slots.inject('sidebar.panellist', function () {
            return ctx.slots.register({
              name: 'sidebar.panellist', id: PANEL_ID, order: 90, locale: NS,
              label: function () { return t('nav.title') },
            }, RadarIcon)
          })
        }, 'info-radar: sidebar entry')
      } catch (error) { void error }

      try {
        ctx.effect(function () {
          return ctx.slots.inject('main', function () {
            return ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, RadarPanel)
          })
        }, 'info-radar: main panel')
      } catch (error) { void error }
    }

    return { inject: ['slots', 'locale'], apply: apply, __internals: { Panel: Panel } }
  },
})
