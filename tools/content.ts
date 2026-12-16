/** Writes every word a player can read into docs/CONTENT.md, so it can be reviewed like a script. Run `npm run content`. */
import { writeFileSync } from 'node:fs';
import { STANDS } from '../src/sim/content';
import { APPROVED } from '../src/story/approved';
import { CLIENTS, type Pitch } from '../src/story/clients';
import { DAYS } from '../src/story/days';
import { FACTIONS, TALKS } from '../src/story/factions';
import { OPENING } from '../src/story/opening';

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
  for (const [when, v] of Object.entries(c.visits) as [string, Pitch][]) {
    p(`**${{ first: 'First visit', kept: 'After you kept your promise', broken: 'After you broke it' }[when]}**`);
    p();
    p(`> ${v.hello}`);
    p();
    for (const a of v.asks) p(`- *${a.say}* ${a.back}${a.pays ? ` (fee ×${a.pays})` : ''}`);
    if (v.collude) p(`- *What if we worked together?* ${v.collude.offer} → headline: **${v.collude.wave.headline}**`);
    p(`- Job: ${v.job.title}`);
    p(`- Paper if kept: **${v.kept.title}.** ${v.kept.text}`);
    p(`- Paper if broken: **${v.broken.title}.** ${v.broken.text}`);
    p();
  }
  p(`Answers: yes: ${c.replies.yes} / together: ${c.replies.collude} / lying: ${c.replies.lie} / no: ${c.replies.no}`);
  p();
}
p('## After hours');
p();
for (const t of TALKS) {
  head(
    `talk:${t.id}`,
    `${FACTIONS[t.faction].name}${t.mood === 'any' ? '' : t.mood === 'loved' ? ', when they adore you' : ', when they can’t stand you'}`,
  );
  for (const [name, s] of Object.entries(t.steps)) {
    p(`> ${name === 'start' ? '' : `(${name}) `}${s.text}`);
    p();
    for (const r of s.replies)
      p(
        `- *${r.say}* ${r.back ?? `→ (${r.to})`}${r.tomorrow?.paper ? ` Paper: **${r.tomorrow.paper.title}.** ${r.tomorrow.paper.text}` : ''}${r.tomorrow?.wave ? ` Headline: **${r.tomorrow.wave.headline}**` : ''}`,
      );
    p();
  }
}
p('## Stands in the pit');
p();
for (const s of STANDS) {
  head(`stand:${s.id}`, `${s.name}, sold by ${s.seller}`);
  p(`${s.trait}`);
  p();
  p(`- Up: ${s.up.join(' / ')}`);
  p(`- Down: ${s.down.join(' / ')}`);
  p(`- Ruined: ${s.ruin}`);
  p();
}
p('## The ten days');
p();
DAYS.forEach((d, i) => {
  head(`day:${i + 1}`, `${d.headline.title}`);
  p(d.headline.text);
  p();
  for (const l of [...d.morning, ...d.beats.flatMap((b) => b.lines)]) p(`- ${l.who}: ${l.text}`);
  p(`- Clients: ${d.clients.join(', ')}`);
  p();
});
p('## Opening');
p();
for (const c of OPENING) p(`- ${c.text}`);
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
