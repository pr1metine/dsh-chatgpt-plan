window.__ModuleLoader__.load({ id: 'dsh-chatgpt-plan', factory: require => {
  const React = require('react'), h = React.createElement;
  const dictionaries = {
    en: {
      title: 'ChatGPT plan', intro: 'Authorize your own account for DeepSeek Harness with Sign in with ChatGPT.',
      connected: 'Using ChatGPT plan · {account} · {count} models', disconnected: 'ChatGPT plan is not connected',
      identityOnly: 'Signed in; plan access is not enabled.', pending: 'Waiting for browser authorization…',
      addAccount: 'Add account · Continue with ChatGPT', signIn: 'Continue with ChatGPT', signInAgain: 'Sign in again',
      authorizePlan: 'Authorize plan access', select: 'Use this account', current: 'Current account',
      rename: 'Edit label', refresh: 'Refresh models', signOut: 'Sign out', cancel: 'Cancel sign-in',
      usage: 'Manage usage and limits', profileLabel: 'Account label', network: 'Network connection',
      system: 'Use environment proxy settings', direct: 'Connect directly', proxy: 'Use a custom HTTP(S) proxy',
      proxyUrl: 'Proxy URL', saveNetwork: 'Save network settings', refreshStatus: 'Refresh status',
      failed: 'Could not load ChatGPT account status.', unknown: 'Connected account',
    },
    'zh-CN': {
      title: 'ChatGPT 套餐', intro: '通过 Sign in with ChatGPT 为 DeepSeek Harness 独立授权。',
      connected: '正在使用 ChatGPT 套餐 · {account} · {count} 个模型', disconnected: '尚未连接 ChatGPT 套餐',
      identityOnly: '已登录，但尚未启用套餐访问。', pending: '等待浏览器授权…',
      addAccount: '添加账号 · Continue with ChatGPT', signIn: 'Continue with ChatGPT', signInAgain: '重新登录',
      authorizePlan: '授权套餐访问', select: '使用此账号', current: '当前账号',
      rename: '编辑备注', refresh: '刷新模型', signOut: '退出登录', cancel: '取消登录',
      usage: '管理用量与额度', profileLabel: '账号备注', network: '网络连接',
      system: '使用环境代理设置', direct: '直接连接', proxy: '使用自定义 HTTP(S) 代理',
      proxyUrl: '代理地址', saveNetwork: '保存网络设置', refreshStatus: '刷新状态',
      failed: '无法读取 ChatGPT 账号状态。', unknown: '已连接账号',
    },
  };
  const normalize = value => ['zh', 'zh-cn'].includes(String(value || '').split(',')[0].trim().split(';')[0].toLowerCase()) ? 'zh-CN' : 'en';
  // Every color resolves through a live `--dsw-alias-*` theme token (see the
  // host Models section, which follows the same convention); no bare fallbacks.
  const buttonStyle = { font: 'inherit', color: 'var(--dsw-alias-label-primary)', background: 'transparent', border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 8, padding: '7px 11px', cursor: 'pointer', margin: '3px 6px 3px 0' };
  const fieldStyle = { font: 'inherit', color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 8, padding: '7px 9px' };

  function Panel({ localeService, translate }) {
    const config = globalThis.__DSH_CHATGPT_PLAN__;
    const subscribe = React.useCallback(fn => localeService.subscribe(fn), [localeService]);
    const getSnapshot = React.useCallback(() => localeService.getSnapshot(), [localeService]);
    const snapshot = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    const locale = normalize(snapshot.active), tr = React.useCallback((key, params = {}) => translate(key, params), [translate]);
    const [state, setState] = React.useState(null), [error, setError] = React.useState(''), [busy, setBusy] = React.useState(false);
    const [proxyUrl, setProxyUrl] = React.useState(''), [networkMode, setNetworkMode] = React.useState('system');
    const networkInitialized = React.useRef(false);
    const origin = config?.origin, csrf = config?.csrf;
    const api = React.useCallback(async (path, data) => {
      if (!origin || !csrf) throw new Error(tr('failed'));
      const query = data === undefined ? `?lang=${encodeURIComponent(locale)}` : '';
      const response = await fetch(origin + path + query, {
        method: data === undefined ? 'GET' : 'POST',
        headers: { 'X-DSH-CSRF': csrf, ...data === undefined ? {} : { 'Content-Type': 'application/json' } },
        ...data === undefined ? {} : { body: JSON.stringify({ ...data, locale }) },
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || tr('failed'));
      return body;
    }, [origin, csrf, locale, tr]);
    const refresh = React.useCallback(async () => {
      try {
        const value = await api('/api/status');
        setState(value); setError('');
        if (!networkInitialized.current) {
          networkInitialized.current = true;
          setNetworkMode(value.network?.mode || 'system');
          setProxyUrl(value.network?.proxyUrl || '');
        }
      } catch (reason) { setError(reason?.message || tr('failed')); }
    }, [api, tr]);
    React.useEffect(() => {
      void refresh();
      const timer = setInterval(() => { void refresh(); }, 5000);
      return () => clearInterval(timer);
    }, [refresh]);
    const run = async action => {
      if (busy) return;
      setBusy(true); setError('');
      try { await action(); await refresh(); }
      catch (reason) { setError(reason?.message || tr('failed')); }
      finally { setBusy(false); }
    };
    // The OAuth start is a cross-origin POST. When the host hands an external
    // navigation to the system browser, the form body (and with it the CSRF
    // token) can be dropped, producing "Invalid CSRF token". Open the
    // self-contained management page instead: it embeds a fresh token and
    // performs the OAuth POST same-origin, which survives the handoff.
    const login = () => {
      if (!origin) return;
      globalThis.open(origin + '/?lang=' + encodeURIComponent(locale), '_blank', 'noopener');
    };
    const profiles = state?.profiles || [], activeId = state?.activeProfileId;
    const current = profiles.find(profile => profile.id === activeId);
    const accountName = current?.label || current?.email || tr('unknown');
    return h('section', { style: { maxWidth: 700, lineHeight: 1.65, padding: '8px 0' }, 'aria-label': tr('title') },
      h('h3', { style: { margin: '0 0 6px' } }, tr('title')),
      h('p', { style: { margin: '0 0 8px', opacity: .8 } }, tr('intro')),
      h('p', { role: 'status', 'aria-live': 'polite' }, current?.planEnabled
        ? tr('connected', { account: accountName, count: current.models.length })
        : current?.connected ? tr('identityOnly') : tr('disconnected')),
      state?.pending ? h('p', { role: 'status' }, tr('pending')) : null,
      state?.notice ? h('p', { role: 'status' }, state.notice) : null,
      error ? h('p', { role: 'alert', style: { color: 'var(--dsw-alias-state-error-primary)' } }, error) : null,
      state?.pending ? h('button', { type: 'button', style: buttonStyle, disabled: busy, onClick: () => void run(() => api('/api/cancel', {})) }, tr('cancel')) : null,
      profiles.map(profile => h('div', { key: profile.id, style: { borderTop: '1px solid var(--dsw-alias-border-l1)', padding: '10px 0' } },
        h('strong', null, (profile.label ? `${profile.label} · ` : '') + (profile.email || tr('unknown'))),
        profile.id === activeId ? h('span', { style: { marginLeft: 8, opacity: .7 } }, tr('current')) : null,
        h('div', null,
          profile.id !== activeId ? h('button', { type: 'button', style: buttonStyle, disabled: busy, onClick: () => void run(() => api('/api/select', { id: profile.id })) }, tr('select')) : null,
          h('button', { type: 'button', style: buttonStyle, disabled: busy, onClick: () => {
            const label = globalThis.prompt?.(tr('profileLabel'), profile.label || '');
            if (label !== null && label !== undefined) void run(() => api('/api/rename', { id: profile.id, label }));
          } }, tr('rename')),
          h('button', { type: 'button', style: buttonStyle, disabled: busy, onClick: () => login(profile.id) }, profile.connected ? tr('signInAgain') : tr('signIn')),
          profile.connected && !profile.planEnabled ? h('button', { type: 'button', style: buttonStyle, disabled: busy, onClick: () => login(profile.id, true) }, tr('authorizePlan')) : null,
          profile.planEnabled && profile.id === activeId ? h('button', { type: 'button', style: buttonStyle, disabled: busy, onClick: () => void run(() => api('/api/models', {})) }, tr('refresh')) : null,
          profile.connected ? h('button', { type: 'button', style: buttonStyle, disabled: busy, onClick: () => void run(() => api('/api/signout', { id: profile.id })) }, tr('signOut')) : null))),
      h('button', { type: 'button', style: buttonStyle, disabled: busy || state?.pending, onClick: () => login() }, profiles.length ? tr('addAccount') : tr('signIn')),
      h('a', { href: 'https://chatgpt.com/settings/usage', target: '_blank', rel: 'noreferrer', style: { marginLeft: 8, color: 'var(--dsw-alias-brand-primary)' } }, tr('usage')),
      h('div', { style: { borderTop: '1px solid var(--dsw-alias-border-l1)', marginTop: 10, paddingTop: 10 } },
        h('strong', null, tr('network')),
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 } },
          h('select', { style: fieldStyle, value: networkMode, disabled: busy, onChange: event => setNetworkMode(event.target.value), 'aria-label': tr('network') },
            h('option', { value: 'system' }, tr('system')), h('option', { value: 'direct' }, tr('direct')), h('option', { value: 'proxy' }, tr('proxy'))),
          h('input', { style: fieldStyle, value: proxyUrl, disabled: busy, onChange: event => setProxyUrl(event.target.value), placeholder: tr('proxyUrl'), 'aria-label': tr('proxyUrl') }),
          h('button', { type: 'button', style: buttonStyle, disabled: busy, onClick: () => void run(() => api('/api/network', { mode: networkMode, proxyUrl })) }, tr('saveNetwork')))),
      h('button', { type: 'button', style: { ...buttonStyle, marginTop: 8 }, disabled: busy, onClick: () => void refresh() }, tr('refreshStatus')));
  }

  return { inject: ['slots', 'locale'], apply(ctx) {
    const ns = 'dsh-chatgpt-plan';
    const disposeEn = ctx.locale.register(ns, 'en', dictionaries.en);
    const disposeZh = ctx.locale.register(ns, 'zh-CN', dictionaries['zh-CN']);
    const translate = ctx.locale.bind(ns);
    // The Models slot is keyed by the local loader row id, not the Client's
    // generated entry id or the full `include:` loader id.
    const settingsNs = 'chatgpt-plan';
    const disposeSlot = ctx.slots.inject('settings.models.provider-card', () => ctx.slots.register(
      { name: 'settings.models.provider-card', key: settingsNs },
      () => h(Panel, { localeService: ctx.locale, translate }),
    ));
    return () => { disposeSlot?.(); disposeZh?.(); disposeEn?.(); };
  } };
} });
