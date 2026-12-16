import type { Client } from './types';

export const pellow: Client = {
  id: 'pellow',
  name: 'Mrs Pellow',
  about: 'Runs a guesthouse. Very good eggs.',
  deals: {
    push: 'That’ll cost extra.',
    scheme: 'What if we worked together?',
    listen: 'You hear things, Mrs Pellow.',
  },
  threat: 'The man in room six has nothing on today. I’ll send him round. He’s very restful.',
  sabotage: 'The man from room six is coming to sit down',
  gossip: {
    about: 'pip',
    kept: 'I see you’ve been helping that little boy. He’s tried to buy my eggs. All of them. For ever.',
    broken: 'I heard you let little Arthur down. He’s been very quiet. I’ve moved my good plates.',
  },
  visits: [
    {
      day: 1,
      want: 'I’ve been advertising a sea view since 1974. I’d like one. I want Harbour Homes to go down, dear. Mostly the ones in front.',
      ask: [
        {
          say: 'How far are you from the sea?',
          back: 'Four miles. It’s mostly the other houses I object to.',
          opens: ['push', 'scheme'],
        },
        {
          say: 'What about the people in those houses?',
          back: 'They’ve had their turn, dear.',
          opens: ['scheme', 'listen'],
        },
        { say: 'What’s in it for me?', back: 'Full board. And the egg cup.', opens: ['push', 'listen'] },
      ],
      push: 'Full board, then, and I’ll throw in the man in room six.',
      scheme: {
        back: 'My nephew minds the sluice gates. He could have a nap at fifty-two seconds.',
        note: 'Nephew naps at 52s. The tide comes in.',
        plan: { id: 'harbour', at: 52, n: { dir: -1, len: 8 } },
      },
      listen: {
        back: 'The gulls always land just before it turns. They can’t abide a moving floor.',
        note: 'Gulls land just before the tide turns.',
      },
      job: { kind: 'profit', target: 'harbour', dir: -1, goal: 1, pays: 3, title: 'A sea view for Mrs Pellow' },
      yes: 'Lovely. I’ll order some deckchairs.',
      no: 'Oh. Well. I’ll just have to stand on something.',
      paper: {
        kept: {
          title: 'Guesthouse gains sea view',
          text: 'Mrs Pellow’s rooms now overlook the sea, the pier and most of Dunmore Road. Breakfast is served until it floats.',
        },
        broken: {
          title: 'Guesthouse still inland',
          text: 'Mrs Pellow (71) has called a local trader ‘all mouth’. She would not say which trader. She has drawn a map to him.',
        },
        refused: {
          title: 'Woman, 71, seen on roof',
          text: 'Mrs Pellow says she can nearly see it from there. She has put two guests on her shoulders.',
        },
      },
    },
    {
      day: 2,
      after: {
        kept: 'It’s a beautiful view. It’s just rather in the dining room.',
        broken: 'The sea came anyway, dear, no thanks to you. It’s in the dining room.',
        refused: 'You said no, so I asked the sea myself. It’s in the dining room.',
      },
      want: 'Could you move it back to the postbox? I want Harbour to go up a bit. I’ve soup to serve.',
      ask: [
        { say: 'How are the guests?', back: 'Very refreshed. Two have drifted off.', opens: ['scheme', 'listen'] },
        {
          say: 'You asked for the sea.',
          back: 'I asked for a *view* of it, dear. This is more of a visit.',
          opens: ['push', 'scheme'],
        },
        {
          say: 'Returns cost double.',
          back: 'I’ve got the man in room six’s wallet here. It’s drying.',
          opens: ['push', 'listen'],
        },
      ],
      push: 'He won’t miss it. He can’t count above his room number.',
      scheme: {
        back: 'The Ladies’ Circle has mops. We could go at it at fifty seconds.',
        note: 'Ladies mop at 50s. The tide goes out.',
        plan: { id: 'harbour', at: 50, n: { dir: 1, len: 9 } },
      },
      listen: {
        back: 'It had a second thought this morning. Came back twice as far. I’ve lost a rug.',
        note: 'Tides can change their mind, with no warning.',
      },
      job: { kind: 'profit', target: 'harbour', dir: 1, goal: 1, pays: 3, title: 'Less sea for Mrs Pellow' },
      yes: 'You are good. I’ll keep you some soup. It’s mostly local.',
      no: 'Then I’ll serve fish. They’re here anyway.',
      paper: {
        kept: {
          title: 'Sea returned to postbox',
          text: 'It has been asked to wait there. The last collection is at five.',
        },
        broken: { title: 'Dining room now tidal', text: 'Soup is served twice a day, when it comes in.' },
        refused: {
          title: 'Guesthouse adds fish course',
          text: 'It added itself. Guests are asked not to name them before breakfast.',
        },
      },
    },
    {
      day: 4,
      after: {
        kept: 'You’ve been so helpful that I’ve bought next door.',
        broken: 'You let the sea stay, so next door went cheap. I’ve bought it.',
        refused: 'I managed without you, dear. I’ve bought next door.',
      },
      want: 'And the one after. I’m in property now. I’d like Harbour to do well today. I’ve a lot of it.',
      ask: [
        {
          say: 'You wanted those houses gone.',
          back: 'They were in my way. Now they’re in other people’s way. It’s called a portfolio.',
          opens: ['push', 'listen'],
        },
        {
          say: 'Sterling Vane’s in the corridor.',
          back: 'He’s asked after my drains. No man asks after drains unless he means them harm.',
          opens: ['scheme', 'listen'],
        },
        { say: 'How many houses is it now?', back: 'Nine. Seven have floors.', opens: ['push', 'scheme'] },
      ],
      push: 'I’ll put it on their rent. They won’t notice. They’re bailing.',
      scheme: {
        back: 'I’ve had words with the bay. It owes me for a rug. It’ll step back at about a minute.',
        note: 'The bay steps back at 60s. The tide goes out.',
        plan: { id: 'harbour', at: 60, n: { dir: 1, len: 10 } },
      },
      listen: {
        back: 'It’s breathing, you know. The tide. I’ve put a glass to it.',
        note: 'It’s breathing. Deeper every day.',
      },
      job: { kind: 'profit', target: 'harbour', dir: 1, goal: 1.5, pays: 4, title: 'A good day for a landlady' },
      yes: 'I knew you’d see sense. I’ve put you down as a reference.',
      no: 'I see. I’ll remember which side of the wall you’re on.',
      paper: {
        kept: {
          title: 'Landlady ‘owns most of it’',
          text: 'Asked what she meant by ‘it’, Mrs Pellow looked around the room.',
        },
        broken: {
          title: 'Nine houses, two floors',
          text: 'Mrs Pellow’s tenants are sharing. They take the floors in turns.',
        },
        refused: {
          title: 'Rents rise to meet water',
          text: 'Mrs Pellow says both are outside her control. She was seen holding a hose.',
        },
      },
    },
    {
      day: 7,
      after: {
        kept: 'I’ve been so busy since you helped. I’m nearly full.',
        broken: 'After last time I had two rooms left. They’ve both gone.',
        refused: 'I don’t hold grudges, dear. I hold keys. I’m nearly full.',
      },
      want: 'I’ve a couple booked in. One of them’s most of the horizon. They’d like it dark. I want candles on their way *out*, dear, and you making money on it.',
      ask: [
        {
          say: 'Who are the couple?',
          back: 'They signed the book ‘A God’ and ‘A God’. I’ve put them in a double.',
          opens: ['scheme', 'listen'],
        },
        {
          say: 'The vicar wants the candles left alone.',
          back: 'The vicar isn’t changing the sheets.',
          opens: ['push', 'scheme'],
        },
        {
          say: 'How does he fit in the room?',
          back: 'He doesn’t. He’s paid for the street.',
          opens: ['push', 'listen'],
        },
      ],
      push: 'They tip very well. I’ve had to have the tip towed.',
      scheme: {
        back: 'I’ve a short candle in my bag. I’ll swap it in at forty-five seconds.',
        note: 'Short candle at 45s.',
        plan: { id: 'candle', at: 45, n: { wax: 5 }, mobs: 2 },
      },
      listen: {
        back: 'Brother Wick keeps his matches in his back pocket. He always pats the front ones first.',
        note: 'He pats his pockets just before he relights it.',
      },
      job: { kind: 'profit', target: 'candle', dir: -1, goal: 1, pays: 4, title: 'Mood lighting for two gods' },
      yes: 'You’re a romantic. I’ll send up some wine. It was water.',
      no: 'Then they’ll just have to shut their eyes. All nine of them.',
      paper: {
        kept: {
          title: 'Guesthouse ‘lovely and dark’',
          text: 'The couple in the double have asked not to be disturbed. The town has asked the same.',
        },
        broken: {
          title: 'Guests complain of light',
          text: 'One has put a hand over the moon. It has not been moved back.',
        },
        refused: {
          title: 'Curtains requested',
          text: 'Mrs Pellow needs a pair, about four miles wide. Any pattern.',
        },
      },
    },
    {
      day: 10,
      after: {
        kept: 'They had a lovely stay. He left me a bit of the pier.',
        broken: 'They’ve checked out. They took the towels, and the beach.',
        refused:
          'You’ve been very rude to me, dear, but it’s the last day, so I’ve made a list of people who can come.',
      },
      want: 'I’m turning the guesthouse into a boat. People must think well of boats. Sell me Lifeboats with hardly a seat left.',
      ask: [
        {
          say: 'Does it float?',
          back: 'The breakfast does. I’m working outwards from there.',
          opens: ['scheme', 'listen'],
        },
        {
          say: 'Pip wants those boats sunk.',
          back: 'That boy doesn’t need a lifeboat. He needs a bedtime.',
          opens: ['push', 'scheme'],
        },
        {
          say: 'Who gets to come?',
          back: 'Anybody who wiped their feet. It’s a short list. There’s always room six.',
          opens: ['push', 'listen'],
        },
      ],
      push: 'Take it. I shan’t need money. I’ve got eggs.',
      scheme: {
        back: 'I’ll send twelve of my regulars down at sixty-five seconds. They’re light. They’ve been on my portions.',
        note: 'A boat starts with 12 aboard at 65s.',
        plan: { id: 'lifeboat', at: 65, n: { aboard: 12 } },
      },
      listen: {
        back: 'Sue can’t say no to anyone. It’ll be the death of her. Well. The damp of her.',
        note: 'Sue never turns anyone away.',
      },
      job: { kind: 'room', target: 'lifeboat', goal: 3, pays: 6, title: 'Good news about boats' },
      yes: 'Bless you. Wipe your feet.',
      no: 'Then I hope you can swim, dear. I mean that quite kindly.',
      paper: {
        kept: { title: 'Guesthouse leaves', text: 'It was last seen passing the pier at four knots, serving eggs.' },
        broken: { title: 'Guesthouse ‘mostly afloat’', text: 'The kitchen has gone on ahead.' },
        refused: { title: 'Guesthouse sails without fuss', text: 'A map to one local trader was left on the step.' },
      },
    },
  ],
};
