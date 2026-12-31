// Moves pages of this repo to the writing repo (kynd.info/writing). See docs/release.md.
//
//   npm run release -- list                 the next pages, and the links waiting for a page
//   npm run release -- check <slug>…        what stands in a page's way, its links included
//   npm run release -- reviewed <slug>…     record that the user has reviewed pages
//   npm run release -- port <slug>…         write pages into the writing repo
//   npm run release -- verify               build the writing repo and check every ported page
//   npm run release -- published            record ported pages as released, once they are live
//
// It never commits or pushes. The writing repo is ../../Writing, or $WRITING_DIR.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import {
    DOCS, PUBLISHED, ROOT, SITE, demosIn, filesUnder, hash, headingIds, linksIn, loadPages, loadPlan, loadState,
    longestPost, postLength, publishedText, read, reviewOf, reviewedText, saveState, statusOf, waitingLinks, withoutAlts,
} from './lib.mjs';

const WRITING = resolve(ROOT, process.env.WRITING_DIR ?? '../../Writing');
const [command = 'list', ...rest] = process.argv.slice(2);
const flags = new Set(rest.filter(a => a.startsWith('--'))), slugs = rest.filter(a => !a.startsWith('--'));
const today = () => new Date().toLocaleDateString('sv');
const stop = message => { console.error(`\n${message}`); process.exit(1); };
const inWriting = path => join(WRITING, path);
const git = (...args) => execFileSync('git', ['-C', WRITING, ...args], { encoding: 'utf8' }).trim();

const pages = loadPages(), plan = loadPlan(), state = loadState();
const HOME = 'src/content/docs/index.md';

// ── Checks ──

/** `work` on each item, a few at a time. */
async function each(items, work, atOnce = 8) {
    const queue = [...items];
    await Promise.all(Array.from({ length: atOnce }, async () => { while (queue.length) await work(queue.shift()); }));
}

const get = url => fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0', 'accept-language': 'en' } });

/** What is wrong with a link to another site: '' when it works, and `unsure` when the site would not say. */
async function externalProblem(url) {
    try {
        const response = await get(url);
        if (/youtube\.com\/watch|youtu\.be\//.test(url)) {
            const status = (await response.text()).match(/"playabilityStatus":\{"status":"(\w+)"/)?.[1];
            return status === 'OK' ? {} : { problem: `video ${status ?? 'not readable'}`, unsure: !status || status === 'LOGIN_REQUIRED' };
        }
        await response.body?.cancel();
        if (response.ok) return {};
        return { problem: `${response.status}`, unsure: [401, 403, 405, 429, 503].includes(response.status) };
    } catch (error) {
        return { problem: error.cause?.code ?? error.name, unsure: true };
    }
}

/** `{ errors, notes }`: an error stops a release, a note is for a person to read. `together` are pages going out with this one. */
async function check(slug, { withoutChoices = false, external = true, together = [] } = {}) {
    const errors = [], notes = [], page = pages.get(slug);
    if (!page) return { errors: ['no such page'], notes };
    if (!['page', 'local'].includes(page.kind)) return { errors: [`a ${page.kind} page is not released by itself`], notes };
    const text = withoutChoices ? withoutAlts(page.text) : page.text;

    if (page.section === 'working-draft') errors.push('still in Working Draft: move it to a section first');
    const choices = (text.match(/^\[ALT.*$/gm) ?? []).length;
    if (choices) errors.push(`${choices} [ALT] demo${choices > 1 ? 's' : ''} to choose from (--without-alts leaves them out)`);
    for (const demo of demosIn(text)) if (!existsSync(join(ROOT, 'public/demos', demo, 'index.html'))) errors.push(`no such demo: ${demo}`);
    for (const { slug: target, anchor } of linksIn(text)) {
        const to = pages.get(target);
        if (!to) errors.push(`link to a page that does not exist: /${target}`);
        else if (anchor && !headingIds(to.text).includes(anchor)) errors.push(`no heading #${anchor} on /${target}`);
    }
    if (page.kind === 'page' && !reviewOf(page, state).done) errors.push(`the user has not reviewed it (${reviewOf(page, state).label.toLowerCase()})`);
    const clash = existsSync(inWriting('src/content/docs')) && filesUnder(WRITING, 'src/content/docs')
        .find(f => f.endsWith('.md') && !f.startsWith(DOCS) && new RegExp(`^slug: *${slug}$`, 'm').test(readFileSync(inWriting(f), 'utf8')));
    if (clash) errors.push(`writing already has the slug: ${clash}`);
    const post = plan.find(p => p.slug === slug);
    if (page.kind === 'page' && !post) errors.push('no entry in release/plan.json');
    if (post && postLength(longestPost(post)) > 280) errors.push(`the longest post is ${postLength(longestPost(post))} long for X (280 at most)`);

    for (const top of topPages(slug)) {
        if (!reviewOf(top, state).done) notes.push(`goes out with its top page, which the user has not reviewed: ${top.slug}`);
    }
    const live = new Set([...Object.keys(state.pages), slug, ...together]);
    const { held } = publishedText(text, new Set([...live, ...liveIndexes(live)]));
    if (held.length) notes.push(`links to hold until those pages are out: ${held.join(', ')}`);
    text.split('\n').forEach((line, i) => {
        const near = line.match(/\b(?:earlier|previous|next|following) pages?\b|(?:前|次|これまで|以降|続く)のページ/);
        if (near) notes.push(`line ${i + 1} counts on the order of the pages: "${near[0]}"`);
    });
    if (external) {
        await each(new Set([...text.matchAll(/(?:\]\(|href=")(https?:\/\/(?:[^\s"()]|\([^\s"()]*\))+)/g)].map(m => m[1])), async url => {
            const { problem, unsure } = await externalProblem(url);
            if (problem) (unsure ? notes : errors).push(`${unsure ? 'could not check' : 'broken link'} (${problem}): ${url}`);
        });
    }
    return { errors, notes };
}

/** The top pages that go out for the first time with this page. */
function topPages(slug) {
    const live = Object.keys(state.pages), before = new Set(live.length ? liveIndexes(new Set(live)) : []);
    return liveIndexes(new Set([slug])).filter(s => !before.has(s)).map(s => pages.get(s));
}

/** Every page the published table of contents lists: those in the plan and their top pages. */
const plannedPages = () => {
    const slugs = plan.map(p => p.slug);
    return new Set([...slugs, ...liveIndexes(new Set(slugs))]);
};

/** Records that the user has reviewed pages, as they stand now. */
function reviewed() {
    if (!slugs.length) stop('Which page? npm run release -- reviewed <slug>');
    const unknown = slugs.filter(slug => !pages.has(slug));
    if (unknown.length) stop(`No such page: ${unknown.join(', ')}`);
    state.reviewed ??= {};
    for (const slug of slugs) state.reviewed[slug] = { date: today(), source: hash(reviewedText(pages.get(slug))) };
    saveState(state);
    slugs.forEach(slug => console.log(`✓ reviewed: ${pages.get(slug).title}`));
}

async function report(list, options) {
    let failed = 0;
    for (const slug of list) {
        const { errors, notes } = await check(slug, options);
        console.log(`\n${errors.length ? '✗' : '✓'} ${pages.get(slug)?.title ?? slug}`);
        errors.forEach(e => console.log(`   stop  ${e}`));
        notes.forEach(n => console.log(`   note  ${n}`));
        if (errors.length) failed++;
    }
    return failed;
}

// ── Porting ──

/** The indexes that are out while the pages in `live` are: the series', and each section's with a page. */
function liveIndexes(live) {
    const folders = new Set([...live].map(slug => pages.get(slug).section));
    return [...pages.values()].filter(p => p.kind === 'series' || (p.kind === 'section' && folders.has(p.section))).map(p => p.slug);
}

/** Every file the ported pages need, as `Map(path in writing → contents)`; notes the links held on each page. */
function build() {
    const files = new Map(), live = new Set(Object.keys(state.pages)), indexes = liveIndexes(live);
    const out = new Set([...live, ...indexes]), demos = new Set();
    for (const slug of live) {
        const entry = state.pages[slug], source = read(`${PUBLISHED}/${slug}.md`);
        // A page moved to another section here moves there too.
        const { file } = pages.get(slug);
        const { text, held } = publishedText(source, out);
        entry.held = held;
        demosIn(source).forEach(d => demos.add(d));
        files.set(`${DOCS}/${file}`, text);
    }
    for (const slug of indexes) {
        const page = pages.get(slug), planned = page.kind === 'series' ? plannedPages() : null;
        files.set(`${DOCS}/${page.file}`, publishedText(page.text, out, { list: true, planned }).text);
    }

    const folders = ['public/lib', 'public/styles', ...[...demos].map(d => `public/demos/${d}`)];
    if ([...demos].some(d => d.startsWith('sound-maker/'))) folders.push('public/demos/sound-maker/lib', 'public/demos/sound-maker/samples');
    for (const path of [...folders.flatMap(f => filesUnder(ROOT, f)), ...Object.keys(state.shared)]) files.set(path, readFileSync(join(ROOT, path)));
    return files;
}

/**
 * Brings the writing repo to what `build` gives. Stops before writing anything if a file there
 * was changed by hand since the last port, so nothing is lost.
 */
function sync() {
    const files = build(), changed = [], conflicts = [];
    const there = path => (existsSync(inWriting(path)) ? hash(readFileSync(inWriting(path))) : null);
    for (const [path, data] of files) {
        const now = there(path);
        if (now === hash(data)) continue;
        if (now && now !== state.files[path] && now !== state.shared[path]) conflicts.push(path);
        changed.push(path);
    }
    const gone = Object.keys(state.files).filter(path => !files.has(path) && there(path));
    conflicts.push(...gone.filter(path => there(path) !== state.files[path]));
    if (conflicts.length) stop(`Changed in the writing repo since the last port, so nothing was written:\n  ${conflicts.join('\n  ')}\nCarry those changes over here first.`);

    for (const path of changed) {
        mkdirSync(dirname(inWriting(path)), { recursive: true });
        writeFileSync(inWriting(path), files.get(path));
    }
    gone.forEach(path => rmSync(inWriting(path)));
    state.files = Object.fromEntries([...files].map(([path, data]) => [path, hash(data)]).sort());

    // The site's front page links to the series, after the other pages about sound.
    const home = readFileSync(inWriting(HOME), 'utf8');
    if (!home.includes('(/study-of-sound)')) {
        const link = `[${pages.get('study-of-sound').title}](/study-of-sound)`, after = /^\[.*\]\(\/the-secrets-of-sound-for-kids\)$/m;
        writeFileSync(inWriting(HOME), after.test(home) ? home.replace(after, m => `${m}\n\n${link}`) : `${home.trimEnd()}\n\n${link}\n`);
        changed.push(HOME);
    }
    return { changed, gone };
}

async function port() {
    if (!slugs.length) stop('Which page? npm run release -- port <slug>');
    if (!existsSync(inWriting('src/content/docs'))) stop(`No writing repo at ${WRITING}`);
    const list = [...new Set(slugs)], options = { withoutChoices: flags.has('--without-alts'), together: list };
    if (await report(list, options)) stop('Nothing was ported.');

    const waiting = waitingLinks(state);
    mkdirSync(join(ROOT, PUBLISHED), { recursive: true });
    for (const slug of list) {
        const { text } = pages.get(slug), kept = options.withoutChoices ? withoutAlts(text) : text;
        writeFileSync(join(ROOT, PUBLISHED, `${slug}.md`), kept);
        // `source` is this page as it stands here, to tell when it is edited later.
        state.pages[slug] = { status: 'ported', ported: today(), source: hash(text), held: [] };
    }
    const { changed, gone } = sync();
    saveState(state);

    console.log(`\nWritten to ${WRITING}: ${changed.length} files${gone.length ? `, ${gone.length} removed` : ''}`);
    changed.filter(f => !f.startsWith('public/')).forEach(f => console.log(`  ${f}`));
    for (const slug of list) if (waiting.has(slug)) console.log(`Linked again to ${slug}: ${waiting.get(slug).join(', ')}`);
    console.log('\nNext: npm run release -- verify');
}

// ── Checking the built site ──

function verify() {
    const run = script => execFileSync('npm', ['run', script], { cwd: WRITING, stdio: ['ignore', 'ignore', 'inherit'] });
    if (!flags.has('--built')) {
        run('build:index');
        run('build');
    }
    const dist = inWriting('dist'), problems = [], seen = new Set();
    const has = path => existsSync(join(dist, path.replace(/^\/writing\/?/, '').replace(/[?#].*/, '')));
    // A demo's own files, followed from its page through every import.
    const follow = path => {
        if (seen.has(path)) return;
        seen.add(path);
        if (!existsSync(path)) { problems.push(`missing: ${relative(dist, path)}`); return; }
        if (!/\.(html|js)$/.test(path)) return;
        const code = readFileSync(path, 'utf8');
        for (const [, to] of code.matchAll(/(?:from|import|src=|href=|import\()\s*["'](\.{1,2}\/[^"']+)["']/g)) follow(resolve(dirname(path), to));
    };
    const live = Object.keys(state.pages);
    for (const slug of [...live, ...liveIndexes(new Set(live))]) {
        const path = join(dist, slug, 'index.html');
        if (!existsSync(path)) { problems.push(`${slug}: not built`); continue; }
        const html = readFileSync(path, 'utf8'), body = html.slice(html.indexOf('class="page-title"'));
        if (/\[ALT/.test(body)) problems.push(`${slug}: an [ALT] label`);
        for (const [, url] of body.matchAll(/(?:href|src)="(\/[^"/][^"]*)"/g)) if (!has(url)) problems.push(`${slug}: nothing at ${url}`);
        demosIn(body).forEach(demo => follow(join(dist, 'demos', demo, 'index.html')));
    }
    if (problems.length) stop(`Problems in the built site:\n  ${[...new Set(problems)].join('\n  ')}`);
    console.log(`\n✓ ${live.length} pages built, their links lead somewhere, and their demos have every file (${seen.size}).`);
    console.log(`To look at them: cd ${WRITING} && npm run preview\n\nTo publish, commit in the writing repo:`);
    console.log(git('status', '--short', '--', ...Object.keys(state.files), HOME, 'public/search-index.json').split('\n').slice(0, 12).map(l => `  ${l}`).join('\n'));
}

async function published() {
    const waiting = Object.entries(state.pages).filter(([, p]) => p.status === 'ported').map(([slug]) => slug);
    if (!waiting.length) stop('No ported page is waiting.');
    for (const slug of waiting) {
        const response = await get(`${SITE}/${slug}/`).catch(() => null);
        if (!response?.ok) { console.log(`✗ ${slug}: not live yet (${response?.status ?? 'no answer'})`); continue; }
        Object.assign(state.pages[slug], { status: 'released', released: today() });
        console.log(`✓ ${slug}: ${SITE}/${slug}`);
    }
    saveState(state);
}

// ── The list ──

function list() {
    const next = plan.filter(p => !state.pages[p.slug]).slice(0, 5);
    console.log(`${Object.values(state.pages).filter(p => p.status === 'released').length} released, ${plan.length} planned\n\nNext:`);
    next.forEach(({ slug }) => console.log(`  ${pages.get(slug).title}  (${slug})  ${statusOf(pages.get(slug), state).label}`));
    const waiting = waitingLinks(state);
    if (waiting.size) console.log('\nLinks waiting for a page:');
    for (const [slug, from] of waiting) console.log(`  ${slug} ← ${from.join(', ')}`);
}

const COMMANDS = { list, reviewed, port, verify, published, check: async () => {
    const failed = await report(slugs.length ? slugs : plan.map(p => p.slug), { withoutChoices: flags.has('--without-alts'), external: !flags.has('--offline') });
    if (failed) process.exitCode = 1;
} };
if (!COMMANDS[command]) stop(`Commands: ${Object.keys(COMMANDS).join(', ')}`);
await COMMANDS[command]();
