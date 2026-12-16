import type { Client } from './types';

export const hoshino: Client = {
  id: 'hoshino',
  name: 'Mr Hoshino',
  about: 'Regional Liaison to the thing in the bay. Hasn’t been home.',
  replies: {
    yes: 'Thank you. I’ll put it in the minutes. I am the minutes.',
    collude: 'This is highly irregular. This is the best day I’ve had in years.',
    lie: 'He can tell when people are lying. I can’t. I’ll just go with yes.',
    no: 'I understand. I’ll stand in the corridor for a while.',
  },
  visits: {
    first: {
      hello: 'Good morning. My manager would like to be worshipped. I’ve put it down as ‘engagement’.',
      asks: [
        { say: 'How long have you worked for him?', back: 'Since lunch. His lunches are long. It was 1911.' },
        { say: 'Do you ever get to go home?', back: 'I have a photograph of it.' },
        {
          say: 'Can he pay more?',
          back: 'He doesn’t understand money. I could write down any number. Please don’t tell him. Please don’t tell *me*.',
          pays: 1.4,
        },
      ],
      job: { kind: 'above', target: 'candle', goal: 125, reward: 0.35, title: 'Worship for Mr Hoshino’s manager' },
      collude: {
        offer: 'He surfaces for his quarterly review at thirty-five seconds. I’ve asked him not to wave.',
        wave: { id: 'candle', dir: 1, at: 35, headline: 'Thing surfaces. Town kneels, mostly by accident' },
        note: 'The thing surfaces at 35s. Candles rise.',
      },
      kept: {
        title: 'Thing in bay ‘pleased’',
        text: 'A spokesman confirmed that his employer is pleased. The spokesman was then allowed to sit down.',
      },
      broken: {
        title: 'Thing in bay ‘not angry, just disappointed’',
        text: 'The difference was explained to Shore Street, briefly.',
      },
    },
    kept: {
      hello:
        'He was so pleased that he learned my name. I would like him to forget it. Also, he’s napping on the harbour, and asks that nobody touch it.',
      asks: [
        { say: 'What happens if he wakes up?', back: 'There’s a form. It’s one word long.' },
        { say: 'When did you last nap?', back: 'I’m having one now. I’ve got very good at it.' },
      ],
      job: { kind: 'avoid', target: 'harbour', goal: 0, reward: 0.25, title: 'Don’t touch the harbour. He’s asleep' },
      kept: { title: 'Thing has ‘lovely sleep’', text: 'It dreamed of Portugal. Portugal has been informed.' },
      broken: { title: 'Thing woken', text: 'It got out of the wrong side of the bay. There is now only one side.' },
    },
    broken: {
      hello:
        'I told him it was my fault. He said everything is, eventually. He’d like to see a machine explode. He’s been very low.',
      asks: [
        { say: 'Does that cheer him up?', back: 'He claps. It’s bad for the coast, but it’s nice to see.' },
        { say: 'Have you thought of leaving?', back: 'I handed in my notice in 1953. He thought it was a hat.' },
      ],
      job: {
        kind: 'inBurst',
        target: 'machine',
        goal: 0,
        reward: 0.4,
        title: 'Be holding the Machine when it goes bang',
      },
      collude: {
        offer: 'I’ve left a magnet by the Machine. It should get excited at about thirty seconds.',
        wave: { id: 'machine', dir: 1, at: 30, headline: 'Machine ‘feeling funny’, says Machine' },
        note: 'Machine gets excited at 30s.',
      },
      kept: {
        title: 'Applause heard from bay',
        text: 'It lasted nine minutes and took two villages. Mr Hoshino described it as ‘a good meeting’.',
      },
      broken: { title: 'Thing in bay ‘still a bit down’', text: 'It has asked for some time alone, with Norfolk.' },
    },
  },
};
