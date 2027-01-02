# Set Sail

Choose your own goals, put what you want to learn on each one's board, film your tries,
and watch yourself grow.

**Open it:** https://inessousa11.github.io/set-sail/

## On your iPhone
Open the address in **Safari**, tap **Share**, then **Add to Home Screen**.

## Your data
Your goals, boards, journal, books, videos and photos stay on your phone and are not uploaded.
To find a book's cover and the kind of story it is, its title and author are looked up on openlibrary.org.
A video link you save is only opened when you tap it.
The backup (in **You**) holds your goals, boards, journal and books, not the videos, so keep
the originals in Photos.

## The files
- `content.js`: the ready-made goals, their optional ideas and the facts.
  Keep each `id` as it is: progress is remembered by it.
- `voyages.js`: the step-by-step ways to a big aim, their sources and their badges.
- `app.js`: the screens. `store.js`: saving. `film.js`: your memory films.
- `map.js`: the sea map. `covers.js`: book covers from Open Library.
- `icons.js` and `icons/`: a picture for any goal, from open emoji sets (see `icons/NOTICE.txt`).
- `appicons.js`: the icons of the goals. The home screen lays them out like a phone does, and Book Island
  is a widget there: your reading streak, the book you last picked up (press it to carry on) with the
  pages left to finish it, and the pages left to read today (press that line to note your page).
- `homescreen.js`: hold an icon or widget to rename it, turn the reading widget into an icon or back, or
  drag it to a new place. A red badge shows while today's pages are not read.
- `kitchen.js`: the Cooking app (a goal named Cooking or Cozinha opens it): kinds of food and occasions,
  a search, favourites, your own recipes with photos, a recipe view to cook from and a shopping list.
  Photos and who took them: `art/food/CREDITS.md`.
- `bookshelf.js`: your shelves (Currently reading, Next up, Finished) with search and filters for genre, author and the stars you gave, a bottom bar (shelves, saved passages, log in the middle, add, stats), your post-it colours and what each means (your usual ones, or a book's own), a reading streak at the top of Stats, today's pages against your goal, a calendar painted by pages read with each day's covers, the whole year as one field of squares, what your reading says about you, daily and yearly goals, and a finish date for what you are reading; covers face you, and pressing a book takes it off the shelf. `art/`: the drawings.

Changes pushed to the `main` branch go live within a few minutes.
Keep the same address, or the app would start empty.

## Try it on the computer
Run `python -m http.server` in this folder and open http://localhost:8000.
(Opening `index.html` directly also works, except that the pictures for goals cannot load.)
