import type { Client } from './types';

export const thrupp: Client = {
  id: 'thrupp',
  name: 'Colonel Thrupp',
  about: 'Has a war ready, and nobody to fight.',
  replies: {
    yes: 'Good man. I’ll have you shot last.',
    collude: 'A conspiracy! Haven’t had one since school.',
    lie: 'I’ll take that as a yes, and report it as a victory.',
    no: 'Then you leave me no choice. No, really, I’d rather hoped you’d be the enemy.',
  },
  visits: {
    first: {
      hello:
        'I’ve a war all laid on for noon, and no enemy. I’ll fight the first thing that goes bang. Do be standing next to it.',
      asks: [
        { say: 'Who were you going to fight?', back: 'That’s rather the gap in the plan.' },
        { say: 'Couldn’t you just not have one?', back: 'We’ve had the hats made.' },
        { say: 'Danger money.', back: 'Naturally. And a hat.', pays: 1.25 },
      ],
      job: { kind: 'inBurst', target: 'bone', goal: 0, reward: 0.45, title: 'Be holding Bones when they go bang' },
      collude: {
        offer: 'My chaps will charge the bone stand at twenty-five seconds. They think it’s a hill.',
        wave: { id: 'bone', dir: 1, at: 25, headline: 'Army takes hill. Hill is skeletons' },
        note: 'The army charges Bones at 25s.',
      },
      kept: {
        title: 'War declared on noise',
        text: 'Colonel Thrupp reports heavy fighting, light rain and excellent hats.',
      },
      broken: {
        title: 'War postponed. Hats in storage',
        text: 'Troops were given the afternoon off. Several have been promoted by it.',
      },
    },
    kept: {
      hello:
        'We’ve surrendered. By accident. To a hedge. I need lifeboats to be respectable, so we can retreat by sea.',
      asks: [
        { say: 'How do you surrender to a hedge?', back: 'It wouldn’t back down.' },
        { say: 'What are the terms?', back: 'It wants Kent, and to be watered.' },
      ],
      job: {
        kind: 'above',
        target: 'lifeboat',
        goal: 125,
        reward: 0.35,
        title: 'A dignified retreat for the Colonel',
      },
      collude: {
        offer: 'I’ll shout “women and colonels first” at forty seconds. That generally starts something.',
        wave: { id: 'lifeboat', dir: 1, at: 40, headline: 'Colonel first into lifeboat. All of them' },
        note: 'The Colonel shouts at 40s. Lifeboats rise.',
      },
      kept: { title: 'Retreat ‘a triumph’', text: 'The army is now safely at sea. It is an army.' },
      broken: { title: 'Hedge enters Kent', text: 'It is advancing at four inches a year. Evacuation has begun.' },
    },
    broken: {
      hello:
        'Morale’s dreadful. The men feel they’re the only ones losing. Could you lose some money too? Where they can see it.',
      asks: [
        { say: 'Will that help?', back: 'They’ve made a banner. It says ‘You Too’.' },
        { say: 'You want me to lose on purpose?', back: 'We’ve always found it comes naturally.' },
      ],
      job: { kind: 'lose', goal: 0.08, reward: 0.35, title: 'Lose some money, for morale' },
      kept: { title: 'Morale soars', text: 'Soldiers carried a local trader through the streets, pointing.' },
      broken: { title: 'Army ‘in a bit of a mood’', text: 'It has gone to its room. Its room is Dorset.' },
    },
  },
};
