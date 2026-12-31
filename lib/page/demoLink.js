/**
 * Adds a link to every embedded demo (`.demo-wrap`) that opens it in a new tab. The page
 * styles show it only on a phone, where a demo is a faded thumbnail that cannot be used
 * in place: the link covers all of it, with a button in the middle. The address takes the
 * page's colors along (`?theme=`, see frame.js).
 *
 * Loaded once by the page layout; it does nothing on pages without demos.
 */
function addDemoLinks() {
    document.querySelectorAll('.demo-wrap').forEach(wrap => {
        const iframe = wrap.querySelector('iframe');
        if (!iframe || wrap.querySelector('.demo-open')) return;
        const link = document.createElement('a');
        link.className = 'demo-open';
        const url = new URL(iframe.src), { demoTheme } = document.documentElement.dataset;
        if (demoTheme) url.searchParams.set('theme', demoTheme);
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.setAttribute('aria-label', `Demo: ${iframe.title}`);
        link.append(Object.assign(document.createElement('span'), { textContent: 'Demo ↗' }));
        wrap.append(link);
    });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addDemoLinks);
else addDemoLinks();
