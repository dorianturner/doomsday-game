/** Writes every word a player can read into docs/CONTENT.md, so it can be reviewed like a script. Run `npm run content`. */
import { writeFileSync } from 'node:fs';
import {
  terms,
  LEGAL_FUND,
  OFFERS,
  LEGACY,
  PAIRS,
  DESK_RULE,
  BAY_TERMS,
  DEALS,
  STANDS,
  dealsOf,
  type Owner,
} from '../src/sim/content';
import { APPROVED } from '../src/story/approved';
import { ACKNOWLEDGE, AGAIN, CLIENTS } from '../src/story/clients';
import { newCampaign } from '../src/story/campaign';
import { DAYS } from '../src/story/days';
import { ALL_EVENINGS, GRIMBLE, MORNINGS, SHIP, afterWork, epilogue, TICKETED } from '../src/story/lines';
import { FATES } from '../src/story/endings';
import { COUNTED, ITSELF, KEEPSAKES, OPEN, STAYED, WALL, splash, translated } from '../src/story/finale';
import { OPENING, PREMISE } from '../src/story/opening';
import { FILMS, WINDOWS } from '../src/story/nights';
import { NAME_IT, PASSED } from '../src/story/lines';
import { ORDER, POWERS, headline } from '../src/story/powers';
import { INTRO } from '../src/story/tutorial';
import { verdict, EXAMPLES } from '../src/story/powers';
import { TASK, detail } from '../src/story/terms';

const out: string[] = [];
const ids: string[] = [];
const p = (s = '') => out.push(s);
const head = (id: string, title: string) => {
  ids.push(id);
  p(`### ${APPROVED.includes(id) ? '[Approved]' : '[Draft]'} ${title}`);
  p(`\`${id}\``);
  p();
};

p('## Clients');
p();
for (const c of CLIENTS) {
  head(`client:${c.id}`, `${c.name}. ${c.about}`);
  p(`As a friend: **${c.perk}.** As an enemy: **${c.foe}.**`);
  p();
  for (const t of c.meet) p(`> ${t}`);
  p();
  for (const v of c.visits) {
    p(`**Day ${v.day}**`);
    p();
    if (v.after) {
      p(`> (kept) ${v.after.kept}`);
      p(`> (broken) ${v.after.broken}`);
      p(`> (refused) ${v.after.refused}`);
      p('>');
      p(`> ${v.life}`);
      p('>');
    }
    p(`> **${v.says}**`);
    p();
    p(
      `- Task: **${TASK[c.id]}.** Info: ${detail(c.id, DAYS[v.day - 1].board.length)}. Paid +${terms(v.day).pays}, missed −${terms(v.day).costs}.`,
    );
    p(`- ${ACKNOWLEDGE[c.id]} — ${v.yes} (Wrong: ${AGAIN[c.id]})`);
    p(`- Paper: **${v.kept}** / **${v.broken}**`);
    p();
  }
}
p('## The four leaders, and deals from older saves');
p();
p(DESK_RULE);
p();
p('Named combinations');
for (const [name, parts] of PAIRS) p(`- **${name}** — ${parts.map((k) => OFFERS[k][1]).join(' + ')}`);

p();
for (const id of ORDER) {
  const P = POWERS[id];
  head(`power:${id}`, `${P.name}: ${P.who}`);
  for (const broken of [0, 1]) p('> ' + verdict(id, { chips: 80, kept: 2, broken }));
  p(
    'Older saves only — ' +
      dealsOf(id)
        .flatMap((k) => EXAMPLES[k].map((example) => example.label))
        .join(', '),
  );
  for (const t of P.rings) p(`> ☎ ${t}`);
  for (const t of P.meet) p(`> ${t}`);
  p();
  for (const t of P.chats) p(`> ${t.join(' / ')}\n`);
  p();
  p(`- Yes: ${P.yes} / No: ${P.no}`);
  p(`- To agree: ${P.agree} (Wrong: ${P.again})`);
  for (const t of P.calls) p(`- On the phone: ${t.join(' / ')}`);
  p(`- Front page: ${P.tomorrow}. Task: **${P.task}.** ${P.how}. News: **${P.done}**`);
  for (const [by, name, good, cost] of Object.values(OFFERS)) if (by === id) p(`- **${name}** ${good} ${cost}`);
  if (id === 'bay') p(BAY_TERMS);
  p('Previous signatures, honoured on existing saves');
  for (const [by, name, good, cost] of Object.values(LEGACY)) if (by === id) p(`- **${name}** ${good} ${cost}`);
  p('Older fixed terms');
  for (const k of dealsOf(id))
    p(`- Deal: **${DEALS[k].name}.** ${DEALS[k].good} ${DEALS[k].catch} Page: **${headline(k, 'harbour')}**`);
  p();
}
p('## Stalls in the pit');
p();
for (const s of STANDS) {
  head(`stand:${s.id}`, `${s.name}, sold by ${s.seller}`);
  p(`> Mags — ${INTRO[s.id]}`);
  p(s.how);
  if (s.id === 'lemon') p('On the box: ' + LEGAL_FUND);
  p();
  for (const g of s.signs) p(`- ${g.see}: ${g.means}`);

  p();
}
p('## The seven days');
p();
DAYS.forEach((d, i) => {
  head(`day:${i + 1}`, d.headline);
  for (const l of MORNINGS[i]) p(`- ${l.who} (morning): ${l.text}`);
  for (const l of d.beats.flatMap((b) => b.lines)) p(`- ${l.who}: ${l.text}`);
  p(`- Clients: ${d.clients.join(', ')}`);
  p(`- Stalls: ${d.board.join(', ')}`);
  p();
});
p('## When the ship comes in');
p();
for (const l of SHIP) p(`- ${l.who}: ${l.text}`);
p();
for (const [name, l] of Object.entries(TICKETED)) p(`- ${name} boards — ${l.text}`);
const c = newCampaign(1);
const evening = new Set<string>();
for (const day of Array.from({ length: DAYS.length }, (_, i) => i + 1))
  for (const tickets of [[], ['You'], ['Oswin'], ['Mags', 'Oswin'], ['You', 'Mags', 'Oswin']] as (typeof c.tickets)[])
    for (const price of [0, 1e6, null]) {
      const offer = day === 6 ? { by: 'bay' as const } : null;
      for (const [who, line] of Object.entries(
        afterWork(
          {
            ...c,
            day,
            tickets,
            last: offer,
            history: [{ day, chips: day === DAYS.length ? 110 : 30, kept: 1, broken: 0 }],
          },
          price,
          () => '£…',
        ),
      ))
        evening.add(`- ${who} — ${line}`);
    }
for (const line of evening) p(line);
p();
p('## One small thing every night');
p();
ALL_EVENINGS.forEach((scene, i) => {
  p(i < 6 ? `**Night ${i + 1}**` : `**Last night, ${i - 6} booked**`);
  p();
  for (const l of scene) p(`- ${l.who}: ${l.text}`);
  p();
});
p('## Overnight');
p();
FILMS.forEach((f, i) => {
  p(`**Night ${i + 1}**`);
  p();
  for (const s of f.shots) if (s.text) p(`- ${s.text}`);
  p(`- (friend) ${WINDOWS[f.window].good}`);
  p(`- (enemy) ${WINDOWS[f.window].bad}`);
  p();
});
p('## At the ship');
p();
p(`- mags: ${NAME_IT}`);
for (const [who, line] of Object.entries(PASSED)) p(`- ${who}, passed over: ${line}`);
p();
p('## Locking up');
p();
for (const k of KEEPSAKES)
  p(`- ${k.name} — ${k.who}: ${k.line} (after) ${k.after}${k.ashore ? ` (if you stayed) ${k.ashore}` : ''}`);
p();
p('## The thing in the bay');
p();
for (const bond of [2, -2]) {
  const c = newCampaign(1);
  c.clients.hoshino = { bond, last: null };
  for (const t of translated(c)) p(`- (${bond > 0 ? 'friend' : 'enemy'}) ${t}`);
}
p(`- (itself) ${ITSELF.leaving} (if you stayed) ${ITSELF.staying}`);
p();
p('## On the harbour wall');
p();
for (const [id, w] of Object.entries(WALL))
  p(
    `- ${id} — (friend) ${w.good} (enemy) ${w.bad}${w.empty ? ` (empty ship) ${w.empty}` : ''}${w.under ? ` (somebody else has the town) ${w.under}` : ''}`,
  );
p(`- mags: ${STAYED.mags}`);
p(`- oswin: ${STAYED.oswin} (empty ship) ${STAYED.oswinAlone}`);
p(`- penny: ${COUNTED}`);
p(`- penny, later: ${OPEN}`);
p();
p('## The last front page');
p();
for (let i = 0; i < 8; i++) {
  const c = newCampaign(1);
  c.tickets = (['You', 'Mags', 'Oswin'] as const).filter((_, k) => i & (1 << k));
  c.took = ['kettle'];
  p(`- (${c.tickets.join(', ') || 'nobody'}) ${splash(c)}`);
}
p();
p('## What became of them');
p();
for (const c of CLIENTS)
  p(`- ${c.name} — (kept) ${FATES[c.id].good} (broken) ${FATES[c.id].bad} (never) ${FATES[c.id].plain}`);
p();
p('## Who sailed');
p();
for (let i = 0; i < 8; i++) {
  const e = epilogue({ you: !!(i & 1), mags: !!(i & 2), oswin: !!(i & 4) });
  p(`- **${e.title}.** ${e.text}`);
}
p();
p('## Who is left in charge');
p();
for (const k of [...ORDER, 'pip', 'nobody'] as (Owner | 'nobody')[]) p(`- **${GRIMBLE[k].title}.** ${GRIMBLE[k].text}`);
p();
p('## Opening');
p();
for (const c of OPENING) if (c.line) p(`- ${c.line.who}: ${c.line.text}`);
p(`- Title: ${PREMISE}`);
p();

const done = ids.filter((i) => APPROVED.includes(i)).length;
const unknown = APPROVED.filter((i) => !ids.includes(i));
writeFileSync(
  'docs/CONTENT.md',
  `# Every word in the game\n\nMade by \`npm run content\`. Don't edit this file: change the words in \`src/story\` or \`src/sim/content.ts\`.\n\n**${done} of ${ids.length} approved.** To approve something, add its id to \`src/story/approved.ts\`.\n\n${out.join('\n')}`,
);
console.log(
  `docs/CONTENT.md: ${done} of ${ids.length} approved.${unknown.length ? ` Not found: ${unknown.join(', ')}` : ''}`,
);
