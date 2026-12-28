(function () {
  if (typeof window === 'undefined' || !navigator.sendBeacon) return;
  var script = document.currentScript;
  if (!script) return;
  var site = script.getAttribute('data-site') || location.hostname;
  var endpoint = script.getAttribute('data-endpoint') || script.src.replace(/\/analytics\.js.*$/, '/api/collect');

  function send(eventName, meta) {
    try {
      var payload = JSON.stringify({
        site: site,
        event: eventName || 'pageview',
        path: location.pathname,
        referrer: document.referrer || '',
        width: window.innerWidth,
        ts: Date.now(),
        meta: meta || null,
      });
      navigator.sendBeacon(endpoint, new Blob([payload], { type: 'application/json' }));
    } catch (e) {}
  }

  send('pageview');
  window.amexSeo = { track: send };
})();
