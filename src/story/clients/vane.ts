import type { Client } from './types';

export const vane: Client = {
  id: 'vane',
  name: 'Sterling Vane',
  about: 'Your rival. Two hats.',
  replies: {
    yes: 'Splendid. I’ll bring a chair.',
    collude: 'You and I should do this more often. I’d win more often.',
    lie: 'You’re lying. I can tell, because I would be.',
    no: 'No matter. I’ll win anyway. It’s just less fun if you’re not *told*.',
  },
  visits: {
    first: {
      hello: 'I’d like to pay you to lose. Nothing dramatic. I just want to watch.',
      asks: [
        { say: 'Why?', back: 'My doctor says I need a hobby.' },
        {
          say: 'Why two hats?',
          back: 'In case I meet someone important. Then I take off one, and I’m still wearing one.',
        },
        { say: 'It’ll cost you.', back: 'Darling, that’s the *nicest* part.', pays: 1.3 },
      ],
      job: { kind: 'lose', target: 'fog', goal: 0.1, reward: 0.4, title: 'Lose, while Vane watches' },
      collude: {
        offer: 'I’ll let the air out of the fog at fifty seconds. Do try to be holding some.',
        wave: { id: 'fog', dir: -1, at: 50, headline: 'Man with two hats ‘just asking questions’ about fog' },
        note: 'Vane lets down the Fog at 50s.',
      },
      kept: {
        title: 'Mr Vane ‘had a lovely morning’',
        text: 'He has sent the loser flowers. The card says ‘Again?’',
      },
      broken: {
        title: 'Mr Vane asks for his chair back',
        text: 'He was promised a tragedy. He has written to the theatre.',
      },
    },
    kept: {
      hello: 'That was *marvellous*. The little face you did. I’d like it again, but worse.',
      asks: [
        { say: 'You have a problem, Vane.', back: 'I’ve several. I collect them. They’re insured.' },
        { say: 'Worse costs more.', back: 'Worse is always worth it.', pays: 1.25 },
      ],
      job: { kind: 'lose', goal: 0.16, reward: 0.5, title: 'Lose badly, while Vane watches' },
      kept: { title: 'Standing ovation for ruined man', text: 'Mr Vane threw a rose, then invoiced for it.' },
      broken: { title: 'Mr Vane ‘bored’', text: 'He has bought a small theatre and had it sacked.' },
    },
    broken: {
      hello:
        'You were supposed to *lose*. I’d dressed for it. Let’s be plain: Saintly Relics, up. I’ve bought rather a lot of toes.',
      asks: [
        { say: 'Whose toes?', back: 'It’s considered rude to ask, after the first ten.' },
        {
          say: 'So now you need my help.',
          back: 'I need *someone’s* help. You were nearest, and I’d already put on the hats.',
          pays: 1.2,
        },
      ],
      job: { kind: 'above', target: 'relic', goal: 125, reward: 0.45, title: 'A good price for Vane’s toes' },
      kept: {
        title: 'Toe market ‘never better’',
        text: 'Analysts credit Mr Vane, who credits the saint, who had eleven.',
      },
      broken: { title: 'Bottom falls out of toes', text: 'Mr Vane was seen removing a hat. Both, at one point.' },
    },
  },
};
