/* First-touch UTM tracking for Yandex.Metrika. Self-hosted, no dependencies. */
(function () {
  'use strict';

  var STORAGE_KEY = 'eb_utm';
  var TTL = 90 * 24 * 60 * 60 * 1000;
  var FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

  function readStore() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeStore(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      /* private mode or storage disabled: tracking still works per visit */
    }
  }

  function parseUtm(search) {
    var params = {};
    FIELDS.forEach(function (field) {
      var match = new RegExp('[?&]' + field + '=([^&]*)').exec(search);
      if (!match) {
        return;
      }
      try {
        params[field] = decodeURIComponent(match[1].replace(/\+/g, ' '));
      } catch (e) {
        params[field] = match[1];
      }
    });
    return params;
  }

  var stored = readStore();
  if (stored && (!stored.ts || Date.now() - stored.ts > TTL)) {
    stored = null;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      /* ignore */
    }
  }

  var params = parseUtm(window.location.search || '');
  var hasUtm = Object.keys(params).length > 0;

  if (hasUtm) {
    stored = {
      params: params,
      first: (stored && stored.first) || params.utm_source || '',
      ts: Date.now(),
      landing: window.location.pathname
    };
    writeStore(stored);
  }

  if (!stored || !stored.params || !stored.params.utm_source) {
    return;
  }

  var source = stored.params;
  document.documentElement.setAttribute('data-utm-source', source.utm_source);

  if (typeof window.ym !== 'function' || !window.EB_METRIKA_ID) {
    return;
  }

  var visit = {
    utm_source: source.utm_source || '',
    utm_medium: source.utm_medium || '',
    utm_campaign: source.utm_campaign || '',
    eb_first_source: stored.first || source.utm_source || ''
  };

  window.ym(window.EB_METRIKA_ID, 'params', visit);
})();
