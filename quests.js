/* All the islands and quests live here. Edit this file to change the adventure.

   time    minutes needed: 15, 60 or 180 (an afternoon)
   energy  'low' can be offered on a tired day, 'high' only on a lively one
   how     the steps shown on the quest card
   {book}, {song} and {topic} are filled in with your own answers
*/

const TOPICS = [
  'Space', 'The ocean', 'Myths and legends', 'History mysteries', 'Inventions',
  'Animals', 'The human body', 'Art and painters', 'Maps and faraway places', 'Music'
];

const REWARDS = { 15: 1000000, 60: 3000000, 180: 10000000, treasure: 50000000 };

function factTopics(state) {
  return new Set(state.facts.map(f => f.topic).filter(t => TOPICS.includes(t))).size;
}

const ISLANDS = [
  {
    id: 'piano',
    name: 'Piano Cove',
    treasure: 'Play one song from memory on a public piano',
    steps: [
      { id: 'piano-1', title: 'Find the music for {song}', time: 15, energy: 'low',
        how: ['Look for a version at your level. A simplified one is a fine start.', 'Print it or write down the first section.'] },
      { id: 'piano-2', title: 'Right hand: the first 4 bars', time: 15, energy: 'low',
        how: ['Play very slowly.', 'Stop when you can do it 3 times in a row.'] },
      { id: 'piano-3', title: 'Left hand: the first section', time: 15, energy: 'low',
        how: ['Left hand alone, slowly.', 'Say the chord or note names as you go.'] },
      { id: 'piano-4', title: 'Both hands, first section', time: 60, energy: 'high',
        how: ['Go bar by bar, at half speed.', 'Join two bars only when each one is comfortable.'] },
      { id: 'piano-5', title: 'The whole song, slowly', time: 60, energy: 'high',
        how: ['Work through the remaining sections.', 'Finish with one complete slow run.'] },
      { id: 'piano-6', title: 'From memory', time: 60, energy: 'high',
        how: ['Cover the sheet one section at a time.', 'Practise starting from the middle too, so a slip never stops you.'] },
      { id: 'piano-7', title: 'Record one full run', time: 15, energy: 'high',
        how: ['Record yourself and keep going through any mistakes.', 'Listen once and write down one thing you like.'] },
      { id: 'piano-8', title: 'Play {song} on a public piano', time: 180, energy: 'high', treasure: true,
        how: ['Go find that piano.', 'Sit down, breathe, and start slower than you think you need to.'] }
    ],
    repeats: [
      { id: 'piano-scales', title: 'Ten minutes of scales', time: 15, energy: 'low',
        how: ['Pick two scales.', 'Slow and even beats fast.'] },
      { id: 'piano-play', title: 'Play something just for fun', time: 15, energy: 'low',
        how: ['No practising. Play anything you like, or make something up.'] },
      { id: 'piano-hard', title: 'Tame the hardest two bars', time: 15, energy: 'high',
        how: ['Find the spot where you always stumble.', 'Play it very slowly 10 times, then join it to what comes before.'] }
    ]
  },
  {
    id: 'story',
    name: 'Story Harbor',
    treasure: 'Finish your book, then the whole series',
    steps: [
      { id: 'story-1', title: 'Phone away, 10 pages of {book}', time: 15, energy: 'low',
        how: ['Leave the phone in another room.', 'Ten pages. More is allowed.'] },
      { id: 'story-2', title: 'Reach a quarter of your current book', time: 60, energy: 'low',
        how: ['Make a drink, get comfortable, phone elsewhere.'] },
      { id: 'story-3', title: 'Reach the halfway point', time: 60, energy: 'low',
        how: ['Before you start, remind yourself what just happened.'] },
      { id: 'story-4', title: 'Reach three quarters', time: 60, energy: 'low',
        how: ['Guess the ending first. Check later.'] },
      { id: 'story-5', title: 'Finish the book', time: 180, energy: 'low',
        how: ['Clear an afternoon and see it through.'] },
      { id: 'story-6', title: 'Start the next one', time: 15, energy: 'low',
        how: ['Get the next book and read its first chapter before the spark fades.'] },
      { id: 'story-7', title: 'Finish the series', time: 180, energy: 'low', treasure: true,
        how: ['The last pages. Take your time with them.'] }
    ],
    repeats: [
      { id: 'story-outside', title: 'Read one chapter outside', time: 60, energy: 'high',
        how: ['Park, balcony, bench or beach.', 'Phone stays in your bag.'] },
      { id: 'story-half', title: 'Half an hour of {book}', time: 15, energy: 'low',
        how: ['Phone in another room. Read until the chapter ends.'] },
      { id: 'story-hunt', title: 'Hunt for your next book', time: 60, energy: 'high',
        how: ['Visit a library or bookshop.', 'Read the first page of three books.'] }
    ]
  },
  {
    id: 'magic',
    name: 'Trick Reef',
    treasure: 'A five-trick routine, just for your own joy',
    steps: [
      { id: 'magic-1', title: 'Trick 1: The Key Card', time: 15, energy: 'low',
        how: ['Shuffle, and secretly look at the bottom card. That is your key card.',
          'A card is picked from the middle, memorised and put on top of the deck.',
          'Cut the deck and complete the cut (bottom half goes on top). Cut again if you like.',
          'Deal the cards face up. The card right after your key card is the chosen one.'] },
      { id: 'magic-2', title: 'Trick 2: The 21 Cards', time: 15, energy: 'low',
        how: ['Take 21 cards. Deal them face up into 3 columns, one row at a time.',
          'Think of one card (or have someone do it) and point out its column.',
          'Stack the columns with the chosen one in the MIDDLE. Turn the pile face down.',
          'Do this 3 times in total. The card is now the 11th from the top.'] },
      { id: 'magic-3', title: 'Trick 3: The Jumping Rubber Band', time: 15, energy: 'low',
        how: ['Put a rubber band around your index and middle fingers. Show the back of your hand.',
          'Palm towards you, stretch the band with your other hand.',
          'Make a fist and slip all four fingertips inside the band.',
          'Open your hand. The band jumps to your ring and little fingers.'] },
      { id: 'magic-4', title: 'Trick 4: The French Drop (coin vanish)', time: 60, energy: 'low',
        how: ['Hold a coin by its edges between your left thumb and fingers.',
          'Your right hand reaches in as if to take it, hiding it for a moment.',
          'Let the coin fall secretly onto your left fingers while the right hand closes on nothing.',
          'Move the right hand away and watch IT. Open it: empty.',
          'Practise in a mirror, taking the coin for real and then faking, until both look the same.'] },
      { id: 'magic-5', title: 'Trick 5: The Cross-Cut Force', time: 15, energy: 'low',
        how: ['Secretly know the top card. Write its name on a folded paper.',
          'Ask for a cut: the top part goes on the table.',
          'Lay the bottom part across it, "to mark the spot".',
          'Chat for a few seconds. Lift the crossed part and take the top card of the pile below.',
          'It is your card. Open the prediction.'] },
      { id: 'magic-6', title: 'Your five-trick routine', time: 60, energy: 'high', treasure: true,
        how: ['Choose an order, with the best one last.', 'Run all five from memory, in the mirror or on camera.'] }
    ],
    repeats: [
      { id: 'magic-mirror', title: 'Mirror practice: one trick, ten times', time: 15, energy: 'low',
        how: ['Pick a trick you know.', 'Watch what your hands give away.'] },
      { id: 'magic-book', title: 'Find a magic book', time: 60, energy: 'high',
        how: ['Look in a library or bookshop.', 'Classics: "Mark Wilson\'s Complete Course in Magic" or "The Royal Road to Card Magic".'] }
    ]
  },
  {
    id: 'workshop',
    name: 'The Workshop',
    treasure: 'Sew your own wallet',
    steps: [
      { id: 'sew-1', title: 'Befriend your sewing machine', time: 15, energy: 'low',
        how: ['With the manual beside you, wind a bobbin and thread the machine.', 'Sew a few stitches on a scrap.'] },
      { id: 'sew-2', title: 'Straight lines on scrap fabric', time: 15, energy: 'low',
        how: ['Draw lines 1 cm from the edge.', 'Guide the fabric and let the machine pull it.'] },
      { id: 'sew-3', title: 'Corners and backstitch', time: 15, energy: 'low',
        how: ['Backstitch at the start and end of each seam.', 'At a corner: needle down, lift the foot, turn, lower the foot.'] },
      { id: 'sew-4', title: 'Make a paper pattern', time: 60, energy: 'low',
        how: ['Outside piece: 24 × 11.5 cm. Lining: 24 × 11.5 cm. Two card pockets: 11 × 11 cm each.',
          '1 cm seam allowance is included.',
          'Fold the paper and check your cards and notes fit.'] },
      { id: 'sew-5', title: 'Choose and cut your fabric', time: 60, energy: 'high',
        how: ['Cotton is easiest. Old jeans or a shirt work too.', 'Press it, pin the pattern, cut all four pieces.'] },
      { id: 'sew-6', title: 'Hems and card pockets', time: 60, energy: 'high',
        how: ['Outside and lining: fold one long edge 1 cm to the wrong side, press, stitch.',
          'Fold each pocket in half (11 × 5.5 cm), press, stitch near the fold.',
          'Lining right side up, hem at the top: place a pocket in each bottom corner, raw edges matching.',
          'Stitch down the inner side edge of each pocket.'] },
      { id: 'sew-7', title: 'Finish your wallet', time: 60, energy: 'high', treasure: true,
        how: ['Lay the outside on the lining, right sides together, both hems at the top. Pin.',
          'Sew the two sides and the bottom with a 1 cm seam. Leave the top open.',
          'Trim the corners, turn it right side out through the top, press.',
          'Fold it in half. Your first treasure.'] }
    ],
    repeats: [
      { id: 'sew-practice', title: 'Ten minutes of stitching', time: 15, energy: 'low',
        how: ['Straight lines, curves or your initials on a scrap.'] },
      { id: 'sew-fix', title: 'Fix or change something you own', time: 60, energy: 'high',
        how: ['A loose seam, a long hem, a tired tote bag.'] }
    ]
  },
  {
    id: 'sea',
    name: 'Open Sea',
    treasure: 'Twenty stories from the real world',
    steps: [
      { id: 'sea-1', title: 'Walk a street you have never taken', time: 15, energy: 'high',
        how: ['Turn where you usually go straight.', 'Find one detail worth remembering.'] },
      { id: 'sea-2', title: 'Scout a public piano', time: 60, energy: 'high',
        how: ['Look in stations, shopping centres, libraries or cultural centres near you.', 'Just find it. No need to play yet.'] },
      { id: 'sea-3', title: 'Step into a library', time: 60, energy: 'high',
        how: ['Ask how to get a card.', 'Wander a section you would never pick.'] },
      { id: 'sea-4', title: 'Visit a museum or exhibition', time: 180, energy: 'high',
        how: ['Choose one piece and find out its story.'] },
      { id: 'sea-5', title: 'Try something for the very first time', time: 180, energy: 'high',
        how: ['A food, a class, a sport, a place. Small counts.'] },
      { id: 'sea-6', title: 'Twenty stories: read your own legend', time: 15, energy: 'low', treasure: true,
        need: state => {
          const n = state.log.filter(e => e.islandId === 'sea').length;
          return n >= 20 ? null : `Needs 20 Open Sea stories (you have ${n})`;
        },
        how: ['Read back through your log. All of that happened to you.'] }
    ],
    repeats: [
      { id: 'sea-window', title: 'Do nothing for ten minutes', time: 15, energy: 'low',
        how: ['No phone, no music. Look out of a window and let your mind wander.'] },
      { id: 'sea-draw', title: 'Draw something you usually walk past', time: 15, energy: 'low',
        how: ['It does not have to be good. It has to be looked at.'] },
      { id: 'sea-ask', title: 'Ask someone for a favourite', time: 15, energy: 'low',
        how: ['A book, a song, a place or a recipe.', 'Then go and try it.'] },
      { id: 'sea-route', title: 'Take the long way', time: 60, energy: 'high',
        how: ['Get off a stop early or pick a new route.', 'Tell someone where you are going if it is far.'] },
      { id: 'sea-sunset', title: 'Chase a sunset somewhere new', time: 60, energy: 'high',
        how: ['Find a viewpoint. Stay until the colours go.'] },
      { id: 'sea-alentejo', title: 'Alentejo Day: no Wi-Fi all day', time: 180, energy: 'low', reward: 20000000,
        how: ['Turn off Wi-Fi and mobile data for the day (tell people who need you).', 'Books, walks, piano, sewing, naps. See where the day goes.'] }
    ]
  },
  {
    id: 'unknown',
    name: 'Unknown Island',
    treasure: 'Find the subject you love and know it well',
    steps: [
      { id: 'unknown-1', title: 'A surprising fact about {topic}', time: 15, energy: 'low', kind: 'fact',
        how: ['Find one thing that makes you go "wait, really?"', 'Check it in a second source, then write it in your own words.'] },
      { id: 'unknown-2', title: 'Find a book about {topic}', time: 60, energy: 'high',
        how: ['Library or bookshop.', 'Read a few pages of whichever one pulls you in.'] },
      { id: 'unknown-3', title: 'Tell a fact out loud, without looking', time: 15, energy: 'low',
        how: ['Pick one from your treasure chest.', 'Explain it to a person, a pet or the wall.'] },
      { id: 'unknown-4', title: 'Choose your subject', time: 15, energy: 'low', kind: 'choose',
        need: state => {
          const n = factTopics(state);
          return n >= 3 ? null : `Needs facts from 3 different topics (you have ${n})`;
        },
        how: ['Read through your facts.', 'Which topic made you want to know more?'] },
      { id: 'unknown-5', title: 'Five facts about {topic}, from memory', time: 60, energy: 'low', treasure: true,
        need: state => {
          if (!state.favourite) return 'Choose your subject first';
          const n = state.facts.filter(f => f.topic === state.favourite).length;
          return n >= 5 ? null : `Needs 5 facts about ${state.favourite} (you have ${n})`;
        },
        how: ['Say all five without looking.', 'You are now the interesting one in the room.'] }
    ],
    repeats: [
      { id: 'unknown-fact', title: 'One new fact about {topic}', time: 15, energy: 'low', kind: 'fact',
        how: ['Find it, check it, write it in your own words.'] },
      { id: 'unknown-deep', title: 'Go deeper into {topic}', time: 60, energy: 'low', kind: 'fact',
        how: ['Read a chapter or a long article (no videos).', 'Write down the best thing you learned.'] }
    ]
  }
];
