/** Words that depend on what you did. Kept apart from the screens so a test can read every one of them. */
import { worth, willFlood, type Day } from '../sim/day';
import type { Line } from './director';

/** What people say at the window once it's over. Nobody is mourned. Everybody is inconvenienced. */
export function aftermathLines(d: Day): Line[] {
  const l: Line[] = [];
  const say = (who: Line['who'], text: string) => l.push({ who, text });
  if (d.flooded) {
    say('mags', 'There goes the high street.');
    say('oswin', 'Mum’s on the roof. She says the view’s lovely.');
    if (d.ruins)
      say(
        'mags',
        d.ruins > 1 ? `${d.ruins} metres of that was you.` : 'It heard you, earlier. That last metre was yours.',
      );
    else if (d.side === 'flood') say('mags', 'You made a fortune on that, you know. She’s waving at you.');
  } else {
    say('mags', 'It’s turned round. It’s going up the coast.');
    say('oswin', 'What’s up the coast?');
    say(
      'mags',
      d.side === 'hold' ? 'My sister. She’ll give it what for.' : 'Little Tidmouth. They’d just had it painted.',
    );
  }
  if (d.ending === 'lost') say('oswin', 'I’ve packed my things. I’ve taken the stapler.');
  return l;
}

/** The cheerful bill. Always on the same page as the profit. */
export function bill(d: Day): [string, string][] {
  const n = d.inconvenienced;
  const rows: [string, string][] = [['Persons inconvenienced', n.toLocaleString('en-GB')]];
  if (d.incidents.some((i) => i.kind === 'goose' && i.stage === 'over'))
    rows.push(['Persons now geese', String(3 + (n % 9))]);
  if (d.incidents.some((i) => i.kind === 'explosion' && i.stage === 'over'))
    rows.push(['Eyebrows lost', String(40 + (n % 60))]);
  if (d.flooded) rows.push(['Houses now boats', String(200 + (n % 190))]);
  else if (n > 600) rows.push(['Letters of complaint', String(80 + (n % 70))]);
  return rows;
}

export const nightTitle = (d: Day): string =>
  ({
    won: 'You called it.',
    lost: 'It’s very quiet in here.',
    took: 'You blinked. You also got paid.',
    home: 'You went home.',
  })[d.ending ?? 'home'];

export function nightNote(d: Day, money: (v: number) => string, leverWouldPay: number): string {
  if (d.ending === 'home')
    return `The sea ${willFlood(d) ? 'got over' : 'stopped short of'} the wall. The lever would have paid ${money(leverWouldPay)} if you’d called it right.`;
  if (d.ending === 'took')
    return (d.side === 'flood') === d.flooded
      ? `Letting it ride would have paid ${money(d.pays)}.`
      : 'If you’d let it ride, you’d have nothing.';
  if (d.ending === 'lost') return 'Sterling Vane has sent flowers. The card says “Thank you.”';
  if (!d.flooded) return 'It went up the coast instead. Nobody will ever connect it to you.';
  return `Grimble is under four metres of water. You are ${worth(d) >= d.seatPrice ? 'very, very rich' : 'slightly richer'}.`;
}

export interface Aboard {
  you: boolean;
  mags: boolean;
  oswin: boolean;
}

export function epilogue(a: Aboard): { title: string; text: string } {
  if (a.you && a.mags && a.oswin)
    return {
      title: 'Everyone got out',
      text: `Mags counts the lifeboats twice. Oswin asks if his mum can still catch up. PENNY is already in the captain’s chair.`,
    };
  if (a.you && !a.mags && !a.oswin)
    return {
      title: 'You got out',
      text: `Mags shakes your hand and says she’d have done the same. She wouldn’t have. Oswin waves from the window until the water gets to it, then from the roof.`,
    };
  if (!a.you) {
    const who =
      a.mags && a.oswin
        ? `Mags and Oswin go`
        : a.mags
          ? 'Mags goes'
          : a.oswin
            ? `Oswin goes`
            : 'Nobody goes. The ship leaves';
    return {
      title: 'You stayed',
      text: `${who} without looking back${a.mags || a.oswin ? ', as you told them to' : ''}. You put the kettle on. The thing in the bay waves. You wave back.`,
    };
  }
  return a.mags
    ? { title: `You left Oswin`, text: 'He said he understood. He gave you his candle, for the trip.' }
    : { title: 'You left Mags', text: 'She said, “Good call.” She was always right, and she hated it.' };
}
