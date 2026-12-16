import { describe, expect, it } from 'vitest';
import { RULES, STANDS, TUNING, type Owner } from '../src/sim/content';
import { apply, createDay, openStalls, step, total, type Command, type Day } from '../src/sim/day';
import { APPROVED } from '../src/story/approved';
import {
  NAMES,
  agree,
  bailedOut,
  bankDay,
  buyTicket,
  clash,
  farFor,
  frontPage,
  grudges,
  hasTicket,
  helps,
  known,
  leave,
  newCampaign,
  nextDay,
  nextTicket,
  onSale,
  ownerOf,
  pays,
  proposals,
  rename,
  ring,
  script,
  setupFor,
  upgrade,
  visitPower,
  whoRunsGrimble,
  type Campaign,
  type Promise_,
} from '../src/story/campaign';
import { CLIENTS, client, visitOn } from '../src/story/clients';
import { DAYS, ON_A_PHONE } from '../src/story/days';
import { Director } from '../src/story/director';
import { GRIMBLE, MORNINGS, RENAMED, SHIP, TICKETED, epilogue } from '../src/story/lines';
import { CHIP, TICKETS, buyIn, chipWorth } from '../src/story/money';
import { CROSS, FINE, FOND, FURIOUS } from '../src/story/mood';
import { OPENING } from '../src/story/opening';
import { makePage } from '../src/story/paper';
import { ORDER, PAINTED, POWERS } from '../src/story/powers';
import { sampleDay } from '../src/story/sample';
import { inFull, inShort, onTheClock, told } from '../src/story/terms';
import { TUTORIAL } from '../src/story/tutorial';

const tonightOn = (day: number): Campaign => ({ ...newCampaign(7), day, evening: true });
const answer = (c: Campaign, take: (i: number) => boolean): Promise_[] =>
  script(c).clients.map((id, i) => ({
    client: id,
    visit: visitOn(id, c.day)!,
    taken: take(i),
  }));
/** A quick, clumsy day: buys one chip of whatever starts. */
function work(c: Campaign, promises: Promise_[]): Day {
  const d = createDay(c.seed + c.day, setupFor(c, promises));
  apply(d, { type: 'ring' });
  while (d.phase === 'market') {
    for (const id of openStalls(d)) if (d.stands[id].phase === 'gather' && !d.pos[id]) apply(d, { type: 'buy', id });
    step(d);
  }
  return d;
}

describe('the ten days', () => {
  it('can be played through with any mix of answers, ringing anybody, however far', () => {
    for (let s = 1; s <= 16; s++) {
      const c = newCampaign(s);
      for (;;) {
        const promises = answer(c, (i) => (s >> (i % 4)) % 2 === 0);
        const d = work(c, promises);
        bankDay(c, d, promises);
        expect(c.bank).toBeGreaterThanOrEqual(0);
        const price = nextTicket(c);
        if (price !== null && onSale(c) && price <= c.bank) expect(buyTicket(c, NAMES[c.tickets.length])).toBe(true);
        const p = ORDER[(s + c.day) % 4];
        const id = proposals(c)[p][(s + c.day) % 2];
        visitPower(c, p);
        if (id && c.day % 4) ring(c, p, id);
        else leave(c);
        for (const n of c.news) expect(n.title).toMatch(/\w/);
        const again = JSON.parse(JSON.stringify(c));
        const on = nextDay(c);
        nextDay(again);
        expect(again).toEqual(c);
        if (!on) break;
      }
      expect(c.history).toHaveLength(10);
      expect([...ORDER, 'pip', null]).toContain(whoRunsGrimble(c));
    }
  });
  it('costs more to play every day, and opens up as it goes', () => {
    for (let i = 1; i < 10; i++) expect(CHIP[i]).toBeGreaterThan(CHIP[i - 1]);
    expect(new Set(DAYS.flatMap((d) => d.board)).size).toBe(STANDS.length);
    DAYS.reduce((a, b) => (expect(b.board.length).toBeGreaterThanOrEqual(a.board.length), b));
    expect(DAYS[9].board.length).toBe(TUNING.open + TUNING.opensAt.length);
  });
  it('only has people ask about, and tell you about, stalls that are open when the bell goes', () => {
    DAYS.forEach((d, i) => {
      const open = d.board.slice(0, TUNING.open);
      for (const id of d.clients) {
        const v = visitOn(id, i + 1)!;
        if (v.job.target) expect(open, `${id}, day ${i + 1}`).toContain(v.job.target);
        expect(open, `${id}’s tip, day ${i + 1}`).toContain(v.info.plan.id);
        expect(v.info.plan.at).toBeLessThan(d.setup.seconds - 15);
      }
    });
  });
  it('brings two people on the first morning, and at least three on every one after', () => {
    DAYS.forEach((d, i) => {
      expect(d.clients.length).toBe(i ? Math.max(3, d.clients.length) : 2);
      for (const id of d.clients) expect(visitOn(id, i + 1), `${id} on day ${i + 1}`).toBeTruthy();
    });
  });
  it('has somebody to disappoint on most days', () => {
    const days = DAYS.filter((d, i) =>
      d.clients.some((a, x) => d.clients.some((b, y) => x < y && clash(visitOn(a, i + 1)!, visitOn(b, i + 1)!))),
    );
    expect(days.length).toBeGreaterThanOrEqual(7);
  });
  it('never ends the story early: if you can’t buy in, you still get your five chips, and owe nobody', () => {
    const c = { ...newCampaign(1), bank: 1000, day: 8 };
    expect(bailedOut(c)).toBe(true);
    const d = createDay(1, setupFor(c));
    expect(d.hand).toBe(TUNING.chips);
    d.phase = 'done';
    d.hand = 2;
    bankDay(c, d, []);
    expect(c.bank).toBe(2 * chipWorth(8));
  });
  it('turns chips back into exactly what they cost', () => {
    const c = { ...newCampaign(1), bank: 5e6, day: 4 };
    const d = createDay(1, setupFor(c));
    d.phase = 'done';
    bankDay(c, d, []);
    expect(c.bank).toBe(5e6);
  });
  it('fits on a phone, with nothing missing that anybody asked for', () => {
    const c = { ...newCampaign(1), day: 9 };
    expect(setupFor(c, [], ON_A_PHONE).board).toHaveLength(ON_A_PHONE);
  });
  it('has any day ready to play from the menu', () => {
    for (let day = 1; day <= 10; day++) {
      const c = sampleDay(day, 3);
      expect(c.day).toBe(day);
      expect(bailedOut(c)).toBe(false);
      if (day > 1) expect(Object.keys(c.laws).length).toBeGreaterThan(0);
      do {
        const promises = answer(c, () => true);
        bankDay(c, work(c, promises), promises);
      } while (nextDay(c));
      expect(c.day).toBe(10);
    }
  });
  it('loads saves from older versions of the game, and refuses rubbish', () => {
    expect(upgrade({ version: 3, seed: 4, day: 5, bank: 2e6, tickets: [{ name: 'You', paid: 1 }] })).toEqual({
      ...newCampaign(4),
      day: 5,
      bank: 2e6,
    });
    expect(upgrade(JSON.parse(JSON.stringify(newCampaign(2))))).toEqual(newCampaign(2));
    // The last version had everything but the evenings.
    const { evenings, with: _with, ...old } = newCampaign(3);
    expect(upgrade({ ...old, version: 4, calls: {}, bank: 9, tickets: ['Mags'] })).toMatchObject({
      version: newCampaign(1).version,
      bank: 9,
      tickets: ['Mags'],
      evenings,
    });
    expect(upgrade(null)).toBeNull();
    expect(upgrade({ hello: 1 })).toBeNull();
  });
});

describe('the tutorial', () => {
  /** Plays like someone who does exactly what they are told and nothing else. */
  const obey = (): { day: Day; asked: string[]; at: number[] } => {
    const day = createDay(1, setupFor(newCampaign(1)));
    const director = new Director(TUTORIAL.beats);
    apply(day, { type: 'ring' });
    const asked: string[] = [];
    const at: number[] = [];
    director.feed(day, []);
    for (let i = 0; day.phase === 'market' && i < 3000; i++) {
      const u = director.blocked?.until;
      if (u) {
        asked.push(`${u.do} ${u.id}`);
        at.push(day.t);
        const c: Command = { type: u.do === 'close' ? 'cash' : u.do, id: u.id };
        expect(director.allows(c)).toBe(true);
        expect(apply(day, c)).toBe(true);
        // Nobody stops you putting down the other two.
        for (let i = 0; u.do !== 'close' && i < 2; i++) apply(day, c);
      } else step(day);
      director.feed(day, day.events.splice(0));
    }
    return { day, asked, at };
  };
  it('stops you before each move and never after it', () => {
    const day = createDay(1, setupFor(newCampaign(1)));
    const director = new Director(TUTORIAL.beats);
    apply(day, { type: 'ring' });
    const { harbour } = day.stands;
    while (!director.blocked) {
      step(day);
      director.feed(day, day.events.splice(0));
    }
    // Told to buy while it's still at the bottom. All of the climb is still to come.
    const told = harbour.price;
    apply(day, { type: 'buy', id: 'harbour' });
    while (day.t < 13) step(day);
    expect(harbour.price).toBeGreaterThan(told * 1.2);
    expect(Math.min(...harbour.chart.slice(-90))).toBeGreaterThan(told * 0.97);
  });
  it('teaches buying, cashing out and shorting, and never gets stuck', () => {
    const { day, asked, at } = obey();
    expect(asked.slice(0, 5)).toEqual(['buy harbour', 'close harbour', 'short harbour', 'close harbour', 'buy candle']);
    // You get to ride each move before you're told to get out.
    expect(at[1] - at[0]).toBeGreaterThan(8);
    expect(at[3] - at[2]).toBeGreaterThan(8);
    expect(day.phase).toBe('done');
  });
  it('makes you money if you just do as you are told', () => {
    const { day } = obey();
    expect(total(day)).toBeGreaterThan(day.setup.chips + 2);
  });
});

describe('the waiting room', () => {
  it('introduces everybody once, and after that they remember you', () => {
    for (const c of CLIENTS) {
      expect(c.meet.length, c.id).toBeGreaterThanOrEqual(3);
      const said = [...c.meet, ...c.snubbed];
      c.visits.forEach((v, i) => {
        const where = `${c.id}, day ${v.day}`;
        const talk = i ? [v.after!.kept, v.after!.broken, v.after!.refused, v.life!] : [];
        expect(Boolean(v.after && v.life), where).toBe(i > 0);
        for (const line of [...c.meet, ...talk, v.says, v.yes, v.no]) {
          expect(line.split(' ').length, `${where}: ${line}`).toBeLessThan(19);
          expect(line, where).toMatch(/\w/);
        }
        said.push(...talk, v.says, v.yes, v.no);
        expect(v.info.text, where).toContain('{t}');
        expect(v.kept && v.broken, where).toBeTruthy();
      });
      expect(new Set(said).size, `${c.id} repeats something`).toBe(said.length);
    }
  });
  it('starts every day with the three of them', () => {
    expect(MORNINGS).toHaveLength(10);
    for (const m of [...MORNINGS, SHIP]) {
      expect(m.length).toBeGreaterThanOrEqual(3);
      for (const l of m) expect(l.text.split(' ').length, l.text).toBeLessThan(19);
    }
    for (const m of MORNINGS) expect(new Set(m.map((l) => l.who)).size).toBe(3);
  });
  it('writes the terms so anybody can follow them, the same on the paper and in the pit', () => {
    for (const { id, visits } of CLIENTS)
      for (const v of visits) {
        expect(inFull(v.job) + inShort(v.job), id).not.toMatch(/undefined|NaN|£|%|\b0 chips/);
        expect(inFull(v.job).length, inFull(v.job)).toBeLessThan(44);
        expect(inShort(v.job).length, inShort(v.job)).toBeLessThan(13);
      }
  });
  it('never tells you a time that turns out wrong', () => {
    for (let day = 1; day <= 10; day++)
      for (let s = 1; s <= 12; s++) {
        const c = { ...newCampaign(s), day };
        // Harbour is never finished, so there its tip is the tide itself, and it starts on the dot.
        const d = createDay(
          s,
          setupFor(
            c,
            answer(c, () => true),
          ),
        );
        apply(d, { type: 'ring' });
        const late: Record<string, number> = {};
        while (d.phase === 'market') {
          step(d);
          for (const e of d.events.splice(0))
            if (e.type === 'start' && e.tag && e.tag !== 'lesson')
              late[e.tag] = d.t - visitOn(e.tag as never, day)!.info.plan.at;
        }
        for (const id of script(c).clients) expect(late[id], `${id}, day ${day}, seed ${s}`).toBeLessThan(4);
      }
  });
  it('tells you times on the stopwatch, which counts down', () => {
    expect(onTheClock(110)).toBe('1:50');
    expect(onTheClock(9.2)).toBe('0:10');
    expect(told('Tide in at {t}', 52, 90)).toBe('Tide in at 0:38');
  });
  it('pays one more if they’re fond of you, and nobody who’s cross tells you anything', () => {
    const c = { ...newCampaign(1), day: 2 };
    const [id] = script(c).clients;
    const v = visitOn(id, 2)!;
    const [p] = answer(c, () => true);
    expect(agree(c, [p])).toMatchObject({ plans: [{ tag: id }], jobs: [{ pays: v.job.pays, costs: 1 }] });
    expect(agree(c, [{ ...p, taken: false }])).toEqual({ jobs: [], plans: [] });
    c.clients[id].mood = FOND;
    expect(pays(c, id, v)).toBe(v.job.pays + 1);
    c.clients[id].mood = CROSS;
    expect(helps(c, id)).toBe(false);
    expect(agree(c, [p]).plans).toHaveLength(0);
  });
  it('only sends people who were already cross, or furious', () => {
    const c = { ...newCampaign(1), day: 5 };
    const ps = answer(c, () => false);
    expect(grudges(c, ps)).toHaveLength(0);
    c.clients[ps[0].client].mood = CROSS;
    expect(grudges(c, ps)).toEqual([{ who: ps[0].client, furious: false }]);
    c.clients[ps[0].client].mood = FINE;
    c.clients.vane.mood = FURIOUS;
    expect(grudges(c, []).map((g) => g.who)).toEqual(['vane']);
  });
  it('remembers: keeping helps, refusing costs a little, breaking costs a lot', () => {
    const c = { ...newCampaign(1), day: 2 };
    const ps = answer(c, (i) => i < 2);
    const d = createDay(1, setupFor(c, ps));
    d.phase = 'done';
    d.jobs[0].status = 'kept';
    d.jobs[1].status = 'broken';
    bankDay(c, d, ps);
    expect(ps.map((p) => c.clients[p.client].mood)).toEqual([FOND, FURIOUS, CROSS]);
    // The money, then one for each of them, whatever you did.
    expect(c.news.filter((n) => n.mine)).toHaveLength(4);
    expect(c.news.map((n) => n.face)).toEqual(['mags', ...ps.map((p) => p.client)]);
  });
});

describe('after hours', () => {
  const tonight = (day = 3): Campaign => tonightOn(day);
  it('gives each of them an introduction, something new to say after it, and a headline for every stall', () => {
    for (const p of ORDER) {
      const P = POWERS[p];
      expect(P.meet.length).toBeGreaterThanOrEqual(4);
      expect(P.chats.length).toBeGreaterThanOrEqual(4);
      for (const line of [...P.meet, ...P.chats.flat(), P.yes, P.no])
        expect(line.split(' ').length, line).toBeLessThan(19);
      expect(new Set(STANDS.map((s) => P.laws[s.id])).size).toBe(STANDS.length);
    }
    expect(PAINTED).toHaveLength(3);
  });
  it('has each of them want two different stalls you have seen, and no two want the same pair once there are enough', () => {
    for (let day = 1; day < 10; day++) {
      const c = tonight(day);
      const wants = proposals(c);
      for (const p of ORDER) {
        expect(wants[p], `day ${day} ${p}`).toHaveLength(2);
        expect(new Set(wants[p]).size).toBe(2);
        for (const id of wants[p]) expect(known(c)).toContain(id);
      }
      if (day > 2) expect(new Set(Object.values(wants).map((w) => w.slice().sort().join())).size).toBe(4);
    }
  });
  it('remembers who you went to see, and lets you leave with nothing', () => {
    const c = tonight(4);
    visitPower(c, 'bay');
    expect(JSON.parse(JSON.stringify(c))).toMatchObject({ with: 'bay', rung: false, evenings: { bay: 1, council: 0 } });
    const before = JSON.stringify([c.laws, c.powers]);
    leave(c);
    expect(c.rung).toBe(true);
    expect(JSON.stringify([c.laws, c.powers])).toBe(before);
    nextDay(c);
    expect(c.with).toBeNull();
  });
  it('prints exactly what will be true tomorrow', () => {
    for (const p of ORDER) {
      const c = tonight();
      const [id] = proposals(c)[p];
      const shown = frontPage(p, id);
      const story = ring(c, p, id);
      expect(story).toEqual(shown);
      expect(story.law?.rule).toBe(RULES[id][p]);
      expect(ownerOf(c, id)).toBe(p);
    }
  });
  it('is in the pit and in the paper the next morning', () => {
    const c = tonight(3);
    const id = known(c).find((i) => DAYS[3].board.includes(i))!;
    c.powers.council = FOND;
    ring(c, 'council', id);
    nextDay(c);
    const setup = setupFor(c);
    expect(setup.laws[id]).toBe('council');
    expect(setup.parade).toBeGreaterThan(0);
    const page = makePage(script(c).headline, setup);
    expect(page.laws.map((n) => n.rule)).toContain(RULES[id].council);
  });
  it('a notice comes down, a law stays, and one with a parade takes two goes', () => {
    const c = tonight(3);
    c.powers.church = CROSS;
    const [id] = proposals(c).church;
    ring(c, 'church', id);
    nextDay(c);
    bankDay(c, createDay(1, setupFor(c)), []);
    expect(c.laws[id]?.by).not.toBe('church');

    const k = tonight(3);
    k.powers.machine = FOND;
    ring(k, 'machine', 'candle');
    ring(k, 'bay', 'candle');
    expect(ownerOf(k, 'candle')).toBe('machine');
    ring(k, 'bay', 'candle');
    expect(ownerOf(k, 'candle')).toBe('bay');
  });
  it('upsets whoever had it, and moods bend what you get', () => {
    const c = tonight();
    expect(ownerOf(c, 'candle')).toBe('church');
    ring(c, 'council', 'candle');
    expect(c.powers.church).toBe(CROSS);
    expect(c.powers.council).toBe(FOND);
    const k = tonight();
    k.powers.bay = FOND;
    ring(k, 'bay', 'lemon');
    expect(k.laws.lemon).toMatchObject({ hold: 2, until: null });
    expect(k.parade).toBe(true);
    const x = tonight();
    x.powers.bay = CROSS;
    ring(x, 'bay', 'lemon');
    expect(farFor(tonight(), 'bay')).toBe('law');
    expect(x.laws.lemon?.until).toBe(x.day + 1); // only for a day
  });
  it('somebody usually answers', () => {
    let answered = 0;
    for (let s = 1; s <= 100; s++) {
      const c = { ...tonight(5), seed: s };
      ring(c, 'council', 'candle');
      const before = JSON.stringify(c.laws);
      nextDay(c);
      if (JSON.stringify(c.laws) !== before) answered++;
    }
    expect(answered).toBeGreaterThan(55);
    expect(answered).toBeLessThan(96);
  });
});

describe('tickets', () => {
  it('go on sale on the third night, and cost what they always cost', () => {
    const c = { ...newCampaign(1), bank: 1e9, evening: true };
    expect(nextTicket(c)).toBe(TICKETS[0]);
    expect(buyTicket(c, 'You')).toBe(false);
    c.day = 3;
    const prices = NAMES.map((n) => {
      const p = nextTicket(c)!;
      expect(buyTicket(c, n)).toBe(true);
      return p;
    });
    expect(prices).toEqual([3e6, 12e6, 32e6]);
    expect(nextTicket(c)).toBeNull();
    expect(buyIn(1)).toBe(newCampaign(1).bank);
  });
  it('can’t be bought twice or on credit', () => {
    const c = { ...newCampaign(1), day: 3, bank: 3e6 };
    expect(buyTicket(c, 'Mags')).toBe(true);
    expect(buyTicket(c, 'Mags')).toBe(false);
    expect(buyTicket(c, 'You')).toBe(false);
    expect(c.bank).toBe(0);
  });
  it('can have the name crossed out, but only on the last night', () => {
    const c: Campaign = { ...newCampaign(1), day: 9, tickets: ['You'] };
    expect(rename(c, 'You', 'Oswin')).toBe(false);
    c.day = 10;
    expect(rename(c, 'You', 'Oswin')).toBe(true);
    expect(hasTicket(c, 'Oswin') && !hasTicket(c, 'You')).toBe(true);
  });
});

describe('words', () => {
  it('never mentions anybody before you have met them', () => {
    const first = (seen: (d: (typeof DAYS)[number]) => boolean) => DAYS.findIndex(seen) + 1;
    const who: [RegExp, number][] = [
      [/Pellow|room six/, first((d) => d.clients.includes('pellow'))],
      [/Hoshino/, first((d) => d.clients.includes('hoshino'))],
      [/\bPip|Arthur/, first((d) => d.clients.includes('pip'))],
      [/Crumb|vicar/i, first((d) => d.clients.includes('crumb'))],
      [/Thrupp|Colonel/, first((d) => d.clients.includes('thrupp'))],
      [/Vane|Sterling/, first((d) => d.clients.includes('vane'))],
      [/Barry|\bsaint\b/i, first((d) => d.board.includes('miracle'))],
      [/\bSue\b/, first((d) => d.board.includes('lifeboat'))],
      [/Edna/, first((d) => d.board.includes('land'))],
    ];
    const read = (day: number, where: string, text: unknown) => {
      for (const [name, met] of who)
        if (met > day) expect(JSON.stringify(text), `day ${day}, ${where}`).not.toMatch(name);
    };
    read(1, 'the opening', OPENING);
    DAYS.forEach((d, i) => {
      const day = i + 1;
      read(day, 'the day', [d.headline, d.beats, MORNINGS[i], i >= 2 ? SHIP : '']);
      for (const id of d.clients)
        read(day, id, [visitOn(id, day), client(id).visits[0].day === day ? client(id).meet : '']);
      for (const p of ORDER) {
        read(day, p, [POWERS[p].meet, POWERS[p].chats]);
        const c = tonightOn(day);
        for (const id of known(c)) read(day, `${p} on ${id}`, [POWERS[p].laws[id], RULES[id][p]]);
      }
    });
  });
  it('never counts the days any way but one to ten', () => {
    const all = JSON.stringify([DAYS, CLIENTS, OPENING, POWERS, TUTORIAL, MORNINGS, SHIP]);
    expect(all).not.toMatch(/\bday (2\d|30)\b|days? left|\bruin/i);
  });
  it('has something to say when a name goes on a ticket', () => {
    for (const n of NAMES) expect(TICKETED[n].text && RENAMED[n]).toBeTruthy();
  });
  it('has an ending for everybody who might sail, and everybody who might be left in charge', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 8; i++) {
      const e = epilogue({ you: !!(i & 1), mags: !!(i & 2), oswin: !!(i & 4) });
      seen.add(e.title + e.text);
    }
    expect(seen.size).toBe(8);
    for (const o of [...ORDER, 'pip', 'nobody'] as (Owner | 'nobody')[]) expect(GRIMBLE[o].title).toBeTruthy();
  });
  it('only approves things that exist', () => {
    const ids = [
      ...CLIENTS.map((c) => `client:${c.id}`),
      ...ORDER.map((p) => `power:${p}`),
      ...STANDS.map((s) => `stand:${s.id}`),
      ...DAYS.map((_, i) => `day:${i + 1}`),
    ];
    for (const a of APPROVED) expect(ids).toContain(a);
    expect(client('pip').name).toBeTruthy();
    expect(OPENING.length).toBeGreaterThan(2);
  });
});
