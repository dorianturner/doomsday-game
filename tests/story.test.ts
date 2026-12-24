import { preview } from '../src/story/preview';
import { EXAMPLES } from '../src/story/powers';
import { describe, expect, it } from 'vitest';
import { CONTRACTS, DEALS, MISSIONS, STANDS, TUNING, dealsOf, type DealId, type Owner } from '../src/sim/content';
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
  hasTicket,
  known,
  leave,
  newCampaign,
  nextDay,
  nextTicket,
  onSale,
  pickUp,
  proposals,
  rename,
  ring,
  script,
  setupFor,
  upgrade,
  whoRunsGrimble,
  type Campaign,
  type Promise_,
} from '../src/story/campaign';
import { AGAIN, CLIENTS, client, visitOn } from '../src/story/clients';
import { DAYS } from '../src/story/days';
import { Director } from '../src/story/director';
import { ALL_EVENINGS, GRIMBLE, MORNINGS, RENAMED, SHIP, TICKETED, epilogue, evening } from '../src/story/lines';
import { FATES, fateOf } from '../src/story/endings';
import {
  ARMFUL,
  COUNTED,
  ITSELF,
  KEEPSAKES,
  OPEN,
  STAYED,
  WALL,
  became,
  madeInAll,
  splash,
  translated,
  watching,
} from '../src/story/finale';
import { WORLD } from '../src/story/world';
import { CHIP, TICKETS, buyIn, chipWorth } from '../src/story/money';
import { CROSS, FINE, FOND, FURIOUS, moodOf } from '../src/story/mood';
import { CANDLE, OPENING } from '../src/story/opening';
import { FILMS, WINDOWS, overnight } from '../src/story/nights';
import { makePage } from '../src/story/paper';
import { visitFrom, ORDER, POWERS, ringing, headline } from '../src/story/powers';
import { sampleDay } from '../src/story/sample';
import { TASK, detail, onTheClock, progress } from '../src/story/terms';
import { TUTORIAL } from '../src/story/tutorial';
import { VOICES, speech } from '../src/ui/voices';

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

describe('the seven days', () => {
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
        const offer = proposals(c)[(s + c.day) % 4];
        if (offer && c.day % 4) ring(c, offer);
        else leave(c);
        for (const n of c.news) expect(n.title).toMatch(/\w/);
        const again = JSON.parse(JSON.stringify(c));
        const on = nextDay(c);
        nextDay(again);
        expect(again).toEqual(c);
        if (!on) break;
      }
      expect(c.history).toHaveLength(7);
      expect([...ORDER, 'pip', null]).toContain(whoRunsGrimble(c));
    }
  });
  it('costs more to play every day, and opens up as it goes', () => {
    for (let i = 1; i < 7; i++) expect(CHIP[i]).toBeGreaterThan(CHIP[i - 1]);
    expect(new Set(DAYS.flatMap((d) => d.board)).size).toBe(STANDS.length);
    DAYS.reduce((a, b) => (expect(b.board.length).toBeGreaterThanOrEqual(a.board.length), b));
    expect(DAYS[6].board.length).toBe(STANDS.length);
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
        expect(agree(promise)).toEqual([
          {
            client: id,
            kind: MISSIONS[id].kind,
            pays: [25, 40, 60, 80, 80, 100, 100][v.day - 1],
            costs: [5, 10, 20, 25, 25, 35, 35][v.day - 1],
          },
        ]);
      }
  });
  it('never ends the story early: if you can’t buy in, you still get your five chips, and owe nobody', () => {
    const c = { ...newCampaign(1), bank: 1000, day: 6 };
    expect(bailedOut(c)).toBe(true);
    const d = createDay(1, setupFor(c));
    expect(d.hand).toBe(TUNING.chips);
    d.phase = 'done';
    d.hand = 2;
    bankDay(c, d, []);
    expect(c.bank).toBe(2 * chipWorth(6));
  });
  it('turns chips back into exactly what they cost', () => {
    const c = { ...newCampaign(1), bank: 5e6, day: 4 };
    const d = createDay(1, setupFor(c));
    d.phase = 'done';
    bankDay(c, d, []);
    expect(c.bank).toBe(5e6);
  });
  it('fits on a phone, with nothing missing that anybody asked for', () => {
    const c = { ...newCampaign(1), day: 6 };
    expect(setupFor(c).board).toEqual(DAYS[5].board);
    expect(setupFor(c).board).toHaveLength(8);
  });
  it('has any day ready to play from the menu', () => {
    for (let day = 1; day <= 7; day++) {
      const c = sampleDay(day, 3);
      expect(c.day).toBe(day);
      expect(bailedOut(c)).toBe(false);
      expect(c.contracts).toEqual([]);
      expect(c.caller).toBeNull();
      do {
        const promises = answer(c, () => true);
        bankDay(c, work(c, promises), promises);
      } while (nextDay(c));
      expect(c.day).toBe(7);
    }
  });
  it('loads saves from older versions of the game, and refuses rubbish', () => {
    expect(upgrade({ version: 3, seed: 4, day: 5, bank: 2e6, tickets: [{ name: 'You', paid: 1 }] })).toEqual({
      ...newCampaign(4),
      day: 4,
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
    expect(now).toMatchObject({ day: 5, bank: 9, with: 'bay', tickets: ['Mags'], deals: {}, news: [] });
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
      deals: { candle: { deal: 'multi', from: 3, until: 4, gift: true } },
    });
    expect(Object.keys(next).sort()).toEqual(Object.keys(newCampaign(1)).sort());
    createDay(1, setupFor(next));
    const seven = { ...sampleDay(6, 42), version: 7, bank: 4567890 };
    expect(upgrade(JSON.parse(JSON.stringify(seven)))).toEqual({
      ...seven,
      day: 5,
      version: newCampaign(1).version,
      seen: [],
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
    expect(asked).toEqual(['buy harbour', 'short harbour', 'buy candle', 'close harbour', 'short candle']);
    expect(at).toEqual([0.1, 6.4, 7, 11, 14.6]);
    expect(day.net.harbour).toBe(4);
    expect(day.net.candle).toBeGreaterThanOrEqual(7);
    expect(day.phase).toBe('done');
  });
  it('never waits for a redundant button press or asks for the first Buy on a later fall', () => {
    const d = createDay(1, setupFor(newCampaign(1)));
    const director = new Director(TUTORIAL.beats);
    apply(d, { type: 'ring' });
    apply(d, { id: 'harbour', type: 'buy' });
    while (d.t < 38) {
      if (d.t === 6.3) apply(d, { id: 'harbour', type: 'short' });
      if (d.t === 6.9) apply(d, { id: 'harbour', type: 'cash' });
      if (d.t === 14.5) apply(d, { id: 'candle', type: 'short' });
      if (d.t === 36) apply(d, { id: 'harbour', type: 'short' });
      step(d);
      if (d.t === 0.1) apply(d, { id: 'harbour', type: 'buy' });
      if (d.t === 7) apply(d, { id: 'candle', type: 'buy' });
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
    expect(MORNINGS).toHaveLength(7);
    for (const m of [...MORNINGS, SHIP]) {
      expect(m.length).toBeGreaterThanOrEqual(3);
      for (const l of m) expect(l.text.split(' ').length, l.text).toBeLessThan(19);
    }
    for (const m of MORNINGS) expect(new Set(m.map((l) => l.who)).size).toBe(3);
  });
  it('has one small scene every night, and the last depends on how many are booked', () => {
    for (let day = 1; day <= 7; day++) expect(evening(day, 0).length).toBeGreaterThanOrEqual(3);
    expect(evening(3, 0)).toBe(SHIP);
    expect(new Set([0, 1, 2, 3].map((n) => evening(7, n))).size).toBe(4);
    const said = ALL_EVENINGS.flat();
    for (const l of said) expect(l.text.split(' ').length, l.text).toBeLessThan(19);
    expect(new Set(said.map((l) => l.text)).size).toBe(said.length);
  });
  it('gets worse outside the window every day, and never better', () => {
    expect(WORLD).toHaveLength(7);
    for (let i = 1; i < 7; i++) {
      expect(WORLD[i].god).toBeGreaterThan(WORLD[i - 1].god);
      expect(WORLD[i].flood).toBeGreaterThan(WORLD[i - 1].flood);
    }
    // The ship is there from the night you can buy a seat on it.
    WORLD.forEach((w, i) => expect(!!w.ship).toBe(onSale({ ...newCampaign(1), day: i + 1 })));
  });
  it('leads the paper with the biggest thing you did, and prints the rest once', () => {
    const c = { ...newCampaign(1), day: 3 };
    const ps = answer(c, (i) => i < 2);
    const d = createDay(1, setupFor(c, ps));
    d.phase = 'done';
    d.jobs[0].status = 'kept';
    d.jobs[1].status = 'broken';
    bankDay(c, d, ps);
    const page = () => makePage('x', setupFor(c), c.news);
    expect(page().lead!.title).toBe(ps[1].visit.broken);
    c.bank = TICKETS[0];
    buyTicket(c, 'Mags');
    expect(page().lead!.face).toBe('mags');
    expect([page().lead, ...page().rest]).toHaveLength(c.news.length);
    expect(new Set([page().lead, ...page().rest])).toEqual(new Set(c.news));
    expect(makePage('x', setupFor(c)).lead).toBeNull();
  });
  it('knows what became of everybody, as you left them', () => {
    const c = newCampaign(1);
    for (const { id } of CLIENTS) expect(fateOf(c, id)).toBe('plain');
    Object.assign(c.clients.pellow, { bond: 2, last: 'broken' });
    Object.assign(c.clients.vane, { bond: -1, last: 'refused' });
    Object.assign(c.clients.pip, { bond: 0, last: 'broken' });
    expect([fateOf(c, 'pellow'), fateOf(c, 'vane'), fateOf(c, 'pip'), fateOf(c, 'crumb')]).toEqual([
      'good',
      'bad',
      'bad',
      'plain',
    ]);
    const words = Object.values(FATES).flatMap((f) => Object.values(f));
    expect(new Set(words).size).toBe(CLIENTS.length * 3);
    for (const w of words) expect(w.length, w).toBeLessThan(70);
  });
  it('puts everybody who stayed on the wall, with something to say, and PENNY on the end', () => {
    for (let i = 0; i < 8; i++)
      for (const last of ['kept', 'broken'] as const) {
        const c = newCampaign(1);
        c.tickets = NAMES.filter((_, k) => i & (1 << k));
        for (const { id } of CLIENTS) c.clients[id] = { bond: 0, last };
        const row = watching(c);
        // Nothing you saved is on a ship you aren't on.
        c.took = ['typewriter', 'cat', 'kettle'];
        expect(splash(c).length).toBeLessThan(50);
        if (!c.tickets.includes('You'))
          expect(KEEPSAKES.map((k) => became(c, k)).join(' ')).not.toMatch(/anchor|cabin|officer/);
        // The clients less Mr Hoshino, who's busy, then your lot, then PENNY.
        expect(row).toHaveLength(CLIENTS.length - 1 + 3 - c.tickets.length + 1);
        expect(row.some((w) => w.face === 'hoshino')).toBe(false);
        expect(row.at(-1)!.text).toBe(COUNTED);
        for (const n of NAMES) expect(row.some((w) => w.name === n)).toBe(!c.tickets.includes(n));
        // You're the only one who never says a word.
        for (const w of row) expect(!!w.text, w.name).toBe(w.face !== 'you');
        const said = row.flatMap((w) => w.text ?? []);
        expect(new Set(said).size).toBe(said.length);
        // Nobody waves at people on a ship with nobody on it.
        if (!i) expect(said.join(' ')).not.toMatch(/They’re|\bthem\b|Deserters/);
      }
  });
  it('has the thing remember how you treated Mr Hoshino', () => {
    const c = newCampaign(1);
    const fine = translated(c);
    c.clients.hoshino = { bond: -2, last: 'broken' };
    expect(translated(c)).toHaveLength(fine.length);
    expect(translated(c)[2]).not.toBe(fine[2]);
  });
  it('gives you eight things to save, and room for three', () => {
    expect(KEEPSAKES).toHaveLength(8);
    expect(ARMFUL).toBe(3);
    for (const of of ['id', 'name', 'line', 'after'] as const)
      expect(new Set(KEEPSAKES.map((k) => k[of])).size).toBe(8);
    for (const k of KEEPSAKES) expect(k.after.length, k.after).toBeLessThan(40);
  });
  it('keeps every word at the end short', () => {
    const said = [
      ...Object.values(WALL).flatMap((w) => Object.values(w)),
      ...Object.values(STAYED),
      ...Object.values(ITSELF),
      ...KEEPSAKES.map((k) => k.line),
      ...translated(newCampaign(1)),
      COUNTED,
      OPEN,
    ];
    for (const w of said) expect(w.split(' ').length, w).toBeLessThan(19);
  });
  it('counts the seats in what you made', () => {
    const c = newCampaign(1);
    c.bank = 4e6;
    expect(madeInAll(c)).toBe(4e6);
    expect(madeInAll({ ...c, bank: 4_159_000 })).toBe(4.1e6);
    expect(madeInAll({ ...c, bank: 159_300 })).toBe(159_300);
    c.tickets = ['You', 'Mags'];
    expect(madeInAll(c)).toBe(4e6 + TICKETS[0] + TICKETS[1]);
  });
  it('keeps a version twelve story whole', () => {
    const old = {
      ...newCampaign(1),
      version: 12,
      day: 6,
      bank: 9e6,
      tickets: ['You'],
      news: [{ title: 'x', mine: true }],
    };
    expect(upgrade(old)).toEqual({ ...old, version: 14 });
    // Thirteen had nowhere to put what you saved.
    const { took: _, ...thirteen } = newCampaign(1);
    expect(upgrade({ ...thirteen, version: 13, day: 7 })).toEqual({ ...newCampaign(1), day: 7 });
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
  it('charges each demand at its printed daily rate in either order', () => {
    const prices = [
      [25, 5],
      [40, 10],
      [60, 20],
      [80, 25],
      [80, 25],
      [100, 35],
      [100, 35],
    ];
    for (const [i, price] of prices.entries()) {
      const c = { ...newCampaign(1), day: i + 1 };
      const ps = answer(c, () => true);
      const expected = ps.map((p) => [p.client, ...price]);
      const amounts = (js: typeof ps) => agree(js).map((j) => [j.client, j.pays, j.costs]);
      expect(amounts(ps)).toEqual(expected);
      expect(amounts([...ps].reverse())).toEqual([...expected].reverse());
      expect(amounts(answer(c, (j) => j !== 1))).toEqual(expected.filter((_, j) => j !== 1));
      expect(agree(answer(c, () => false))).toEqual([]);
    }
    expect(TICKETS).toEqual([5e6, 25e6, 60e6]);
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
    for (let i = 0; i < 4; i++) day([1, 2, 7, 7][i], 'broken');
    expect(friendsOf(c)).toEqual([]);
    expect(foesOf(c)).toEqual(['pellow']);
    expect(setupFor({ ...c, day: 6 }).foes).toEqual(['pellow']);
    day(7, 'kept');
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
      expect(P.rings).toHaveLength(3);
      for (const line of [...P.rings, ...P.meet, ...P.chats.flat(), P.yes, P.no])
        expect(line.split(' ').length, line).toBeLessThan(19);
      expect(P.calls.length).toBeGreaterThanOrEqual(3);
      for (const line of P.calls.flat()) expect(line.split(' ').length, line).toBeLessThan(19);
    }
    const all = Object.keys(DEALS).flatMap((k) => STANDS.map((s) => headline(k as DealId, s.id)));
    expect(new Set(all).size).toBe(all.length);
    for (const t of all) expect(t.length, t).toBeLessThan(46);
  });
  it('whoever you answer comes up in person, introduces themselves once and never repeats a line', () => {
    for (const p of ORDER) {
      const days = [2, 3, 4, 5, 6, 7].filter((d) => ringing(d).includes(p));
      expect(days).toHaveLength(3);
      const said = days.flatMap((day, before) => {
        const { chat, ask } = visitFrom(p, day, before);
        expect(chat.length && ask.length, `${p} on day ${day}`).toBeTruthy();
        expect(chat.length + ask.length).toBeLessThanOrEqual(4);
        return [...chat, ...ask];
      });
      expect(said.slice(0, 2)).toEqual(POWERS[p].meet.slice(0, 2));
      expect(new Set(said).size).toBe(said.length);
      // Meeting them late is still meeting them.
      expect(visitFrom(p, 7, 0).chat).toEqual(POWERS[p].meet.slice(0, 2));
    }
  });
  it('offers exactly one whole-desk contract per faction, without repeats until each rotation ends', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const c = { ...tonight(1), seed };
      for (let day = 1; day <= 6; day++) {
        const shown = proposals(c);
        expect(shown.map((k) => CONTRACTS[k][0])).toEqual(ORDER);
        if (day < 4) expect(shown).not.toContain('print');
        expect(proposals(structuredClone(c))).toEqual(shown);
        expect(ring(c, shown[0])).toBe(true);
        expect(ring(c, shown[1])).toBe(false);
        expect(c.news.at(-1)?.title).toContain(CONTRACTS[shown[0]][1]);
        expect(c.contracts).toHaveLength(day);
        expect(c.signed.council).toBe(day);
        expect(proposals(c)).toEqual([]);
        nextDay(c);
        expect(setupFor(c).contracts).toEqual(c.contracts);
        expect(c.caller).toBeNull();
        bankDay(c, createDay(seed, setupFor(c)), []);
      }
      expect(new Set(c.contracts.slice(0, 4)).size).toBe(4);
      expect(proposals(c)).toEqual([]);
    }
  });
  it('leaving is free, final and has no effect on favour', () => {
    const c = tonight();
    leave(c);
    expect(c.rung).toBe(true);
    expect(proposals(c)).toEqual([]);
    expect(c.contracts).toEqual([]);
    expect(c.powers).toEqual(tonight().powers);
    nextDay(c);
    expect(c.with).toBeNull();
  });
  it('is in the pit and in the paper the next morning, and not a moment before', () => {
    const c = tonight(3);
    const id = known(c).find((i) => DAYS[3].board.includes(i))!;
    c.powers.council = FOND;
    c.deals[id] = { deal: 'expenses', gift: true, from: 4, until: 5 };
    c.last = { by: 'council' };
    expect(dealOn(c, id)).toBeNull();
    nextDay(c);
    const setup = setupFor(c);
    expect(setup.deals[id]).toBe('expenses');
    expect(setup.gifts).toContain(id);
    // And if you pick up to them, there's something they want.
    expect(setup.task).toBeNull();
    expect(pickUp(c, 'council')).toBe(true);
    expect(setupFor(c).task).toBe('council');
    const page = makePage(script(c).headline, setup);
    expect(page.deals).toContainEqual({ id, deal: 'expenses', gift: true });
  });
  it('honours the printed expiry and first-day gift on version ten agreements', () => {
    const days = (mood: 0 | 1 | 2 | 3): string => {
      const { contracts, ...old } = tonight(3);
      const c = upgrade(Object.freeze({ ...old, version: 10 }))!;
      expect(c.contracts).toEqual([]);
      c.powers.church = mood;
      c.deals.candle = { deal: 'penance', gift: mood === FOND, from: 4, until: mood >= FINE ? 5 : 4 };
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
    expect(upgrade({ ...tonight(), version: 10 })!.contracts).toEqual([]);
  });
  it('comes down when it’s over', () => {
    const c = tonight(3);
    c.deals.candle = { deal: 'deep', gift: false, from: 4, until: 5 };
    c.last = null;
    for (let i = 0; i < 2; i++) {
      nextDay(c);
      expect(dealOn(c, 'candle')?.deal).toBe('deep');
      bankDay(c, createDay(1, setupFor(c)), []);
    }
    expect(c.deals.candle).toBeUndefined();
  });
  it('signatures leave rival favour alone. Phone jobs earn favour without a penalty', () => {
    const c = tonight();
    ring(c, proposals(c)[0]);
    expect(c.powers.church).toBe(FINE);
    expect(c.powers.council).toBe(FINE);
    nextDay(c);
    expect(pickUp(c, 'council')).toBe(true);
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
  it('two of them ring every morning, and only the one you pick up to has a job for you', () => {
    const pairs = new Set<string>();
    for (let day = 2; day <= 7; day++) {
      const c = { ...newCampaign(1), day };
      const lines = ringing(day);
      expect(lines).toHaveLength(2);
      pairs.add(lines.join());
      expect(setupFor(c).task).toBeNull();
      const [other] = ORDER.filter((p) => !lines.includes(p));
      expect(pickUp(c, other)).toBe(false);
      expect(pickUp(c, lines[1])).toBe(true);
      expect(setupFor(c).task).toBe(lines[1]);
      bankDay(c, createDay(1, setupFor(c)), []);
      expect(c.signed[lines[1]]).toBe(1);
      expect(c.signed[lines[0]]).toBe(0);
      nextDay(c);
      if (day < 7) expect(c.caller).toBeNull();
    }
    expect(pairs.size).toBe(6);
    expect(ringing(1)).toEqual([]);
  });
  it('no extra deals appear overnight, including on a pass', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const c = { ...tonight(5), seed };
      const offer = proposals(c)[0];
      if (seed % 2) ring(c, offer);
      else leave(c);
      nextDay(c);
      expect(c.deals).toEqual({});
      expect(c.contracts).toEqual(seed % 2 ? [offer] : []);
    }
  });
  it('Grimble goes to whoever you did the most business with', () => {
    const c = tonight();
    expect(whoRunsGrimble(c)).toBe('pip');
    ring(c, proposals(c)[3]);
    expect(whoRunsGrimble(c)).toBe('bay');
    nextDay(c);
    bankDay(c, createDay(1, setupFor(c)), []);
    ring(c, proposals(c)[1]);
    expect(whoRunsGrimble(c)).toBeNull();
  });
});

describe('the opening and the nights', () => {
  it('sells you the dream at the real price, and hands you the real money', () => {
    const said = OPENING.map((c) => c.line?.text).join(' ');
    expect(TICKETS[0]).toBe(5e6);
    expect(said).toContain('five million');
    expect(CANDLE).toBe(0.4);
    expect(said).toContain('forty pence');
    expect(buyIn(1)).toBe(1e5);
    expect(said).toContain('hundred thousand');
    // It waits for you twice, and the candle climbs in between.
    const i = OPENING.findIndex((c) => c.buy);
    expect(OPENING.slice(i, i + 3).map((c) => [!!c.buy, !!c.soar, !!c.out])).toEqual([
      [true, false, false],
      [false, true, false],
      [false, false, true],
    ]);
    expect(OPENING[i + 3].back).toBe(true);
  });
  it('has a film for every night but the last, and goes past everybody’s window once', () => {
    expect(FILMS).toHaveLength(6);
    expect(new Set(FILMS.map((f) => f.window)).size).toBe(6);
    FILMS.forEach((f, i) => {
      const texts = f.shots.flatMap((s) => s.text ?? []);
      expect(texts.length).toBe(2);
      for (const t of texts) expect(t.split(' ').length, t).toBeLessThan(14);
      expect(Math.max(...f.shots.map((s) => s.at))).toBeLessThan(f.seconds);
      expect(f.seconds).toBeLessThan(10);
      // Nobody is in a film before you could have dealt with them.
      const met = CLIENTS.find((p) => p.id === f.window)!.visits[0].day;
      expect(met).toBeLessThanOrEqual(i + 1);
      const c = { ...newCampaign(1), day: i + 2 };
      expect(overnight(c).glimpse).toBeNull();
      c.clients[f.window] = { bond: 1, last: 'kept' };
      expect(overnight(c).glimpse!.text).toBe(WINDOWS[f.window].good);
      c.clients[f.window] = { bond: -1, last: 'broken' };
      expect(overnight(c).glimpse!.text).toBe(WINDOWS[f.window].bad);
    });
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
    const c: Campaign = { ...newCampaign(1), day: 6, tickets: ['You'] };
    expect(rename(c, 'You', 'Oswin')).toBe(false);
    c.day = 7;
    expect(rename(c, 'You', 'Oswin')).toBe(true);
    expect(hasTicket(c, 'Oswin') && !hasTicket(c, 'You')).toBe(true);
  });
});

describe('voices', () => {
  it('everybody has one, and no two are alike', () => {
    const who = ['mags', 'oswin', 'penny', ...CLIENTS.map((c) => c.id), ...ORDER.map((p) => POWERS[p].face), 'thing'];
    for (const id of [...who, ...STANDS.map((s) => s.id)]) expect(VOICES[id], id).toBeTruthy();
    const heard = Object.values(VOICES).map((v) => `${v.wave} ${v.pitch} ${v.gap}`);
    expect(new Set(heard).size).toBe(heard.length);
  });
});

describe('talking', () => {
  it('gives everybody who ever says a line a voice of their own', () => {
    const lines = [
      ...MORNINGS.flat(),
      ...ALL_EVENINGS.flat(),
      ...Object.values(TICKETED),
      ...KEEPSAKES.map((k) => ({ who: k.who, text: k.line })),
      ...DAYS.flatMap((d) => d.beats.flatMap((b) => b.lines)),
    ];
    for (const l of lines) expect(speech(l.who, l.text).length, `${l.who}: ${l.text}`).toBeGreaterThan(1);
    for (const c of OPENING) if (c.line) expect(speech(c.line.who, c.line.text).length).toBeGreaterThan(1);
    for (const c of CLIENTS)
      for (const line of [...c.meet, AGAIN[c.id], ...c.visits.flatMap((v) => [v.says, v.yes, v.life ?? v.says])])
        expect(speech(c.id, line).length, line).toBeGreaterThan(1);
    for (const p of ORDER)
      for (const line of POWERS[p].calls.flat()) expect(speech(POWERS[p].face, line).length).toBeGreaterThan(1);
  });
  it('says every syllable, leans on starred words, stops for full stops, and goes up for a question', () => {
    expect(speech('mags', 'Everybody up.').map((s) => s.vowel)).toEqual(['e', 'e', 'i', 'o', 'i', 'u']);
    expect(speech('mags', 'Not *that* one').map((s) => s.hard)).toEqual([false, true, false]);
    const gap = (t: string) => ((s) => s[1].at - s[0].at)(speech('mags', t));
    expect(gap('No. No')).toBeGreaterThan(2 * gap('No no'));
    expect(speech('mags', 'You?')[0].up).toBeGreaterThan(speech('mags', 'You.')[0].up + 4);
    // Nobody holds you up.
    for (const id of Object.keys(VOICES))
      expect(speech(id, 'something or other '.repeat(20)).at(-1)!.at).toBeLessThan(4);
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
      read(day, 'the day', [d.headline, d.beats, MORNINGS[i], evening(day, 0), i === 6 ? ALL_EVENINGS : '']);
      for (const id of d.clients)
        read(day, id, [visitOn(id, day), client(id).visits[0].day === day ? client(id).meet : '']);
      for (const p of ORDER) {
        read(day, p, [POWERS[p].rings, POWERS[p].meet, POWERS[p].chats, POWERS[p].calls]);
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
    const all = JSON.stringify([DAYS, CLIENTS, OPENING, POWERS, TUTORIAL, MORNINGS, ALL_EVENINGS, FATES]);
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
    const old = { ...sampleDay(6, 34), version: 8 };
    const current = upgrade(JSON.parse(JSON.stringify(old)))!;
    expect(current).toEqual({ ...old, day: 5, version: newCampaign(1).version, seen: [] });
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
  c.bank = TICKETS[0] + TICKETS[1];
  ring(c, proposals(c)[3]);
  expect(buyTicket(c, 'Mags')).toBe(true);
  const { atOffice, ...old } = c;
  const migrated = upgrade({ ...old, version: 9 })!;
  expect(migrated).toEqual({ ...c, day: 5 });
  migrated.atOffice = true;
  const resumed = upgrade(JSON.parse(JSON.stringify(migrated)))!;
  expect(resumed.atOffice).toBe(true);
  expect(buyTicket(resumed, 'Oswin')).toBe(true);
  expect(resumed.bank).toBe(0);
  expect(nextDay(resumed)).toBe(true);
  expect(resumed.atOffice).toBe(false);
  expect(resumed.caller).toBeNull();
  expect(resumed.signed.bay).toBe(1);
});
