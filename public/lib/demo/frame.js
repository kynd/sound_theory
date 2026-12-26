/**
 * What a demo and the page it is embedded in share. Loaded in the <head>, before the
 * stylesheet, as a plain script, so that the theme is there when anything is drawn.
 *
 * The theme comes from the page (`data-demo-theme` on its <html>, set by DocLayout from the
 * page's category), or from ?theme= in the address of a demo opened by itself.
 *
 * No setting cuts a demo off: when its parts need more height than the frame has (a section
 * unfolds, a row is added), the frame grows to hold them, and goes back to the height the
 * page gave it afterwards.
 */
(() => {
    const root = document.documentElement;
    let embed = null, page = null;
    try {
        embed = window.frameElement;
        page = embed?.ownerDocument.documentElement.dataset.demoTheme;
    } catch { /* a page of another site */ }
    root.dataset.theme = new URLSearchParams(location.search).get('theme') ?? page ?? 'sound';
    if (!embed) return;
    root.dataset.embedded = '';

    document.addEventListener('DOMContentLoaded', () => {
        const layout = document.querySelector('.demo-layout');
        if (!layout) return;
        const given = embed.style.height, least = embed.clientHeight;
        const observer = new ResizeObserver(() => {
            const needed = window.demoHeight();
            embed.style.height = needed > least ? `${needed}px` : given;
        });
        const watch = () => layout.querySelectorAll('.canvas-wrap, .dp-panel, .dp-keyboard, .dp-pads').forEach(part => observer.observe(part));
        watch();
        // A demo may build its parts after this.
        window.addEventListener('load', watch);
    });

    /** The least height that holds every part, on the 16px grid. */
    window.demoHeight = () => {
        const layout = document.querySelector('.demo-layout'), before = layout.style.height;
        layout.style.height = '0';
        const bottom = Math.max(...[...layout.querySelectorAll('.canvas-wrap, .dp-panel, .dp-keyboard, .dp-pads')]
            .map(part => part.getBoundingClientRect().bottom + window.scrollY));
        layout.style.height = before;
        return 16 * Math.ceil((bottom + 16 - 0.5) / 16);
    };
})();
