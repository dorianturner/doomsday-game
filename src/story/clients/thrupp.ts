import type { Client } from './types';

export const thrupp: Client = {
  id: 'thrupp',
  name: 'Colonel Thrupp',
  about: 'Has a war ready, and nobody to fight.',
  threat:
    'Then you leave me no choice. I’ve one shell, and I’ve been dying to use it. I’d stand away from your favourite stall.',
  sabotage: 'Colonel Thrupp is going to shell something',
  gossip: {
    about: 'vane',
    kept: 'You did that Vane chap a good turn. He’s got two hats. A man with two hats is planning to lose one.',
    broken: 'I hear you crossed Vane. Splendid. I’d no idea you had a war of your own.',
  },
  visits: [
    {
      day: 2,
      want: 'I’ve a war all laid on for noon, and no enemy. I’ll fight the first thing that goes out with a bang. Do be standing next to it. Candles would do.',
      help: {
        back: 'My chaps will charge the candle at thirty seconds. All of them. They think it’s a hill.',
        note: 'Everyone charges Candles at 30s. It’ll burn fast.',
        plan: { id: 'candle', at: 30, n: { wax: 8 }, mobs: 3 },
      },
      tip: 'More men, shorter candle. First thing they teach you. After hats.',
      job: { kind: 'hold', target: 'candle', goal: 5, pays: 5, title: 'Something to fight' },
      yes: 'Good man. I’ll have you shot last.',
      no: 'Pity. I’d rather hoped that *you’d* be the enemy.',
      paper: {
        kept: {
          title: 'War declared on noise',
          text: 'Colonel Thrupp reports heavy fighting, light rain and excellent hats.',
        },
        broken: {
          title: 'War postponed. Hats in storage',
          text: 'Troops were given the afternoon off. Several have been promoted by it.',
        },
        refused: { title: 'Colonel invades own garden', text: 'He met no resistance until the hedge.' },
      },
    },
    {
      day: 3,
      after: {
        kept: 'Marvellous bang. We’ve come straight back for another.',
        broken: 'We waited all day for that bang. A man sneezed. We nearly had him.',
        refused: 'I’ve tried the garden. Nothing there but a hedge. *Watching* us.',
      },
      want: 'Same again, please. One chip will do. Just be holding a candle when it goes. I don’t mind who puts it out.',
      help: {
        back: 'I’ll send the cavalry at sixty-two seconds. He’s very keen. He’s bringing the horse.',
        note: 'Everyone charges a short candle at 62s.',
        plan: { id: 'candle', at: 62, n: { wax: 5 }, mobs: 3 },
      },
      tip: 'Take your winnings and leave one man behind. Always works. Not for him.',
      job: { kind: 'hold', target: 'candle', goal: 1, pays: 3, title: 'One chip, left behind' },
      yes: 'Splendid. I’ll tell the hedge we’re busy.',
      no: 'Then it’s the hedge. God help us all.',
      paper: {
        kept: { title: 'Army claims candle', text: 'It has been given a medal and sent home to its mother.' },
        broken: { title: 'Army claims sneeze', text: 'The man has apologised. He has been given terms.' },
        refused: { title: 'Army surrounds hedge', text: 'Shortly afterwards, the hedge surrounded the army.' },
      },
    },
    {
      day: 5,
      after: {
        kept: 'After that triumph, we went on and met the hedge. We’ve surrendered.',
        broken: 'With no bang to steady them, the men met the hedge. We’ve surrendered.',
        refused: 'You left us to the hedge. We’ve surrendered.',
      },
      want: 'By accident, but it’s signed. The hedge is very religious. It’s been promised a miracle. So nobody’s to ruin Miracles, or it’ll have Kent.',
      help: {
        back: 'We’ve lent that Barry fellow a ladder. He’s walking on the sea at sixty seconds. Between us, the sea’s quite low.',
        note: 'Barry walks on the sea at 60s. He’s been practising.',
        plan: { id: 'miracle', at: 60, n: { hard: 1, odds: 0.82 } },
      },
      tip: 'When he’s reading the instructions, men, we *take cover*.',
      job: { kind: 'leave', target: 'miracle', pays: 4, title: 'A miracle for a hedge' },
      yes: 'The hedge will be told. Slowly, and with both hands showing.',
      no: 'Then I’ll pack for Kent. I’ll pack *Kent*.',
      paper: {
        kept: { title: 'Hedge ‘moved’', text: 'Four inches. Troops have been moved back five.' },
        broken: { title: 'Hedge enters Kent', text: 'It is advancing at four inches a year. Evacuation has begun.' },
        refused: { title: 'Colonel promoted by hedge', text: 'He is now a Colonel (Outdoors).' },
      },
    },
    {
      day: 7,
      after: {
        kept: 'The hedge was very taken with that miracle. It’s joined up.',
        broken: 'The hedge was let down, and I had to give it something. I gave it a rank.',
        refused: 'You weren’t there, so I had to negotiate. The hedge has a rank now.',
      },
      want: 'It outranks me. It’s a *General*. And it’s afraid of fire. I have been ordered to have the candles ruined. I’m rather afraid of the hedge.',
      help: {
        back: 'There’s a tall one being lit at thirty seconds. Do wait until it’s worth ruining. I’ll hold the General’s leaves.',
        note: 'Tall candle at 30s.',
        plan: { id: 'candle', at: 30, n: { wax: 14 }, mobs: 2 },
      },
      tip: 'After it goes out, it goes on falling. Like Simpkins.',
      job: { kind: 'ruin', target: 'candle', pays: 4, title: 'Orders from a hedge' },
      yes: 'I’ll tell the General. It’ll be pleased. It’ll *rustle*.',
      no: 'I see. I’ll tell it that you’re evergreen. It respects that.',
      paper: {
        kept: { title: 'General ‘satisfied’', text: 'It has been given a second pot.' },
        broken: { title: 'General ‘singed’', text: 'A colonel has been confined to the shed.' },
        refused: {
          title: 'General inspects town',
          text: 'Residents were asked to stand up straight, and to bring a bucket.',
        },
      },
    },
    {
      day: 9,
      after: {
        kept: 'The General’s retired. It wanted to spend more time with its shed. So I’m in command again.',
        broken: 'The General’s been pruned. It was very quick. I’m in command again.',
        refused: 'The General and I have parted. It’s in Kent. I’m in command again.',
      },
      want: 'And I’ve found an enemy at last! It’s a *wedding*. Enormous. Both sides. I’ll open fire the moment a candle goes out. Do be standing near it.',
      help: {
        back: 'I’ll have the men rush the last candle at seventy-five seconds. Then there’ll be a bang, and then I’ll ask about the cake.',
        note: 'Everyone rushes a short candle at 75s.',
        plan: { id: 'candle', at: 75, n: { wax: 6 }, mobs: 3 },
      },
      tip: 'I don’t mind *when* it goes out. I’ve waited nine days. I’ve waited since 1953.',
      job: { kind: 'hold', target: 'candle', goal: 3, pays: 4, title: 'War on a wedding' },
      yes: 'Good man. I’ll save you some cake. I’ll save you some *enemy*.',
      no: 'Then I’ll just go and stand at the back. With Margaret.',
      paper: {
        kept: { title: 'War won', text: 'Colonel Thrupp accepted the surrender of two gods, some cake, and a dance.' },
        broken: {
          title: 'War ends in buffet',
          text: 'Both sides have called it a draw. The sausage rolls were called a triumph.',
        },
        refused: {
          title: 'Colonel catches bouquet',
          text: 'It caught him, strictly. He is in good spirits, and a hospital.',
        },
      },
    },
  ],
};
