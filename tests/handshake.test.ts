import { describe, expect, it } from 'vitest';
import { MISSIONS, TUNING } from '../src/sim/content';
import {
  HOLD,
  KEYS,
  LEAD,
  pressToy,
  releaseToy,
  stepToy,
  toy,
  wanted,
  favour,
  pressFavour,
  stepFavour,
  OFFER_SECS,
  type Told,
  type Toy,
} from '../src/sim/handshake';
import { CLIENTS } from '../src/story/clients';

const wait = (g: Toy, secs: number): Told[] => {
  const told: Told[] = [];
  for (let i = 0; i < Math.round(secs / 0.05); i++) told.push(stepToy(g, 0.05));
  return told.filter(Boolean);
};

describe('shaking on it', () => {
  it('is over in a few seconds if you press what it’s asking for', () => {
    for (const { id } of CLIENTS) {
      const g = toy(id);
      let t = 0;
      for (; !g.done && t < 12; t += 0.05) {
        const n = wanted(g);
        if (n !== null) {
          expect(KEYS[id][n], id).toBeTruthy();
          pressToy(g, n);
        }
        stepToy(g, 0.05);
      }
      expect(g.done, id).toBe(true);
      expect(t, id).toBeLessThan(5);
    }
  });
  it('can’t be lost, only started again', () => {
    for (const { id } of CLIENTS) {
      const g = toy(id);
      // Hammer the wrong thing for a while, then do it right.
      for (let i = 0; i < 200 && !g.done; i++) {
        pressToy(g, KEYS[id].length - 1);
        stepToy(g, 0.05);
        releaseToy(g);
      }
      for (let i = 0; i < 400 && !g.done; i++) {
        const n = wanted(g);
        if (n !== null) pressToy(g, n);
        stepToy(g, 0.05);
      }
      expect(g.done, id).toBe(true);
    }
  });
  it('minds about exactly what each of them minds about', () => {
    const cat = toy('pellow');
    pressToy(cat, 0);
    wait(cat, HOLD / 2);
    expect(releaseToy(cat)).toBe('again');
    expect(cat.have).toBe(0);

    const eye = toy('hoshino');
    expect(pressToy(eye, 1)).toBeNull();
    wait(eye, LEAD.hoshino + 0.2);
    expect(pressToy(eye, 1)).toBe('again');
    expect(wait(eye, 0.7 + LEAD.hoshino + MISSIONS.hoshino.secs + 0.1)).toEqual(['cue', 'done']);

    const pip = toy('pip');
    expect(pressToy(pip, 0)).toBe('again');
    expect(wait(pip, 0.7 + LEAD.pip + 0.1)).toEqual(['cue']);
    expect(wait(pip, MISSIONS.pip.secs)).toEqual(['again']);
    wait(pip, 0.7 + LEAD.pip);
    expect(pressToy(pip, 0)).toBe('done');

    // He turns round with as much warning as he gives you in the pit.
    const plate = toy('crumb');
    expect(wait(plate, MISSIONS.crumb.secs - TUNING.warn + 0.05)).toEqual(['cue']);
    expect(wait(plate, TUNING.warn)).toEqual(['again']);

    const drill = toy('thrupp');
    expect(pressToy(drill, 0)).toBeNull();
    wait(drill, LEAD.thrupp + 0.1);
    expect([0, 0, 1].map((n) => pressToy(drill, n))).toEqual(['good', null, 'good']);
    expect(wait(drill, MISSIONS.thrupp.secs)).toEqual(['again']);

    const hat = toy('vane');
    expect(pressToy(hat, 0)).toBeNull();
    wait(hat, LEAD.vane + 0.1);
    expect(pressToy(hat, 2)).toBe('again');
    wait(hat, 0.7 + LEAD.vane + 0.1);
    expect(pressToy(hat, 0)).toBe('done');
  });
  it('has somewhere for each of them to stand on every day they come', async () => {
    const { DAYS } = await import('../src/story/days');
    for (const c of CLIENTS)
      for (const v of c.visits) expect(DAYS[v.day - 1].board, `${c.id} on day ${v.day}`).toContain(c.stall);
  });
  it('puts an old ten-day story in the same place in the week', async () => {
    const { newCampaign, upgrade } = await import('../src/story/campaign');
    const day = (d: number) => upgrade({ ...newCampaign(1), version: 11, day: d, bank: 7e6, tickets: ['You'] })!;
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => day(d).day)).toEqual([1, 2, 3, 3, 4, 5, 5, 6, 6, 7]);
    expect(day(9)).toMatchObject({ bank: 7e6, tickets: ['You'] });
  });
});

describe('doing one for whoever rang', () => {
  const board = ['harbour', 'candle', 'land', 'lemon', 'auction'] as const;
  it('takes exactly the presses it takes in the pit', () => {
    for (const [who, presses] of [
      ['council', 3],
      ['church', 1],
      ['machine', 1],
      ['bay', 1],
    ] as const) {
      const f = favour(who, board);
      for (let i = 1; i < presses; i++) expect(pressFavour(f, f.answer)).toBe('good');
      expect(pressFavour(f, f.answer), who).toBe('done');
      expect(pressFavour(f, f.answer)).toBeNull();
    }
  });
  it('can’t be lost, only asked again, with a different picture', () => {
    const f = favour('machine', board);
    const was = f.answer;
    expect(pressFavour(f, (was + 1) % 4)).toBe('again');
    expect(f.answer).not.toBe(was);
    expect(pressFavour(f, f.answer)).toBeNull();
    stepFavour(f, 0.8);
    expect(stepFavour(f, OFFER_SECS)).toBe('again');
    stepFavour(f, 0.8);
    expect(pressFavour(f, f.answer)).toBe('done');
  });
});
