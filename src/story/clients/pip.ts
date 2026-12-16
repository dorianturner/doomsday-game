import type { Client } from './types';

export const pip: Client = {
  id: 'pip',
  name: 'Arthur Pip',
  about: 'Nine. Founder and chairman, Pip’s Lemonade (Global).',
  deals: {
    push: 'My fee’s gone up.',
    scheme: 'What if we worked together?',
    listen: 'How’s business, Arthur?',
  },
  threat: 'That’s fine. It’s free lemonade day. I’ve just decided. Everyone’s coming to my stall.',
  sabotage: 'Arthur is giving it away. Every mob will leave for his stall',
  gossip: {
    about: 'pellow',
    kept: 'You’ve been helping the egg lady. I’ve got a file on eggs.',
    broken: 'The egg lady’s cross with you. I offered her a job. She patted me. I’ve made a note of it.',
  },
  visits: [
    {
      day: 2,
      want: 'I need somebody to put real money on my lemonade, where people can see. Five chips. And leave it there.',
      ask: [
        {
          say: 'What’s the plan, Arthur?',
          back: 'Phase one is lemonade. You don’t need to know how many phases there are.',
          opens: ['scheme', 'listen'],
        },
        { say: 'Does your mother know?', back: 'She’s on the board.', opens: ['push', 'scheme'] },
        {
          say: 'What’s in it for me?',
          back: 'You go on the list. The good list. There’s another one.',
          opens: ['push', 'listen'],
        },
      ],
      push: 'So has my height. One centimetre. Fine.',
      scheme: {
        back: 'At forty seconds I’m going to do some sums. People get excited when I do sums.',
        note: 'Pip does sums at 40s. It usually goes up, then they leave.',
        plan: { id: 'lemon', at: 40, n: { odds: 0.8 }, s: { prop: 'sums' } },
      },
      listen: {
        back: 'I always pick something up first. Grown-ups never look at my hands.',
        note: 'Watch what he picks up.',
      },
      job: { kind: 'park', target: 'lemon', goal: 5, secs: 15, pays: 4, title: 'Be seen drinking lemonade' },
      yes: 'Good. You’ll be safe in phase four.',
      no: 'That’s fine. That’s actually fine. What’s your full name?',
      paper: {
        kept: {
          title: 'Lemonade stand acquires Belgium',
          text: 'Terms were not disclosed. Belgium got a sticker.',
        },
        broken: {
          title: 'Boy, nine, ‘remembers faces’',
          text: 'Asked what he meant, he asked for the reporter’s face.',
        },
        refused: {
          title: 'Boy opens second list',
          text: 'It is alphabetical. It is laminated. It has been to the printers twice.',
        },
      },
    },
    {
      day: 5,
      after: {
        kept: 'You did well. I’ve moved you to the good list. It’s in pen.',
        broken: 'I had to sell it myself. I missed *swimming*.',
        refused: 'I got someone else. He’s not with us now. He’s at his nan’s.',
      },
      want: 'There’s a man on the next stall turning water into wine. That’s a drinks company. I want Miracles ruined.',
      ask: [
        {
          say: 'He’s a saint, Arthur.',
          back: 'Provisional. I’ve seen the paperwork. I’ve *bought* the paperwork.',
          opens: ['scheme', 'listen'],
        },
        {
          say: 'How’s Belgium?',
          back: 'It asked to go to the toilet. I said it should have gone before.',
          opens: ['push', 'listen'],
        },
        { say: 'The army’s come to see that miracle.', back: 'Then they’ll be thirsty.', opens: ['push', 'scheme'] },
      ],
      push: 'I’ll take it out of my pocket money. My pocket’s in Zurich.',
      scheme: {
        back: 'I’ve made a sign. It says FREE. I’m putting it up at fifty seconds. Nobody reads the back.',
        note: 'FREE sign at 50s. Down first, then usually a leap.',
        plan: { id: 'lemon', at: 50, n: { odds: 0.8 }, s: { prop: 'sign' }, mobs: 3 },
      },
      listen: {
        back: 'Barry can’t do it without his trapdoor. I’ve asked the trapdoor who made it. I own them now.',
        note: 'No trapdoor, no miracle. Usually.',
      },
      job: { kind: 'ruin', target: 'miracle', pays: 4, title: 'No more free wine' },
      yes: 'Good. I’ve got lawyers looking at the sea, too. It’s just lying there.',
      no: 'I’ve drawn what happens to people who say no. That’s you. That’s a shark. That’s also you.',
      paper: {
        kept: {
          title: 'Wine ‘discontinued’',
          text: 'Customers are invited to try lemonade, or the sea, while stocks last.',
        },
        broken: {
          title: 'Boy, nine, cancels Christmas',
          text: 'It is not yet clear how. It does seem to have worked.',
        },
        refused: { title: 'Shark bought by child', text: 'It is a present. He would not say who for.' },
      },
    },
    {
      day: 6,
      after: {
        kept: 'I’ve come straight back. You’re *useful*. It’s in your file.',
        broken: 'I’m giving you another chance. That’s what I said to Belgium.',
        refused: 'You said no yesterday. I’ve decided you were tired.',
      },
      want: 'People are leaving town in boats. People who’ve left can’t buy lemonade. I want Lifeboats ruined.',
      ask: [
        { say: 'They’re trying to survive.', back: 'So is a *brand*.', opens: ['push', 'scheme'] },
        {
          say: 'The vicar’s putting his flock aboard.',
          back: 'How many? Are they thirsty? Never mind. I’ll ask them when they’re wet.',
          opens: ['scheme', 'listen'],
        },
        {
          say: 'Where will it stop, Arthur?',
          back: 'There’s a chart. It goes round the corner. And up the stairs.',
          opens: ['push', 'listen'],
        },
      ],
      push: 'Done. Sign here, and here. That one’s for a library card. I own the library.',
      scheme: {
        back: 'I’m sending some people to that boat at forty-five seconds. They’re all bringing anvils. It’s a promotion.',
        note: 'Heavy luggage from 45s.',
        plan: { id: 'lifeboat', at: 45, n: { heavy: 1 } },
      },
      listen: {
        back: 'You could sell her boats *first*. Then sink them. That’s just business. I do it in the bath.',
        note: 'You can sell first, and ruin it after.',
      },
      job: { kind: 'ruin', target: 'lifeboat', pays: 4, title: 'Nobody leaves thirsty' },
      yes: 'I said to Mummy that you’d say yes. She owes me a company.',
      no: 'I’m not angry. I’m nine. It’s different. You’ll see.',
      paper: {
        kept: {
          title: 'Residents stay put',
          text: 'They say they have had a change of heart, and of boat. A stall was open on the beach.',
        },
        broken: {
          title: 'Boy seen buying rope',
          text: 'He has bought all of it. He says it is ‘for the gap in the market’.',
        },
        refused: {
          title: 'Pip’s opens at sea',
          text: 'It is a small raft. It has a large queue. Nobody can remember joining it.',
        },
      },
    },
    {
      day: 8,
      after: {
        kept: 'That went very well. I’ve had you valued.',
        broken: 'You let me down about the boats. I’ve bought something bigger. I’m not telling you what.',
        refused: 'You keep saying no. I keep getting bigger. Have you noticed that?',
      },
      want: 'Today you only sell lemonade. I’ve drawn you a list of the other things you can sell. It’s blank.',
      ask: [
        {
          say: 'Nothing but lemonade? All day?',
          back: 'You can do anything with my name on it. It’s on quite a lot now.',
          opens: ['push', 'scheme'],
        },
        {
          say: 'What’s bigger than Belgium?',
          back: 'It floats. That’s all you’re getting.',
          opens: ['scheme', 'listen'],
        },
        { say: 'Do you ever just play?', back: '…I had a kite. It’s a subsidiary now.', opens: ['push', 'listen'] },
      ],
      push: 'Yes. All right. I’d rather pay you than *train* someone.',
      scheme: {
        back: 'I’ve got my big brush. Thirty seconds. Don’t stand near the next stall in white.',
        note: 'Paintbrush at 30s. It usually goes up.',
        plan: { id: 'lemon', at: 30, n: { odds: 0.8 }, s: { prop: 'brush' } },
      },
      listen: {
        back: 'If I look at my watch it’s because it’s teatime. I can’t do business on an empty tummy.',
        note: 'His watch means he’s going home.',
      },
      job: { kind: 'only', target: 'lemon', pays: 8, title: 'Nothing but lemonade' },
      yes: 'You won’t regret it. There’s a clause.',
      no: 'Everyone says no once. I’ve got them all in a drawer.',
      paper: {
        kept: {
          title: 'Everything now lemonade',
          text: 'The council says the change will be seamless. So is the council. It is lemonade.',
        },
        broken: { title: 'Trader ‘sold other things’', text: 'A nine-year-old was led from the Exchange, pointing.' },
        refused: {
          title: 'Boy buys something big',
          text: 'It is in the harbour. He would only say that it has a horn.',
        },
      },
    },
    {
      day: 10,
      after: {
        kept: 'You did what I said. Nobody does that. I didn’t know what to do, so I bought a horse.',
        broken: 'You sold other things. I *saw* you. I was behind the plant.',
        refused: 'You never did do what I said. I thought about that at bath time.',
      },
      want: 'You’ve been saving up for my boat. I know, because I kept putting the price up. It’s the only boat. I want it to stay the only boat. Ruin Lifeboats.',
      ask: [
        {
          say: 'It was you. All this time.',
          back: 'You helped. It’s in the accounts. You’re under ‘Assets’.',
          opens: ['push', 'listen'],
        },
        { say: 'You’re nine, Arthur.', back: 'I’m nine and a *half*.', opens: ['push', 'scheme'] },
        {
          say: 'Who’s coming with you?',
          back: '…I’ve got six hundred cabins. I hadn’t thought about that bit.',
          opens: ['scheme', 'listen'],
        },
      ],
      push: 'Fine. It’s only money. There’s nothing left to buy. I’ve looked.',
      scheme: {
        back: 'I’m sending the last of the pianos at forty seconds. I kept one. I can play a bit of one.',
        note: 'Heavy luggage from 40s.',
        plan: { id: 'lifeboat', at: 40, n: { heavy: 1 } },
      },
      listen: {
        back: 'If you’re clever you’ll sell high, and *then* pull the plug. I’d do it. I can’t reach.',
        note: 'Sell first. Then pull the plug.',
      },
      job: { kind: 'ruin', target: 'lifeboat', pays: 6, title: 'The only boat' },
      yes: 'Good. You can sit near me. Not *next* to me. Near.',
      no: 'Oh. …All right. I’ll just have the six hundred cabins, then.',
      paper: {
        kept: { title: 'One boat left', text: 'Its owner was asked where it is going. He asked what there was.' },
        broken: {
          title: 'Several boats left',
          text: 'Their passengers waved at a much larger one. A small boy waved back, then stopped, and looked cross.',
        },
        refused: { title: 'Ship’s owner ‘fine’', text: 'He has asked if anybody knows how to play snap.' },
      },
    },
  ],
};
