import type { Client } from './types';

export const crumb: Client = {
  id: 'crumb',
  name: 'Father Crumb',
  about: 'Vicar. Has double-booked two gods.',
  deals: {
    push: 'Bless me with a bit more.',
    scheme: 'What if we worked together?',
    listen: 'Confession goes both ways, Father.',
  },
  threat: 'I shall have to take my candles back. All of them. I do hope that you know where everything is.',
  sabotage: 'Father Crumb is taking his candles back. The lights will go out',
  gossip: {
    about: 'hoshino',
    kept: 'That poor Mr Hoshino says you were kind to him. He didn’t know the word. He described it.',
    broken: 'Mr Hoshino was in the confessional when I got there. He’d been there some time. He’d started dusting.',
  },
  visits: [
    {
      day: 3,
      want: 'I’ve promised Sunday to two gods. I need the Church to look closed. Closed for years, ideally. Could somebody ruin the candles?',
      ask: [
        { say: 'Which gods?', back: 'The usual one, and one who answered the advert.', opens: ['scheme', 'listen'] },
        { say: 'Can’t they share?', back: 'They’ve seen each other’s hats.', opens: ['push', 'scheme'] },
        {
          say: 'What’s the deposit worth?',
          back: 'Both deposits? Well, I suppose neither will be back for it.',
          opens: ['push', 'listen'],
        },
      ],
      push: 'Take it from the roof fund. The roof’s taken most of it already.',
      scheme: {
        back: 'I could faint at the altar at about forty seconds. I’m awfully good. I take the candle down with me.',
        note: 'Tall candle at 40s, and only a few people.',
        plan: { id: 'candle', at: 40, n: { wax: 15 }, mobs: 1 },
      },
      listen: {
        back: 'I wouldn’t mind if you made something of it first. Nobody has ever minded what I wouldn’t mind.',
        note: 'He doesn’t care when you ruin it.',
      },
      job: { kind: 'ruin', target: 'candle', pays: 4, title: 'Make the Church look closed' },
      yes: 'Bless you. Either of them will, I expect.',
      no: 'Quite right. I’ll tell them the roof’s fallen in. I’ll need a saw.',
      paper: {
        kept: {
          title: 'Church closed due to gods',
          text: 'A sign on the door apologises to both. One has signed it.',
        },
        broken: {
          title: 'Two gods, one altar',
          text: 'Sandwiches were served throughout. There are no longer any pews, or a Tuesday.',
        },
        refused: {
          title: 'Vicar heard sawing',
          text: 'Parishioners were told that it was ‘only the roof’. It now is only the roof.',
        },
      },
    },
    {
      day: 4,
      after: {
        kept: 'They came anyway. They read the sign. They’ve taken it as a challenge.',
        broken: 'They met. In the vestry. There was a *silence*. I’ve still got it. It’s in a jar.',
        refused: 'I used the saw. They’ve both admired the view.',
      },
      want: 'One of them likes a show. So I’ve found a man called Barry. He’s a provisional saint. Do back him, and do well. I’ve told everyone he’s good.',
      ask: [
        { say: 'Is he good?', back: 'He’s *brave*.', opens: ['scheme', 'listen'] },
        { say: 'Provisional?', back: 'He can do weekdays, with another saint in the car.', opens: ['push', 'listen'] },
        { say: 'What if he can’t manage it?', back: 'Then we say it was a parable.', opens: ['push', 'scheme'] },
      ],
      push: 'I’ll pass the plate round again. They’ve started putting plates in it.',
      scheme: {
        back: 'He’s been practising the one with the loaves. He’ll have a go at thirty-five seconds. Oswin’s found him a wire.',
        note: 'Loaves at 35s. Barry’s been practising.',
        plan: { id: 'miracle', at: 35, n: { hard: 2, odds: 0.72 } },
      },
      listen: {
        back: 'If you see a wire backstage, I should feel hopeful. If you see him reading, I should pray.',
        note: 'A wire backstage is a good sign. Usually.',
      },
      job: { kind: 'profit', target: 'miracle', goal: 2, pays: 4, title: 'Faith in Barry' },
      yes: 'Oh, *well* done. I’ll let him out of the font.',
      no: 'I’ll tell him it wasn’t personal. He’ll cry on the loaves. It only makes more loaves.',
      paper: {
        kept: {
          title: 'Saint ‘getting the hang of it’',
          text: 'Barry (34) turned some water into a different bottle.',
        },
        broken: {
          title: 'Miracle ‘more of a parable’',
          text: 'The moral is thought to be about checking the trapdoor.',
        },
        refused: { title: 'Saint seeks patron', text: 'Barry can do lifting, light walking on ponds, and bread.' },
      },
    },
    {
      day: 6,
      after: {
        kept: 'Barry’s been marvellous. One of them’s moved in to watch.',
        broken: 'Barry’s having a sit down. One of them’s moved in to comfort him.',
        refused: 'Barry managed without you. One of them’s moved in.',
      },
      want: 'He’s no trouble. He’s eaten the organ. But my flock would like to leave, all of them, quite soon. Sell Lifeboats when there’s hardly a seat left, so people know they’re *going*.',
      ask: [
        {
          say: 'How big is the flock?',
          back: 'Sixteen. Fourteen if you only count the ones with legs.',
          opens: ['scheme', 'listen'],
        },
        { say: 'Which god is it?', back: 'I daren’t ask now. It’s been days.', opens: ['push', 'listen'] },
        {
          say: 'Young Arthur wants those boats sunk.',
          back: 'He’s in my Sunday school. He’s *in charge* of my Sunday school.',
          opens: ['push', 'scheme'],
        },
      ],
      push: 'The flock’s had a whip-round. It’s mostly buttons, but they’re good buttons.',
      scheme: {
        back: 'I’ll have the first eight on the jetty at thirty-five seconds. I’ve told them it’s a picnic.',
        note: 'A boat starts at 35s, with 8 aboard.',
        plan: { id: 'lifeboat', at: 35, n: { aboard: 8 } },
      },
      listen: {
        back: 'Do look at the luggage. Mrs Finch’s little box is bricks. She’s bringing the *chimney*.',
        note: 'Luggage isn’t always what it looks like.',
      },
      job: { kind: 'room', target: 'lifeboat', goal: 4, pays: 4, title: 'A picnic, at sea' },
      yes: 'You’re a good man. I’ll say so to whichever one’s listening.',
      no: 'Then I shall just have to part something. I’ll start with the car park.',
      paper: {
        kept: {
          title: 'Flock ‘enjoying picnic’',
          text: 'It is expected to last several years. Somebody remembered the salt.',
        },
        broken: { title: 'Picnic rained off', text: 'From underneath. The flock has been hung up to dry.' },
        refused: {
          title: 'Vicar parts car park',
          text: 'It went into two smaller car parks. Both are free after six.',
        },
      },
    },
    {
      day: 7,
      after: {
        kept: 'The flock’s away. It’s lovely and quiet. I can hear them *breathing*.',
        broken: 'The flock’s in the vestry, drying. So we need the church.',
        refused: 'I’m back again. I’ve nowhere else to be. They’ve asked for the room.',
      },
      want: 'They’re getting *on*. The two of them. They’ve asked for a little privacy, by candlelight. So nobody must touch Candles today. At all.',
      ask: [
        {
          say: 'On, as in…?',
          back: 'They’ve been sharing a pew. It was nine pews. It’s one pew now.',
          opens: ['scheme', 'listen'],
        },
        {
          say: 'Mrs Pellow says they want it dark.',
          back: 'Mrs Pellow is charging by the *hour*.',
          opens: ['push', 'listen'],
        },
        {
          say: 'It’s my best stall, Father.',
          back: 'Think of it as a fast. They’re very slimming.',
          opens: ['push', 'scheme'],
        },
      ],
      push: 'I’ve sold the bell. It was only telling people the time, and they’d rather not know.',
      scheme: {
        back: 'You could watch Barry instead. He’s waking the dead at fifty seconds. He’s done it twice now. It was the same man.',
        note: 'Barry wakes the dead at 50s. He’s been practising.',
        plan: { id: 'miracle', at: 50, n: { hard: 3, odds: 0.62 } },
      },
      listen: {
        back: 'The one who answered the advert is very large, and wet, and has an assistant. I’ve said too much.',
        note: 'Don’t buy, short or ruin Candles.',
      },
      job: { kind: 'avoid', target: 'candle', pays: 5, title: 'A little privacy' },
      yes: 'You’re very discreet. I shan’t tell anyone. I’ve nobody left to tell.',
      no: 'Then I’ll stand in front of them and hum.',
      paper: {
        kept: {
          title: 'Gods ‘just good friends’',
          text: 'A spokesman for both was seen buying one very large toothbrush.',
        },
        broken: { title: 'Gods interrupted', text: 'One went red. Ships have been told not to steer by it.' },
        refused: { title: 'Vicar hums for six hours', text: 'He knows two hymns. He has been asked to learn a third.' },
      },
    },
    {
      day: 9,
      after: {
        kept: 'You left them alone, and it *worked*. They’re getting married.',
        broken: 'They’ve decided that nothing can come between them. Not even you. They’re getting married.',
        refused: 'I hummed for six hours, and they’ve made it their song. They’re getting married.',
      },
      want: 'I’m doing the service. Today. I need the church to look *full*. Sell me Candles at a price nobody’s ever seen.',
      ask: [
        {
          say: 'You only double-booked them.',
          back: 'I know. I’ve never been so right by accident.',
          opens: ['scheme', 'listen'],
        },
        {
          say: 'Who’s giving whom away?',
          back: 'Mr Hoshino. He’s been told he can keep the clock.',
          opens: ['push', 'scheme'],
        },
        {
          say: 'Are you all right, Father?',
          back: 'I’ve married four hundred people. I’ve never had to ask one to *duck*.',
          opens: ['push', 'listen'],
        },
      ],
      push: 'Anything. They’ve left a collection. It’s Peru.',
      scheme: {
        back: 'We’re lighting the big one at forty-five seconds. It took six of us, and a ladder, and the ladder’s still up there.',
        note: 'The big candle at 45s.',
        plan: { id: 'candle', at: 45, n: { wax: 18 }, mobs: 2 },
      },
      listen: {
        back: 'The Colonel will fire at something. Do let him stand near a candle. It calms him.',
        note: 'Keep some chips in as it goes out, and the Colonel’s happy too.',
      },
      job: { kind: 'sellAt', target: 'candle', goal: 140, pays: 6, title: 'The big day' },
      yes: 'I’m going to cry. I’ll do it now, and get it over with.',
      no: 'I’ll put the hymn books on the seats, and draw faces on them.',
      paper: {
        kept: {
          title: 'Gods wed',
          text: 'The bride wore the fog. So did the groom. The cake has been declared a hill.',
        },
        broken: { title: 'Gods wed quietly', text: 'It was heard in four counties. They had expected six.' },
        refused: {
          title: 'Gods wed before hymn books',
          text: 'Guests described the congregation as ‘flat, but attentive’.',
        },
      },
    },
  ],
};
