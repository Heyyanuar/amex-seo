(function () {
  if (typeof window === 'undefined') return;
  var script = document.currentScript || document.querySelector('script[data-site]');
  if (!script) return;
  var site = script.getAttribute('data-site') || location.hostname;
  var endpoint =
    script.getAttribute('data-endpoint') ||
    script.src.replace(/\/analytics\.js.*$/, '/api/collect');

  function getUtmSource() {
    try {
      return new URLSearchParams(location.search).get('utm_source') || '';
    } catch (e) {
      return '';
    }
  }

  function send(eventName, meta) {
    try {
      var payload = JSON.stringify({
        site: site,
        event: eventName || 'pageview',
        path: location.pathname,
        referrer: document.referrer || '',
        utmSource: getUtmSource(),
        width: window.innerWidth,
        ts: Date.now(),
        meta: meta || null,
      });

      // Use text/plain to avoid cross-origin CORS preflight rejection in sendBeacon
      if (navigator.sendBeacon) {
        var sent = navigator.sendBeacon(
          endpoint,
          new Blob([payload], { type: 'text/plain;charset=UTF-8' })
        );
        if (sent) return;
      }

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: payload,
        keepalive: true,
        mode: 'cors',
      }).catch(function () {});
    } catch (e) {}
  }

  send('pageview');
  window.amexSeo = { track: send };
})();
