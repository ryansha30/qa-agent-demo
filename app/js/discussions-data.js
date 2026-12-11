// Sample Discussions content. Each browser gets its own copy (saved in
// localStorage), so testers can post comments without affecting anyone.
export const PEOPLE = {
  maya: { name: 'Maya Patel', initials: 'MP' },
  leo: { name: 'Leo Martins', initials: 'LM' },
  ana: { name: 'Ana Rivera', initials: 'AR' },
  sam: { name: 'Sam Okafor', initials: 'SO' },
  jo: { name: 'Jo Lindqvist', initials: 'JL' },
};

export const SEED = {
  version: 3,
  messages: [
    {
      id: 'kickoff',
      title: 'Discussions pilot kickoff',
      category: 'Announcement',
      pinned: true,
      author: 'maya',
      date: '2026-12-07T14:30:00Z',
      subscribers: ['maya', 'leo', 'ana', 'sam'],
      body: 'Welcome to the Discussions pilot! This replaces our old message boards. Please try posting and replying this week and log anything odd against TRK-2 or TRK-3.\n\nThe pilot runs until **Dec 21**.',
      comments: [
        { id: 'c1', author: 'leo', date: '2026-12-07T15:02:00Z', text: 'Excited to try this. Will the old boards stay read-only?' },
        { id: 'c2', author: 'maya', date: '2026-12-07T15:20:00Z', text: 'Yes, read-only until the end of January.', replyTo: 'c1' },
        { id: 'c3', author: 'ana', date: '2026-12-08T09:11:00Z', text: 'I set up the Design channel already.' },
      ],
    },
    {
      id: 'release-notes',
      title: 'Release notes: December 9 build',
      category: 'Release',
      author: 'leo',
      date: '2026-12-09T17:05:00Z',
      subscribers: ['leo', 'sam', 'jo'],
      body: 'This build adds the Discussions list view (TRK-2) and fixes the board search lag.\n\nKnown issue: avatars sometimes load slowly on stage.',
      comments: [
        { id: 'c1', author: 'sam', date: '2026-12-09T18:40:00Z', text: 'Board search feels much faster, thanks.' },
      ],
    },
    {
      id: 'retro',
      title: 'Sprint 1 retro: what should we keep?',
      category: 'Discussion',
      author: 'ana',
      date: '2026-12-10T13:45:00Z',
      subscribers: ['ana', 'maya', 'jo'],
      body: 'Drop your thoughts before Friday. What worked, what didn\'t, and one thing to try next sprint.',
      comments: [],
    },
    {
      id: 'holiday',
      title: 'Holiday coverage schedule',
      category: 'Announcement',
      author: 'sam',
      date: '2026-12-10T16:20:00Z',
      subscribers: ['sam', 'maya', 'leo', 'ana', 'jo'],
      body: 'The on-call rota for Dec 22 to Jan 2 is in the team calendar. Swap shifts directly and reply here so everyone knows.',
      comments: [
        { id: 'c1', author: 'jo', date: '2026-12-10T16:45:00Z', text: 'I can take Dec 27 if anyone needs it.' },
        { id: 'c2', author: 'leo', date: '2026-12-10T17:02:00Z', text: 'Swapping Dec 30 with Ana.' },
      ],
    },
  ],
};
