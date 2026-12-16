/** Words that depend on what you did. Kept apart from the screens so a test can read every one of them. */
import type { Owner } from '../sim/content';
import type { Name } from './campaign';

/** What gets said when a name goes on a ticket. */
export const TICKETED: Record<Name, { who: 'mags' | 'oswin'; text: string }> = {
  You: { who: 'mags', text: 'Very sensible.' },
  Mags: { who: 'mags', text: 'Don’t be daft. …I’ll keep it in my shoe.' },
  Oswin: { who: 'oswin', text: 'Is that MY name? I’ve got to ring my mum!' },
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
  nobody: { title: 'Nobody runs Grimble', text: 'All five have claimed victory.' },
};
