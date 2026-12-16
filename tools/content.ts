/** Writes every word a player can read into docs/CONTENT.md, so it can be reviewed like a script. Run `npm run content`. */
import { writeFileSync } from 'node:fs';
import { PICTURES, RULES, STANDS, type Owner } from '../src/sim/content';
import { APPROVED } from '../src/story/approved';
import { CLIENTS } from '../src/story/clients';
import { DAYS } from '../src/story/days';
import { GRIMBLE, MORNINGS, SHIP } from '../src/story/lines';
import { OPENING } from '../src/story/opening';
import { ORDER, PAINTED, POWERS } from '../src/story/powers';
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
  p(`If you let them down: **${c.sabotage}.**`);
  p();
  for (const t of c.meet) p(`> ${t}`);
  p();
  p(`- Paper if turned away: **${c.snubbed.join('** / **')}**`);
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
      `- Task: **${inFull(v.job)}.** Pays ${v.job.pays}. Info: ${v.info.text.replace('{t}', `${v.info.plan.at} seconds in`)}`,
    );
    p(`- Accept: ${v.yes} / Refuse: ${v.no}`);
    p(`- Paper: **${v.kept}** / **${v.broken}**`);
    p();
  }
}
p('## After hours');
p();
for (const id of ORDER) {
  const P = POWERS[id];
  head(`power:${id}`, `${P.name}: ${P.who}`);
  for (const t of P.meet) p(`> ${t}`);
  p();
  for (const t of P.chats) p(`> ${t.join(' / ')}\n`);
  p();
  p(`- Yes: ${P.yes} / No: ${P.no}`);
  for (const s of STANDS) p(`- **${P.laws[s.id]}.** ${RULES[s.id][id]}`);
  p();
}
p('## Stalls in the pit');
p();
for (const s of STANDS) {
  head(`stand:${s.id}`, `${s.name}, sold by ${s.seller}`);
  p(`${s.trait}.`);
  p();
  p(`- Pip’s: ${RULES[s.id].pip}`);
  if (s.id === 'machine') p(`- Paints: ${PICTURES.map((x) => x.name).join(', ')}`);
  p();
}
p('## The ten days');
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
p('## Pip’s brush');
p();
for (const x of PAINTED) p(`- **${x}**`);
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
