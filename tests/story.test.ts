import { preview } from '../src/story/preview';
import { EXAMPLES } from '../src/story/powers';
import { describe, expect, it } from 'vitest';
import { DEALS, MISSIONS, STANDS, TUNING, dealsOf, type DealId, type Owner } from '../src/sim/content';
import { apply, createDay, openStalls, step, total, type Command, type Day } from '../src/sim/day';
import { APPROVED } from '../src/story/approved';
import {
  NAMES,
  agree,
  bailedOut,
  bankDay,
  buyTicket,
  dealOn,
  foesOf,
  friendsOf,
  frontPage,
  hasTicket,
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
  termsFor,
  upgrade,
  visitPower,
  whoRunsGrimble,
  type Campaign,
  type Promise_,
} from '../src/story/campaign';
import { CLIENTS, client, visitOn } from '../src/story/clients';
import { DAYS } from '../src/story/days';
import { Director } from '../src/story/director';
import { GRIMBLE, MORNINGS, RENAMED, SHIP, TICKETED, epilogue } from '../src/story/lines';
import { CHIP, TICKETS, buyIn, chipWorth } from '../src/story/money';
import { CROSS, FINE, FOND, FURIOUS, moodOf } from '../src/story/mood';
import { OPENING } from '../src/story/opening';
import { makePage } from '../src/story/paper';
import { ORDER, POWERS, headline } from '../src/story/powers';
import { sampleDay } from '../src/story/sample';
import { TASK, detail, onTheClock, progress } from '../src/story/terms';
import { TUTORIAL } from '../src/story/tutorial';
import { VOICES } from '../src/ui/voices';

const tonightOn = (day: number): Campaign => ({ ...newCampaign(7), day, evening: true });
const answer = (c: Campaign, take: (i: number) => boolean): Promise_[] =>
  script(c).clients.map((id, i) => ({
    client: id,
    visit: visitOn(id, c.day)!,
    taken: take(i),
  }));
/** A quick, clumsy day: buys whatever starts. */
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
        const offer = proposals(c)[p][(s + c.day) % 2];
        visitPower(c, p);
        if (offer && c.day % 4) ring(c, offer);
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
    expect(DAYS[9].board.length).toBe(STANDS.length);
  });
  it('brings two people on the first morning, and at least three on every one after', () => {
    DAYS.forEach((d, i) => {
      expect(d.clients.length).toBe(i ? Math.max(3, d.clients.length) : 2);
      for (const id of d.clients) expect(visitOn(id, i + 1), `${id} on day ${i + 1}`).toBeTruthy();
    });
  });
  it('never has two people after the same thing, so you can always keep every promise', () => {
    for (const d of DAYS) {
      const kinds = d.clients.map((id) => MISSIONS[id].kind);
      expect(new Set(kinds).size).toBe(kinds.length);
    }
  });
  it('asks for exactly the same thing every time somebody comes back', () => {
    for (const { id, visits } of CLIENTS)
      for (const v of visits) {
        const promise = [{ client: id, visit: v, taken: true }];
        expect(agree(promise)).toEqual([{ client: id, kind: MISSIONS[id].kind, pays: pays(id, v.day, 0), costs: 2 }]);
      }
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
    expect(setupFor(c).board).toEqual(DAYS[8].board);
    expect(setupFor(c).board).toHaveLength(7);
  });
  it('has any day ready to play from the menu', () => {
    for (let day = 1; day <= 10; day++) {
      const c = sampleDay(day, 3);
      expect(c.day).toBe(day);
      expect(bailedOut(c)).toBe(false);
      if (day > 1) expect(Object.keys(c.deals).length).toBeGreaterThan(0);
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
    // The last version had laws and moods where there are deals and friendships now.
    const old = {
      version: 5,
      seed: 3,
      day: 6,
      bank: 9,
      evening: true,
      rung: false,
      with: 'bay',
      evenings: { council: 2, church: 0, machine: 1, bay: 1 },
      powers: { council: 3, church: 1, machine: 2, bay: 2 },
      tickets: ['Mags'],
      laws: { candle: { by: 'church', hold: 2, until: null } },
      parade: true,
      news: [{ title: 'x', mine: true, law: { id: 'candle', by: 'church', rule: 'y' } }],
      history: [{ day: 5, chips: 9, kept: 1, broken: 0 }],
      clients: { pellow: { mood: 3, last: 'kept' }, vane: { mood: 0, last: 'broken' } },
    };
    const now = upgrade(old)!;
    expect(now).toMatchObject({ day: 6, bank: 9, with: 'bay', tickets: ['Mags'], deals: {}, news: [] });
    expect(now.powers).toEqual(old.powers);
    expect(now.evenings).toEqual(old.evenings);
    expect(now.clients).toMatchObject({ pellow: { bond: 2, last: 'kept' }, vane: { bond: -2 }, pip: { bond: 0 } });
    expect(Object.keys(now).sort()).toEqual(Object.keys(newCampaign(1)).sort());
    // And it can be played on from there.
    const on = { ...now, with: null };
    expect(nextDay(on)).toBe(true);
    createDay(1, setupFor(on));
    // Version 6 had one deal for each of them.
    const { caller: _c, ...six } = { ...newCampaign(9), day: 4, bank: 8e6, version: 6 };
    const then = { ...six, visited: 'bay', deals: { candle: { by: 'machine', from: 4, until: 5, gift: true } } };
    const next = upgrade(JSON.parse(JSON.stringify(then)))!;
    expect(next).toMatchObject({
      version: newCampaign(1).version,
      bank: 8e6,
      caller: 'bay',
      deals: { candle: { deal: 'multi', from: 4, until: 5, gift: true } },
    });
    expect(Object.keys(next).sort()).toEqual(Object.keys(newCampaign(1)).sort());
    createDay(1, setupFor(next));
    const seven = { ...sampleDay(9, 42), version: 7, bank: 4567890 };
    expect(upgrade(JSON.parse(JSON.stringify(seven)))).toEqual({ ...seven, version: newCampaign(1).version, seen: [] });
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
        // Repeated presses are harmless.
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
    let low = told;
    while (day.t < 6.3) {
      step(day);
      low = Math.min(low, harbour.price);
    }
    expect(harbour.price).toBeGreaterThan(told * 1.2);
    expect(low).toBeGreaterThan(told * 0.97);
  });
  it('teaches buying, cashing out and shorting, and never gets stuck', () => {
    const { day, asked, at } = obey();
    expect(asked).toEqual([
      'buy harbour',
      'short harbour',
      'close harbour',
      'buy candle',
      'short harbour',
      'close candle',
    ]);
    expect(day.net.harbour).toBe(7);
    expect(day.net.candle).toBeGreaterThanOrEqual(4);
    expect(at.slice(0, 3)).toEqual([0.1, 6.4, 11]);
    expect(at[4]).toBe(37);
    expect(at[5] - at[3]).toBeGreaterThan(18);
    expect(day.phase).toBe('done');
  });
  it('never waits for a redundant button press or asks for the first Buy on a later fall', () => {
    const d = createDay(1, setupFor(newCampaign(1)));
    const director = new Director(TUTORIAL.beats);
    apply(d, { type: 'ring' });
    apply(d, { id: 'harbour', type: 'buy' });
    apply(d, { id: 'candle', type: 'buy' });
    while (d.t < 38) {
      if (d.t === 6.3) apply(d, { id: 'harbour', type: 'short' });
      if (d.t === 7) apply(d, { id: 'harbour', type: 'cash' });
      if (d.t === 36) apply(d, { id: 'harbour', type: 'short' });
      step(d);
      director.feed(d, d.events.splice(0));
      expect(director.blocked).toBeNull();
    }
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
      const said = [...c.meet, c.perk, c.foe];
      c.visits.forEach((v, i) => {
        const where = `${c.id}, day ${v.day}`;
        const talk = i ? [v.after!.kept, v.after!.broken, v.after!.refused, v.life!] : [];
        expect(Boolean(v.after && v.life), where).toBe(i > 0);
        for (const line of [...c.meet, ...talk, v.says, v.yes, v.no]) {
          expect(line.split(' ').length, `${where}: ${line}`).toBeLessThan(19);
          expect(line, where).toMatch(/\w/);
        }
        said.push(...talk, v.says, v.yes, v.no);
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
  it('writes the terms so anybody can follow them, and they fit', () => {
    for (const { id } of CLIENTS) {
      for (const t of [TASK[id], detail(id, 7)]) {
        expect(t, id).not.toMatch(/undefined|NaN|£|%|\b0 /);
        expect(t.length, t).toBeLessThan(46);
      }
      const j = {
        client: id,
        kind: MISSIONS[id].kind,
        pays: 1,
        earned: 0,
        costs: 1,
        have: 1.7,
        need: 4,
        missed: 0,
        spare: 0,
      };
      expect(progress({ ...j, status: 'open' })).toBe('1/4');
    }
    for (const p of ORDER)
      for (const t of [POWERS[p].task, POWERS[p].how, POWERS[p].tomorrow]) expect(t.length, t).toBeLessThan(46);
  });
  it('tells you times on the stopwatch, which counts down', () => {
    expect(onTheClock(110)).toBe('1:50');
    expect(onTheClock(9.2)).toBe('0:10');
  });
  it('pays one more for every contract you’ve already taken that morning', () => {
    const c = { ...newCampaign(1), day: 2 };
    const ps = answer(c, () => true);
    expect(agree(ps).map((j) => j.pays)).toEqual(ps.map((p, i) => pays(p.client, 2, 0) + i));
    // A no doesn't count, and doesn't cost.
    const some = answer(c, (i) => i !== 1);
    expect(agree(some).map((j) => j.pays)).toEqual([pays(ps[0].client, 2, 0), pays(ps[2].client, 2, 0) + 1]);
    expect(agree(answer(c, () => false))).toEqual([]);
  });
  it('scales the fee with the board and adds three per prior signature on seven stalls', () => {
    const c = { ...newCampaign(1), day: 9 };
    expect(agree(answer(c, () => true)).map((j) => [j.client, j.pays])).toEqual([
      ['crumb', 20],
      ['hoshino', 38],
      ['thrupp', 31],
    ]);
    expect(agree(answer({ ...c, day: 10 }, () => true)).map((j) => [j.client, j.pays])).toEqual([
      ['pip', 16],
      ['pellow', 43],
      ['vane', 26],
    ]);
    expect(agree(answer({ ...c, day: 10 }, (i) => i !== 1)).map((j) => j.pays)).toEqual([16, 23]);
    expect(TICKETS).toEqual([5e6, 20e6, 50e6]);
  });
  it('remembers: keeping helps, breaking hurts, and saying no is free', () => {
    const c = { ...newCampaign(1), day: 2 };
    const ps = answer(c, (i) => i < 2);
    const d = createDay(1, setupFor(c, ps));
    d.phase = 'done';
    d.jobs[0].status = 'kept';
    d.jobs[1].status = 'broken';
    bankDay(c, d, ps);
    expect(ps.map((p) => c.clients[p.client].bond)).toEqual([1, -1, 0]);
    // The money, then one for each you took. Nobody prints a no.
    expect(c.news.map((n) => n.face)).toEqual(['mags', ...ps.slice(0, 2).map((p) => p.client)]);
  });
  it('two promises kept makes a friend and two broken an enemy, and it lasts until you change it', () => {
    const c = newCampaign(1);
    const day = (n: number, how: 'kept' | 'broken'): void => {
      c.day = n;
      const ps = answer(c, (i) => script(c).clients[i] === 'pellow');
      const d = createDay(1, setupFor(c, ps));
      d.phase = 'done';
      d.jobs[0].status = how;
      bankDay(c, d, ps);
    };
    day(1, 'kept');
    expect(friendsOf(c)).toEqual([]);
    day(2, 'kept');
    expect(friendsOf(c)).toEqual(['pellow']);
    expect(c.news.at(-1)!.title).toContain('friend');
    expect(setupFor({ ...c, day: 3 }).friends).toEqual(['pellow']);
    for (let i = 0; i < 4; i++) day([1, 2, 4, 7][i], 'broken');
    expect(friendsOf(c)).toEqual([]);
    expect(foesOf(c)).toEqual(['pellow']);
    expect(setupFor({ ...c, day: 8 }).foes).toEqual(['pellow']);
    day(10, 'kept');
    expect(foesOf(c)).toEqual([]);
    expect([3, 2, 1, 0, -1, -2].map(moodOf)).toEqual([FOND, FOND, FINE, FINE, CROSS, FURIOUS]);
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
      expect(P.calls.length).toBeGreaterThanOrEqual(3);
      for (const line of P.calls.flat()) expect(line.split(' ').length, line).toBeLessThan(19);
    }
    const all = Object.keys(DEALS).flatMap((k) => STANDS.map((s) => headline(k as DealId, s.id)));
    expect(new Set(all).size).toBe(all.length);
    for (const t of all) expect(t.length, t).toBeLessThan(46);
  });
  it('has each of them want two different stalls you have seen, and no two want the same pair once there are enough', () => {
    for (let day = 1; day < 10; day++) {
      const c = tonight(day);
      const wants = proposals(c);
      for (const p of ORDER) {
        expect(wants[p], `day ${day} ${p}`).toHaveLength(2);
        expect(new Set(wants[p].map((o) => o.id)).size).toBe(2);
        // Two different deals, and both of them theirs.
        expect(new Set(wants[p].map((o) => o.deal)).size).toBe(2);
        for (const o of wants[p]) {
          expect(known(c)).toContain(o.id);
          expect(DEALS[o.deal].by).toBe(p);
        }
      }
      if (day > 2)
        expect(
          new Set(
            Object.values(wants).map((w) =>
              w
                .map((o) => o.id)
                .sort()
                .join(),
            ),
          ).size,
        ).toBe(4);
    }
  });
  it('offers the same two after you’ve gone in as before, and something new the time after', () => {
    const c = tonight(4);
    const before = proposals(c).council;
    visitPower(c, 'council');
    expect(proposals(c).council).toEqual(before);
    const later = { ...c, with: null };
    expect(proposals(later).council.map((o) => o.deal)).not.toEqual(before.map((o) => o.deal));
  });
  it('remembers who you went to see, and lets you leave with nothing', () => {
    const c = tonight(4);
    visitPower(c, 'bay');
    expect(JSON.parse(JSON.stringify(c))).toMatchObject({ with: 'bay', rung: false, evenings: { bay: 1, council: 0 } });
    const before = JSON.stringify([c.deals, c.powers]);
    leave(c);
    expect(c.rung).toBe(true);
    expect(JSON.stringify([c.deals, c.powers])).toBe(before);
    nextDay(c);
    expect(c.with).toBeNull();
  });
  it('prints exactly what will be true tomorrow', () => {
    for (const p of ORDER) {
      const c = tonight();
      const [offer] = proposals(c)[p];
      const shown = frontPage(offer);
      expect(ring(c, offer)).toEqual(shown);
      expect(shown).toMatchObject({ stall: offer.id, face: p });
      expect(ownerOf(c, offer.id)).toBe(p);
    }
  });
  it('is in the pit and in the paper the next morning, and not a moment before', () => {
    const c = tonight(3);
    const id = known(c).find((i) => DAYS[3].board.includes(i))!;
    c.powers.council = FOND;
    visitPower(c, 'council');
    ring(c, { id, deal: 'expenses' });
    expect(dealOn(c, id)).toBeNull();
    nextDay(c);
    const setup = setupFor(c);
    expect(setup.deals[id]).toBe('expenses');
    expect(setup.gifts).toContain(id);
    // And they've rung up about something.
    expect(setup.task).toBe('council');
    const page = makePage(script(c).headline, setup);
    expect(page.deals).toContainEqual({ id, deal: 'expenses', gift: true });
  });
  it('lasts a day if they’re cross, two if they’re fine, and two with the first one free if they’re fond', () => {
    const days = (mood: 0 | 1 | 2 | 3): string => {
      const c = tonight(3);
      c.powers.church = mood;
      ring(c, { id: 'candle', deal: 'penance' });
      return [3, 4, 5, 6]
        .map((day) => {
          const on = dealOn(c, 'candle', day);
          return !on ? '-' : setupFor({ ...c, day }).gifts.includes('candle') ? 'free' : 'on';
        })
        .join(' ');
    };
    expect(days(FURIOUS)).toBe('- on - -');
    expect(days(CROSS)).toBe('- on - -');
    expect(days(FINE)).toBe('- on on -');
    expect(days(FOND)).toBe('- free on -');
    expect(termsFor(tonight(), 'bay')).toEqual({ days: 2, gift: false });
  });
  it('comes down when it’s over', () => {
    const c = tonight(3);
    ring(c, { id: 'candle', deal: 'deep' });
    c.last = null;
    for (let i = 0; i < 2; i++) {
      nextDay(c);
      expect(dealOn(c, 'candle')?.deal).toBe('deep');
      bankDay(c, createDay(1, setupFor(c)), []);
    }
    expect(c.deals.candle).toBeUndefined();
  });
  it('upsets whoever had it. It only pleases them once you’ve done what they ring about', () => {
    const c = tonight();
    expect(ownerOf(c, 'candle')).toBe('church');
    ring(c, { id: 'candle', deal: 'rounded' });
    expect(c.powers.church).toBe(CROSS);
    expect(c.powers.council).toBe(FINE);
    nextDay(c);
    expect(c.caller).toBe('council');
    const after = (status: 'kept' | 'missed'): number => {
      const k: Campaign = structuredClone(c);
      const d = createDay(1, setupFor(k));
      expect(d.task).toMatchObject({ who: 'council', status: 'open' });
      d.phase = 'done';
      d.task!.status = status;
      bankDay(k, d, []);
      return k.powers.council;
    };
    expect(after('kept')).toBe(FOND);
    // You couldn't say no, so it wouldn't be fair to mind.
    expect(after('missed')).toBe(FINE);
  });
  it('nobody rings if you left with nothing', () => {
    const c = tonight(4);
    visitPower(c, 'bay');
    leave(c);
    nextDay(c);
    expect(c.caller).toBeNull();
    expect(setupFor(c).task).toBeNull();
  });
  it('somebody usually answers, for one day, at a stall you didn’t touch', () => {
    let answered = 0;
    for (let s = 1; s <= 100; s++) {
      const c = { ...tonight(5), seed: s };
      ring(c, { id: 'candle', deal: 'rounded' });
      nextDay(c);
      expect(c.deals.candle?.deal).toBe('rounded');
      const theirs = Object.entries(c.deals).filter(([id]) => id !== 'candle');
      for (const [, x] of theirs) expect(x).toMatchObject({ from: 6, until: 6, gift: false });
      if (theirs.length) answered++;
    }
    expect(answered).toBeGreaterThan(55);
    expect(answered).toBeLessThan(96);
  });
  it('Grimble goes to whoever you did the most business with', () => {
    const c = tonight();
    expect(whoRunsGrimble(c)).toBe('pip');
    ring(c, { id: 'candle', deal: 'deep' });
    expect(whoRunsGrimble(c)).toBe('bay');
    ring(c, { id: 'harbour', deal: 'blessing' });
    expect(whoRunsGrimble(c)).toBeNull();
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
    expect(prices).toEqual(TICKETS);
    expect(nextTicket(c)).toBeNull();
    expect(buyIn(1)).toBe(newCampaign(1).bank);
  });
  it('can’t be bought twice or on credit', () => {
    const c = { ...newCampaign(1), day: 3, bank: TICKETS[0] };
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

describe('voices', () => {
  it('everybody has one, and no two are alike', () => {
    const who = ['mags', 'oswin', 'penny', ...CLIENTS.map((c) => c.id), ...ORDER.map((p) => POWERS[p].face)];
    for (const id of [...who, ...STANDS.map((s) => s.id)]) expect(VOICES[id], id).toBeTruthy();
    const heard = Object.values(VOICES).map((v) => `${v.wave} ${v.pitch} ${v.gap}`);
    expect(new Set(heard).size).toBe(heard.length);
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
        read(day, p, [POWERS[p].meet, POWERS[p].chats, POWERS[p].calls]);
        const c = tonightOn(day);
        for (const id of known(c))
          read(
            day,
            `${p} on ${id}`,
            dealsOf(p).map((k) => headline(k, id)),
          );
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

describe('terms in the evening paper', () => {
  it('retains the bank, tickets, bonds and deals from version eight and replays the lessons once', () => {
    const old = { ...sampleDay(9, 34), version: 8 };
    const current = upgrade(JSON.parse(JSON.stringify(old)))!;
    expect(current).toEqual({ ...old, version: newCampaign(1).version, seen: [] });
    current.seen.push('lemon');
    expect(upgrade(JSON.parse(JSON.stringify(current)))).toEqual(current);
  });
  it('shows the actual upside and catch of all eleven deals, including the gift day', () => {
    const expected = {
      rounded: [6, -5, -4],
      expenses: [0, -5, -4],
      matched: [6, -2, 0],
      forgive: [7, 3, 4],
      blessing: [5, 3, 4],
      penance: [7, 0, 3],
      multi: [8, 1, 2],
      tidy: [-2, 3, 4],
      deep: [8, -6, -4],
      hungry: [6, -8, -4],
      tide: [6, -5, -4],
    };
    for (const key of Object.keys(EXAMPLES) as Array<keyof typeof EXAMPLES>) {
      const [plus, minus] = EXAMPLES[key];
      expect([preview(key, plus, false), preview(key, minus, false), preview(key, minus, true)], key).toEqual(
        expected[key],
      );
    }
  });
});

it('keeps paid seats and signed terms across the new office save boundary', () => {
  const c = newCampaign(4);
  c.day = 6;
  c.evening = true;
  c.bank = 25e6;
  visitPower(c, 'bay');
  ring(c, proposals(c).bay[0]);
  expect(buyTicket(c, 'Mags')).toBe(true);
  const { atOffice, ...old } = c;
  const migrated = upgrade({ ...old, version: 9 })!;
  expect(migrated).toEqual(c);
  migrated.atOffice = true;
  const resumed = upgrade(JSON.parse(JSON.stringify(migrated)))!;
  expect(resumed.atOffice).toBe(true);
  expect(buyTicket(resumed, 'Oswin')).toBe(true);
  expect(resumed.bank).toBe(0);
  expect(nextDay(resumed)).toBe(true);
  expect(resumed.atOffice).toBe(false);
  expect(resumed.caller).toBe('bay');
});
