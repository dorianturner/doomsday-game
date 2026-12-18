/** Words that depend on what you did. Kept apart from the screens so a test can read every one of them. */
import type { Owner } from '../sim/content';
import type { Name } from './campaign';
import type { Line } from './director';

/** Two people and a Machine you share an office with. Said once, on the first morning. */
export const STAFF: Line[] = [
  { who: 'mags', text: 'Morning. I’m Mags. I’ve kept this desk alive for thirty years.' },
  { who: 'mags', text: 'You own it. Try not to touch anything.' },
  { who: 'oswin', text: 'I’m Oswin! It’s my second week! I’ve brought my own candle!' },
  { who: 'penny', text: 'I am PENNY. I add things up. I have added you up.' },
  { who: 'mags', text: 'There are people waiting. They’ll all want something. Promise what you can keep.' },
];
/** How the end of the world is treating them. One set for every morning after the first. */
export const MORNINGS: Line[][] = [
  STAFF,
  [
    { who: 'mags', text: 'The sea’s on my road. It’s wiped its feet, I’ll give it that.' },
    { who: 'oswin', text: 'It sat up! I could see it from my bath! It could see *me* in my bath!' },
    { who: 'penny', text: 'I was asked if I am worried. I have looked up ‘worried’.' },
  ],
  [
    { who: 'oswin', text: 'Somebody rang a bell last night! It wasn’t me! It was only a *small* bell!' },
    { who: 'mags', text: 'My sister’s phoned from her roof. She says it’s nice up there.' },
    { who: 'penny', text: 'I have counted everybody who owns a bell. It is Oswin.' },
  ],
  [
    { who: 'mags', text: 'My lodger’s bought a lifeboat. He keeps it in the hall.' },
    { who: 'oswin', text: 'Mum’s knitted me a lifejacket! It’s wool! It’s *really* heavy!' },
    { who: 'penny', text: 'I would float. Briefly.' },
  ],
  [
    { who: 'oswin', text: 'My bus doesn’t go home any more! There isn’t a home bit!' },
    { who: 'mags', text: 'He slept under his desk. I’ve brought him a pillow. Don’t mention it.' },
    { who: 'penny', text: 'The map is smaller today. I have deleted your dentist.' },
  ],
  [
    { who: 'penny', text: 'My brother copied me yesterday. I spoke to her. I liked her.' },
    { who: 'oswin', text: 'I live here now! I’ve named the chair!' },
    { who: 'mags', text: 'Thirty years I’ve paid into that pension. There’s a tentacle in the building.' },
  ],
  [
    { who: 'mags', text: 'Two gods, holding hands outside the chip shop. My Harold never held my hand.' },
    { who: 'oswin', text: 'Do you think they’ve told anybody? I’m so *happy* for them!' },
    { who: 'penny', text: 'I have been watching love. It is mostly queueing.' },
  ],
  [
    { who: 'oswin', text: 'It knocked on our window in the night! I said we were closed!' },
    { who: 'mags', text: 'My road’s gone. I saved the kettle and the cat. I don’t own a cat.' },
    { who: 'penny', text: 'My brother asked me to come home. I said I was busy. I was not busy.' },
  ],
  [
    { who: 'mags', text: 'I’ve put a hat on. It’s a wedding. You wear a hat.' },
    { who: 'oswin', text: 'They’ve asked me to carry the rings! I can’t *lift* the rings!' },
    { who: 'penny', text: 'I wrote the couple a poem. It is their address.' },
  ],
  [
    { who: 'oswin', text: 'I’ve written to Mum! I said I might be late!' },
    { who: 'penny', text: 'I have added it all up again. It was a good desk.' },
    { who: 'mags', text: 'I’ve done the washing up. No sense in leaving it.' },
  ],
];
/** The night the seats go on sale. */
export const SHIP: Line[] = [
  { who: 'mags', text: 'That’s the last ship out. It sails on day ten.' },
  { who: 'oswin', text: 'I’ve drawn us on it! That’s you, that’s Mags, and that’s *me*!' },
  { who: 'mags', text: 'One seat each, if you can pay for them. He drew it before he’d seen the prices.' },
];

/** What gets said when somebody gets a seat. */
export const TICKETED: Record<Name, { who: 'mags' | 'oswin'; text: string }> = {
  You: { who: 'mags', text: 'Very sensible.' },
  Mags: { who: 'mags', text: 'Don’t be daft. …I’ll keep it in my shoe.' },
  Oswin: { who: 'oswin', text: 'Does this include luggage? I’ve brought a typewriter.' },
};
export const RENAMED: Record<Name, string> = {
  You: 'I see.',
  Mags: 'You crossed out a name to write that.',
  Oswin: 'He’ll never know whose it was. I will.',
};

export interface Aboard {
  you: boolean;
  mags: boolean;
  oswin: boolean;
}
export function epilogue(a: Aboard): { title: string; text: string } {
  if (a.you && a.mags && a.oswin)
    return { title: 'Everyone got out', text: 'Mags counts the lifeboats twice. Oswin’s mum was aboard all along.' };
  if (a.you && a.mags)
    return { title: 'You left Oswin', text: 'He said he understood. He gave you his candle, for the trip.' };
  if (a.you && a.oswin)
    return { title: 'You left Mags', text: 'She said, “Good call.” She was always right, and she hated it.' };
  if (a.you) return { title: 'You got out', text: 'Oswin waves from the window, and then from the roof.' };
  if (a.mags && a.oswin)
    return { title: 'You stayed', text: 'They went without looking back, as you told them to. You put the kettle on.' };
  if (a.mags) return { title: 'You sent Mags', text: 'She left the kettle on for you, and a list.' };
  if (a.oswin) return { title: 'You sent Oswin', text: 'You can see his candle for hours.' };
  return { title: 'Nobody left', text: 'The thing in the bay waves. All three of you wave back.' };
}

/** Who ended up in charge of what was left. */
export const GRIMBLE: Record<Owner | 'nobody', { title: string; text: string }> = {
  council: { title: 'The Council runs Grimble', text: 'The end of the world was refused planning permission.' },
  church: { title: 'The Church runs Grimble', text: 'Everybody believes in something now. It’s mostly Barry.' },
  machine: { title: 'The Machine runs Grimble', text: 'Everything is fine. Everyone has been helped.' },
  bay: { title: 'The bay runs Grimble', text: 'It has come ashore, with its husband. They’re very quiet neighbours.' },
  pip: { title: 'Grimble is now Pip’s (Global)', text: 'Bedtime is at seven, for everybody.' },
  nobody: { title: 'Nobody runs Grimble', text: 'All four have claimed victory. So has Pip.' },
};

/** Back at the office after the visitors have gone. */
export function afterWork(c: import('./campaign').Campaign, price: number | null, money: (n: number) => string) {
  const seats = c.tickets,
    short = price === null ? 0 : price - c.bank;
  const left = seats.length === 2 && !seats.includes('You');
  const day = c.history.at(-1);
  return {
    mags:
      seats.length === 3
        ? 'Three tickets. I might actually take my coat off.'
        : left
          ? 'You’ve forgotten somebody. You.'
          : seats.length === 1 && seats[0] === 'You'
            ? 'I see you’ve made your arrangements.'
            : c.last
              ? 'I’ve put the contract somewhere safe. Under the kettle.'
              : day && day.chips > 100
                ? 'You made a fortune today. I made the tea.'
                : 'I’ve left the light on. In case tomorrow turns up.',
    oswin:
      seats.length === 3
        ? 'I’ve packed the office biscuits!'
        : c.day === 10
          ? 'Shall I wait with you?'
          : seats.includes('Oswin')
            ? 'Do you reckon they count a typewriter as hand luggage?'
            : c.day < 3
              ? 'There’s a ship outside. They’re painting over the return fares.'
              : 'They’ve stopped selling returns at the station. Apparently it’s insensitive.',
    penny:
      price === null
        ? 'Three passengers. One machine left behind.'
        : short > 0
          ? 'We are ' + money(short) + ' short of our next berth.'
          : 'We can afford another passenger. I have drawn up a shortlist.',
  };
}
