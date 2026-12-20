// Aggregate interaction counts only: never collect URLs, identifiers, or page text.
(function () {
  var script = document.currentScript;
  var endpoint = script && script.dataset.endpoint ? script.dataset.endpoint : '/api/analytics';
  var demos = new Set(['NeuroProxy', 'MOSH Synapse', "Ding's NeuroAtlas", 'Oystraz', 'Genetic Data Explorer']);

  function trackEvent(event, target) {
    try {
      if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
      var body = JSON.stringify({ event: event, target: target });
      if (navigator.sendBeacon && navigator.sendBeacon(endpoint, new Blob([body], { type: 'text/plain' }))) return;
      fetch(endpoint, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain' }, keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(function () {});
    } catch (error) { /* Analytics must never interrupt the site. */ }
  }
  window.trackEvent = trackEvent;

  function onLink(event) {
    try {
    if (event.type === 'auxclick' && event.button !== 1) return;
    var link = event.target.closest('a[href]');
    if (!link) return;
    var resume = link.dataset.analyticsResume;
    if (resume) { trackEvent('resume_download', resume); return; }
    var project = link.closest('[data-analytics-project]');
    if (project) {
      var name = project.dataset.analyticsProject;
      trackEvent('project_click', name);
      var destination = new URL(link.href, window.location.href);
      if (destination.hostname.toLowerCase() === 'github.com') trackEvent('project_github', name);
      else if (link.classList.contains('link') && demos.has(name)) trackEvent('project_demo', name);
      return;
    }
    var url = new URL(link.href, window.location.href);
    if (url.hostname.toLowerCase() === 'www.linkedin.com' || url.hostname.toLowerCase() === 'linkedin.com') trackEvent('contact_click', 'linkedin');
    else if (url.protocol === 'mailto:') trackEvent('contact_click', 'email');
    else if (url.protocol === 'tel:') trackEvent('contact_click', 'phone');
    } catch (error) { /* Link handling remains independent of analytics. */ }
  }
  document.addEventListener('click', onLink);
  document.addEventListener('auxclick', onLink);
}());
