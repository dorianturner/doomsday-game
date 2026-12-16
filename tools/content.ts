/** Writes every word a player can read into docs/CONTENT.md, so it can be reviewed like a script. Run `npm run content`. */
import { writeFileSync } from 'node:fs';
import { PICTURES, RULES, STANDS, type Owner } from '../src/sim/content';
import { APPROVED } from '../src/story/approved';
import { CLIENTS } from '../src/story/clients';
import { DAYS } from '../src/story/days';
import { GRIMBLE } from '../src/story/lines';
import { OPENING } from '../src/story/opening';
import { OFFICE, ORDER, PAINTED, POWERS } from '../src/story/powers';
import { inFull } from '../src/story/terms';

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
  p(`If you let them down: **${c.sabotage}.** “${c.threat}”`);
  p();
  for (const v of c.visits) {
    p(`**Day ${20 + v.day}**`);
    p();
    if (v.after) {
      p(`> (kept) ${v.after.kept}`);
      p(`> (broken) ${v.after.broken}`);
      p(`> (refused) ${v.after.refused}`);
      p('>');
    }
    p(`> ${v.want}`);
    p();
    for (const a of v.ask) p(`- *${a.say}* ${a.back} (opens ${a.opens.join(', ')})`);
    p(`- *${c.deals.push}* ${v.push}`);
    p(`- *${c.deals.scheme}* ${v.scheme.back} [${v.scheme.note}]`);
    p(`- *${c.deals.listen}* ${v.listen.back} [${v.listen.note}]`);
    p(`- Contract: **${v.job.title}.** ${inFull({ ...v.job, goal: v.job.goal ?? 0 })}`);
    p(`- Take it: ${v.yes} / Refuse it: ${v.no}`);
    p(`- Paper if kept: **${v.paper.kept.title}.** ${v.paper.kept.text}`);
    p(`- Paper if broken: **${v.paper.broken.title}.** ${v.paper.broken.text}`);
    p(`- Paper if refused: **${v.paper.refused.title}.** ${v.paper.refused.text}`);
    p();
  }
}
p('## After hours');
p();
for (const id of ORDER) {
  const P = POWERS[id];
  head(`power:${id}`, `${P.name} (${P.colleague})`);
  p(`By mood: ${P.doing.join(' / ')}`);
  p();
  for (const t of P.trouble) p(`> ${t}`);
  p();
  for (const s of STANDS) {
    const l = P.laws[s.id];
    p(`- *${l.say}* ${l.back} → **${l.title}.** ${l.text} Rule: ${RULES[s.id][id]}`);
  }
  for (const f of ['notice', 'law', 'parade'] as const) p(`- *${P.far[f].say}* ${P.far[f].back}`);
  p(`- Fond: ${P.fond}`);
  p(`- Cross: ${P.cross}`);
  p();
}
p('## Stalls in the pit');
p();
for (const s of STANDS) {
  head(`stand:${s.id}`, `${s.name}, sold by ${s.seller}`);
  p(`${s.trait}. Ruined: ${s.ruin}`);
  p();
  p(`- Pip’s: ${RULES[s.id].pip}`);
  if (s.id === 'machine') p(`- Paints: ${PICTURES.map((x) => x.name).join(', ')}`);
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
  p(`- Stalls: ${d.board.join(', ')}`);
  p(`- Ticket office: ${OFFICE[i].says}`);
  p();
});
p('## Pip’s brush');
p();
for (const x of PAINTED) p(`- **${x.title}.** ${x.text}`);
p();
p('## Who is left in charge');
p();
for (const k of [...ORDER, 'pip', 'nobody'] as (Owner | 'nobody')[]) p(`- **${GRIMBLE[k].title}.** ${GRIMBLE[k].text}`);
p();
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
