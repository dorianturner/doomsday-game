import type { Client } from './types';

export const pellow: Client = {
  id: 'pellow',
  name: 'Mrs Pellow',
  about: 'Runs a guesthouse. Very good eggs.',
  replies: {
    yes: 'Lovely. I’ll order some deckchairs.',
    collude: 'I do like a man who’ll nap with my nephew.',
    lie: 'Bless you, dear. I’ll tell the guests.',
    no: 'I’ll try that nice Mr Vane. He has a boat.',
  },
  visits: {
    first: {
      hello: 'I’ve been advertising a sea view since 1974. I’d like one.',
      asks: [
        { say: 'How far are you from the sea?', back: 'Four miles. It’s mostly the other houses I object to.' },
        { say: 'What about the people in those houses?', back: 'They’ve had their turn, dear.' },
        {
          say: 'That’ll cost extra.',
          back: 'I can do full board. And I’ll throw in the man in room six.',
          pays: 1.25,
        },
      ],
      job: { kind: 'below', target: 'harbour', goal: 75, reward: 0.4, title: 'Sea view for Mrs Pellow' },
      collude: {
        offer: 'My nephew minds the sluice gates. He could have a nap at forty seconds.',
        wave: { id: 'harbour', dir: -1, at: 40, headline: 'Sluice gates ‘open for a bit’' },
        note: 'Nephew naps at 40s. Harbour falls.',
      },
      kept: {
        title: 'Guesthouse gains sea view',
        text: 'Mrs Pellow’s rooms now overlook the sea, the pier and most of Dunmore Road. Breakfast is served until it floats.',
      },
      broken: {
        title: 'Guesthouse still inland',
        text: 'Mrs Pellow (71) has called a local trader ‘all mouth’. She would not say which trader. She has drawn a map to him.',
      },
    },
    kept: {
      hello: 'It’s a beautiful view. It’s just rather in the dining room. Could you move it back to the postbox?',
      asks: [
        { say: 'How are the guests?', back: 'Very refreshed. Two have drifted off.' },
        { say: 'You asked for the sea.', back: 'I asked for a *view* of it, dear. This is more of a visit.' },
        { say: 'Returns cost double.', back: 'I’ve got the man in room six’s wallet here. It’s drying.', pays: 1.3 },
      ],
      job: { kind: 'above', target: 'harbour', goal: 115, reward: 0.4, title: 'Less sea for Mrs Pellow' },
      collude: {
        offer: 'The Ladies’ Circle has mops. We could go at it at fifty seconds.',
        wave: { id: 'harbour', dir: 1, at: 50, headline: 'Sea ‘mopped’, claim ladies' },
        note: 'Ladies mop at 50s. Harbour rises.',
      },
      kept: {
        title: 'Sea returned to postbox',
        text: 'It has been asked to wait there. The last collection is at five.',
      },
      broken: { title: 'Dining room now tidal', text: 'Soup is served twice a day, when it comes in.' },
    },
    broken: {
      hello: 'I told my guests there’d be a sea. I’ve had to use a tray.',
      asks: [
        { say: 'I’m sorry, Mrs Pellow.', back: 'Don’t be sorry, dear. Be wet.' },
        { say: 'How big a tray?', back: 'It does drinks for four. One of them’s tried to swim.' },
      ],
      job: { kind: 'below', target: 'harbour', goal: 80, reward: 0.35, title: 'A proper sea for Mrs Pellow' },
      collude: {
        offer: 'I’ve bought a drill. I’ll start on the wall at thirty seconds.',
        wave: { id: 'harbour', dir: -1, at: 30, headline: 'Woman, 71, ‘through in minutes’' },
        note: 'Mrs Pellow drills at 30s. Harbour falls.',
      },
      kept: { title: 'Tray no longer needed', text: 'Mrs Pellow has thanked everyone involved, and the tray.' },
      broken: { title: 'Tray ‘very popular’', text: 'There is now a pier on it.' },
    },
  },
};
