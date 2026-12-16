/** Words that depend on what you did. Kept apart from the screens so a test can read every one of them. */
import { stand, type Owner } from '../sim/content';
import type { Day } from '../sim/types';
import type { Campaign, Name } from './campaign';
import { hasTicket } from './campaign';

/** The worst true thing about your day, in one line. Mags says it as she tips the bag out. */
export function deed(d: Day): string {
  const n = (id: string) => d.ruined.filter((x) => x === id).length;
  if (n('lifeboat')) return 'You sank a boat today. For money.';
  if (n('miracle')) return 'You nailed a saint’s trapdoor shut. He’s still under it.';
  if (n('candle')) return 'You’ve closed a church.';
  if (n('land')) return 'You left Kent out in the rain.';
  if (n('lemon')) return 'You ruined a child’s lemonade stall. He’s written it down.';
  if (n('machine')) return 'You unplugged the Machine. It’s asked me who.';
  if (n('harbour')) return 'You opened the sluice. They’ve sent us a fish.';
  if (d.tin) return 'You’ve been in the biscuit tin. We’ll say no more about it.';
  if ((d.shorted.land ?? 0) >= 3)
    return `You bet against dry land ${times(d.shorted.land)}. Where are you standing, love?`;
  if ((d.shorted.harbour ?? 0) >= 3) return `You shorted Oswin’s mum’s street ${times(d.shorted.harbour)}.`;
  if ((d.shorted.miracle ?? 0) >= 2) return `You bet against a saint ${times(d.shorted.miracle)}. He could see you.`;
  if (d.cash > d.setup.cash * 3) return 'That’s more money than the town’s got. I’ve checked. It’s *all* the money.';
  if (d.cash < d.setup.cash * 0.6) return 'Well. We’ve still got the kettle.';
  if (d.best) return `${stand(d.best.id).seller} would like a word. I said you’d gone home.`;
  return 'You didn’t do anything today. It’s been lovely.';
}
const times = (n: number): string =>
  n === 2 ? 'twice' : n === 3 ? 'three times' : n === 4 ? 'four times' : `${n} times`;

/** The cheerful bill. Always on the same page as the profit. */
export function bill(d: Day): [string, string][] {
  const n = d.inconvenienced;
  const rows: [string, string][] = [['Persons inconvenienced', n.toLocaleString('en-GB')]];
  if (d.ruined.includes('lifeboat') || (d.net.lifeboat ?? 0) !== 0)
    rows.push(['Persons now damp', String(20 + (n % 70))]);
  if (d.net.land) rows.push(['Villages chewed', String(2 + (n % 6))]);
  if (d.net.candle) rows.push(['Eyebrows lost', String(10 + (n % 40))]);
  else rows.push(['Letters of complaint', String(12 + (n % 70))]);
  return rows;
}

/** What gets said when a name goes on a ticket. */
export const TICKETED: Record<Name, { who: 'mags' | 'oswin'; text: string }> = {
  You: { who: 'mags', text: 'Very sensible.' },
  Mags: { who: 'mags', text: 'Don’t be daft. Take it back. …I’ll keep it in my shoe. For safety.' },
  Oswin: { who: 'oswin', text: 'Is that MY name? I’ve got to ring my mum!' },
};
export const SOLD: Record<Name, { who: 'mags' | 'oswin'; text: string }> = {
  You: { who: 'oswin', text: 'But that one was yours!' },
  Mags: { who: 'mags', text: 'I told you to. I did tell you to.' },
  Oswin: { who: 'oswin', text: 'Oh. That’s all right! I’ll just ring her again.' },
};
/** How the office feels, once there are tickets in it. */
export function roomMood(c: Campaign): { who: 'mags' | 'oswin'; text: string } | null {
  const [you, mags, oswin] = (['You', 'Mags', 'Oswin'] as Name[]).map((n) => hasTicket(c, n));
  if (c.day < 4 || (!you && !mags && !oswin)) return null;
  if (you && mags && oswin) return { who: 'mags', text: 'All three. I keep counting the envelopes.' };
  if (you && !mags && !oswin) return { who: 'mags', text: 'I’ve only made the one tea. Force of habit.' };
  if (mags && !oswin)
    return { who: 'oswin', text: 'I’ve been looking at trains! There aren’t any! But they’ve got nice pictures!' };
  if (oswin && !mags) return { who: 'mags', text: 'Boy’s packed three jumpers. I said I’d be along later.' };
  return { who: 'mags', text: 'Yours is the one with nothing in it. I’m only saying.' };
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
      text: 'Mags counts the lifeboats twice. Oswin’s mum turns out to have been aboard since Tuesday. She’s made friends with a small boy who is losing at snap.',
    };
  if (a.you && !a.mags && !a.oswin)
    return {
      title: 'You got out',
      text: 'Mags shakes your hand and says she’d have done the same. She wouldn’t have. Oswin waves from the window until the water gets to it, then from the roof.',
    };
  if (!a.you) {
    const who =
      a.mags && a.oswin
        ? 'Mags and Oswin go'
        : a.mags
          ? 'Mags goes'
          : a.oswin
            ? 'Oswin goes'
            : 'Nobody goes. The ship leaves';
    return {
      title: 'You stayed',
      text: `${who} without looking back${a.mags || a.oswin ? `, as you told ${a.mags && a.oswin ? 'them' : a.mags ? 'her' : 'him'} to` : ''}. You put the kettle on. The thing in the bay waves. You wave back.`,
    };
  }
  return a.mags
    ? { title: 'You left Oswin', text: 'He said he understood. He gave you his candle, for the trip.' }
    : { title: 'You left Mags', text: 'She said, “Good call.” She was always right, and she hated it.' };
}

/** Who ended up in charge of what was left. */
export const GRIMBLE: Record<Owner | 'nobody', { title: string; text: string }> = {
  council: {
    title: 'The Council runs Grimble',
    text: 'The end of the world was refused planning permission. It has appealed. A decision is expected in eight to ten weeks.',
  },
  church: {
    title: 'The Church runs Grimble',
    text: 'Everybody believes in something now. It’s mostly Barry. He’s asked them to stop, and they’ve written that down.',
  },
  machine: {
    title: 'The Machine runs Grimble',
    text: 'Everything is fine. Everyone has been helped. Keith has been let go, and given an umbrella.',
  },
  bay: {
    title: 'The bay runs Grimble',
    text: 'It has come ashore, with its husband. They’ve taken the high street. They’re very quiet neighbours, until they aren’t.',
  },
  pip: {
    title: 'Grimble is now Pip’s (Global)',
    text: 'Every sign is in the same handwriting. Bedtime is at seven, for everybody. There’s a kite over the town hall.',
  },
  nobody: {
    title: 'Nobody runs Grimble',
    text: 'It was a tie. All five have claimed victory. Residents say that it’s much the same, but damper.',
  },
};
