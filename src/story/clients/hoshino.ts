import type { Client } from './types';

export const hoshino: Client = {
  id: 'hoshino',
  name: 'Mr Hoshino',
  about: 'Regional Liaison to the thing in the bay. Hasn’t been home.',
  deals: {
    push: 'Can he pay more?',
    scheme: 'What if we worked together?',
    listen: 'Sit down a minute, Mr Hoshino.',
  },
  threat: 'He has asked to see your work. I said you were very busy. He said he’d just look.',
  sabotage: 'Mr Hoshino’s manager is coming to have a look',
  gossip: {
    about: 'crumb',
    kept: 'The vicar speaks well of you. He and my manager have become… in touch.',
    broken: 'I understand that you disappointed the vicar. He cried on my manager. My manager liked it.',
  },
  visits: [
    {
      day: 1,
      want: 'Good morning. My manager would like to be worshipped. I’ve put it down as ‘engagement’. Please buy some candles, and do well out of it.',
      ask: [
        {
          say: 'How long have you worked for him?',
          back: 'Since lunch. His lunches are long. It was 1911.',
          opens: ['scheme', 'listen'],
        },
        { say: 'Do you ever get to go home?', back: 'I have a photograph of it.', opens: ['push', 'listen'] },
        { say: 'Who is he?', back: 'You’ll have seen him. He’s most of the bay.', opens: ['push', 'scheme'] },
      ],
      push: 'He doesn’t understand money. I could write down any number. Please don’t tell him. Please don’t tell *me*.',
      scheme: {
        back: 'He surfaces for his quarterly review at sixty seconds. People will want candles.',
        note: 'He surfaces at 60s. Everyone runs to Candles.',
        plan: { id: 'candle', at: 60, n: { wax: 9 }, mobs: 3 },
      },
      listen: {
        back: 'I watch the flame. Every candle ducks. A tall one gets up again. A short one doesn’t. I have never once left in time. But I would know when.',
        note: 'Tall candles get up again. Short ones don’t.',
      },
      job: { kind: 'profit', target: 'candle', dir: 1, goal: 2, pays: 3, title: 'Worship for Mr Hoshino’s manager' },
      yes: 'Thank you. I’ll put it in the minutes. I am the minutes.',
      no: 'I understand. I’ll stand in the corridor for a while.',
      paper: {
        kept: {
          title: 'Thing in bay ‘pleased’',
          text: 'A spokesman confirmed that his employer is pleased. The spokesman was then allowed to sit down.',
        },
        broken: {
          title: 'Thing in bay ‘not angry, just disappointed’',
          text: 'The difference was explained to Shore Street, briefly.',
        },
        refused: {
          title: 'Thing ‘happy to wait’',
          text: 'It has been waiting since before there was a since. It drummed some fingers. Windows broke.',
        },
      },
    },
    {
      day: 3,
      after: {
        kept: 'He was so pleased that he learned my name. I would like him to forget it.',
        broken: 'I told him it was my fault. He said everything is, eventually.',
        refused: 'I told him that you had said no. He asked me what ‘no’ was. It took all night.',
      },
      want: 'He has plans on Sunday, at the church. He’d like the candles to look expensive. I passed the vicar on the stairs. He was carrying a saw.',
      ask: [
        {
          say: 'Plans? With whom?',
          back: 'He won’t say. He has combed something.',
          opens: ['scheme', 'listen'],
        },
        {
          say: 'The vicar wants the candles gone.',
          back: 'Then you have promised both of us. I do that. I find it keeps the days full.',
          opens: ['push', 'scheme'],
        },
        {
          say: 'When did you last sleep?',
          back: 'I’m having one now. I’ve got very good at it.',
          opens: ['push', 'listen'],
        },
      ],
      push: 'I’ve written down a larger number. I felt something. I think it was the desk.',
      scheme: {
        back: 'I’ve ordered a tall one. It’s coming at fifty-five seconds. I signed for it as ‘urgent’. I sign everything that way.',
        note: 'A very tall candle at 55s.',
        plan: { id: 'candle', at: 55, n: { wax: 17 }, mobs: 2 },
      },
      listen: {
        back: 'You may sell some and keep some. I learned that from my holidays. I have kept all of them.',
        note: 'You don’t have to sell the whole pile at once.',
      },
      job: { kind: 'sellAt', target: 'candle', goal: 130, pays: 4, title: 'Expensive candles for Sunday' },
      yes: 'He’ll be so pleased. I’ll stand further back this time.',
      no: 'I’ll tell him you’re thinking about it. He’ll think about you too. I’m sorry.',
      paper: {
        kept: {
          title: 'Thing in bay ‘looks nice’',
          text: 'Residents say it has made an effort. One of the larger eyes has been done.',
        },
        broken: {
          title: 'Bay ‘a bit down’',
          text: 'It went about eight feet. Boats that were on it are now under it.',
        },
        refused: {
          title: 'Thing practises conversation',
          text: 'It asked the pier what it did for a living. The pier has asked to be moved.',
        },
      },
    },
    {
      day: 6,
      after: {
        kept: 'Sunday went well. He hummed. Four windows are still missing.',
        broken: 'Sunday went ahead by torchlight. He says it was ‘intimate’. I had to hold the torch.',
        refused: 'Sunday went ahead without you. He has mentioned you since. By species.',
      },
      want: 'I’ve been promoted. I am now responsible for you. He’d like to see you finish the day richer than you start it. He’s seen a chart, and he likes it when the line goes up.',
      ask: [
        { say: 'Congratulations.', back: 'Thank you. It comes with a longer corridor.', opens: ['push', 'listen'] },
        { say: 'What happens if I don’t?', back: 'There’s a form. It’s one word long.', opens: ['scheme', 'listen'] },
        {
          say: 'What did your last job pay?',
          back: 'Experience. I’m owed about a hundred years of it.',
          opens: ['push', 'scheme'],
        },
      ],
      push: 'I can approve that myself now. Oh. That’s a nice feeling. I’ll go and sit with it.',
      scheme: {
        back: 'He’s having the coast for lunch at fifty seconds. I’ve seen the menu. The fourth course won’t agree with him.',
        note: 'Lunch at 50s. He’ll probably bring back the fourth bite.',
        plan: { id: 'land', at: 50, n: { sure: 3 } },
      },
      listen: {
        back: 'You’ll hear his stomach before he brings anything back up. I’ve learned to stand to the left.',
        note: 'Listen for his stomach.',
      },
      job: { kind: 'richer', pays: 4, title: 'A line that goes up' },
      yes: 'I’ve told him you’re ‘promising’. He thinks it’s a flavour.',
      no: 'Then I’ll draw the line myself. I have a ruler. I was given it for long service.',
      paper: {
        kept: {
          title: 'Line goes up',
          text: 'The thing in the bay was shown it. It has asked for a copy for the fridge. It has asked for a fridge.',
        },
        broken: { title: 'Line goes down', text: 'A spokesman turned it the other way up. Nobody has said anything.' },
        refused: {
          title: 'Local liaison promoted',
          text: 'He now reports to himself, and finds himself hard to please.',
        },
      },
    },
    {
      day: 8,
      after: {
        kept: 'He has your chart on the sea bed. He shows it to eels.',
        broken: 'He asked why the line went down. I said it was resting. He lay on it.',
        refused: 'I was marked down for you. I only had the one mark.',
      },
      want: 'He’s buying a ring. He’s paying in land. If you could do well out of Dry Land, he’ll feel that he’s been generous.',
      ask: [
        {
          say: 'A ring? For whom?',
          back: 'The other one. From the advert. They’ve been seen *lapping*.',
          opens: ['scheme', 'listen'],
        },
        { say: 'What size is it?', back: 'It used to be a roundabout.', opens: ['push', 'scheme'] },
        {
          say: 'Are you all right, Mr Hoshino?',
          back: '…Nobody has asked me that since the eels. I’m not. Thank you.',
          opens: ['push', 'listen'],
        },
      ],
      push: 'He says keep the change. The change is Hampshire.',
      scheme: {
        back: 'He’ll start at forty seconds. He always regrets the third bite. I’ve told him. It’s the seeds.',
        note: 'He eats at 40s. The third bite probably comes back.',
        plan: { id: 'land', at: 40, n: { sure: 2 } },
      },
      listen: {
        back: 'The more he’s had, the higher it comes back. I’ve been hit by a village.',
        note: 'The more he’s eaten, the further it springs.',
      },
      job: { kind: 'profit', target: 'land', goal: 4, pays: 5, title: 'A ring, paid for in land' },
      yes: 'I’ll tell him. I’ll tell him from the car park.',
      no: 'He’ll have to propose without one. He’ll use the weather.',
      paper: {
        kept: { title: 'Thing proposes', text: 'It went down on as many knees as it could find.' },
        broken: { title: 'Proposal postponed', text: 'The ring was found to be too small, and a car park.' },
        refused: { title: 'Roundabout missing', text: 'Drivers are asked to go straight on, and be brave about it.' },
      },
    },
    {
      day: 9,
      after: {
        kept: 'She said yes. Or it did. There was a great deal of water.',
        broken: 'It said yes anyway. It likes a car park.',
        refused: 'It said yes. He’s forgiven you. He’s forgiven everyone. It’s very loud.',
      },
      want: 'It’s the wedding today. He cries at weddings. Please don’t ruin anything. If it goes well, he has said I may go home.',
      ask: [
        {
          say: 'Do you remember where it is?',
          back: 'There was a door. I’d know it by the handle.',
          opens: ['scheme', 'listen'],
        },
        {
          say: 'What happens when he cries?',
          back: 'You know the lake district? It was a district.',
          opens: ['push', 'listen'],
        },
        {
          say: 'The Colonel’s bringing a cannon.',
          back: 'I have put him at the back. I have also put the back somewhere else.',
          opens: ['push', 'scheme'],
        },
      ],
      push: 'It’s the last thing I’ll ever sign. I’ve done it with a flourish. I’ve never had a flourish.',
      scheme: {
        back: 'Barry has agreed to do the big one, at sixty seconds. He’s practised on a bath. The bath was nearly parted.',
        note: 'Barry tries to part the sea at 60s. He’s been practising.',
        plan: { id: 'miracle', at: 60, n: { hard: 4, odds: 0.55 } },
      },
      listen: {
        back: 'If you’re tempted to ruin something, I find it helps to hold a biscuit. Both hands.',
        note: 'Ruin nothing today.',
      },
      job: { kind: 'leave', pays: 5, title: 'Nothing ruined on the big day' },
      yes: 'Thank you. I’ve brought my shoes. I’d kept them in a drawer, for this.',
      no: 'I see. I’ll unpack the shoes.',
      paper: {
        kept: { title: 'Man, 140, goes home', text: 'Mr Hoshino was given a clock. He has asked it to stop.' },
        broken: { title: 'Wedding ‘eventful’', text: 'The groom wept. Four villages are now a feature.' },
        refused: {
          title: 'Liaison stays on',
          text: 'He has been made permanent. He was asked how that felt, and the line went dead.',
        },
      },
    },
  ],
};
