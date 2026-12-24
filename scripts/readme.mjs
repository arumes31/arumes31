// Builds README.md and its pictures in assets/ from public GitHub data.
// Runs daily in .github/workflows/profile-readme.yml. Locally: GITHUB_TOKEN=$(gh auth token) node scripts/readme.mjs
// One-line summaries and groups are in projects.json; a repository missing there is listed under "new".
import { readFileSync, writeFileSync } from 'node:fs';

const LOGIN = 'arumes31';
const at = (path) => new URL(path, import.meta.url);

// --- Data -------------------------------------------------------------------------------------------------------

const api = async (query, variables = {}) => {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}` },
    body: JSON.stringify({ query, variables: { login: LOGIN, ...variables } }),
  });
  const body = await res.text();
  if (!res.ok || JSON.parse(body).errors) throw new Error(`GitHub API ${res.status}: ${body.slice(0, 500)}`);
  return JSON.parse(body).data;
};

const DAYS = 'contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}';
const flat = (c) => c.contributionCalendar.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }));

async function fetchRepos() {
  const repos = [];
  let total;
  for (let after = null, more = true; more;) {
    const { user } = await api(`query($login:String!,$after:String){user(login:$login){
      repositories(first:25,after:$after,privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false){
        totalCount pageInfo{hasNextPage endCursor}
        nodes{name url description createdAt isArchived stargazerCount primaryLanguage{name}
          languages(first:50){edges{size node{name}}} pullRequests(states:MERGED){totalCount}
          defaultBranchRef{target{... on Commit{history{totalCount}}}}}}}}`, { after });
    repos.push(...user.repositories.nodes);
    total = user.repositories.totalCount;
    ({ hasNextPage: more, endCursor: after } = user.repositories.pageInfo);
  }
  if (repos.length !== total) throw new Error(`GitHub API returned ${repos.length} of ${total} repositories`);
  return repos;
}

async function fetchActivity() {
  const now = await api(`query($login:String!,$opened:String!,$merged:String!){
    user(login:$login){contributionsCollection{contributionYears ${DAYS}}}
    opened:search(type:ISSUE,query:$opened){issueCount} merged:search(type:ISSUE,query:$merged){issueCount}}`,
  { opened: `author:${LOGIN} is:pr is:public`, merged: `author:${LOGIN} is:pr is:public is:merged` });
  const { contributionYears } = now.user.contributionsCollection;
  const past = await api(`query($login:String!){user(login:$login){${contributionYears.map((y) => `y${y}:contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){${DAYS}}`).join(' ')}}}`);
  return {
    calendar: flat(now.user.contributionsCollection),
    history: Object.values(past.user).flatMap(flat),
    pullRequests: now.opened.issueCount,
    merged: now.merged.issueCount,
  };
}

const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
/** Shortens to n characters at a word boundary. */
export const cut = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/[\s,:;.]+\S*$/, '') + '…');

/** Lengths of the current and the longest run of days with contributions. A still empty last day does not end a run. */
export function streaks(days) {
  const list = [...days].sort((a, b) => a.date.localeCompare(b.date));
  if (list.at(-1)?.count === 0) list.pop();
  let current = 0, longest = 0;
  for (const d of list) longest = Math.max(longest, current = d.count ? current + 1 : 0);
  return { current, longest };
}

export function derive({ repos, calendar: all, history, pullRequests, merged }, groups) {
  // Whole days only, because scheduled runs start hours late at random times. Today counts for the streak alone.
  const calendar = all.slice(0, -1), asOf = calendar.at(-1).date, today = all.at(-1).date;
  const known = new Map(groups.flatMap((g) => Object.entries(g.projects).map(([name, short]) => [name, { short, group: g.label }])));
  const projects = repos.filter((r) => r.name !== LOGIN && r.defaultBranchRef).map((r) => ({
    name: r.name,
    url: r.url,
    desc: r.description || known.get(r.name)?.short || 'No description yet',
    short: cut(known.get(r.name)?.short || r.description || 'No description yet', 40),
    group: known.get(r.name)?.group ?? 'new',
    lang: r.primaryLanguage?.name ?? 'none',
    stars: r.stargazerCount,
    commits: r.defaultBranchRef.target.history.totalCount,
    merged: r.pullRequests.totalCount,
    created: r.createdAt.slice(0, 10),
    archived: r.isArchived,
  })).sort((a, b) => b.stars - a.stars || b.commits - a.commits);
  const bytes = {}, months = {}, weekdays = Array(7).fill(0);
  for (const r of repos) if (r.name !== LOGIN) for (const { size, node } of r.languages.edges) bytes[node.name] = (bytes[node.name] ?? 0) + size;
  for (const d of calendar) {
    months[d.date.slice(0, 7)] = (months[d.date.slice(0, 7)] ?? 0) + d.count;
    weekdays[(new Date(d.date).getUTCDay() + 6) % 7] += d.count;
  }
  return {
    asOf, calendar, projects, weekdays, pullRequests, merged,
    groups: [...groups.map((g) => g.label), 'new'].filter((g) => projects.some((p) => p.group === g)),
    months: Object.entries(months).slice(-12).map(([month, total]) => ({ month, total })),
    languages: Object.entries(bytes).map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size),
    total: sum(calendar, (d) => d.count),
    best: calendar.reduce((a, b) => (b.count > a.count ? b : a)),
    streak: streaks(history.filter((d) => d.date <= today)),
    stars: sum(projects, (p) => p.stars),
    commits: sum(projects, (p) => p.commits),
  };
}

// --- Drawing ----------------------------------------------------------------------------------------------------

const W = 846, BG = '#121411', FG = '#d6d9cc', DIM = '#959b8a';
const HEAT = ['#5fcf8a', '#d9cf62', '#e8574c'], BLUE = ['#3f6fd8', '#7fd0f0'], ROSE = ['#c4527c', '#f3b0a0'], GRASS = ['#3f8f63', '#b9e08a'];
const END = 'text-anchor="end"', BOLD = 'font-weight="700"';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (n) => n.toLocaleString('en-US');
const date = (d, opts) => new Date(d).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
const count = (n) => `${fmt(n)} ${n === 1 ? 'day' : 'days'}`;
const day = (d) => `${+d.slice(8)} ${date(d, { month: 'short' })}`;
const text = (x, y, s, attrs = '') => `<text x="${x}" y="${y}" ${attrs}>${esc(s)}</text>`;
const face = (family, file, weight) => `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(at(`fonts/${file}`)).toString('base64')}) format('woff2')}`;

/** Colour at position p (0 to 1) of a gradient. */
const mix = (stops, p) => {
  const q = Math.min(0.9999, Math.max(0, p)) * (stops.length - 1), i = Math.floor(q);
  const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  return '#' + rgb(stops[i]).map((v, k) => Math.round(v + (rgb(stops[i + 1])[k] - v) * (q - i)).toString(16).padStart(2, '0')).join('');
};
/** Columns of dots for values 0 to 1, coloured by height. dir -1 grows up, 1 grows down. */
const dots = (vals, x0, y0, px, py, rows, ramp, dir = -1) => Array.from({ length: rows }, (_, r) => {
  const path = vals.map((v, i) => (Math.round(v * rows) > r ? `M${(x0 + i * px).toFixed(1)} ${(y0 + dir * r * py).toFixed(1)}h0` : '')).join('');
  return path && `<path d="${path}" stroke="${mix(ramp, r / rows)}"/>`;
}).join('');
const meter = (x, y, n, p, ramp) => Array.from({ length: n }, (_, i) => `<rect x="${x + i * 8}" y="${y - 8}" width="6" height="8" ${i < Math.max(1, Math.round(p * n)) ? `class="lit" style="--i:${i}" fill="${mix(ramp, i / n)}"` : 'fill="#33372f"'}/>`).join('');
/** Panel with its key, title and an optional note set into the top border. */
const box = (x, y, w, h, colour, key, title, note = '') => {
  const tw = title.length * 7.8 + 14, nw = note.length * 7.2;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${BG}" stroke="${colour}" stroke-width="1.5"/><path d="M${x + 14} ${y + 6}v-6m${tw + 6} 0v6" stroke="${colour}" stroke-width="1.5"/><rect x="${x + 15}" y="${y - 3}" width="${tw + 4}" height="6" fill="${BG}"/>`
    + text(x + 19, y + 1, key, `font-size="10" fill="#ef6f66" ${BOLD}`) + text(x + 28, y + 4.5, title, `font-size="13" ${BOLD}`)
    + (note && `<rect x="${x + w - 24 - nw}" y="${y - 3}" width="${nw + 12}" height="6" fill="${BG}"/>` + text(x + w - 18, y + 4.5, note, `font-size="12" ${END} fill="${DIM}"`));
};
/** Word wrap by character count: the font is monospaced. Splits words that are longer than a line. */
const wrap = (s, n) => s.replace(new RegExp(`\\S{${n}}(?=\\S)`, 'g'), '$& ').split(/\s+/).reduce((lines, word) => {
  const next = `${lines.at(-1)} ${word}`.trim();
  if (lines.at(-1) && next.length > n) lines.push(word); else lines[lines.length - 1] = next;
  return lines;
}, ['']);

function header(d) {
  return `<g class="logo">${[...LOGIN].map((c, i) => text(26 + i * 98.4, 132, c, `style="--i:${i}" fill="${mix(HEAT, i / (LOGIN.length - 1))}"`)).join('')}</g>`
    + text(30, 168, 'Daniel, systems engineer in Austria. Self-hosted software, one process each.', 'font-size="14"')
    + text(816, 168, `${day(d.asOf)} ${d.asOf.slice(0, 4)}`, `font-size="14" ${END} fill="${DIM}"`);
}

function cpu(d, y) {
  const best = Math.max(1, d.best.count), root = (v) => Math.sqrt(v / best), x0 = 44, mid = y + 196;
  const perDay = [], mean7 = [];
  for (let i = 0; i < d.calendar.length; i += 2) {
    const week = d.calendar.slice(Math.max(0, i - 6), i + 1);
    perDay.push(root(Math.max(d.calendar[i].count, d.calendar[i + 1]?.count ?? 0)));
    mean7.push(root(sum(week, (c) => c.count) / week.length));
  }
  const px = 540 / perDay.length;
  let o = box(14, y, 818, 306, '#64876a', '1', 'contributions', 'one column = 2 days');
  for (const v of [1, 5, 10, 25, 50, 100, 225, 400, 900, 1600, 2500, 4900].filter((v) => v <= best).slice(-4)) {
    const r = (mid - root(v) * 172).toFixed(1);
    o += `<path d="M${x0} ${r}h542" stroke="#2a2e27"/>` + text(40, +r + 4, v, `font-size="10" ${END} fill="${DIM}"`);
  }
  o += `<g class="dots" stroke-width="2.3">${dots(perDay, x0 + 2, mid - 2, px, 2.95, 59, HEAT)}${dots(mean7, x0 + 2, mid + 20, px, 2.95, 24, GRASS, 1)}</g>`;
  for (const { month } of d.months) {
    const i = d.calendar.findIndex((c) => c.date.startsWith(month));
    if (i < d.calendar.length - 14) o += text((x0 + (i / 2) * px).toFixed(1), mid + 12, date(month, { month: 'short' }), `font-size="10.5" fill="${DIM}"`);
  }
  o += text(24, y + 297, `up ${d.streak.current}d`, `font-size="12" ${BOLD} fill="#5fcf8a"`) + text(94, y + 297, 'current streak. Top: contributions per day. Below: 7-day mean.', `font-size="11" fill="${DIM}"`);

  const x = 604, most = Math.max(1, ...d.weekdays), mean = (n) => (sum(d.calendar.slice(-n), (c) => c.count) / n).toFixed(0);
  o += box(x, y + 20, 214, 268, '#4d574c', '', 'weekdays');
  d.weekdays.forEach((n, i) => {
    const q = y + 50 + i * 22;
    o += text(x + 12, q, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i], 'font-size="12"') + meter(x + 46, q, 10, n / most, HEAT)
      + text(x + 158, q, `${Math.round((100 * n) / Math.max(1, d.total))}%`, `font-size="12" ${END} fill="${DIM}"`) + text(x + 202, q, fmt(n), `font-size="12" ${END}`);
  });
  [['Year', fmt(d.total)], ['Mean 365/30/7', `${mean(365)} ${mean(30)} ${mean(7)}`], [`Peak ${day(d.best.date)}`, fmt(d.best.count)], ['Longest streak', count(d.streak.longest)]].forEach(([k, v], i) => {
    const q = y + 212 + i * 20;
    o += text(x + 12, q, k, `font-size="12" fill="${DIM}"`) + text(x + 202, q, v, `font-size="12" ${END} ${BOLD}`);
  });
  return o;
}

function mem(d, y) {
  const all = sum(d.languages, (l) => l.size), mb = (n) => `${(n / 1e6).toFixed(1)} MB`;
  return box(14, y, 402, 214, '#8a8a5a', '2', 'languages', `${d.languages.length} in total`)
    + text(28, y + 26, 'Total:', 'font-size="12"') + text(402, y + 26, `${mb(all)} of code`, `font-size="12" ${END} ${BOLD}`)
    + d.languages.slice(0, 8).map((l, i) => {
      const q = y + 50 + i * 20.5;
      return text(28, q, cut(l.name, 11), 'font-size="12"') + meter(114, q, 19, l.size / d.languages[0].size, BLUE)
        + text(330, q, `${((100 * l.size) / all).toFixed(1)}%`, `font-size="12" ${END}`) + text(402, q, mb(l.size), `font-size="12" ${END} fill="${DIM}"`);
    }).join('');
}

function net(d, y) {
  const started = d.months.map((m) => d.projects.filter((p) => p.created.startsWith(m.month)).length);
  const most = Math.max(1, ...d.months.map((m) => m.total)), mostStarted = Math.max(1, ...started), x = 446, mid = y + 112;
  const columns = (f) => d.months.flatMap((m, i) => Array.from({ length: 8 }, (_, k) => (k < 7 ? f(m, i) : 0)));
  return box(430, y, 402, 214, '#6877ad', '3', 'months', 'last 12')
    + `<g class="dots" stroke-width="2.6">${dots(columns((m) => m.total / most), x, mid, 3.9, 3.3, 25, BLUE)}${dots(columns((m, i) => started[i] / mostStarted), x, mid + 20, 3.9, 3.1, 11, ROSE, 1)}</g>`
    + d.months.map((m, i) => text((x + 12 + i * 31.2).toFixed(1), mid + 13.5, date(m.month, { month: 'short' }), `font-size="10.5" text-anchor="middle" fill="${DIM}"`)).join('')
    + text(444, y + 182, 'up', `font-size="12" ${BOLD} fill="#7fd0f0"`) + text(466, y + 182, `contributions, peak ${fmt(most)}`, 'font-size="12"')
    + text(444, y + 201, 'down', `font-size="12" ${BOLD} fill="#f3b0a0"`) + text(480, y + 201, `new projects, peak ${Math.max(...started)}`, 'font-size="12"')
    + text(818, y + 182, `PR ${fmt(d.pullRequests)}`, `font-size="12" ${END}`) + text(818, y + 201, `merged ${fmt(d.merged)}`, `font-size="12" ${END}`);
}

/** Days since the repository was created; 0 for one created after the last full day. */
const age = (d, p) => Math.max(0, Math.round((new Date(d.asOf) - new Date(p.created)) / 864e5));

/** The most starred projects as separate pictures, two side by side, so that each can link to its repository. */
function cards(d) {
  const top = d.projects.slice(0, 4), lines = top.map((p) => wrap(cut(p.desc, 300), 50));
  const h = 52 + 17 * Math.max(...lines.map((l) => l.length));
  return top.map((p, i) => {
    const left = i % 2 ? 4 : 0, x = left + 14; // 8 px of space between the two
    return picture(W / 2, h + 28, p.name, `<rect x="${left}" width="419" height="${h + 28}" rx="10" fill="${BG}"/>` + box(x, 14, 391, h, '#a26a62', '', cut(p.name, 30), `${fmt(p.stars)} stars`)
      + lines[i].map((l, k) => text(x + 14, 39 + k * 17, l, 'font-size="12"')).join('')
      + text(x + 14, h + 3, `${cut(p.lang, 11)}  ${fmt(p.commits)} commits  ${fmt(p.merged)} PRs  elapsed ${age(d, p)}d`, 'font-size="12" fill="#d9cf62"'));
  });
}

function processes(d, y) {
  const sorted = (order) => [...d.projects].sort((a, b) => a.archived - b.archived || order(a, b)); // archived projects stay at the bottom
  const list = sorted((a, b) => b.commits - a.commits), most = Math.max(1, ...list.map((p) => p.commits)), h = 72 + list.length * 17, archived = list.filter((p) => p.archived).length;
  const slots = (order) => new Map(sorted(order).map((p, i) => [p, i]));
  const byPRs = slots((a, b) => b.merged - a.merged), byName = slots((a, b) => a.name.localeCompare(b.name));
  let o = box(14, y, 818, h, '#a26a62', '4', 'projects', 'sorted by commits').replace(/<text[^>]*>sorted by commits<\/text>/, (note) => `<g class="note">${note}${note.replace('commits', 'PRs')}${note.replace('commits', 'name')}</g>`);
  for (const [x, s, attrs = ''] of [[44, 'Pid', END], [52, 'Program'], [246, 'Command'], [542, 'Language'], [662, 'PRs', END], [720, 'Commits', END], [778, '%', END], [820, 'Age', END]]) o += text(x, y + 24, s, `font-size="12" ${BOLD} ${attrs}`);
  o += `<rect class="bar" x="20" y="${y + 30.5}" width="806" height="17" fill="#34507d"/>`;
  list.forEach((p, i) => {
    const q = y + 43 + i * 17, share = p.commits / most;
    const a = `font-size="12" fill="${mix(['#e6e9dc', '#a9ae9f'], i / list.length)}"`;
    o += `<g class="row" style="--prs:${(byPRs.get(p) - i) * 17}px;--name:${(byName.get(p) - i) * 17}px">`;
    o += text(44, q, i + 1, `${a} ${END}`) + text(52, q, cut(p.name, 26), `${a} ${BOLD}`) + text(246, q, p.short, a) + text(542, q, cut(p.lang, 11) + (p.archived ? ' z' : ''), a)
      + text(662, q, fmt(p.merged), `${a} ${END}`) + text(720, q, fmt(p.commits), `${a} ${END}`) + text(778, q, ((100 * p.commits) / d.commits).toFixed(1), `${a} ${END}`) + text(820, q, `${age(d, p)}d`, `${a} ${END}`)
      + `<path class="dots" d="${Array.from({ length: Math.max(1, Math.round(5 * share)) }, (_, k) => `M${728 + k * 4} ${q - 2}h0M${728 + k * 4} ${q - 6}h0`).join('')}" stroke="${mix(HEAT, share)}" stroke-width="2.4"/></g>`;
  });
  return [o + text(28, y + h - 9, `${list.length} processes, ${list.length - archived} running, ${archived} archived (z). % is the share of all ${fmt(d.commits)} commits, age is in days. ${fmt(d.stars)} stars.`, `font-size="11.5" fill="${DIM}"`), h];
}

/**
 * Everything that moves. Without it, as for visitors who asked for less motion, the picture is complete and sorted by commits.
 * The logo and the meters move in shared ticks (0.25 s and 0.1 s): every tick redraws the picture, and smooth motion takes more than twice the processor time.
 */
const motion = (rows) => {
  // The list is sorted again only when the selection has passed the last row: walk through all rows, hide, sort, start again.
  const walk = 30, move = 1.2, pct = (seconds, of) => `${+((100 * seconds) / of).toFixed(3)}%`, sort = (seconds) => pct(seconds, 3 * walk);
  return `.bar,.note text+text{opacity:0}@media(prefers-reduced-motion:no-preference){
.logo text{animation:heat 8s steps(8) calc(var(--i)*-.5s) infinite}@keyframes heat{0%,to{fill:${HEAT[0]}}25%,75%{fill:${HEAT[1]}}50%{fill:${HEAT[2]}}}
.lit{animation:run 3s steps(1) calc(var(--i)*.1s) infinite}@keyframes run{0%{opacity:.25}3.4%{opacity:.6}6.7%,to{opacity:1}}
.bar{animation:walk ${walk}s steps(${rows}) infinite,show ${walk}s steps(1) infinite}@keyframes walk{${pct(walk - move, walk)},to{transform:translateY(${rows * 17}px)}}@keyframes show{0%{opacity:1}${pct(walk - move, walk)},to{opacity:0}}
.row{animation:sort ${3 * walk}s cubic-bezier(.65,0,.35,1) infinite}@keyframes sort{0%,${sort(walk - move)},to{transform:none}${sort(walk)},${sort(2 * walk - move)}{transform:translateY(var(--prs))}${sort(2 * walk)},${sort(3 * walk - move)}{transform:translateY(var(--name))}}
.note text{animation:commits ${3 * walk}s steps(1) infinite}.note text:nth-child(2){animation-name:prs}.note text:nth-child(3){animation-name:name}
@keyframes commits{0%,${sort(3 * walk - move / 2)}{opacity:1}${sort(walk - move / 2)}{opacity:0}}@keyframes prs{0%,${sort(2 * walk - move / 2)}{opacity:0}${sort(walk - move / 2)}{opacity:1}}@keyframes name{0%,${sort(3 * walk - move / 2)}{opacity:0}${sort(2 * walk - move / 2)}{opacity:1}}}`;
};

/** A self-contained SVG with 8 px of space below, which separates it from the next one in the README. */
const picture = (w, h, label, content, css = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h + 8}" width="${w}" height="${h + 8}" role="img" aria-label="${esc(label)}"><style>${face('JetBrains Mono', 'jetbrains-mono.woff2', '400 700')}text{font-family:'JetBrains Mono',monospace;white-space:pre}.dots{stroke-linecap:round;fill:none}${css}</style><g fill="${FG}">${content}</g></svg>\n`;

/** File name to SVG for every picture in the README. */
export function pictures(d) {
  const [list, height] = processes(d, 14), back = (h) => `<rect width="${W}" height="${h}" rx="10" fill="${BG}"/>`;
  return {
    'monitor.svg': picture(W, 748, `System monitor for ${LOGIN}`, back(748) + header(d) + cpu(d, 194) + mem(d, 520) + net(d, 520), `${face('Doto', 'doto.woff2', '400 800')}.logo text{font:800 164px 'Doto',monospace}${motion(d.projects.length)}`),
    ...Object.fromEntries(cards(d).map((svg, i) => [`card-${i + 1}.svg`, svg])),
    'projects.svg': picture(W, height + 28, 'All projects', back(height + 28) + list, motion(d.projects.length)),
  };
}

export function readme(d) {
  const pad = Math.min(28, Math.max(...d.projects.map((p) => p.name.length)) + 2), all = sum(d.languages, (l) => l.size);
  const tree = d.groups.map((g, i) => {
    const last = i === d.groups.length - 1, list = d.projects.filter((p) => p.group === g);
    return `${last ? '└' : '├'}─ <b>${esc(g)}</b>\n` + list.map((p, j) => `${last ? ' ' : '│'}  ${j === list.length - 1 ? '└' : '├'}─ <a href="${esc(p.url)}">${esc(p.name)}</a>${' '.repeat(Math.max(2, pad - p.name.length))}${esc(p.short)}${p.archived ? ' (archived)' : ''}`).join('\n');
  }).join('\n');
  const alt = `${LOGIN} as a terminal system monitor on ${day(d.asOf)} ${d.asOf.slice(0, 4)}. ${fmt(d.total)} contributions in the last year, current streak ${count(d.streak.current)}, longest ${count(d.streak.longest)}. ${d.projects.length} projects with ${fmt(d.commits)} commits and ${fmt(d.stars)} stars, ${fmt(d.merged)} of ${fmt(d.pullRequests)} pull requests merged. Main languages: ${d.languages.slice(0, 3).map((l) => `${l.name} ${((100 * l.size) / all).toFixed(1)}%`).join(', ')}.`;
  // align="top" keeps the pictures free of the gap that a line of text would leave below them.
  const img = (file, width, alt) => `<img src="assets/${file}" width="${width}" align="top" alt="${esc(alt)}">`;
  const top = d.projects.slice(0, 4).map((p, i) => `<a href="${esc(p.url)}">${img(`card-${i + 1}.svg`, '50%', `${p.name}: ${p.desc} ${fmt(p.stars)} stars, ${p.lang}, ${fmt(p.commits)} commits.`)}</a>`).join('');
  // No blank lines: one would end the HTML block and turn the rest into Markdown.
  return `<!-- Generated daily by scripts/readme.mjs. Edit that file or scripts/projects.json, not this one. -->
<p>${img('monitor.svg', '100%', alt)}${top}<a href="https://github.com/${LOGIN}?tab=repositories">${img('projects.svg', '100%', `All ${d.projects.length} projects sorted by commits, archived ones last, with language, pull requests and age. The tree below links to each of them.`)}</a></p>
<p>Hi, I'm Daniel, a systems engineer in Austria. I build self-hosted software, and every process above is a repository you can open and read. Click a card, or pick any project from the tree:</p>
<pre>~ $ pstree <a href="https://github.com/${LOGIN}">${LOGIN}</a>
${LOGIN}
${tree}</pre>
`;
}

if (process.argv[1] === import.meta.filename) {
  const [repos, activity] = await Promise.all([fetchRepos(), fetchActivity()]);
  const d = derive({ repos, ...activity }, JSON.parse(readFileSync(at('projects.json'), 'utf8')));
  if (!d.projects.length || !d.total) throw new Error('GitHub API returned no projects or no contributions');
  for (const [file, svg] of Object.entries(pictures(d))) writeFileSync(at(`../assets/${file}`), svg);
  writeFileSync(at('../README.md'), readme(d));
  console.log(`${d.asOf}: ${fmt(d.total)} contributions, ${d.projects.length} projects, streak ${d.streak.current}`);
  const fresh = d.projects.filter((p) => p.group === 'new').map((p) => p.name);
  if (fresh.length) console.log(`::notice::Not in scripts/projects.json yet: ${fresh.join(', ')}`);
}
