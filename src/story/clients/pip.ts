import type { Client } from './types';

export const pip: Client = {
  id: 'pip',
  name: 'Arthur Pip',
  about: 'Nine. Founder and chairman, Pip’s Lemonade (Global).',
  replies: {
    yes: 'Good. You’ll be safe in phase four.',
    collude: 'I knew you were corrupt. I said so in your file.',
    lie: 'I’m going to believe you. I want you to remember that I did.',
    no: 'That’s fine. That’s actually fine. What’s your full name?',
  },
  visits: {
    first: {
      hello: 'I need somebody to make a fortune on my lemonade where people can see.',
      asks: [
        {
          say: 'What’s the plan, Arthur?',
          back: 'Phase one is lemonade. You don’t need to know how many phases there are.',
        },
        { say: 'Does your mother know?', back: 'She’s on the board.' },
        { say: 'What’s in it for me?', back: 'You go on the list. The good list. There’s another one.', pays: 1.2 },
      ],
      job: { kind: 'cashIn', target: 'lemon', goal: 0.2, reward: 0.35, title: 'Get rich on lemonade, loudly' },
      collude: {
        offer: 'My associates will buy every cup at forty-five seconds. They’re in Year Two.',
        wave: { id: 'lemon', dir: 1, at: 45, headline: 'Small children drink entire supply' },
        note: 'Year Two buys all the lemonade at 45s.',
      },
      kept: { title: 'Lemonade stand acquires Belgium', text: 'Terms were not disclosed. Belgium got a sticker.' },
      broken: {
        title: 'Boy, nine, ‘remembers faces’',
        text: 'Asked what he meant, he asked for the reporter’s face.',
      },
    },
    kept: {
      hello: 'Barrels are a competitor. People keep water in them. I’d like there to be fewer barrels.',
      asks: [
        { say: 'Water isn’t a competitor.', back: 'It’s free. I’ve got lawyers looking at it.' },
        { say: 'How’s Belgium?', back: 'It asked to go to the toilet. I said it should have gone before.' },
        { say: 'My fee’s gone up.', back: 'So has my height. One centimetre. Fine.', pays: 1.2 },
      ],
      job: { kind: 'below', target: 'barrel', goal: 80, reward: 0.45, title: 'Fewer barrels for Arthur' },
      collude: {
        offer: 'I’ve told everyone at school that barrels have a man in. That’ll get out at about twenty-five seconds.',
        wave: { id: 'barrel', dir: -1, at: 25, headline: 'Barrels ‘have a man in’, says everyone’s child' },
        note: 'The barrel rumour gets out at 25s.',
      },
      kept: {
        title: 'Water ‘discontinued’',
        text: 'Customers are invited to try lemonade, or rain, while stocks last.',
      },
      broken: {
        title: 'Boy, nine, cancels Christmas',
        text: 'It is not yet clear how. It does seem to have worked.',
      },
    },
    broken: {
      hello: 'I’ve drawn what happens to people who let me down. That’s you. That’s a shark. That’s also you.',
      asks: [
        { say: 'It’s a good shark.', back: 'Thank you. It’s the same scale.' },
        { say: 'Give me another chance.', back: 'That’s what Belgium said.' },
      ],
      job: { kind: 'cashIn', target: 'lemon', goal: 0.15, reward: 0.3, title: 'Make it up to Arthur, in lemonade' },
      collude: {
        offer: 'There’ll be a fire drill at three rival stands at thirty seconds. There won’t be a fire. Probably.',
        wave: { id: 'lemon', dir: 1, at: 30, headline: 'All other drinks evacuated' },
        note: 'Rival stands evacuate at 30s.',
      },
      kept: {
        title: 'Local trader crossed off list',
        text: 'The crossing-out is very neat. The list is still long.',
      },
      broken: { title: 'Shark bought by child', text: 'It is a present. He would not say who for.' },
    },
  },
};
