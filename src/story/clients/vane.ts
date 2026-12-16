import type { Client } from './types';

export const vane: Client = {
  id: 'vane',
  name: 'Sterling Vane',
  about: 'Your rival. Two hats.',
  threat: 'No matter. I’ll just buy whatever you buy. And then I’ll *stop*.',
  sabotage: 'Sterling Vane is copying your biggest pile, then dumping it',
  gossip: {
    about: 'thrupp',
    kept: 'I saw you helping the army. So butch of you. I’d no idea you were *loud*.',
    broken: 'You let the Colonel down. He’s written to me about it. The envelope was a hat.',
  },
  visits: [
    {
      day: 4,
      want: 'I’d like to pay you to lose. Nothing dramatic. Two chips, on Harbour, in one go. I just want to watch.',
      help: {
        back: 'I’ll lean on the sluice at forty-five seconds. Do try to be on the wrong side of it.',
        note: 'Vane lets the tide in at 45s.',
        plan: { id: 'harbour', at: 45, n: { dir: -1, len: 9 } },
      },
      tip: 'I copy people, you know. It’s the sincerest form of *theft*.',
      job: { kind: 'lose', target: 'harbour', goal: 2, pays: 5, title: 'Lose, while Vane watches' },
      yes: 'Splendid. I’ll bring a chair.',
      no: 'I’ll win anyway. It’s just less fun if you’re not *told*.',
      paper: {
        kept: {
          title: 'Mr Vane ‘had a lovely morning’',
          text: 'He has sent the loser flowers. The card says ‘Again?’',
        },
        broken: {
          title: 'Mr Vane asks for his chair back',
          text: 'He was promised a tragedy. He has written to the theatre.',
        },
        refused: {
          title: 'Mr Vane watches pigeon lose chip',
          text: 'He called it ‘thin’, but stayed for the second half.',
        },
      },
    },
    {
      day: 5,
      after: {
        kept: 'That was *marvellous*. The little face you did. I’d like it again, but worse.',
        broken: 'You were supposed to *lose*. I’d dressed for it. Let’s try again, but worse.',
        refused: 'I’ve decided you were shy. So I’m asking again, but worse.',
      },
      want: 'Five chips. In one go. On anything you like. I’m not a monster.',
      help: {
        back: 'I’ve slipped something into the coast. It’ll disagree with him at once. Fifty seconds. Do be short.',
        note: 'He eats at 50s. The first bite probably comes back.',
        plan: { id: 'land', at: 50, n: { sure: 0 } },
      },
      tip: 'I lost everything once. It was Wednesday. I was *so* awake.',
      job: { kind: 'lose', goal: 5, pays: 8, title: 'Lose badly, while Vane watches' },
      yes: 'I’ll bring opera glasses. I’ll bring the *opera*.',
      no: 'You’re no fun. I’ll go and stand near someone who’s about to fall over.',
      paper: {
        kept: { title: 'Standing ovation for ruined man', text: 'Mr Vane threw a rose, then invoiced for it.' },
        broken: { title: 'Mr Vane ‘bored’', text: 'He has bought a small theatre, and had it sacked.' },
        refused: {
          title: 'Mr Vane seen near stairs',
          text: 'He was with a friend. He has asked for the stairs’ number.',
        },
      },
    },
    {
      day: 8,
      after: {
        kept: 'I may have copied some of your trades. The ones I paid you to lose. I see now that there was a flaw in that.',
        broken: 'I copied your trades, you know. You’d said you would lose. So I bet against *that*.',
        refused: 'I’ve been copying you. I’ve lost a hat.',
      },
      want: 'I’m down to one. I need a win, and the only thing I’ve left is in the Machine. Make four chips on it, in one go. I’ll be underneath you.',
      help: {
        back: 'I’ve told it about rockets. It was *enchanted*. It’ll draw one at fifty seconds, unless it has one of its moods.',
        note: 'It draws a rocket at 50s.',
        plan: { id: 'machine', at: 50, s: { pic: 'rocket' } },
      },
      tip: 'It thinks between lines. That’s when you have to jump. I’ve only ever jumped *after*.',
      job: { kind: 'profit', target: 'machine', goal: 4, pays: 8, title: 'A win, for Vane' },
      yes: 'I’m not going to thank you. I’m going to stand here until it looks as if I have.',
      no: 'Quite right. I’d have laughed, too. I’m laughing now. This is what it looks like.',
      paper: {
        kept: { title: 'Mr Vane ‘back’', text: 'He was seen trying on a hat. He put it back, but nicely.' },
        broken: { title: 'Mr Vane sells hat', text: 'It went for nine pounds, to a goose.' },
        refused: { title: 'Mr Vane ‘resting’', text: 'On a bench. He has told the pigeons about 1987.' },
      },
    },
    {
      day: 10,
      after: {
        kept: 'You saved the hat. Then I bet it. I’ve no hats.',
        broken: 'The goose wouldn’t sell it back. I’ve no hats.',
        refused: 'I’ve no hats.',
      },
      want: 'I’d like to pay you to *win*. Five chips, in one go, on anything. I’ll watch. I’ve never watched for that. I’ve sold everything but my ticket.',
      help: {
        back: 'He’s finishing the map at fifty-five seconds. The last bite always comes back. I’ve been *watching* people, you see.',
        note: 'He eats at 55s. The fourth bite probably comes back.',
        plan: { id: 'land', at: 55, n: { sure: 3 } },
      },
      tip: 'One trade. That’s all it is, in the end. Sell it near the top, and don’t look round.',
      job: { kind: 'profit', goal: 5, pays: 10, title: 'Win, while Vane watches' },
      yes: 'I find I’m rather nervous. How *awful* for you all, every day.',
      no: 'Then I’ll just stand here, and hope for you. It’s new. I don’t care for it.',
      paper: {
        kept: {
          title: 'Man with no hats applauds',
          text: 'He did so until the building was empty, and for some time after that.',
        },
        broken: { title: 'Mr Vane ‘enjoyed it anyway’', text: 'He was surprised. So were the people around him.' },
        refused: {
          title: 'Bench empty',
          text: 'A ticket was found on it, under a stone, with a note that said ‘Oh, go on’.',
        },
      },
    },
  ],
};
