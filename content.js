/* Everything the app teaches lives here. Edit this file to add goals, lessons or facts.

   A lesson is:  q(id, title, minutes, moods, need, moves, story, extra)
     moods   'bored' 'tired' 'restless' 'curious' 'creative'
     need    what to have ready
     moves   [title, what to do, minutes for an optional timer]
     story   the sentence the journal writes when you finish
   {book} and {song} are filled in with your own answers.
   A practice quest with { after: 'lesson id' } waits until that lesson is done
   before it is suggested ('any' means any lesson of that goal).
   Keep each id as it is: progress is remembered by it. */

const MOODS = ['bored', 'tired', 'restless', 'curious', 'creative'];
const ARTS = ['summit', 'piano', 'reading', 'magic', 'beach', 'sewing', 'walk', 'curious'];

function q(id, title, min, moods, need, moves, story, extra) {
  return { id, title, min, moods: moods.split(' '), need, moves, story, ...extra };
}

/* The ready-made goals. `verb` is all the home screen says: what to learn is yours to decide.
   `things` fill that goal's board. */
const KIT = {
  piano: { verb: 'Play piano', sea: 'creativity', icon: 'musical keyboard', things: 'Songs', thing: 'song', hint: 'A theme you love', done: 'I can play it', moods: 'bored tired restless creative' },
  reading: { verb: 'Read', sea: 'mind', icon: 'open book', things: 'Books', thing: 'book', hint: '', done: 'I read it', moods: 'bored tired curious' },
  magic: { verb: 'Do magic', sea: 'hands', icon: 'magic wand', things: 'Tricks', thing: 'trick', hint: 'French drop', done: 'I can do it', moods: 'bored restless curious creative' },
  watercolour: { verb: 'Paint', sea: 'creativity', icon: 'artist palette', things: 'Paintings', thing: 'painting', hint: 'The sea at sunset', done: 'I painted it', moods: 'tired restless curious creative' },
  sewing: { verb: 'Sew', sea: 'hands', icon: 'thread', things: 'Projects', thing: 'project', hint: 'A tote bag', done: 'I made it', moods: 'bored restless creative' },
  explore: { verb: 'Go exploring', sea: 'movement', icon: 'compass', things: 'Places', thing: 'place', hint: 'A street I have never walked', done: 'I went', moods: 'bored restless curious' },
  curiosity: { verb: 'Find something out', sea: 'mind', icon: 'telescope', things: 'Topics', thing: 'topic', hint: 'How octopuses think', done: 'I know it now', moods: 'bored tired curious' }
};
// What any other goal calls its things.
const GENERIC = { things: 'My list', thing: 'thing', hint: 'The first thing to try', done: 'I did it' };
// Quick picks for the first day; each becomes a goal of your own.
const STARTERS = [
  ['Drawing', 'crayon', 'creativity'], ['Cooking', 'cooking', 'hands'], ['Baking', 'cupcake', 'hands'], ['Guitar', 'guitar', 'creativity'],
  ['Singing', 'microphone', 'creativity'], ['Dancing', 'woman dancing', 'movement'], ['Photography', 'camera', 'creativity'], ['Writing', 'writing hand', 'mind'],
  ['Languages', 'globe with meridians', 'mind'], ['Running', 'person running', 'movement'], ['Swimming', 'person swimming', 'movement'], ['Gardening', 'potted plant', 'hands']
];

// The one cross used wherever something closes, drawn to the size of the back arrow.
const CROSS = '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>';

// Post-it flags, in the bright colours and the order of a flag holder. A book can have its own meanings.
const POSTITS = { pink: '#ff4d8f', yellow: '#e6ee2e', green: '#5ecf3a', blue: '#3a95d3', orange: '#ff7b2c', purple: '#a98ce0', red: '#f26a5c' };
const FLAGS = ['pink', 'yellow', 'green', 'blue', 'orange']; // purple and red only show if a key uses them
const DEFAULT_KEY = [
  ['pink', 'Swoon', 'Love and longing: what you wish would happen to you.'],
  ['yellow', 'Wise', 'A line you want to carry with you.'],
  ['green', 'Beautiful words', 'A sentence so good you read it twice.'],
  ['blue', 'Broke my heart', 'Loss and tenderness: the lines that ache.'],
  ['orange', 'Made me laugh', 'Banter, wit, a perfect comeback.']
];

// What kind of story a book is: it decides which genre shelf it stands on.
const GENRES = {
  fantasy: 'Fantasy', romance: 'Romance', dystopia: 'Dystopia', scifi: 'Science fiction', classic: 'Classic',
  mystery: 'Mystery and crime', horror: 'Horror', historical: 'Historical', poetry: 'Poetry', nonfiction: 'Non-fiction'
};

const GOALS = [
  {
    id: 'piano', name: 'Piano', place: 'Piano Cove', art: 'piano', dream: 'Become a great pianist', media: 'video',
    lessons: [
      q('piano-1', 'Choose your song', 15, 'bored curious creative', 'PianoApp on your phone', [
        ['Dream first', 'Think of {song}. Imagine playing it on a public piano with friends around.'],
        ['Find it', 'Open PianoApp from your home screen and find the song in your library.'],
        ['Listen once', 'Play it in Learn and just watch the notes fall.'],
        ['Mark part 1', 'Choose the first 4 to 8 bars. That is your whole job for now.']
      ], 'You chose the song you are going to master.'),
      q('piano-day1', 'Record your Day 1', 10, 'bored restless creative', 'A spot to stand your phone', [
        ['Set the shot', 'Stand the phone so your hands and the keys are in view.'],
        ['Play what you can', 'Anything counts: one hand, a few notes, a wobbly start.', 2],
        ['Keep it', 'Do not judge it. In a few months this is the best part of your film.']
      ], 'You filmed where your piano journey begins.', { record: true }),
      q('piano-2', 'Right hand, part 1', 15, 'bored tired curious', 'PianoApp and your piano', [
        ['Warm your fingers', 'PianoApp, Technique: one easy exercise, slow and even.', 3],
        ['Watch the right hand', 'Learn: right hand only. Play the part through once without touching the keys.'],
        ['Slow loop', 'Slow speed with repeat on. Stay until you play it 3 times clean.', 8],
        ['A little faster', 'Raise the speed one notch. If it breaks, go back down. That is normal.', 4]
      ], 'The first part is now in your right hand.'),
      q('piano-3', 'Left hand, part 1', 15, 'bored tired curious', 'PianoApp and your piano', [
        ['Warm up', 'One easy exercise from Technique.', 3],
        ['Name the shapes', 'Learn: left hand only. Say the note names as they fall.'],
        ['Slow loop', 'Repeat on, until 3 clean runs in a row.', 8],
        ['From memory', 'Look away from the phone and try the first two bars.', 3]
      ], 'Your left hand learned its first part.'),
      q('piano-4', 'Both hands, part 1', 30, 'restless creative bored', 'PianoApp and your piano', [
        ['One hand each', 'Play each hand alone once, as a reminder.', 4],
        ['Join them slowly', 'Learn: both hands, the slowest speed. One bar, then two bars.', 12],
        ['Wait for me', 'Game with the pace on "Wait for me". The music waits for each chord.', 8],
        ['The real test', 'Game in time, full speed. 85% or more passes the part.', 6]
      ], 'You played the first part with both hands.'),
      q('piano-5', 'The whole song, slowly', 45, 'restless creative', 'PianoApp and your piano', [
        ['List the parts', 'Note which parts you know and which are new.'],
        ['Next new part', 'Learn it hand by hand, as you did with part 1. Repeat on another day until no part is new.', 25],
        ['Join the seams', 'Practise the bar before and after each join.', 10],
        ['One full run', 'Slow, start to finish, without stopping.', 8]
      ], 'You played the whole song from start to end.'),
      q('piano-6', 'Play it from memory', 30, 'bored creative', 'Your piano', [
        ['One part at a time', 'Play a part with the screen, then again without it.', 15],
        ['Start anywhere', 'Practise beginning from the middle, so a slip never stops you.', 8],
        ['Eyes closed bit', 'Choose your favourite bar and play it with eyes closed.', 4]
      ], 'The song now lives in your memory.'),
      q('piano-7', 'Film the whole song', 20, 'restless creative', 'A spot to stand your phone', [
        ['Warm up', 'Play the hardest bars slowly.', 8],
        ['One take', 'Film a full run. Keep going through any mistake.', 8],
        ['Watch once', 'Find one thing you love about it.']
      ], 'You filmed the whole song.', { record: true }),
      q('piano-8', 'Play it on a public piano', 60, 'restless', 'Courage and your song', [
        ['Find the piano', 'Go to the one you scouted, or ask around at stations and cultural centres.'],
        ['Breathe', 'Sit, put your hands in your lap, take three slow breaths.'],
        ['Start slow', 'Begin slower than you think you need. Enjoy it. This is the treasure.'],
        ['Ask a friend', 'If someone is with you, ask them to film it.']
      ], 'You played your song on a public piano.', { record: true })
    ],
    practice: [
      q('piano-scales', 'Warm your fingers', 15, 'bored tired', 'PianoApp and your piano', [
        ['Technique', 'Pick one exercise in PianoApp.', 8],
        ['Slow and even', 'Every note the same loudness. Speed comes later.', 6]
      ], 'You trained your fingers.'),
      q('piano-play', 'Play just for fun', 15, 'tired creative bored', 'Your piano', [
        ['No lesson', 'Play anything you like, or make something up.', 10],
        ['Keep one idea', 'Did a sound please you? Play it again.']
      ], 'You played just for the joy of it.'),
      q('piano-hard', 'Tame the two hardest bars', 15, 'restless curious', 'PianoApp and your piano', [
        ['Find them', 'Which two bars trip you up most?'],
        ['Very slowly', 'Play only those, 10 times, very slowly.', 8],
        ['Join them', 'Add the bar before and the bar after.', 5]
      ], 'You beat two bars that were beating you.', { after: 'piano-2' }),
      q('piano-checkin', 'Film today’s progress', 10, 'bored restless creative', 'A spot to stand your phone', [
        ['Set the shot', 'Same angle as last time, if you can.'],
        ['Play where you are', 'Whatever you are learning right now.', 3]
      ], 'You added a new scene to your piano film.', { record: true, after: 'piano-day1' })
    ]
  },
  {
    id: 'reading', name: 'Reading', place: 'Book Island', art: 'reading', dream: 'Be someone full of stories', media: 'photo',
    lessons: [
      q('story-1', 'Ten quiet pages', 15, 'bored tired', '{book}', [
        ['Hide the phone', 'Start the quest, then put the phone in another room.'],
        ['Get comfortable', 'Blanket, drink, good light.'],
        ['Ten pages', 'Just ten. Carry on if you want to.', 15]
      ], 'You read ten pages of {book}.', { page: true }),
      q('story-2', 'Reach a quarter', 45, 'bored tired', 'Your current book', [
        ['Recap', 'Say in one breath what has happened so far.'],
        ['Read', 'Phone away. Read until a quarter of the book is behind you.', 40]
      ], 'You are a quarter of the way through your book.', { page: true }),
      q('story-3', 'Reach halfway', 45, 'bored tired', 'Your current book', [
        ['Pick a favourite', 'Who is your favourite character so far, and why?'],
        ['Read', 'Read to the middle.', 40]
      ], 'You reached the middle of your book.', { page: true }),
      q('story-4', 'Reach three quarters', 45, 'bored tired curious', 'Your current book', [
        ['Predict', 'Guess the ending out loud. Check later.'],
        ['Read', 'Read to the three-quarter mark.', 40]
      ], 'Three quarters of your book are done.', { page: true }),
      q('story-5', 'Finish the book', 90, 'tired curious', 'A free evening', [
        ['Clear the evening', 'Phone on silent, in another room.'],
        ['To the last page', 'See it through.', 60],
        ['Sit with it', 'Close the book and think about the ending for a minute.']
      ], 'You finished a whole book.'),
      q('story-6', 'Start the next one', 20, 'bored curious', 'The next book', [
        ['Choose', 'The next in the series, or the one you keep looking at.'],
        ['Chapter one', 'Read the first chapter before the spark fades.', 15]
      ], 'You began a new book.', { page: true }),
      q('story-7', 'Finish the series', 120, 'tired curious', 'The last book', [
        ['Make it special', 'Pick a place you love. Outside if the day allows.'],
        ['The last pages', 'Take your time with them.', 90]
      ], 'You finished the whole series.')
    ],
    practice: [
      q('story-half', 'Half an hour of {book}', 30, 'bored tired', '{book}', [
        ['Phone away', 'Another room.'],
        ['Read', 'Read until the chapter ends.', 30]
      ], 'You spent half an hour inside a book.', { page: true }),
      q('story-outside', 'Read one chapter outside', 45, 'restless bored', 'A book and a bench', [
        ['Go out', 'Balcony, park or the beach. Phone stays in your bag.'],
        ['One chapter', 'Look up at the end and notice where you are.', 30]
      ], 'You read a chapter out in the open.', { page: true }),
      q('story-hunt', 'Hunt for your next book', 60, 'curious restless', 'A library or bookshop', [
        ['Go', 'Visit a library or bookshop near you.'],
        ['Three first pages', 'Read the first page of three very different books.'],
        ['Pick one', 'Write its title down, or take it home.']
      ], 'You went hunting for your next book.')
    ]
  },
  {
    id: 'magic', name: 'Magic', place: 'Magic Reef', art: 'magic', dream: 'Amaze myself with five tricks', media: 'video',
    lessons: [
      q('magic-4', 'Make a coin vanish', 15, 'bored curious creative', 'One coin and a mirror', [
        ['Hold', 'Hold the coin by its edges between your left thumb and fingers.'],
        ['Cover', 'Your right hand reaches in as if to take it, hiding it for a moment.'],
        ['Drop', 'Let the coin fall secretly onto your left fingers as the right hand closes on nothing.'],
        ['Sell it', 'Move the right hand away and watch it. Open it: empty.'],
        ['Mirror practice', 'Take the coin for real, then fake it, until both look the same.', 6]
      ], 'You made a coin disappear.'),
      q('magic-1', 'The Key Card', 15, 'bored curious', 'A deck of cards', [
        ['Peek', 'Shuffle, and secretly look at the bottom card. That is your key.'],
        ['Choose', 'A card is taken from the middle, remembered, and placed on top.'],
        ['Cut', 'Cut the deck and complete the cut.'],
        ['Reveal', 'Deal face up. The card right after your key is the chosen one.'],
        ['Run it', 'Do it three times, with a bit of drama.', 5]
      ], 'You learned to find a hidden card.'),
      q('magic-2', 'The 21 Cards', 15, 'bored curious tired', '21 playing cards', [
        ['Deal', 'Deal face up into 3 columns, one row at a time.'],
        ['Choose', 'Think of a card and point to its column.'],
        ['Gather', 'Stack the columns with that one in the MIDDLE. Turn the pile face down.'],
        ['Three times', 'Deal and gather 3 times in total.'],
        ['The 11th', 'The chosen card is now the 11th from the top.']
      ], 'You learned the 21-card trick.'),
      q('magic-3', 'The jumping rubber band', 15, 'bored restless', 'A rubber band', [
        ['Set', 'Band around your index and middle fingers. Show the back of your hand.'],
        ['Load', 'Palm towards you, stretch the band with your other hand.'],
        ['Fist', 'Close your hand and slip all four fingertips inside the band.'],
        ['Jump', 'Open your hand. The band leaps to your ring and little fingers.']
      ], 'You made a rubber band jump.'),
      q('magic-5', 'The prediction', 15, 'curious creative', 'A deck, paper and pen', [
        ['Know the top', 'Secretly see the top card and write its name on folded paper.'],
        ['Cut', 'Ask for a cut. The top part goes on the table.'],
        ['Mark', 'Lay the other part across it, "to mark the spot".'],
        ['Talk', 'Chat for a few seconds so everyone forgets which was which.'],
        ['Open', 'Lift the crossed part, take the top card of the pile underneath, then open your prediction.']
      ], 'You predicted a card.'),
      q('magic-6', 'Your five-trick show', 45, 'creative restless', 'Coin, deck, rubber band', [
        ['Order', 'Choose an order, saving your best for last.'],
        ['Rehearse', 'Run all five from memory.', 20],
        ['Film it', 'Perform to the camera as if to a room.', 8]
      ], 'You performed a five-trick show.', { record: true })
    ],
    practice: [
      q('magic-mirror', 'Polish one trick', 15, 'bored restless', 'A trick you know', [
        ['Pick one', 'The one that feels clumsiest.'],
        ['Ten times', 'In the mirror. Watch what your hands give away.', 10]
      ], 'You polished a trick.', { after: 'any' }),
      q('magic-book', 'Find a magic book', 60, 'curious restless', 'A library or bookshop', [
        ['Look', 'Classics to ask for: "Mark Wilson’s Complete Course in Magic" or "The Royal Road to Card Magic".'],
        ['Browse', 'Read one trick that catches your eye.']
      ], 'You went looking for new secrets.')
    ]
  },
  {
    id: 'watercolour', name: 'Watercolour', place: 'Watercolour Bay', art: 'beach', dream: 'Paint the sea the way I see it', media: 'photo',
    lessons: [
      q('water-1', 'Your first watercolour', 20, 'creative bored tired', 'Paints, a brush, thick paper, water, tape, a cloth', [
        ['Tape it down', 'Tape the paper edges to a table or board.'],
        ['Sky', 'Wet the top third with clean water, then touch in blue and let it spread.'],
        ['Sea', 'Under it, pull long strokes of darker blue. Leave a few white gaps for light.'],
        ['Sand', 'Once the sea stops shining, paint warm yellow-brown below it.'],
        ['Peel', 'Let it dry, then peel the tape. It does not need to be good.', 5]
      ], 'You painted your first watercolour.', { taste: true, photo: true }),
      q('water-2', 'The smooth wash', 20, 'creative tired', 'Paints, brush, paper', [
        ['Mix plenty', 'Mix more colour than you think you need.'],
        ['Tilt', 'Raise the top of the paper a little.'],
        ['Stripe by stripe', 'Paint a stripe, then catch its wet edge with the next one.'],
        ['Fade it', 'Do a second square, adding water each stripe so it fades.']
      ], 'You learned to paint a smooth wash.', { photo: true }),
      q('water-3', 'Clouds that bloom', 20, 'creative curious', 'Paints, brush, paper, a tissue', [
        ['Wet the sky', 'Cover the paper with clean water until it has a soft shine.'],
        ['Blue around', 'Drop in blue, leaving white shapes.'],
        ['Lift', 'Dab with a tissue to make soft clouds.'],
        ['Shade', 'Touch a little grey under each cloud.']
      ], 'You painted your first clouds.', { photo: true }),
      q('water-4', 'Paint the fort from the beach', 45, 'restless creative', 'Paint kit, Carcavelos beach', [
        ['Settle', 'Sit on the sand facing the São Julião fort.'],
        ['Three shapes', 'Lightly pencil the horizon, the fort and the shore. Nothing more.'],
        ['Light first', 'Paint sky and sea pale. Darken later.', 20],
        ['Details last', 'A few dark strokes for walls, windows and the lighthouse.', 10],
        ['Date it', 'Write the date on the back.']
      ], 'You painted the sea at Carcavelos.', { photo: true }),
      q('water-5', 'Five tiny skies', 30, 'creative bored', 'Paint kit, a window', [
        ['Five boxes', 'Draw five small rectangles.'],
        ['One sky each', 'Look outside and paint what the sky is doing. Then imagine four more.', 25]
      ], 'You painted five skies.', { photo: true }),
      q('water-6', 'A corner of the park', 45, 'restless creative', 'Paint kit, Quinta da Alagoa', [
        ['Choose a view', 'Find a bench by the water.'],
        ['Big greens', 'Paint the large shapes of trees first.', 20],
        ['Reflections', 'Pull the colours straight down into the water.', 10]
      ], 'You painted a corner of Quinta da Alagoa.', { photo: true })
    ],
    practice: [
      q('water-desk', 'Paint what is on your table', 20, 'creative tired bored', 'Paint kit', [
        ['One object', 'A cup, a fruit, your wallet.'],
        ['Look longer than you paint', 'Notice the lightest and darkest spots.', 15]
      ], 'You painted something ordinary and looked closely.', { photo: true, after: 'water-1' })
    ]
  },
  {
    id: 'sewing', name: 'Sewing', place: 'Stitch Isle', art: 'sewing', dream: 'Make things I love to use', media: 'photo',
    lessons: [
      q('sew-1', 'Befriend your machine', 15, 'bored curious creative', 'Sewing machine and its manual', [
        ['Bobbin', 'Wind a bobbin, following the manual.'],
        ['Thread', 'Thread the machine, slowly.'],
        ['Stitch', 'Sew a few lines on a scrap.']
      ], 'You threaded your sewing machine.'),
      q('sew-2', 'Straight lines', 15, 'creative bored', 'Scrap fabric and a ruler', [
        ['Draw', 'Draw lines 1 cm from the edge.'],
        ['Guide', 'Guide the fabric and let the machine pull it.'],
        ['Five lines', 'Sew five. Keep the best and worst.', 8]
      ], 'You sewed straight lines.', { photo: true }),
      q('sew-3', 'Corners and backstitch', 15, 'creative bored', 'Scrap fabric', [
        ['Lock it', 'Backstitch at the start and end of a seam.'],
        ['Turn', 'At a corner: needle down, lift the foot, turn, lower the foot.'],
        ['Square', 'Sew a whole square.', 8]
      ], 'You learned to turn a sharp corner.'),
      q('sew-4', 'Make your wallet pattern', 30, 'creative curious', 'Paper, ruler, scissors', [
        ['Draw', 'Draw the four pieces in the picture, at full size.'],
        ['Cut', 'Cut them out in paper.'],
        ['Check', 'Fold the paper and check your cards and notes fit.']
      ], 'You made the pattern for your wallet.', { diagram: 'art/wallet.svg' }),
      q('sew-5', 'Choose and cut fabric', 45, 'creative restless', 'Cotton, old jeans or a shirt', [
        ['Choose', 'One fabric for outside, one for lining.'],
        ['Press', 'Iron it flat.'],
        ['Cut', 'Pin the pattern and cut all four pieces.']
      ], 'You cut the fabric for your wallet.', { photo: true, diagram: 'art/wallet.svg' }),
      q('sew-6', 'Hems and pockets', 45, 'creative', 'Your pieces, machine, iron', [
        ['Hems', 'Outside and lining: fold one long edge 1 cm to the wrong side, press, stitch.'],
        ['Pockets', 'Fold each pocket in half (11 × 5.5 cm), press, stitch near the fold.'],
        ['Place', 'Lining right side up, hem on top. A pocket in each bottom corner, raw edges matching.'],
        ['Fix', 'Stitch down the inner side edge of each pocket.']
      ], 'Your wallet has pockets.', { photo: true }),
      q('sew-7', 'Finish your wallet', 45, 'creative restless', 'Your pieces and machine', [
        ['Sandwich', 'Lay outside on lining, right sides together, both hems at the top. Pin.'],
        ['Sew three sides', 'Sides and bottom with a 1 cm seam. Leave the top open.'],
        ['Turn', 'Trim the corners, turn it right side out through the top, press.'],
        ['Fold', 'Fold it in half. Your first treasure.']
      ], 'You sewed your own wallet.', { photo: true })
    ],
    practice: [
      q('sew-practice', 'Stitch something playful', 15, 'creative bored', 'Scraps', [
        ['Play', 'Curves, zigzags or your initials.', 12]
      ], 'You practised your stitching.', { photo: true, after: 'sew-1' }),
      q('sew-fix', 'Rescue something you own', 45, 'creative restless', 'Something that needs care', [
        ['Choose', 'A loose seam, a long hem, a tired bag.'],
        ['Mend', 'Fix it, or make it yours.']
      ], 'You gave something a second life.', { photo: true })
    ]
  },
  {
    id: 'explore', name: 'Exploring', place: 'Compass Isle', art: 'walk', dream: 'Collect stories from the real world', media: 'photo',
    lessons: [
      q('sea-beach', 'Walk to the end of the beach', 30, 'restless bored', 'Comfortable shoes', [
        ['Start', 'Begin at one end of Carcavelos beach, alone or with someone.'],
        ['Head for the fort', 'Walk towards São Julião da Barra.'],
        ['Find three things', 'A colour, a sound and something you have never noticed.'],
        ['One photo', 'Only one. Choose it well.']
      ], 'You walked the beach to the fort.', { photo: true }),
      q('sea-park', 'A quiet hour at Quinta da Alagoa', 45, 'tired restless', 'A book or a sketchbook', [
        ['Wander', 'Take one full turn around the park.'],
        ['Sit', 'Find a bench by the water and do nothing for five minutes.', 5],
        ['Keep one thing', 'Draw it, photograph it or remember it.']
      ], 'You spent an unhurried hour at Quinta da Alagoa.', { photo: true }),
      q('sea-1', 'A street you have never taken', 30, 'bored restless curious', 'Just yourself', [
        ['Turn', 'Turn where you usually go straight.'],
        ['Look up', 'Find a tile, a door or a garden worth remembering.'],
        ['Home another way', 'Come back by a different street.']
      ], 'You discovered a new street.', { photo: true }),
      q('sea-2', 'Scout a public piano', 60, 'restless curious', 'A bit of detective work', [
        ['Ask', 'Think of stations, shopping centres, libraries and cultural centres.'],
        ['Go and look', 'Find one. No need to play yet.'],
        ['Mark it', 'Note where it is. You will be back.']
      ], 'You found a public piano.', { photo: true }),
      q('sea-3', 'Step into a library', 60, 'curious tired', 'An ID for a card', [
        ['Go', 'Visit your nearest Cascais or Oeiras library.'],
        ['Ask', 'Ask how to get a card.'],
        ['Drift', 'Wander a section you would never pick.']
      ], 'You explored a library.'),
      q('sea-cascais', 'Train to Boca do Inferno', 150, 'restless', 'A train ticket, check the weather', [
        ['Train', 'Take the line to Cascais and sit on the sea side.'],
        ['Walk', 'Follow the coast to Boca do Inferno. Stay behind the barriers.'],
        ['Listen', 'Close your eyes and listen to the waves in the rock.'],
        ['Treat', 'Stop for something good on the way back.']
      ], 'You took the train along the sea to Boca do Inferno.', { photo: true }),
      q('sea-4', 'One painting, one story', 120, 'curious', 'Check opening times first', [
        ['Visit', 'Try Casa das Histórias Paula Rego in Cascais.'],
        ['Choose one', 'Stand in front of a single work for five minutes.', 5],
        ['Find its story', 'Read about it, then tell it in your own words.']
      ], 'You learned the story behind a painting.', { photo: true }),
      q('sea-5', 'Try something for the first time', 60, 'restless bored creative', 'An open mind', [
        ['Choose', 'A food, a class, a sport or a place. Small counts.'],
        ['Do it', 'Stay with it long enough to have an opinion.'],
        ['Verdict', 'Would you do it again?']
      ], 'You tried something for the very first time.', { photo: true })
    ],
    practice: [
      q('sea-window', 'Do nothing for ten minutes', 10, 'tired bored', 'A window', [
        ['Sit', 'No phone, no music.'],
        ['Drift', 'Look out and let your mind wander.', 10]
      ], 'You let your mind wander.'),
      q('sea-sunset', 'Chase the sunset', 45, 'restless tired', 'A jacket', [
        ['Pick a spot', 'Somewhere facing west along the seafront.'],
        ['Stay', 'Wait until the colours go.', 20]
      ], 'You watched the sun go down over the sea.', { photo: true }),
      q('sea-alentejo', 'Alentejo Day: no Wi-Fi', 180, 'bored', 'Tell people who may need you', [
        ['Switch off', 'Wi-Fi and mobile data off for the day.'],
        ['Fill it', 'Books, walks, piano, sewing, naps.'],
        ['Notice', 'At night, think about where the day went.']
      ], 'You lived a whole day offline.')
    ]
  },
  { id: 'curiosity', name: 'Curiosity', place: 'Lookout Isle', art: 'curious', dream: 'Always have something fascinating to tell', media: 'photo', lessons: [], practice: [] }
];

// [id, title, the story]
const FACTS = [
  ['jellyfish', 'The jellyfish that grows young again', 'Turritopsis dohrnii, a tiny jellyfish, can turn from an adult back into its baby form, a polyp, when it is injured or stressed, and then grow up all over again.'],
  ['octopus', 'Three hearts and blue blood', 'An octopus has three hearts. Its blood is blue because it carries oxygen with copper, where ours uses iron.'],
  ['venus', 'A day longer than a year', 'Venus spins so slowly that one turn takes about 243 Earth days, while a trip around the Sun takes about 225. Its day is longer than its year.'],
  ['cleopatra', 'Cleopatra and the Moon', 'Cleopatra lived closer in time to the first Moon landing than to the building of the Great Pyramid of Giza.'],
  ['oxford', 'Older than the Aztec capital', 'People were already teaching at Oxford more than 200 years before the Aztecs founded their capital, Tenochtitlan, in 1325.'],
  ['bookshop', 'The oldest bookshop', 'Livraria Bertrand, now in Chiado, Lisbon, opened in 1732. Guinness lists it as the oldest bookshop in the world still trading.'],
  ['carlos', 'The king who studied the sea', 'King Carlos I of Portugal was a keen painter and led scientific expeditions to study the ocean, many of them off the coast of Cascais.'],
  ['wine', 'The wine of Carcavelos', 'Carcavelos gives its name to a rare fortified wine, made in one of the smallest wine regions in Portugal.'],
  ['quake', 'The morning that shook Europe', 'On 1 November 1755 an earthquake, a tsunami and fires destroyed much of Lisbon. It shook how Europe’s thinkers saw the world, and Voltaire wrote about it in Candide.'],
  ['sharks', 'Sharks are older than trees', 'The earliest traces of sharks are around 450 million years old. The first trees appeared tens of millions of years later.'],
  ['wombat', 'Square droppings', 'Wombats produce cube-shaped droppings. The shape is formed inside their intestines.'],
  ['berries', 'A banana is a berry', 'To a botanist a banana is a berry, but a strawberry is not.'],
  ['sunlight', 'Old sunshine', 'The sunlight on your skin left the Sun about eight minutes and twenty seconds ago.'],
  ['eiffel', 'A tower that grows', 'On hot days the iron of the Eiffel Tower expands, and the tower can grow about 15 centimetres taller.'],
  ['moon', 'The Moon is leaving', 'The Moon moves about 3.8 centimetres further from Earth every year, roughly as fast as your fingernails grow.'],
  ['tardigrade', 'The toughest little animal', 'In 2007 tardigrades, animals smaller than a grain of rice, were exposed to open space. Some survived and later had young.'],
  ['flamingo', 'A flamboyance', 'A group of flamingos is called a flamboyance.'],
  ['piano', 'Tonnes inside a piano', 'A piano has 88 keys and more than 200 strings, which together pull with a force of many tonnes.']
];
