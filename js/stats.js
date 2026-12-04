/* Anonymous visit counts for mindgridstudios.com (GoatCounter: no cookies, no personal data).
   Counts a page view, and clicks on store and play links as events:
   click/app-store, click/google-play, click/play-in-browser, and taps on the greyed
   Google Play badge as click/google-play-soon (Android demand). */
(function () {
  'use strict';
  // Owner opt-out: open any page with #nocount on a device to stop counting it there (#count undoes it).
  try {
    if (location.hash === '#nocount') { localStorage.setItem('mg.nocount', '1'); alert('This browser is no longer counted in Mindgrid Studio stats.'); }
    if (location.hash === '#count') { localStorage.removeItem('mg.nocount'); alert('This browser is counted again.'); }
  } catch (e) { /* private mode */ }
  var skip = false; try { skip = localStorage.getItem('mg.nocount') === '1'; } catch (e) { /* private mode */ }
  var on = /(^|\.)mindgridstudios\.com$/.test(location.hostname) && navigator.doNotTrack !== '1' && !skip;
  if (!on) return;
  function send(path, title, event) {
    var q = new URLSearchParams({ p: path, t: title || path,
      s: screen.width + ',' + screen.height + ',' + (window.devicePixelRatio || 1),
      rnd: Math.random().toString(36).slice(2) });
    if (event) q.set('e', 'true'); else if (document.referrer) q.set('r', document.referrer);
    var url = 'https://coil.goatcounter.com/count?' + q;
    try { if (!(navigator.sendBeacon && navigator.sendBeacon(url))) fetch(url, { mode: 'no-cors', keepalive: true }); } catch (e) { /* offline */ }
  }
  send(location.pathname, document.title);
  function kind(a) {
    var h = a.getAttribute('href') || '';
    if (/apps\.apple\.com/.test(h)) return 'app-store';
    if (/play\.google\.com/.test(h)) return 'google-play';
    if (/^\/coil\/play\/?$/.test(h)) return 'play-in-browser';
    return '';
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    var k = a ? kind(a) : (e.target.closest && e.target.closest('.soon-badge') ? 'google-play-soon' : '');
    if (k) send('click/' + k, 'Clicked ' + k.replace(/-/g, ' ') + ' on ' + location.pathname, true);
  }, true);
})();
