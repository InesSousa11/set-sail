/* What it takes to get where you want to go, step by step.
   The steps are put together from what teachers and performance researchers advise; the links
   under each one are where to read or watch more. Ticking steps earns badges.
   Keep each id as it is: progress is remembered by it. */
const LINK = (() => {
  const read = (label, url) => ({ label, url });
  const watch = (label, id) => ({ label, url: `https://www.youtube.com/watch?v=${id}`, video: true });
  return {
    slips: read('How to stop memory slips · Bulletproof Musician', 'https://bulletproofmusician.com/how-to-eliminate-memory-slips/'),
    stress: read('Memory that holds under nerves · Bulletproof Musician', 'https://bulletproofmusician.com/stress-impairs-memory-but-heres-a-way-to-make-your-memory-more-anxiety-proof/'),
    ginsborg: read('Jane Ginsborg on musical memory', 'https://bulletproofmusician.com/jane-ginsborg-on-building-stronger-and-more-reliable-musical-memory/'),
    pianists: watch('How we memorize piano music · The Independent Pianist', 'ZCU4XHEQ-0o'),
    swigger: watch('How I memorize piano music · Jocelyn Swigger (TEDx)', 'HJouIL6uaoc'),
    pentatonic: watch('Improvise with five notes · Marty Music', 'zXh8zSTdI0k'),
    loop: watch('Improvising over a chord loop · My Piano Method', '86TCSAt-qXs'),
    ways: watch('3 ways to use the five notes · Jason Zac', 'p2JYPEZ7nLU'),
    steps: read('5 steps to piano improvisation · Musical U', 'https://www.musical-u.com/learn/5-steps-to-piano-improvisation/'),
    drill: read('Improvisation drills · Musicnotes', 'https://www.musicnotes.com/blog/piano-improvisation-how-to-develop-improv-in-a-fun-way'),
    patterns: read('Left-hand patterns · Piano For Dummies', 'https://www.dummies.com/article/academics-the-arts/music/instruments/piano/great-left-hand-accompaniment-patterns-for-the-piano-or-keyboard-153052/'),
    levels: watch('5 levels of pop accompaniment · Milo Andreo', 'RWZUD3i3d_w'),
    charts: watch('3 rhythm patterns for chord charts · Milo Andreo', 'zX64dii7tZQ'),
    ballad: watch('A pattern for pop ballads · Piano Fluency', 'tVVBFqYdGAg'),
    grooves: watch('10 pop grooves in 5 minutes · Beyond Middle C', 'L3mlrt4ZCPM'),
    accents: read('Accompaniment in 3 steps · Piano With Jonny', 'https://pianowithjonny.com/piano-lessons/piano-accompaniment-for-newbies-3-steps/')
  };
})();

const VOYAGES = {
  piano: [
    {
      id: 'stage', name: 'Stop the room', colour: '#d8632a', aim: 'Play something impressive, from memory, wherever there is a piano.',
      steps: [
        { id: 'stage-1', name: 'Choose your showpiece', how: 'Two or three minutes that sound bigger than they are hard. Add it to “My songs”.' },
        { id: 'stage-2', name: 'Cut it into sections', how: 'Name each part in your own words, and know exactly where each one begins.', links: [LINK.ginsborg] },
        { id: 'stage-3', name: 'Memorise from the first day', how: 'Close the score and test yourself, a phrase or two at a time. Learn a section, then join two, then three.', links: [LINK.stress, LINK.pianists] },
        { id: 'stage-4', name: 'Start from any section', how: 'Jump in at random places. When memory slips in front of people, this is how you carry on.', links: [LINK.slips] },
        { id: 'stage-5', name: 'Know it away from the piano', how: 'Hum it, hear it in your head, picture your hands. Fingers alone are fragile.', links: [LINK.slips, LINK.swigger] },
        { id: 'stage-6', name: 'Film one whole take', how: 'One go, no stopping. Then try it in another room or on another piano.' },
        { id: 'stage-7', name: 'Play it for one person', how: 'One friendly listener. Let mistakes pass and keep going.' },
        { id: 'stage-8', name: 'Play it out in the world', how: 'A friend’s house, a station, anywhere there is a piano.' }
      ]
    },
    {
      id: 'invent', name: 'Make it up', colour: '#514c85', aim: 'Sit down and improvise something that sounds good.',
      steps: [
        { id: 'invent-1', name: 'Five safe notes', how: 'Only the black keys, one note at a time, slowly. Nothing sounds wrong.', links: [LINK.pentatonic, LINK.steps] },
        { id: 'invent-2', name: 'A loop under your tune', how: 'Left hand: C, G, A minor, F, round and round. Right hand: only C D E G A.', links: [LINK.loop] },
        { id: 'invent-3', name: 'The three-minute drill', how: 'With a metronome: a minute right hand, a minute left, a minute both. Three to five days a week.', links: [LINK.drill] },
        { id: 'invent-4', name: 'Speak in phrases', how: 'Play a short idea, breathe, answer it. Change the rhythm and the note you start on.', links: [LINK.ways] },
        { id: 'invent-5', name: 'Record one and listen', how: 'Keep what you like. That is your first tune.', links: [LINK.drill] },
        { id: 'invent-6', name: 'Move to another key', how: 'The same game, somewhere new.' },
        { id: 'invent-7', name: 'Improvise for someone', how: 'Soft music while they talk counts.', links: [LINK.steps] }
      ]
    },
    {
      id: 'groove', name: 'Any song, with feeling', colour: '#2f8f8a', aim: 'Play from chords with the rhythm each song asks for.',
      steps: [
        { id: 'groove-1', name: 'Listen for the beat', how: 'Before you play, count along. Is it in three or in four? Gentle or driving?' },
        { id: 'groove-2', name: 'Broken chords', how: 'One note at a time, low to high. Stay on the same four chords until it needs no thought.', links: [LINK.patterns, LINK.levels] },
        { id: 'groove-3', name: 'Long, then short', how: 'A dotted rhythm on the chord: daaa-da, daaa-da.', links: [LINK.patterns] },
        { id: 'groove-4', name: 'The ballad pattern', how: 'Left hand rocks root, fifth, octave, fifth while the right holds the chord.', links: [LINK.ballad] },
        { id: 'groove-5', name: 'Oom-pah-pah', how: 'For songs in three: the low note on one, the chord on two and three.', links: [LINK.charts] },
        { id: 'groove-6', name: 'Push the accents', how: 'Land some chords just before the beat, for pop energy.', links: [LINK.accents, LINK.grooves] },
        { id: 'groove-7', name: 'One song, two patterns', how: 'A gentle one for the verse, a fuller one for the chorus.', links: [LINK.charts] }
      ]
    }
  ]
};

// A badge is earned when all the steps it needs are done.
const BADGES = [
  { id: 'take', goalId: 'piano', name: 'First full take', about: 'You played it all through, from memory.', needs: ['stage-6'], colour: '#d8632a' },
  { id: 'listener', goalId: 'piano', name: 'First listener', about: 'Somebody heard you.', needs: ['stage-7'], colour: '#c4553c' },
  { id: 'crowd', goalId: 'piano', name: 'Stopped the room', about: 'You played it out in the world.', needs: ['stage-8'], colour: '#d4901c' },
  { id: 'tune', goalId: 'piano', name: 'A tune of my own', about: 'You made music nobody else has.', needs: ['invent-5'], colour: '#514c85' },
  { id: 'free', goalId: 'piano', name: 'Free hands', about: 'You improvised for someone.', needs: ['invent-7'], colour: '#3b6e91' },
  { id: 'grooves', goalId: 'piano', name: 'Five grooves', about: 'Your hands have choices now.', needs: ['groove-2', 'groove-3', 'groove-4', 'groove-5', 'groove-6'], colour: '#2f8f8a' },
  { id: 'song', goalId: 'piano', name: 'Any song', about: 'You played a song with its own rhythm.', needs: ['groove-7'], colour: '#4f8a62' }
];
