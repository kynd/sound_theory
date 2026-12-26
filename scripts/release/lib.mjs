// What the release tool (index.mjs) and the Release Plan page (src/pages/release-plan.astro)
// both need: the pages and what stands in their way, the plan, and the text a page is
// published with. See docs/release.md.

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export const ROOT = process.cwd();
export const SITE = 'https://www.kynd.info/writing';
export const DOCS = 'src/content/docs/sound-theory';
export const PUBLISHED = 'release/published';
/** Folders and pages that stay in this repo. */
const LOCAL_FOLDERS = ['release-plan'];
const LOCAL_PAGES = ['working-draft', 'demo-style', 'proposed-contents'];

export const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 16);
export const read = path => readFileSync(join(ROOT, path), 'utf8');
const readJson = path => JSON.parse(read(path));

/** Every file under `dir`, as paths from `root`. */
export function filesUnder(root, dir) {
    return readdirSync(join(root, dir), { withFileTypes: true }).filter(e => !e.name.startsWith('.')).flatMap(e =>
        (e.isDirectory() ? filesUnder(root, join(dir, e.name)) : [join(dir, e.name)]));
}

/** The pages in release order: `[{ slug, en, ja }]`, the last two ideas for a post, a list each. */
export const loadPlan = () => readJson('release/plan.json');
/** The same for the top pages: the series' and each category's. They have no place in the order (see topStatusOf). */
export const loadSections = () => readJson('release/sections.json');
/** What has been ported and published: see docs/release.md. */
export const loadState = () => readJson('release/state.json');
export const saveState = state => writeFileSync(join(ROOT, 'release/state.json'), `${JSON.stringify(state, null, 2)}\n`);

const ALT_LINE = /^\[ALT[^\]\n]*\]$/gm;
/** A demo offered as an alternative: its label and the demo under it. */
const ALT_BLOCK = /^\[ALT[^\]\n]*\]\n+<div class="demo-wrap">.*<\/div>\n*/gm;
const MARKDOWN_LINK = /\[((?:[^[\]]|\[[^\]]*\])*)\]\(\/([a-z0-9-]+)(#[^)\s]*)?\)/g;
const HTML_LINK = /<a\s[^>]*href="\/writing\/([a-z0-9-]+)\/?(#[^"]*)?"[^>]*>(.*?)<\/a>/g;
const BULLET = /^\s*-\s+\[.*\]\(\/([a-z0-9-]+)\)\s*$/;

/** The links to other pages in a page's text: `[{ slug, anchor }]`. */
export function linksIn(text) {
    return [...[...text.matchAll(MARKDOWN_LINK)].map(m => ({ slug: m[2], anchor: m[3]?.slice(1) })),
        ...[...text.matchAll(HTML_LINK)].map(m => ({ slug: m[1], anchor: m[2]?.slice(1) }))];
}

/** The demos in a page's text, as folders under public/demos. */
export const demosIn = text => [...new Set([...text.matchAll(/src="\/writing\/demos\/([^"?]+?)\/(?:index\.html)?(?:\?[^"]*)?"/g)].map(m => m[1]))];

/** A page's title in its two languages, split as [...slug].astro does. */
function splitTitle(title) {
    const ja = title.search(/[぀-鿿＀-￯]/);
    const space = ja < 0 ? -1 : title.lastIndexOf(' ', ja);
    return space < 0 ? [title, ''] : [title.slice(0, space), title.slice(space + 1)];
}

/**
 * Every page of the series by slug: `{ slug, file, section, kind, title, en, ja, text, alts }`.
 * `section` is the folder it is in, and `kind` is 'page', 'section' (a folder's index),
 * 'series' (the series' index), or 'local' (never published).
 */
export function loadPages() {
    const pages = new Map();
    for (const path of filesUnder(ROOT, DOCS).filter(f => f.endsWith('.md'))) {
        const text = read(path), file = relative(DOCS, path);
        const slug = text.match(/^slug: *(\S+)/m)[1], title = text.match(/^title: *"(.*)"/m)[1];
        const section = file.includes('/') ? file.split('/')[0] : '';
        const kind = LOCAL_FOLDERS.includes(section) || LOCAL_PAGES.includes(slug) ? 'local'
            : file === 'index.md' ? 'series' : file.endsWith('/index.md') ? 'section' : 'page';
        const [en, ja] = splitTitle(title);
        pages.set(slug, { slug, file, section, kind, title, en, ja, text, alts: (text.match(ALT_LINE) ?? []).length });
    }
    return pages;
}

/** The pages in the order their section's index lists them. */
export function pagesOf(pages, section) {
    const index = [...pages.values()].find(p => p.file === `${section}/index.md`);
    const listed = index.text.split('\n').map(line => line.match(BULLET)?.[1]).filter(Boolean);
    const inside = [...pages.values()].filter(p => p.section === section && p !== index);
    return [...listed.map(slug => pages.get(slug)).filter(p => p?.section === section), ...inside.filter(p => !listed.includes(p.slug))];
}

/** The folders in the order the series index lists them. */
export function sectionsOf(pages) {
    const series = [...pages.values()].find(p => p.kind === 'series');
    return linksIn(series.text).map(l => pages.get(l.slug)).filter(p => p?.file.endsWith('/index.md'));
}

/**
 * Where a page is on its way out: `{ id, label, detail }`, the `id` one of released, changed,
 * ported, draft, choices, review, ready. A page is ready once the user has reviewed it.
 */
export function statusOf(page, state) {
    const entry = state.pages[page.slug];
    if (entry?.status === 'released') {
        return hash(page.text) === entry.source ? { id: 'released', label: 'Released', detail: entry.released }
            : { id: 'changed', label: 'Released, edited since', detail: entry.released };
    }
    if (entry) return { id: 'ported', label: 'Ported, not published', detail: entry.ported };
    if (page.section === 'working-draft') return { id: 'draft', label: 'Draft', detail: 'needs a section' };
    if (page.alts) return { id: 'choices', label: `${page.alts} [ALT]${page.alts > 1 ? 's' : ''} to choose`, detail: '' };
    if (!reviewOf(page, state).done) return { id: 'review', label: reviewOf(page, state).label, detail: '' };
    return { id: 'ready', label: 'Ready', detail: '' };
}

/** A page's text as the user reviews it: an index without its list, which changes on its own. */
export const reviewedText = page => (page.kind === 'page' ? page.text : page.text.split('\n').filter(line => !BULLET.test(line)).join('\n'));

/** Whether the user has reviewed a page as it stands: `{ done, label, date }`. */
export function reviewOf(page, state) {
    const entry = state.reviewed?.[page.slug];
    if (!entry) return { done: false, label: 'Needs review' };
    const same = hash(reviewedText(page)) === entry.source;
    return { done: same, label: same ? 'Reviewed' : 'Edited since review', date: entry.date };
}

/** The page a top page goes out with: the first in the order that is in its category, or the first of all for the series. */
export const firstOf = (page, pages, plan) => plan.map(p => pages.get(p.slug)).find(p => page.kind === 'series' || p.section === page.section);

/** Where a top page (the series' or a category's) is: out as soon as one of its pages is. */
export function topStatusOf(page, pages, plan, state) {
    const out = Object.entries(state.pages).filter(([slug]) => pages.get(slug)?.kind === 'page' && (page.kind === 'series' || pages.get(slug).section === page.section));
    const released = out.map(([, entry]) => entry.released).filter(Boolean).sort();
    if (released.length) return { id: 'released', label: 'Released', detail: released[0] };
    if (out.length) return { id: 'ported', label: 'Ported, not published', detail: '' };
    const review = reviewOf(page, state), first = firstOf(page, pages, plan);
    return { id: review.done ? 'ready' : 'review', label: review.done ? 'Ready' : review.label, detail: first ? `goes out with ${first.en}` : '' };
}

/** The links that wait for a page: `Map(slug → [slugs of published pages that mention it])`. */
export function waitingLinks(state) {
    const waiting = new Map();
    for (const [slug, { held = [] }] of Object.entries(state.pages)) {
        for (const target of held) waiting.set(target, [...(waiting.get(target) ?? []), slug]);
    }
    return waiting;
}

export const postLink = slug => `${SITE}/${slug}`;
/** The longest post an entry's ideas can make: its longest line in each language, and the link. */
export const longestPost = ({ slug, en, ja }) => [...[en, ja].map(lines => lines.reduce((a, b) => (postLength(b) > postLength(a) ? b : a))), postLink(slug)].join('\n\n');

/** A post's length as X counts it (280 at most): full-width characters are 2, and any link is 23. */
export function postLength(text) {
    const narrow = c => c <= 0x10ff || (c >= 0x2000 && c <= 0x200d) || (c >= 0x2010 && c <= 0x201f) || (c >= 0x2032 && c <= 0x2037);
    return [...text.replace(/https:\S+/g, 'x'.repeat(23))].reduce((sum, c) => sum + (narrow(c.codePointAt(0)) ? 1 : 2), 0);
}

export const withoutAlts = text => text.replace(ALT_BLOCK, '');

const SOON = { en: '<span class="soon">coming soon</span>', ja: '<span class="soon">近日公開</span>' };
const MORE = { en: 'More pages are in draft and coming soon.', ja: 'ほかのページは下書き中です。近日公開します。' };
const isJapanese = line => (line.match(/[ぁ-ヿ]/g) ?? []).length > line.length * 0.1;

/**
 * A page's text as it is published while only the slugs in `live` are out: a link to any other
 * page becomes its words, marked "coming soon" the first time in each language. The bullets of
 * the pages still to come are left out of an index (`list`), with a line that says so. The series
 * page is the planned table of contents, so it keeps those in `planned`, as names without links.
 * Returns `{ text, held }`, `held` the slugs of the links taken out.
 */
export function publishedText(source, live, { list = false, planned = null } = {}) {
    const held = new Set(), marked = new Set();
    let left = false;
    const lines = source.split('\n').filter(line => {
        const slug = list && line.match(BULLET)?.[1];
        if (!slug || live.has(slug) || planned?.has(slug)) return true;
        left = !planned;
        return false;
    }).map(line => {
        if (planned && BULLET.test(line)) return line.replace(MARKDOWN_LINK, (whole, words, slug) => (live.has(slug) ? whole : words));
        const language = isJapanese(line) ? 'ja' : 'en';
        const unlink = (whole, slug, words) => {
            if (live.has(slug)) return whole;
            held.add(slug);
            const first = !marked.has(language + slug);
            marked.add(language + slug);
            return words + (first ? SOON[language] : '');
        };
        return line.replace(MARKDOWN_LINK, (whole, words, slug) => unlink(whole, slug, words))
            .replace(HTML_LINK, (whole, slug, _, words) => unlink(whole, slug, words));
    });
    const text = lines.join('\n').trimEnd();
    return { text: `${text}${left ? `\n\n${MORE.en}\n\n${MORE.ja}` : ''}\n`, held: [...held] };
}

/** The id DocLayout.astro gives a heading. */
const headingId = words => words.trim().toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/^-+|-+$/g, '');
export const headingIds = text => [...text.matchAll(/^#{1,3} +(.+)$/gm)]
    .map(m => headingId(m[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'))).filter(Boolean);
