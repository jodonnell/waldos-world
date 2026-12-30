# The cast

Waldo is absurdly rich, and hires other kids to make his game live while you play it. He makes it all up as he goes, so
they learn on the job: that is why everything starts bad and gets awesome. He says that they are his friends and came
because he is awesome. He bought them.

This is our reference: the player is never shown it. New art, sounds and music should come from one of these kids. Even
once they are great, they are still kids. **Names and personalities are drafts until Jacob has approved them.**

## In charge

| Who         | Is                                                                                                         |
| ----------- | ---------------------------------------------------------------------------------------------------------- |
| **Waldo**   | Never seen. Narrates, changes his mind, and blames whoever is nearest. Needs you to think that he is cool. |
| **His dad** | Never seen either. The richest man there is, made up: owns the moon, is always on a rocket, never home.    |

## How they get better

Each of them has a level, from 1 to 10, and learns from one thing that you do. The game tells you so at the top right. The
band plays better, what the artists draw goes from a pencil sketch to crayons to the real thing, and Oscar gets a studio.
The better an artist is, the more they grab.
That goes for your gun too: each of the four draws you another one, with its own shots. How much it takes is in `src/sim/crew.ts`.

| Who        | Learns from                                          |
| ---------- | ---------------------------------------------------- |
| **Nash**   | Bad guys that go down: each one is a cheer for him   |
| **Dot**    | Shooting: it is a beat                               |
| **Winnie** | Hits, from the third in a row on: no mistakes        |
| **Gus**    | Getting further, as it is over sooner                |
| **Mo**     | Jumping                                              |
| **Flo**    | Dashing: she waits for nobody                        |
| **Tiny**   | Hitting whoever is large                             |
| **Dash**   | Close calls: every hero has them                     |
| **Morgan** | Shots that miss. "You wouldn't get it."              |
| **Juno**   | You holding still, as for a portrait                 |
| **Benji**  | Ducking, and falling into lava. He was worried       |
| **Oscar**  | The noises that the bad guys make, as he copies them |

## The band

How each plays is in `src/sound/band/kids.ts`.

By the end of the forest it gets truly beautiful: from Morgan's or Benji's large tigers on, they play the same "nyah nyah"
slowly, as an orchestra. It starts with only a piano, more join in for the next tiger, and all of them play for the last one.
When it is won, the piano is left. It is in `src/sound/orchestra/`.

| Who        | Plays                  | Is                                                                | Goes wrong by                                       | Once good                           |
| ---------- | ---------------------- | ----------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------- |
| **Nash**   | Lead kazoo             | Sure that he is a star. Never notices that it was the wrong note. | A little late, off key, and loud. Takes the longest | Slides into notes like a crooner    |
| **Dot**    | Pots, and the lid      | Can't sit still. Brought her mom's whole kitchen.                 | Rushing. Always                                     | A groove that carries all of them   |
| **Winnie** | Toy piano              | Takes real lessons, and tells everybody.                          | Hitting the key next to it. Hardly ever late        | Runs up into each part, to show off |
| **Gus**    | Recorder               | Was made to come. Would rather be at home.                        | Coming in late, and squeaking                       | Answers Nash, and sounds pretty     |
| **Mo**     | Second kazoo           | Flo's twin. Waits to hear what the others do.                     | Being late                                          | Close harmony with Flo              |
| **Flo**    | Third kazoo            | Mo's twin. Waits for nobody.                                      | Being early                                         | Close harmony with Mo               |
| **Tiny**   | Low kazoo, as the bass | The biggest, and hardly says a word.                              | Joining in late, and dragging                       | Walks under it all like a real bass |

## The artists

They don't agree on what anything looks like, and each is sure that theirs is best. Waldo starts the tiger as a scribble,
and each time it is beaten, the next of them grabs it, and it fights in another way. Dash and Juno are first. Then come
Morgan and Benji, whose tigers are as large as the page: each has several, and one of them comes in each game. For the end,
Waldo has all four of them draw one tiger at once. They fight over it, in one of several ways, and the music goes along
with whoever is winning. The pictures of the tigers come from `scripts/tigers/` and `scripts/duels/`.

Everything else is up for grabs, too: the other bad guys, what they throw, the trees, the grass, the clouds and each of
Waldo's doodles. Waldo starts it, and then whoever happens to grab it draws it over, again and again. Each thing keeps its own
time, so that two of the same are hardly ever by the same kid. Those pictures come from `scripts/drawings/`, which has each
of them in all four styles.

| Who        | Draws          | Is                                                                     | Style                                                     |
| ---------- | -------------- | ---------------------------------------------------------------------- | --------------------------------------------------------- |
| **Dash**   | Anime          | Has seen every episode of everything. Every monster has a tragic past. | Huge shiny eyes, spiky hair, hard shadows                 |
| **Morgan** | Abstract       | Wears black. "You wouldn't get it."                                    | Circles, triangles and blocks, a few flat colors          |
| **Juno**   | Photorealistic | Eight years old and freakishly good. Nobody talks about it.            | Real fur, wet eyes, sunlight                              |
| **Benji**  | Weird          | The sweetest, quietest kid. Nobody knows where this comes from.        | Eyes, hands, teeth and shoes where there shouldn't be any |

## Sound

| Who       | Makes                    | Is                                      | Starts with                    | Once good                 |
| --------- | ------------------------ | --------------------------------------- | ------------------------------ | ------------------------- |
| **Oscar** | All of the sound effects | Can't stop making noises with his mouth | "Pew pew" and "pkhhh" by mouth | Things from a real studio |
