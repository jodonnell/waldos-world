/*
 * All that Waldo says. Jacob has approved it, and will say it himself later: show
 * him any new line first.
 */

import type { Member } from "./crew"

/** Said in this order. */
export const SCRIPT = {
  intro: [
    "HIT IT GUYS!",
    "My band friends wanted to come over and play for us. They think I'm awesome.",
    "Okay so you're a guy. You're pretty weak physically, your muscles are small.",
    "And you have a gun.",
    "And you're in... the FOREST OF DEATH.",
    "It's three trees but it's a really big forest.",
  ],
  // Whom he has hired. Jacob has approved these.
  band: [
    "That's Nash. He thinks he's famous.",
    "That's Dot. Those are her mom's pots.",
    "Winnie takes REAL lessons. She tells EVERYBODY.",
    "That's Gus. His mom made him come.",
    "Mo and Flo are twins. One's early and one's late.",
    "And that's Tiny. ...He's really.. Tiny.",
  ],
  artists: [
    "And my friends are also ARTISTS. They're drawing this RIGHT NOW.",
    "Dash gives everybody giant eyes.",
    "Morgan only draws shapes. Nobody knows why.",
    "Juno draws stuff so real it's creepy.",
    "And that's Benji. ...Don't look at Benji's.",
  ],
  oscar: ["That's Oscar. He does the sounds. With his MOUTH."],
  lava: [
    "And there's lava. Don't touch it. It's lava. And it's really really hot.",
  ],
  goons: ["And then bad guys come. Like a hundred. Like two."],
  lake: ["Okay NOW it's a whole LAKE of lava and there's no way across."],
  rocks: [
    "Fine. There's some like floating rocks or whatever. You're welcome.",
  ],
  moreGoons: ["And another bad guy and he's the strong one."],
  babyLava: ["Aww, look. Baby lava. You can totally jump that."],
  wider: ["Nope! It's WIDER!"],
  crossed: [
    "Dashing doesn't count. I'm letting you have it, but it doesn't count.",
  ],
  quiet: ["And then nothing happened and it was safe. The end."],
  // Drafts, which Jacob hasn't seen yet.
  bird: ["That bird hates you. I don't know why. It just does."],
  skates: ["Okay but it has ROLLER SKATES."],
  crash: ["It's still learning."],
  stripes: ["And its stripes come OFF. And they're KNIVES."],
  bald: ["Don't LOOK at it. It's naked."],
  tiger: ["PSYCH. It's a TIGER."],
  // Drafts, which Jacob has read but not said yes to yet.
  anime: ["DASH. Why does it have HAIR."],
  real: ["Whoa. Juno. ...Juno, are you okay?"],
  // Drafts for Morgan's.
  abstract: ["MORGAN. Just draw it NORMAL."],
  normal: ["Finally! A normal tiger."],
  rug: ["Morgan. That's not a tiger. That's a RUG."],
  iSaid: ["I SAID a tiger, Morgan!"],
  floor: ["Fine. The floor is LAVA. I just decided."],
  yourself: ["NOT YOURSELF! The other guy!"],
  atLast: ["Oh, NOW you do it right."],
  // Drafts for Morgan's other tiger.
  front: ["The head goes on the FRONT!"],
  holes: ["It's full of HOLES! No wonder. I'm coloring them in."],
  colored: ["HEY! I JUST colored that!"],
  twoOfThem: ["Fine. TWO of them."],
  // Drafts for Benji's, which Jacob has seen in the lab.
  weird: ["BENJI. NO. What is WRONG with you."],
  eaten: ["Fine. It EATS you. The end."],
  inside: ["...why can I still hear shooting?"],
  gary: ["WHO is GARY."],
  mum: ["He lives there with his MUM?!"],
  // Drafts for Benji's other tiger.
  lodgers: ["WHO is living in there?!"],
  // The second is Benji, as Jacob wants it.
  under: [
    "Don't run UNDER it! That's CHEATING!",
    "WALDO THAT'S NOT FAIR!",
    "SHUT UP BENJI!",
  ],
  timber: ["It's just lying down. It's TIRED."],
  moreLegs: ["MORE LEGS! On TOP! Now it CAN'T fall over!"],
  over: ["See? Still standing. That's how it WALKS."],
  // Drafts for the last one, which all four kids draw at once.
  all: ["ALL of you! DRAW! On the SAME tiger! GO GO GO!"],
  grabbing: ["Hey. HEY! No GRABBING!"],
  whole: ["Who said ONE of you gets the WHOLE tiger?!"],
  rubOut: ["Fine! I'll just RUB YOU OUT!"],
  rubbedOut: ["NOT THE TIGER! Who put a tiger there?!"],
  bigger: ["It doesn't fit on the page! ...BIGGER!"],
  broke: ["...You broke it."],
  fridge: ["...Okay. THAT one's going on the fridge."],
  // Drafts for another last one, in which they fight over the page.
  last: ["The LAST one! Everybody draw! ALL of you! NOW!"],
  share: ["No LINES! It's ONE tiger! SHARE!"],
  shoes: ["Benji. Claws. Not SHOES."],
  mine: ["Give me that. This bit is MINE. KEEP OUT!"],
  exempt: ["Not YOU, tiger! YOU can come in!"],
  greedy: ["Then I'll make it BIGGER!"],
  scissors: ["Who gave them SCISSORS?!"],
  signed: ["...Okay. It's good. I'm signing it."],
  // Drafts for a third last one, on a sheet that is folded.
  peeking: ["EVERYBODY draw it! At once! NO PEEKING!"],
  touching: ["YES! A whole TIGER! NOBODY TOUCH IT!"],
  stapling: ["STOP SWITCHING! I'm STAPLING it!"],
  ripping: ["I said FOLD, not RIP!"],
  paper: ["FINE! Get the BIG paper!"],
  decide: ["Is it a tiger? Is it a SHOE? DECIDE!"],
  goodPaper: ["...That was my GOOD paper."],
  // The second level: the moon. That gravity goes is Jacob's own.
  moon: [
    "Okay so this is the MOON. My dad owns it.",
    "He's not home. He's on a rocket. He's really busy.",
    "And there's not a lot of gravity so you jump SUPER high. You're welcome.",
  ],
  bowls: ["Those are MOON bad guys. The fishbowls are so they can breathe."],
  tooGood: ["Okay, that's too high. You're jumping too GOOD."],
  noGravity: ["NO MORE GRAVITY!"],
  forever: ["Ha! Now you just go UP. Forever. That's your life now."],
  jellies: ["Those are moon jellies. They're jellyfish but they're MOON."],
  dad: [
    "Wait. Is that my DAD? DAD! DAD! LOOK! I MADE A GAME!",
    "...He was going really fast.",
  ],
  earth: ["Whoa. That's the EARTH. My house is on that."],
  gravityBack: ["Okay I'm bored. GRAVITY'S BACK!"],
  landed: ["See? THAT'S why you don't jump."],
  mansion: ["That's our moon house. It has forty bathrooms."],
  // Drafts for the house, which Jacob hasn't seen yet.
  houseUp: ["HEY! Sit DOWN! You're a HOUSE!"],
  bathrooms: ["Uh oh. That's all forty bathrooms."],
  ceiling: ["Okay the CEILING'S the floor now!"],
  onHead: ["Not the HOUSE! Who drops a HOUSE?!"],
  floorAgain: ["Fine! The FLOOR'S the floor!"],
  nobodyGets: ["That's IT. NOBODY gets gravity."],
  gold: ["Careful! That toilet is REAL GOLD!"],
  goIn: ["...It sat down. I think you can go in."],
  nobody: [
    "...Nobody's home. I TOLD you. He's busy.",
    "The next page isn't done yet. You can go again if you want.",
  ],
  won: [
    "That was the baby one.",
    "The real one's on the next page and it's way bigger.",
    "...You can go again if you want. I don't care.",
  ],
} as const

const [nash, dot, winnie, gus, twins, tiny] = SCRIPT.band
const [artists, dash, morgan, juno, benji] = SCRIPT.artists
/** Whom he introduces with which line, in this order. */
export const KIDS: readonly Readonly<{
  text: string
  who: readonly Member[]
}>[] = [
  { text: nash, who: ["nash"] },
  { text: dot, who: ["dot"] },
  { text: winnie, who: ["winnie"] },
  { text: gus, who: ["gus"] },
  { text: twins, who: ["mo", "flo"] },
  { text: tiny, who: ["tiny"] },
  { text: artists, who: ["dash", "morgan", "juno", "benji"] },
  { text: dash, who: ["dash"] },
  { text: morgan, who: ["morgan"] },
  { text: juno, who: ["juno"] },
  { text: benji, who: ["benji"] },
  { text: SCRIPT.oscar[0], who: ["oscar"] },
]

/** The one line that isn't Waldo's. */
export const isBenji = (text: string): boolean => text === SCRIPT.under[1]

/** Whose faces are shown while it is said. */
export const facesOf = (text: string): readonly Member[] =>
  isBenji(text)
    ? ["benji"]
    : (KIDS.find((each) => each.text === text)?.who ?? [])

/** What the anime tiger yells, one after the other. Drafts, too. */
export const ATTACK = ["ULTIMATE", "TIGER", "FOREVER", "BEEEEAM!!!"] as const

/** One of these at a time, in turn. */
export const REMARKS = {
  dead: [
    "You're dead. That's it. ...Okay FINE, you can go again.",
    "Dead. I didn't even do anything that time.",
    "Do you want me to make it easier? Too bad.",
    "My cousin beat this and he's five.",
    'You have to say "I died" or it doesn\'t count.',
    "My dad could buy your dad.",
  ],
  burnt: ["It's LAVA. I SAID it was lava.", "Your butt's on fire."],
  idle: [
    "Are you gonna go or what.",
    "KEVIN. That is NOT the note.",
    "That's my band. I bought them.",
    "Hello? It's still your turn.",
    "You're all fired. Okay, you're un-fired. Keep going.",
    "I'm gonna get a snack. Don't touch my notebook.",
  ],
} as const

/** What a line's recording is called. One that is worded anew has none any more. */
export const nameOf = (text: string): string =>
  text
    .toLowerCase()
    .replaceAll("'", "")
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "")
    .slice(0, 60)
