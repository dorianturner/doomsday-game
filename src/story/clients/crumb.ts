import type { Client } from './types';

export const crumb: Client = {
  id: 'crumb',
  name: 'Father Crumb',
  about: 'Vicar. Has double-booked two gods.',
  replies: {
    yes: 'Bless you. Either of them will, I expect.',
    collude: 'I’ll practise the swoon on the stairs.',
    lie: 'I’ll pray for you. I’ll have to say who it’s to.',
    no: 'Quite right. I’ll tell them the roof’s fallen in. I’ll need a saw.',
  },
  visits: {
    first: {
      hello: 'I’ve promised Sunday to two gods. I need the Church to look closed. Closed for years, ideally.',
      asks: [
        { say: 'Which gods?', back: 'The usual one, and one who answered the advert.' },
        { say: 'Can’t they share?', back: 'They’ve seen each other’s hats.' },
        {
          say: 'What’s the deposit worth?',
          back: 'Both deposits? Well, I suppose neither will be back for it.',
          pays: 1.3,
        },
      ],
      job: { kind: 'below', target: 'candle', goal: 75, reward: 0.4, title: 'Make the Church look closed' },
      collude: {
        offer: 'I could faint at the altar at about thirty seconds. I’m awfully good.',
        wave: { id: 'candle', dir: -1, at: 30, headline: 'Vicar down. Congregation votes to leave' },
        note: 'The vicar faints at 30s. Candles fall.',
      },
      kept: { title: 'Church closed due to gods', text: 'A sign on the door apologises to both. One has signed it.' },
      broken: {
        title: 'Two gods, one altar',
        text: 'Sandwiches were served throughout. There are no longer any pews, or a Tuesday.',
      },
    },
    kept: {
      hello:
        'One of them’s moved in. He’s no trouble. He’s eaten the organ. Could you get relics up? He likes to feel he’s somewhere nice.',
      asks: [
        { say: 'Which one is it?', back: 'I daren’t ask now. It’s been days.' },
        { say: 'What does he do all day?', back: 'He’s behind the curtain. We think it’s a curtain.' },
      ],
      job: { kind: 'above', target: 'relic', goal: 120, reward: 0.35, title: 'Somewhere nice for a god to live' },
      collude: {
        offer: 'I’ve a finger of St Odo’s in my pocket. I’ll wave it about at forty seconds.',
        wave: { id: 'relic', dir: 1, at: 40, headline: 'Finger waves at crowd. Crowd waves back' },
        note: 'St Odo’s finger comes out at 40s. Relics rise.',
      },
      kept: {
        title: 'God ‘settling in’',
        text: 'He has hung a picture. Nobody who has seen it will describe it, or anything else.',
      },
      broken: { title: 'God asks to see manager', text: 'The vicar has hidden in the font. It is not a large font.' },
    },
    broken: {
      hello:
        'They’ve settled it between them. I’m the prize. If relics went up, I might be worth keeping in one piece.',
      asks: [
        { say: 'Who won?', back: 'It goes to a replay on Thursday.' },
        { say: 'You look well.', back: 'They’ve been polishing me.' },
      ],
      job: { kind: 'above', target: 'relic', goal: 115, reward: 0.35, title: 'Keep the vicar in one piece' },
      kept: {
        title: 'Vicar ‘worth more whole’',
        text: 'He has asked for that in writing, on a tablet if necessary.',
      },
      broken: {
        title: 'Vicar now available in parts',
        text: 'He is in good spirits. The spirits are in another part.',
      },
    },
  },
};
