import { html, render, useCallback, useEffect, useState } from 'htm/preact';
import { APPS, DEFAULT_APP, buildAppHash } from './apps.js';
import { readStorageJson, writeStorageJson } from './shared/storage.js';

const LAST_PARAMS_STORAGE_KEY = 'music_app_last_params';

function defaultParamsMap() {
  const saved = readStorageJson(LAST_PARAMS_STORAGE_KEY, null);
  return Object.fromEntries(
    APPS.map((app) => {
      const candidate = saved && typeof saved === 'object' ? saved[app.id] : null;
      const valid =
        typeof candidate === 'string' &&
        candidate.length > 0 &&
        (!app.paramPattern || app.paramPattern.test(candidate));
      return [app.id, valid ? candidate : (app.defaultParam ?? null)];
    })
  );
}

function parseHashRoute(hashValue, savedParams) {
  if (!hashValue) {
    const param = savedParams[DEFAULT_APP.id] ?? DEFAULT_APP.defaultParam ?? null;
    return {
      appId: DEFAULT_APP.id,
      param,
      canonicalHash: buildAppHash(DEFAULT_APP, param),
      normalized: true,
    };
  }

  for (const app of APPS) {
    if (hashValue === `#${app.id}` || hashValue === `#${app.id}/`) {
      const param = savedParams[app.id] ?? app.defaultParam ?? null;
      return {
        appId: app.id,
        param,
        canonicalHash: buildAppHash(app, param),
        normalized: hashValue.endsWith('/'),
      };
    }

    if (app.paramPattern && hashValue.startsWith(`#${app.id}/`)) {
      const rawParam = hashValue.slice(app.id.length + 2);
      const trimmedParam = rawParam.replace(/\/+$/, '');
      if (app.paramPattern.test(trimmedParam)) {
        return {
          appId: app.id,
          param: trimmedParam,
          canonicalHash: buildAppHash(app, trimmedParam),
          normalized: rawParam !== trimmedParam,
        };
      }
      const fallbackAppParam = savedParams[app.id] ?? app.defaultParam ?? null;
      return {
        appId: app.id,
        param: fallbackAppParam,
        canonicalHash: buildAppHash(app, fallbackAppParam),
        normalized: true,
      };
    }
  }

  const fallbackParam = savedParams[DEFAULT_APP.id] ?? DEFAULT_APP.defaultParam ?? null;
  return {
    appId: DEFAULT_APP.id,
    param: fallbackParam,
    canonicalHash: buildAppHash(DEFAULT_APP, fallbackParam),
    normalized: true,
  };
}

function Topbar({ activeAppId, params }) {
  const subtitle = APPS.map((app) => app.label.toLowerCase()).join(' · ');
  return html`
    <header class="topbar">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">♩</div>
        <div class="brand-copy">
          <strong>Music</strong>
          <span>${subtitle}</span>
        </div>
      </div>
      <nav class="top-nav" aria-label="Music apps">
        ${APPS.map(
          (app) => html`
            <a
              key=${app.id}
              href=${buildAppHash(app, params[app.id])}
              data-route-link=${app.id}
              aria-current=${activeAppId === app.id ? 'page' : undefined}
            >
              ${app.label}
            </a>
          `
        )}
      </nav>
    </header>
  `;
}

export function App() {
  const [navState, setNavState] = useState(() => {
    const params = defaultParamsMap();
    const initial = parseHashRoute(location.hash, params);
    if (initial.param !== null) {
      params[initial.appId] = initial.param;
    }
    if (initial.normalized) {
      history.replaceState(null, '', initial.canonicalHash);
    }
    return { activeAppId: initial.appId, params };
  });

  const [titles, setTitles] = useState(() =>
    Object.fromEntries(APPS.map((app) => [app.id, app.defaultTitle || app.label]))
  );

  const syncFromLocation = useCallback(() => {
    setNavState((prev) => {
      const parsed = parseHashRoute(location.hash, prev.params);
      if (parsed.normalized) {
        history.replaceState(null, '', parsed.canonicalHash);
      }
      if (
        prev.activeAppId === parsed.appId &&
        prev.params[parsed.appId] === parsed.param
      ) {
        return prev;
      }
      return {
        activeAppId: parsed.appId,
        params:
          parsed.param !== null
            ? { ...prev.params, [parsed.appId]: parsed.param }
            : prev.params,
      };
    });
  }, []);

  useEffect(() => {
    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, [syncFromLocation]);

  const navigateApp = useCallback((app, nextParam, { replace = false } = {}) => {
    const resolvedParam = nextParam ?? app.defaultParam ?? null;
    setNavState((prev) => ({
      activeAppId: app.id,
      params:
        resolvedParam !== null
          ? { ...prev.params, [app.id]: resolvedParam }
          : prev.params,
    }));
    const nextHash = buildAppHash(app, resolvedParam);
    if (location.hash !== nextHash) {
      if (replace) {
        history.replaceState(null, '', nextHash);
      } else {
        history.pushState(null, '', nextHash);
      }
    }
  }, []);

  const updateAppTitle = useCallback((appId, title) => {
    setTitles((prev) => (prev[appId] === title ? prev : { ...prev, [appId]: title }));
  }, []);

  useEffect(() => {
    writeStorageJson(LAST_PARAMS_STORAGE_KEY, navState.params);
  }, [navState.params]);

  useEffect(() => {
    const activeTitle = titles[navState.activeAppId];
    document.title = activeTitle ? `${activeTitle} · Music` : 'Music';
  }, [navState.activeAppId, titles]);

  return html`
    <${Topbar} activeAppId=${navState.activeAppId} params=${navState.params} />
    ${APPS.map((app) => {
      const AppComponent = app.Component;
      return html`
        <${AppComponent}
          key=${app.id}
          active=${navState.activeAppId === app.id}
          param=${navState.params[app.id]}
          onNavigate=${(nextParam, opts) => navigateApp(app, nextParam, opts)}
          onTitleChange=${(title) => updateAppTitle(app.id, title)}
        />
      `;
    })}
  `;
}

const mountNode = document.getElementById('app');
if (mountNode) {
  render(html`<${App} />`, mountNode);
}
