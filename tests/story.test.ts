import { describe, expect, it } from 'vitest';
import { RULES, STANDS, type Owner } from '../src/sim/content';
import { apply, createDay, step, worth, type Day } from '../src/sim/day';
import type { Command } from '../src/sim/types';
import { APPROVED } from '../src/story/approved';
import {
  NAMES,
  agree,
  bankDay,
  buyTicket,
  clash,
  chipOn,
  deskCash,
  farFor,
  frontPage,
  grudges,
  helps,
  hasTicket,
  known,
  newCampaign,
  nextDay,
  opener,
  proposals,
  ownerOf,
  rename,
  ring,
  script,
  sellTicket,
  setupFor,
  terms,
  ticketPrice,
  upgrade,
  whoRunsGrimble,
  type Campaign,
  type Promise_,
} from '../src/story/campaign';
import { CLIENTS, client, visitOn } from '../src/story/clients';
import { DAYS } from '../src/story/days';
import { halfway } from '../src/story/demo';
import { Director } from '../src/story/director';
import { GRIMBLE, SOLD, TICKETED, bill, deed, epilogue } from '../src/story/lines';
import { CROSS, FINE, FOND, FURIOUS } from '../src/story/mood';
import { OPENING } from '../src/story/opening';
import { makePage } from '../src/story/paper';
import { OFFICE, ORDER, POWERS, type Far } from '../src/story/powers';
import { inFull, inShort } from '../src/story/terms';
import { TUTORIAL } from '../src/story/tutorial';

const tonightOn = (day: number): Campaign => ({ ...newCampaign(7), day, evening: true });
const answer = (c: Campaign, take: (i: number) => boolean): Promise_[] =>
  script(c).clients.map((id, i) => ({
    client: id,
    visit: visitOn(id, c.day)!,
    taken: take(i),
    helped: take(i) && helps(c, id),
  }));
/** A quick, clumsy day: buys one chip of whatever starts. */
function work(c: Campaign, promises: Promise_[]): Day {
  const d = createDay(c.seed + c.day, setupFor(c, promises));
  apply(d, { type: 'ring' });
  while (d.phase === 'market') {
    for (const id of d.board) if (d.stands[id].phase === 'gather' && !d.pos[id]) apply(d, { type: 'chips', id, n: 1 });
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
        const price = ticketPrice(c);
        if (price !== null && price <= c.bank) expect(buyTicket(c, NAMES[c.tickets.length])).toBe(true);
        const p = ORDER[(s + c.day) % 4];
        const id = proposals(c)[p];
        if (id && c.day % 4) ring(c, p, id);
        for (const n of c.news) expect(n.title + n.text).toMatch(/\w/);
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
  it('gets bigger every day, shows every stall by the end, and never more than four at once', () => {
    DAYS.reduce((a, b) => (expect(b.desk).toBeGreaterThan(a.desk), b));
    expect(new Set(DAYS.flatMap((d) => d.board)).size).toBe(STANDS.length);
    for (const d of DAYS) expect(d.board.length).toBeLessThanOrEqual(4);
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
  it('never ends the story early: after losing everything you still get a desk', () => {
    const c = { ...newCampaign(1), bank: 0, day: 8 };
    expect(deskCash(c)).toBe(3 * chipOn(8));
  });
  it('starts the demo halfway, with the town already changed, and plays to the end', () => {
    const c = halfway(3);
    expect(Object.keys(c.laws).length).toBeGreaterThan(0);
    do {
      const promises = answer(c, () => true);
      bankDay(c, work(c, promises), promises);
    } while (nextDay(c));
    expect(c.day).toBe(10);
  });
  it('loads saves from older versions of the game, and refuses rubbish', () => {
    expect(upgrade({ version: 1, seed: 4, day: 5, bank: 2e6, seats: [] })).toMatchObject({
      day: 5,
      bank: 2e6,
      laws: {},
    });
    expect(upgrade(JSON.parse(JSON.stringify(newCampaign(2))))).toEqual(newCampaign(2));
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
        const c: Command =
          u.do === 'close' ? { type: 'close', id: u.id } : { type: 'chips', id: u.id, n: u.do === 'buy' ? 5 : -5 };
        expect(director.allows(c)).toBe(true);
        expect(apply(day, c)).toBe(true);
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
    apply(day, { type: 'chips', id: 'harbour', n: 5 });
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
    expect(worth(day)).toBeGreaterThan(day.setup.cash * 1.1);
  });
});

describe('the waiting room', () => {
  it('is the same shape for everybody: what they want, how they’d help, and something either way', () => {
    for (const c of CLIENTS) {
      expect(c.visits.length).toBeGreaterThan(0);
      for (const v of c.visits) {
        expect(v.want && v.help.back && v.help.note && v.tip && v.yes && v.no, `${c.id} ${v.day}`).toBeTruthy();
        // Short enough to read before you get bored.
        expect((v.want + v.help.back).split(' ').length, `${c.id} ${v.day}`).toBeLessThan(75);
        for (const w of ['kept', 'broken', 'refused'] as const) {
          expect(v.paper[w].title && v.paper[w].text).toBeTruthy();
          if (v.after) expect(v.after[w]).toBeTruthy();
        }
      }
    }
  });
  it('opens on what you did last time', () => {
    for (const { id, visits } of CLIENTS) {
      const v = visits[1];
      if (!v) continue;
      const c = newCampaign(1);
      const said = (['kept', 'broken', 'refused'] as const).map((last) => {
        c.clients[id].last = last;
        return opener(c, v, id);
      });
      expect(new Set(said).size, id).toBe(3);
    }
  });
  it('writes the terms so anybody can follow them, the same on the paper and in the pit', () => {
    for (const { id, visits } of CLIENTS)
      for (const v of visits) {
        const j = { ...v.job, goal: v.job.goal ?? 0 };
        expect(inFull(j), id).toMatch(/\.$/);
        expect(inFull(j) + inShort(j), id).not.toMatch(/undefined|NaN|\b0 chips/);
        expect(inShort(j).length, inShort(j)).toBeLessThan(34);
      }
  });
  it('pays part now, more if they’re fond of you, and they only help if they aren’t cross', () => {
    const c = { ...newCampaign(1), day: 2 };
    const [id] = script(c).clients;
    const v = visitOn(id, 2)!;
    const usual = terms(c, id, v);
    const [p] = answer(c, () => true);
    expect(agree(c, [p])).toMatchObject({ plans: [{ tag: id }] });
    expect(setupFor(c, [p]).cash).toBe(deskCash(c) + usual.advance);
    expect(agree(c, [{ ...p, taken: false, helped: false }]).jobs).toHaveLength(0);
    c.clients[id].mood = FOND;
    expect(terms(c, id, v).reward).toBeGreaterThan(usual.reward);
    c.clients[id].mood = CROSS;
    expect(agree(c, answer(c, () => true).slice(0, 1)).plans).toHaveLength(0);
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
    expect(c.news.filter((n) => n.mine)).toHaveLength(3);
  });
});

describe('after hours', () => {
  const tonight = (day = 3): Campaign => tonightOn(day);
  it('gives everybody something to talk about and words for all of them', () => {
    for (const p of ORDER) {
      for (const s of STANDS) {
        const l = POWERS[p].laws[s.id];
        expect(l.say && l.back && l.title && l.text, `${p} ${s.id}`).toBeTruthy();
      }
      expect(POWERS[p].no && POWERS[p].far.notice && POWERS[p].far.law && POWERS[p].far.parade).toBeTruthy();
    }
  });
  it('each wants one thing, about a stall you have seen, and from the third night no two want the same', () => {
    for (let day = 1; day < 10; day++) {
      const c = tonight(day);
      const wants = proposals(c);
      for (const p of ORDER) expect(known(c), `day ${day} ${p}`).toContain(wants[p]);
      if (day > 2) expect(new Set(Object.values(wants)).size).toBe(4);
    }
  });
  it('prints exactly what will be true tomorrow', () => {
    for (const p of ORDER) {
      const c = tonight();
      const id = proposals(c)[p]!;
      const shown = frontPage(p, id, farFor(c, p));
      const story = ring(c, p, id);
      expect(story).toEqual(shown);
      expect(story.rule).toBe(RULES[id][p]);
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
    expect(setup.parade).toBe(20);
    const page = makePage(script(c).headline, script(c).clients, c.day, setup, c);
    expect(page.notices.map((n) => n.rule)).toContain(RULES[id].council);
  });
  it('a notice comes down, a law stays, and one with a parade takes two goes', () => {
    const c = tonight(3);
    c.powers.church = CROSS;
    const id = proposals(c).church!;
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
    expect(x.bill).toBe(1);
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
  it('go on sale on the third night, and cost more each time', () => {
    const c = { ...newCampaign(1), bank: 1e9, evening: true };
    expect(ticketPrice(c)).toBeNull();
    c.day = 3;
    const prices = NAMES.map((n) => {
      const p = ticketPrice(c)!;
      buyTicket(c, n);
      return p;
    });
    expect(prices).toEqual([3e6, 4.5e6, 6e6]);
    expect(ticketPrice(c)).toBeNull();
  });
  it('can’t be bought twice or on credit, and sell back at half', () => {
    const c = { ...newCampaign(1), day: 3, bank: 3e6 };
    expect(buyTicket(c, 'Mags')).toBe(true);
    expect(buyTicket(c, 'Mags')).toBe(false);
    expect(buyTicket(c, 'You')).toBe(false);
    expect(sellTicket(c, 'Mags')).toBe(true);
    expect(c.bank).toBe(1.5e6);
  });
  it('can have the name crossed out, but only on the last night', () => {
    const c: Campaign = { ...newCampaign(1), day: 9, tickets: [{ name: 'You', paid: 3e6 }] };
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
      read(day, 'the day', [d.headline, d.morning, d.beats, OFFICE[i]]);
      for (const id of d.clients) read(day, id, visitOn(id, day));
      for (const p of ORDER) {
        read(day, p, POWERS[p].trouble[Math.min(i, 5)]);
        const c = tonightOn(day);
        for (const id of known(c)) read(day, `${p} on ${id}`, [POWERS[p].laws[id], RULES[id][p]]);
      }
    });
  });
  it('has something to say after every kind of day', () => {
    const base = createDay(1);
    for (const s of STANDS) expect(deed({ ...base, ruined: [s.id] })).not.toBe(deed(base));
    expect(new Set(STANDS.map((s) => deed({ ...base, ruined: [s.id] }))).size).toBe(STANDS.length);
    expect(bill({ ...base, inconvenienced: 1200 })[0][1]).toBe('1,200');
    for (const n of NAMES) expect(TICKETED[n].text && SOLD[n].text).toBeTruthy();
    expect(OFFICE).toHaveLength(10);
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
