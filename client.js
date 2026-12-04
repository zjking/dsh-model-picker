window.__ModuleLoader__.load({
  id: '@local/dsh-model-picker',
  factory(require) {
    const React = require('react');
    const reactDom = require('react-dom');
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives');
    const { useState, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } = React;
    const { createPortal } = reactDom;
    const h = React.createElement;
    const isMobileDevice = primitives.isMobileDevice || (() => false);

    const NS = 'model';

    // Reasoning-effort ordering (slider runs low -> high, left -> right).
    const EFFORT_RANK = { off: 0, low: 1, medium: 2, high: 3 };
    const EFFORT_ZH = { off: '关', low: '低', medium: '中', high: '高' };

    // Built-in gradient schemes for the reasoning-effort slider. `mid` keeps
    // the old four-stop look (from -> mid@50% -> to). Selection persists in
    // localStorage and is shared between the menu and the settings page via
    // this module-level store (no host config involved — pure client pref).
    const THEMES = [
      { id: 'aurora', zh: '极光', desc: '绿 → 蓝（默认）', from: '#16a34a', mid: '#0ea5e9', to: '#2563eb' },
      { id: 'sunset', zh: '日落', desc: '橙 → 粉', from: '#f97316', mid: '#f43f5e', to: '#ec4899' },
      { id: 'violet', zh: '紫罗兰', desc: '紫 → 靛', from: '#8b5cf6', mid: '#a855f7', to: '#6366f1' },
      { id: 'ice', zh: '冰蓝', desc: '青 → 蓝', from: '#22d3ee', mid: '#38bdf8', to: '#3b82f6' },
      { id: 'lava', zh: '熔岩', desc: '红 → 橙', from: '#ef4444', mid: '#f97316', to: '#fb923c' },
      { id: 'matcha', zh: '青柠', desc: '黄绿 → 青', from: '#84cc16', mid: '#2dd4bf', to: '#06b6d4' },
    ];
    const THEME_KEY = 'cmp.theme';
    const themeStore = {
      listeners: new Set(),
      get() {
        try {
          const id = localStorage.getItem(THEME_KEY);
          return THEMES.find(t => t.id === id) || THEMES[0];
        } catch { return THEMES[0]; }
      },
      set(id) {
        try { localStorage.setItem(THEME_KEY, id); } catch { /* private mode */ }
        this.listeners.forEach(fn => fn());
      },
      subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); },
    };
    function useTheme() {
      return useSyncExternalStore(
        fn => themeStore.subscribe(fn),
        () => themeStore.get(),
        () => THEMES[0]);
    }

    const CSS = `
.cmp-trigger{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:8px;
  border:1px solid color-mix(in srgb, CanvasText 14%, transparent);background:transparent;color:inherit;
  font:inherit;font-size:12.5px;line-height:18px;cursor:pointer;max-width:280px;min-width:0;}
.cmp-trigger:hover{background:color-mix(in srgb, CanvasText 7%, transparent);}
.cmp-trigger:focus-visible{outline:2px solid color-mix(in srgb, CanvasText 40%, transparent);outline-offset:1px;}
.cmp-trigger[disabled]{opacity:.55;cursor:default;background:transparent;}
.cmp-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.cmp-eff{white-space:nowrap;opacity:.62;font-size:11.5px;}
.cmp-spin{width:11px;height:11px;flex:none;border-radius:50%;
  border:1.5px solid color-mix(in srgb, CanvasText 25%, transparent);
  border-top-color:color-mix(in srgb, CanvasText 75%, transparent);
  animation:cmp-rot .7s linear infinite;}
@keyframes cmp-rot{to{transform:rotate(360deg)}}
.cmp-menu{position:fixed;z-index:9999;width:340px;max-width:calc(100vw - 24px);
  display:flex;flex-direction:column;border-radius:12px;overflow:hidden;
  background:Canvas;color:CanvasText;
  border:1px solid color-mix(in srgb, CanvasText 14%, transparent);
  box-shadow:0 10px 32px color-mix(in srgb, black 22%, transparent), 0 2px 8px color-mix(in srgb, black 12%, transparent);
  font:inherit;font-size:13px;}
.cmp-search{padding:10px 10px 8px;border-bottom:1px solid color-mix(in srgb, CanvasText 10%, transparent);flex:none;}
.cmp-search input{width:100%;box-sizing:border-box;padding:6px 10px;border-radius:8px;font:inherit;font-size:12.5px;
  border:1px solid color-mix(in srgb, CanvasText 14%, transparent);background:color-mix(in srgb, CanvasText 4%, Canvas);color:inherit;}
.cmp-search input:focus{outline:none;border-color:color-mix(in srgb, CanvasText 32%, transparent);}
.cmp-strip{flex:none;padding:7px 12px;font-size:12px;display:flex;align-items:center;gap:8px;
  color:color-mix(in srgb, CanvasText 65%, transparent);
  border-bottom:1px solid color-mix(in srgb, CanvasText 10%, transparent);}
.cmp-strip[data-kind="error"]{color:color-mix(in srgb, #d5453c 80%, CanvasText);}
.cmp-retry{margin-left:auto;flex:none;border:1px solid color-mix(in srgb, CanvasText 18%, transparent);
  background:transparent;color:inherit;font:inherit;font-size:12px;padding:2px 10px;border-radius:7px;cursor:pointer;}
.cmp-retry:hover{background:color-mix(in srgb, CanvasText 8%, transparent);}
.cmp-list{overflow-y:auto;max-height:340px;padding:6px 6px 8px;}
.cmp-row{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:8px;cursor:pointer;
  border:none;background:transparent;color:inherit;font:inherit;font-size:13px;width:100%;text-align:left;}
.cmp-row:hover{background:color-mix(in srgb, CanvasText 7%, transparent);}
.cmp-row[data-hl="true"]{background:color-mix(in srgb, CanvasText 10%, transparent);}
.cmp-row[data-current="true"] .cmp-row-name{font-weight:600;}
.cmp-row[data-draft="true"]{background:color-mix(in srgb, #2563eb 14%, Canvas);}
.cmp-row[data-draft="true"] .cmp-row-name{font-weight:600;}
.cmp-row-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.cmp-row-eff{flex:none;font-size:11px;opacity:.6;max-width:96px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.cmp-badge{flex:none;font-size:10.5px;padding:1px 7px;border-radius:999px;
  border:1px solid color-mix(in srgb, CanvasText 18%, transparent);
  color:color-mix(in srgb, CanvasText 70%, transparent);}
.cmp-check{flex:none;}
.cmp-row[data-current="true"] .cmp-check{color:color-mix(in srgb, CanvasText 80%, transparent);}
.cmp-box{flex:none;opacity:0;transition:opacity .12s;}
.cmp-row:hover .cmp-box{opacity:.45;}
.cmp-row[data-draft="true"] .cmp-box{opacity:1;color:#2563eb;}
.cmp-count{flex:none;font-size:10.5px;padding:1px 7px;border-radius:999px;opacity:.65;
  background:color-mix(in srgb, CanvasText 8%, transparent);}
.cmp-cur-tag{flex:none;font-size:10.5px;font-weight:600;opacity:.7;}
.cmp-chev-r{flex:none;opacity:.5;display:inline-flex;}
.cmp-back{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;cursor:pointer;width:100%;
  border:none;margin-bottom:4px;text-align:left;
  background:color-mix(in srgb, CanvasText 7%, transparent);color:inherit;font:inherit;font-size:12.5px;font-weight:600;}
.cmp-back:hover{background:color-mix(in srgb, CanvasText 12%, transparent);}
.cmp-back:focus-visible{outline:2px solid color-mix(in srgb, CanvasText 40%, transparent);}
.cmp-back-arrow{flex:none;display:inline-flex;transform:rotate(180deg);opacity:.7;}
.cmp-failure{cursor:default;opacity:.75;}
.cmp-failure:hover{background:transparent;}
.cmp-warn{flex:none;color:color-mix(in srgb, #d5453c 75%, CanvasText);}
.cmp-ghost{cursor:default;opacity:.8;}
.cmp-ghost:hover{background:transparent;}
.cmp-none{padding:18px 12px;text-align:center;font-size:12.5px;
  color:color-mix(in srgb, CanvasText 55%, transparent);}
.cmp-slider-row{flex:none;border-top:1px solid color-mix(in srgb, CanvasText 10%, transparent);padding:10px 14px 14px;}
.cmp-slider-head{display:flex;align-items:baseline;gap:8px;margin-bottom:10px;}
.cmp-slider-label{font-size:12px;font-weight:600;color:color-mix(in srgb, CanvasText 72%, transparent);}
.cmp-slider-value{font-size:12px;color:color-mix(in srgb, CanvasText 55%, transparent);}
.cmp-slider{-webkit-appearance:none;appearance:none;display:block;width:100%;height:8px;border-radius:999px;outline:none;cursor:pointer;
  background:linear-gradient(90deg,var(--cmp-grad-from,#16a34a),var(--cmp-grad-mid,#0ea5e9) 50%,var(--cmp-grad-to,#2563eb)) left/var(--cmp-fill,50%) 100% no-repeat,#e4e7ec;}
.cmp-slider:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb, CanvasText 30%, transparent);}
.cmp-slider::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:20px;height:20px;border-radius:50%;
  background:#fff;border:none;margin-top:-6px;
  box-shadow:0 1px 4px rgba(0,0,0,.28),0 0 0 1px rgba(0,0,0,.06);}
.cmp-slider::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:#fff;border:none;
  box-shadow:0 1px 4px rgba(0,0,0,.28),0 0 0 1px rgba(0,0,0,.06);}
.cmp-scale{display:flex;justify-content:space-between;margin-top:7px;font-size:10.5px;
  color:color-mix(in srgb, CanvasText 45%, transparent);}
.cmp-hint{margin-top:9px;font-size:11.5px;line-height:16px;color:color-mix(in srgb, CanvasText 58%, transparent);}
.cmp-hint-strong{font-weight:600;color:color-mix(in srgb, #2563eb 82%, CanvasText);}
.cmp-empty-hint{flex:none;padding:9px 14px 12px;font-size:11.5px;
  color:color-mix(in srgb, CanvasText 50%, transparent);
  border-top:1px solid color-mix(in srgb, CanvasText 10%, transparent);}
.cmp-action-error{flex:none;padding:7px 12px;font-size:12px;
  color:color-mix(in srgb, #d5453c 80%, CanvasText);
  border-top:1px solid color-mix(in srgb, CanvasText 10%, transparent);}
.cmp-theme-page{display:flex;flex-direction:column;gap:10px;max-width:520px;}
.cmp-theme-desc{font-size:12.5px;line-height:18px;color:color-mix(in srgb, CanvasText 60%, transparent);}
.cmp-theme-grid{display:flex;flex-direction:column;gap:8px;}
.cmp-theme-row{display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:10px;
  border:1px solid color-mix(in srgb, CanvasText 14%, transparent);
  background:transparent;color:inherit;font:inherit;font-size:13px;cursor:pointer;text-align:left;width:100%;}
.cmp-theme-row:hover{background:color-mix(in srgb, CanvasText 6%, transparent);}
.cmp-theme-row[data-active="true"]{border-color:var(--from, #2563eb);
  box-shadow:0 0 0 1px var(--from, #2563eb);}
.cmp-theme-swatch{flex:none;width:76px;height:18px;border-radius:999px;
  background:linear-gradient(90deg,var(--from),var(--mid) 50%,var(--to));}
.cmp-theme-name{flex:none;font-weight:600;}
.cmp-theme-sub{flex:1;min-width:0;font-size:12px;color:color-mix(in srgb, CanvasText 55%, transparent);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.cmp-theme-mark{flex:none;display:inline-flex;color:var(--from, #2563eb);}
`;

    function rowId(providerId, modelId) { return providerId + '/' + modelId; }

    function matchQuery(text, q) {
      if (!q) return true;
      const t = text.toLowerCase();
      if (t.includes(q)) return true;
      let i = 0;
      for (const ch of t) { if (ch === q[i]) i++; if (i === q.length) return true; }
      return false;
    }

    function selectionOf(state, providerId, modelId) {
      for (const group of state.groups) {
        if (group.id !== providerId) continue;
        for (const model of group.models) {
          if (model.id !== modelId) continue;
          const sameRoute = state.current !== null
            && state.current.provider === providerId
            && state.current.model === modelId;
          const reasoningEffort = sameRoute
            ? state.current.reasoningEffort ?? model.reasoning?.defaultEffort
            : model.reasoning?.defaultEffort;
          return reasoningEffort === undefined
            ? { provider: providerId, model: modelId }
            : { provider: providerId, model: modelId, reasoningEffort };
        }
      }
      return undefined;
    }

    function groupLabel(group, t) {
      return group.id === 'deepseek-account' ? t('provider.account') : (group.name || group.id);
    }

    // Slider steps: the adapter's efforts ordered low -> high (left -> right).
    // There is no synthetic "provider default" step: the leftmost stop is the
    // lowest real level (usually 关), so the track reads off/low/mid/high.
    function effortSteps(effSection) {
      return effSection.efforts.slice().sort((a, b) => {
        const ra = EFFORT_RANK[a.id] ?? 100;
        const rb = EFFORT_RANK[b.id] ?? 100;
        return ra === rb ? 0 : ra - rb;
      }).map(e => ({ id: e.id, zh: EFFORT_ZH[e.id] ?? e.name, name: e.name }));
    }

    function IconChevron() {
      return h('svg', { width: 10, height: 10, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M4 6l4 4 4-4', stroke: 'currentColor', strokeWidth: 1.6,
          strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }
    function IconChevronRight() {
      return h('svg', { width: 10, height: 10, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M6 4l4 4-4 4', stroke: 'currentColor', strokeWidth: 1.6,
          strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }
    function IconCheck() {
      return h('svg', { className: 'cmp-check', width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M3 8.5l3.2 3.2L13 5', stroke: 'currentColor', strokeWidth: 1.8,
          strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }
    // Selection box shown on model rows: empty outline, checked when drafted.
    function IconBox(props) {
      return h('svg', { className: 'cmp-box', width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 1.7, y: 1.7, width: 12.6, height: 12.6, rx: 3.4,
          stroke: 'currentColor', strokeWidth: 1.4 }),
        props && props.checked
          ? h('path', { d: 'M4.6 8.4l2.5 2.5L11.5 6', stroke: 'currentColor', strokeWidth: 1.8,
              strokeLinecap: 'round', strokeLinejoin: 'round' })
          : null);
    }
    function IconWarn() {
      return h('svg', { className: 'cmp-warn', width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M8 1.5L15 14H1L8 1.5z', stroke: 'currentColor', strokeWidth: 1.4, strokeLinejoin: 'round' }),
        h('path', { d: 'M8 6v3.4', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
        h('circle', { cx: 8, cy: 11.6, r: 0.9, fill: 'currentColor' }));
    }
    function Spinner() { return h('span', { className: 'cmp-spin', 'aria-hidden': true }); }

    function StyleTag() {
      return h('style', { dangerouslySetInnerHTML: { __html: CSS } });
    }

    /**
     * Two-level Claude-style model seat (dsh-model-picker):
     *   level 1 — provider list (pick one to drill in);
     *   level 2 — chosen provider pinned on top, its models listed below;
     *   bottom  — gradient effort slider (low -> high, left -> right).
     *
     * Picking a model only marks a DRAFT (checkbox + tinted row). The draft is
     * submitted when the user leaves the menu (click outside, Tab, or the
     * trigger), never on the first click — so the effort slider can be adjusted
     * before the switch actually lands. Esc cancels the draft.
     */
    function DshModelPicker({ locked, available, directory, load, select, t }) {
      const theme = useTheme();
      const state = useSyncExternalStore(
        fn => directory.subscribe(fn),
        () => directory.getSnapshot(),
      );
      const [open, setOpen] = useState(false);
      const [view, setView] = useState('providers');
      const [activeProvider, setActiveProvider] = useState(null);
      const [query, setQuery] = useState('');
      const [hl, setHl] = useState(-1);
      const [draft, setDraft] = useState(null);
      const [actionError, setActionError] = useState(null);
      const [pos, setPos] = useState(null);
      const triggerRef = useRef(null);
      const menuRef = useRef(null);
      const inputRef = useRef(null);
      const navSourceRef = useRef(false);
      const confirmRef = useRef(() => {});

      const cur = state.current;
      const curGroup = cur ? state.groups.find(g => g.id === cur.provider) : null;
      const curModel = curGroup ? curGroup.models.find(m => m.id === cur.model) : null;
      const curEffortName = (() => {
        if (!cur) return '';
        if (cur.reasoningEffort) {
          return curModel?.reasoning?.efforts?.find(e => e.id === cur.reasoningEffort)?.name ?? cur.reasoningEffort;
        }
        if (curModel?.reasoning?.efforts?.length) {
          return curModel.reasoning.efforts.find(e => e.id === curModel.reasoning.defaultEffort)?.name ?? '';
        }
        return state.retainedEffort ?? '';
      })();

      const activeGroup = activeProvider
        ? state.groups.find(g => g.id === activeProvider) ?? null
        : null;

      const draftGroup = draft ? state.groups.find(g => g.id === draft.provider) ?? null : null;
      const draftModel = draftGroup ? draftGroup.models.find(m => m.id === draft.model) ?? null : null;

      const providerRows = useMemo(() => {
        const q = query.trim().toLowerCase();
        return state.groups.filter(g => !q
          || matchQuery(groupLabel(g, t), q)
          || matchQuery(g.id, q));
      }, [state, query, t]);

      const modelRows = useMemo(() => {
        if (!activeGroup) return [];
        const q = query.trim().toLowerCase();
        const rows = [];
        if (cur !== null && cur.provider === activeGroup.id
          && !activeGroup.models.some(m => m.id === cur.model)) {
          rows.push({ kind: 'ghost', id: 'cmp/ghost', label: cur.model, effort: state.retainedEffort });
        }
        for (const model of activeGroup.models) {
          if (q && !matchQuery(model.name, q)) continue;
          rows.push({ kind: 'model', id: rowId(activeGroup.id, model.id), group: activeGroup, model });
        }
        return rows;
      }, [activeGroup, query, cur, state.retainedEffort]);

      const navItems = view === 'models'
        ? modelRows.filter(r => r.kind === 'model')
        : providerRows;
      // Clamp the highlight so a shrinking list can never leave it out of range
      // between a filter change and the reset effect below.
      const hlSafe = navItems.length === 0
        ? -1
        : Math.min(Math.max(hl, -1), navItems.length - 1);

      // ---- slider target: the draft when there is one, else the applied route
      //      (and only while that route is the one on screen) ----
      const sliderModel = draft
        ? draftModel
        : (view === 'models'
          ? (cur !== null && activeGroup !== null && cur.provider === activeGroup.id ? curModel : null)
          : curModel);
      const sliderEffort = draft ? draft.reasoningEffort : cur?.reasoningEffort;
      const effSection = sliderModel?.reasoning?.efforts?.length ? sliderModel.reasoning : null;
      const sliderSteps = useMemo(() => (effSection ? effortSteps(effSection) : []), [effSection]);
      const sliderIdx = (() => {
        if (!effSection || sliderSteps.length === 0) return 0;
        const want = sliderEffort !== undefined ? sliderEffort : effSection.defaultEffort;
        const i = sliderSteps.findIndex(s => s.id === want);
        return i < 0 ? 0 : i;
      })();

      // Load the shared catalog only when nothing is cached yet — re-loading on
      // every open used to flash the "正在刷新模型列表" strip for no reason.
      const hasGroups = state.groups.length > 0;
      useEffect(() => {
        if (!open || hasGroups) return;
        load();
      }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

      // Reset highlight only when open state, view or filter actually changes.
      // (navItems is intentionally NOT a dependency: it gets a fresh reference on
      // every render, which used to reset the highlight on every scroll-triggered
      // re-render and bounce the list back to the top.)
      useEffect(() => {
        if (!open) { setHl(-1); return; }
        let idx = 0;
        if (view === 'models' && cur !== null) {
          const i = navItems.findIndex(r => r.model.id === cur.model);
          if (i >= 0) idx = i;
        }
        setHl(idx);
      }, [open, view, query]); // eslint-disable-line react-hooks/exhaustive-deps

      // Focus the search field on open (desktop only; mobile avoids the keyboard).
      useEffect(() => {
        if (!open || isMobileDevice()) return;
        let raf2 = 0;
        const raf1 = requestAnimationFrame(() => {
          raf2 = requestAnimationFrame(() => inputRef.current?.focus?.());
        });
        return () => { cancelAnimationFrame(raf1); cancelAnimationFrame(raf2); };
      }, [open]);

      // Leaving the menu (pointer down outside) confirms the draft instead of
      // dropping it.
      useEffect(() => {
        if (!open) return;
        const onDown = e => {
          const tr = triggerRef.current;
          if (tr && (tr === e.target || tr.contains(e.target))) return;
          const menu = menuRef.current;
          if (menu && (menu === e.target || menu.contains(e.target))) return;
          confirmRef.current();
        };
        document.addEventListener('mousedown', onDown, true);
        return () => document.removeEventListener('mousedown', onDown, true);
      }, [open]);

      // Place the menu above the trigger (below when there is no room).
      useLayoutEffect(() => {
        if (!open) { setPos(null); return; }
        const place = () => {
          const tr = triggerRef.current?.getBoundingClientRect?.();
          const menu = menuRef.current;
          if (!tr) return;
          const mw = menu?.offsetWidth || 340;
          const mh = menu?.offsetHeight || 360;
          let left = Math.min(tr.left, window.innerWidth - mw - 12);
          left = Math.max(12, left);
          let top = tr.top - mh - 10;
          if (top < 12) top = Math.min(tr.bottom + 10, Math.max(12, window.innerHeight - mh - 12));
          setPos(prev => (prev && prev.left === left && prev.top === top) ? prev : { left, top });
        };
        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        return () => {
          window.removeEventListener('resize', place);
          window.removeEventListener('scroll', place, true);
        };
      }, [open]);

      // Keep the highlighted row visible — but only after KEYBOARD navigation.
      // Mouse hover sets the highlight too (as a visual aid) and must never
      // scroll the list, otherwise wheel-scrolling flings the list around.
      useEffect(() => {
        if (hl < 0 || !navSourceRef.current) return;
        navSourceRef.current = false;
        const el = menuRef.current?.querySelector('[data-hl="true"]');
        el?.scrollIntoView?.({ block: 'nearest' });
      }, [hl, open, view]);

      const fail = result => {
        const err = result && result.error;
        setActionError(err?.code === 'session/writer-held'
          ? t('error.sessionInUse')
          : t('error.action', { message: (err && (err.message || err.code)) || String(err) }));
      };

      // Submit the draft (if any) and close. Called when the user leaves the menu.
      const confirmDraft = async () => {
        const d = draft;
        if (!d) { setDraft(null); setOpen(false); return; }
        const unchanged = cur !== null && cur.provider === d.provider && cur.model === d.model
          && (d.reasoningEffort === undefined || d.reasoningEffort === cur.reasoningEffort);
        if (unchanged) { setDraft(null); setOpen(false); return; }
        try {
          const result = await select(d);
          if (result && result.ok === false) { fail(result); return; }
          setActionError(null);
          setDraft(null);
          setOpen(false);
        } catch (e) {
          setActionError(t('error.action', { message: (e && e.message) || String(e) }));
        }
      };
      confirmRef.current = confirmDraft;

      const draftRow = row => draft !== null
        && row && row.kind === 'model'
        && draft.provider === row.group.id && draft.model === row.model.id;

      // First click on a model only marks the draft — the switch lands when the
      // menu is left, so the effort slider still applies to this pick.
      const markDraft = row => {
        if (!row || row.kind !== 'model' || draftRow(row)) return;
        const selection = selectionOf(state, row.group.id, row.model.id);
        if (selection === undefined) return;
        setActionError(null);
        setDraft(selection);
      };

      const onSlider = effortId => {
        if (draft) { setDraft({ ...draft, reasoningEffort: effortId }); return; }
        if (!cur || !curModel) return;
        setDraft({ provider: cur.provider, model: cur.model, reasoningEffort: effortId });
      };

      const enterProvider = group => {
        if (!group) return;
        setActiveProvider(group.id);
        setView('models');
        setQuery('');
      };
      const backToProviders = () => {
        setView('providers');
        setActiveProvider(null);
        setQuery('');
      };

      const onKeyDown = e => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement && e.target.type === 'range') return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (navItems.length) { navSourceRef.current = true; setHl(i => ((i < 0 ? -1 : i) + 1) % navItems.length); }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (navItems.length) { navSourceRef.current = true; setHl(i => ((i < 0 ? 0 : i) - 1 + navItems.length) % navItems.length); }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (view === 'providers') {
            if (hlSafe >= 0) enterProvider(navItems[hlSafe]);
            return;
          }
          const row = navItems[hlSafe];
          if (!row) return;
          if (draftRow(row)) { confirmRef.current(); return; }
          markDraft(row);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          if (draft) { setDraft(null); return; }
          if (view === 'models') backToProviders();
          else setOpen(false);
        } else if (e.key === 'Tab') {
          e.preventDefault();
          confirmRef.current();
        }
      };

      // Modal keyboard handling: works regardless of where focus sits while the menu is open.
      useEffect(() => {
        if (!open) return;
        const onKey = e => onKeyDown(e);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [open, onKeyDown]);

      const busy = state.status === 'selecting' || state.pending !== null;
      const disabled = locked === true || !available;
      const label = cur !== null ? (curModel?.name ?? cur.model) : t('trigger.fallback');

      const trigger = h('button', {
        ref: triggerRef,
        type: 'button',
        className: 'cmp-trigger',
        disabled,
        'data-open': open ? 'true' : 'false',
        'aria-haspopup': 'listbox',
        'aria-expanded': open ? 'true' : 'false',
        onClick: () => {
          if (disabled) return;
          if (open) { confirmRef.current(); return; }
          setQuery('');
          setDraft(null);
          // Open straight into the current provider's model list; the user only
          // sees the provider level again via the ‹ back row (or search empty).
          const curGroup = cur ? state.groups.find(g => g.id === cur.provider) : null;
          if (curGroup) { setActiveProvider(curGroup.id); setView('models'); }
          else { setActiveProvider(null); setView('providers'); }
          setOpen(true);
        },
      },
        h('span', { className: 'cmp-name' }, label),
        curEffortName ? h('span', { className: 'cmp-eff' }, '\u00b7 ' + curEffortName) : null,
        busy ? h(Spinner) : h('span', { className: 'cmp-chevron', 'aria-hidden': true }, h(IconChevron)),
      );

      if (!open || !available) return h(React.Fragment, null, h(StyleTag), trigger);

      const strip = [];
      // Only the very first load shows the loading strip; a cached catalog never
      // re-flashes "正在刷新模型列表".
      if (state.status === 'loading' && !hasGroups) {
        strip.push(h('div', { className: 'cmp-strip', key: 'loading' }, t('status.loading')));
      }
      if (state.status === 'error' && state.error) {
        strip.push(h('div', { className: 'cmp-strip', 'data-kind': 'error', key: 'error' },
          t('error.action', { message: state.error }),
          h('button', { type: 'button', className: 'cmp-retry', onClick: () => load() }, t('action.reload'))));
      }

      const listRows = [];
      if (view === 'providers') {
        for (const group of providerRows) {
          const idx = providerRows.indexOf(group);
          listRows.push(h('button', {
            key: 'p/' + group.id, type: 'button', className: 'cmp-row',
            'data-hl': idx === hlSafe ? 'true' : 'false',
            onMouseEnter: () => setHl(idx),
            onClick: () => enterProvider(group),
          },
            h('span', { className: 'cmp-row-name' }, groupLabel(group, t)),
            cur !== null && cur.provider === group.id ? h('span', { className: 'cmp-cur-tag' }, '当前') : null,
            h('span', { className: 'cmp-count' }, group.models.length),
            h('span', { className: 'cmp-chev-r', 'aria-hidden': true }, h(IconChevronRight))));
        }
        for (const failure of state.failures) {
          const q = query.trim().toLowerCase();
          if (q && !matchQuery(failure.name || failure.id, q) && !matchQuery(failure.id, q)) continue;
          listRows.push(h('button', {
            key: 'f/' + failure.id, type: 'button', className: 'cmp-row cmp-failure', tabIndex: -1, disabled: true,
          },
            h(IconWarn),
            h('span', { className: 'cmp-row-name' }, failure.id === 'deepseek-account' ? t('provider.account') : (failure.name || failure.id)),
            h('span', { className: 'cmp-row-eff' }, t('option.loadError', { message: failure.message }))));
        }
        if (providerRows.length === 0 && state.failures.length === 0) {
          listRows.push(h('div', {
            className: 'cmp-none', key: 'none',
          }, state.groups.length === 0 && state.status !== 'loading' ? t('empty.models') : t('search.empty')));
        }
      } else if (activeGroup) {
        listRows.push(h('button', {
          key: 'cmp-back', type: 'button', className: 'cmp-back', tabIndex: -1,
          onClick: backToProviders,
          title: '返回服务方列表',
        },
          h('span', { className: 'cmp-back-arrow', 'aria-hidden': true }, h(IconChevronRight)),
          h('span', { className: 'cmp-row-name' }, groupLabel(activeGroup, t)),
          h('span', { className: 'cmp-count' }, activeGroup.models.length)));
        for (const row of modelRows) {
          if (row.kind === 'ghost') {
            listRows.push(h('button', {
              key: row.id, type: 'button', className: 'cmp-row cmp-ghost', tabIndex: -1,
              'data-current': 'true',
            },
              h('span', { className: 'cmp-row-name' }, row.label),
              row.effort ? h('span', { className: 'cmp-row-eff' }, row.effort) : null,
              h(IconCheck)));
            continue;
          }
          const isCurrent = cur !== null
            && cur.provider === row.group.id && cur.model === row.model.id;
          const isPending = state.pending !== null
            && state.pending.provider === row.group.id && state.pending.model === row.model.id;
          const isDraft = draftRow(row);
          const navIdx = navItems.indexOf(row);
          const rowEffort = (() => {
            const r = row.model.reasoning;
            if (!r?.efforts?.length) return '';
            const eff = isDraft
              ? draft.reasoningEffort
              : ((isCurrent && cur?.reasoningEffort) ? cur.reasoningEffort : r.defaultEffort);
            return r.efforts.find(x => x.id === eff)?.name ?? '';
          })();
          listRows.push(h('button', {
            key: row.id, type: 'button', className: 'cmp-row',
            'data-hl': navIdx === hlSafe ? 'true' : 'false',
            'data-current': isCurrent ? 'true' : 'false',
            'data-draft': isDraft ? 'true' : 'false',
            'aria-selected': isDraft ? 'true' : 'false',
            onMouseEnter: () => setHl(navIdx),
            onClick: () => markDraft(row),
          },
            h('span', { className: 'cmp-row-name' }, row.model.name),
            row.model.badge?.text ? h('span', { className: 'cmp-badge' }, row.model.badge.text) : null,
            rowEffort ? h('span', { className: 'cmp-row-eff' }, rowEffort) : null,
            isPending ? h(Spinner) : (isCurrent ? h(IconCheck) : null),
            h(IconBox, { checked: isDraft })));
        }
        if (modelRows.length === 0) {
          listRows.push(h('div', { className: 'cmp-none', key: 'none' }, t('search.empty')));
        }
      }

      const draftLabel = draft ? (draftModel ? draftModel.name : draft.model) : '';
      const draftHint = draft
        ? h('div', { className: 'cmp-hint' },
            '已选择 ',
            h('span', { className: 'cmp-hint-strong' }, draftLabel),
            draftGroup ? '（' + groupLabel(draftGroup, t) + '）' : '',
            ' · 调整思考强度后点击空白处确认')
        : null;

      let bottom = null;
      if (effSection) {
        bottom = h('div', { className: 'cmp-slider-row' },
          h('div', { className: 'cmp-slider-head' },
            h('span', { className: 'cmp-slider-label' }, '思考强度'),
            h('span', { className: 'cmp-slider-value' }, sliderSteps[sliderIdx]?.zh ?? '')),
          h('input', {
            className: 'cmp-slider',
            type: 'range',
            min: 0,
            max: Math.max(0, sliderSteps.length - 1),
            step: 1,
            value: sliderIdx,
            'aria-label': '思考强度',
            style: { '--cmp-fill': (sliderSteps.length > 1
              ? Math.round((sliderIdx / (sliderSteps.length - 1)) * 100) : 0) + '%' },
            onChange: e => {
              const step = sliderSteps[Number(e.target.value)];
              if (step) onSlider(step.id);
            },
          }),
          h('div', { className: 'cmp-scale' },
            h('span', null, sliderSteps[0]?.zh ?? ''),
            h('span', null, sliderSteps[sliderSteps.length - 1]?.zh ?? '')),
          draftHint);
      } else if (draft) {
        bottom = h('div', { className: 'cmp-empty-hint' }, draftHint);
      } else if (view === 'models') {
        bottom = h('div', { className: 'cmp-empty-hint' }, '选择模型后可调整思考强度');
      }

      const menu = h('div', {
        ref: menuRef,
        className: 'cmp-menu',
        role: 'listbox',
        'aria-label': t('menu.aria'),
        style: pos
          ? {
              left: pos.left + 'px', top: pos.top + 'px',
              '--cmp-grad-from': theme.from,
              '--cmp-grad-mid': theme.mid,
              '--cmp-grad-to': theme.to,
            }
          : { left: '-9999px', top: '-9999px', visibility: 'hidden' },
      },
        h('div', { className: 'cmp-search' },
          h('input', {
            ref: inputRef,
            type: 'text',
            value: query,
            placeholder: view === 'providers' ? '搜索服务方…' : t('search.placeholder'),
            'aria-label': view === 'providers' ? '搜索服务方' : t('search.placeholder'),
            onChange: e => { setQuery(e.target.value); },
          })),
        strip,
        h('div', { className: 'cmp-list' }, listRows),
        bottom,
        actionError ? h('div', { className: 'cmp-action-error' }, actionError) : null,
      );

      return h(React.Fragment, null, h(StyleTag), trigger, createPortal(menu, document.body));
    }

    // Settings page card: gradient-scheme picker shown as a tab on the
    // Plugins settings page. Theme choice lives in localStorage via
    // themeStore, so it applies to every open picker menu instantly and
    // survives reloads without any host-side config.
    function ThemeSettingsCard(props) {
      const theme = useTheme();
      if (props && props.view === 'summary') {
        return h('span', null, '思考强度滑动条配色：' + theme.zh);
      }
      return h('div', { className: 'cmp-theme-page' },
        h(StyleTag),
        h('div', { className: 'cmp-theme-desc' },
          '为模型选择窗口的思考强度滑动条挑选配色方案；选择立即生效并自动保存。'),
        h('div', { className: 'cmp-theme-grid' },
          THEMES.map(item => h('button', {
            key: item.id,
            type: 'button',
            className: 'cmp-theme-row',
            'data-active': item.id === theme.id,
            style: {
              '--from': item.from,
              '--mid': item.mid,
              '--to': item.to,
            },
            onClick: () => themeStore.set(item.id),
          },
            h('span', { className: 'cmp-theme-swatch', 'aria-hidden': true }),
            h('span', { className: 'cmp-theme-name' }, item.zh),
            h('span', { className: 'cmp-theme-sub' }, item.desc),
            item.id === theme.id ? h('span', { className: 'cmp-theme-mark' }, h(IconCheck)) : null))));
    }

    return {
      apply(ctx) {
        ctx.inject(['slots', 'modelDirectories', 'locale', 'sessions'], scope => {
          const models = scope.modelDirectories;
          const sessions = scope.sessions;
          const locale = scope.locale;
          scope.slots.inject('conversation.input.model', () => scope.slots.register({
            name: 'conversation.input.model',
            locale: NS,
            children: {
              'conversation.input.model.label': { kind: 'single', scope: 'session', inline: true },
              'conversation.input.model.options': { kind: 'list', scope: 'session' },
            },
            inject: sessionId => {
              const available = sessions.subagentAddress(sessionId) === undefined;
              const directory = models.directoryFor(sessionId);
              return {
                available,
                directory: directory.store,
                load: () => {
                  if (available) directory.load().catch(() => { /* surfaced on the store */ });
                },
                resolveText: text => locale.resolveText(text),
                select: selection => available
                  ? directory.select(selection)
                  : Promise.resolve(undefined),
              };
            },
          }, DshModelPicker));
          // Settings page: theme-scheme picker as a Plugins-page tab, same
          // slot the built-in per-plugin config cards register into.
          scope.slots.inject('plugins.item', () => scope.slots.register({
            name: 'plugins.item',
            id: 'dsh-model-picker',
            order: 40,
            label: () => '模型选择窗口',
            locale: NS,
          }, ThemeSettingsCard));
          // Settings navigation section — the slot local plugins use for a
          // dedicated top-level tab in the settings dialog (precedent:
          // bili设置 / 侧边卡片 / CDP 浏览器).
          scope.slots.inject('settings.section', () => scope.slots.register({
            name: 'settings.section',
            id: 'dsh-model-picker',
            order: 90,
            label: () => '模型选择窗口',
            locale: NS,
            inject: () => ({}),
          }, ThemeSettingsCard));
        });
      },
    };
  },
});
