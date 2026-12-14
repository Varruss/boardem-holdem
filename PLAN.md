# Project Plan

<!-- Claude keeps this file current; see "Keeping PLAN.md" in CLAUDE.md. -->

## The App

**Board'em Hold'em** (Jonas's name, 2026-11-15; it was Card Clash until then, and the web address and Firebase project still use the old name). A single-player strategy card game in the browser: poker played on a Scrabble-style board. Jonas and a computer opponent take turns placing playing cards on a shared grid. Lines of cards form poker hands, number cards deal damage, face cards give power-ups, and Jokers are wild. **Gold is health**, and it's also what you spend on Jokers in the shop after each win.

Jonas likes playing games and wanted something semi-unique. Jonas liked the style of Balatro but didn't want a knock-off of it, so the twist is the shared board: you build off the opponent's cards, block their lines, and steal their half-built hands.

**End goal:** a full run of fights against computer opponents that get harder, with deckbuilding between fights (spend gold to add, remove, or upgrade cards), face-card power-ups, Jokers, and a boss. A classmate can play it from a link and give feedback. **Reached 2026-11-30**, with Jokers in place of card upgrades (Jonas found the upgrades not worth their gold): 9-fight runs, three bosses, a Joker shop after each win, a practice fight, and layouts for laptops and phones. Jonas, 2026-11-30: the app is "basically finished for now," and he'd love to keep working on it in the future.

## Done

- 2026-10-22: First playable fight: place number cards on a 7×7 board, each card takes its number in gold, a basic computer opponent plays back, and someone wins.
- 2026-10-23: Stage A, tried by Jonas: play 1–5 cards a turn in one straight line, red cards deal damage, black cards earn gold, 3 discards a game, each player has their own deck, 100 starting gold, on a 15×15 pixel-art board.
- 2026-10-23: Stage B, tried by Jonas: lines on the board score as poker hands (pair ×1.5 up to straight flush ×8), aces join the deck, the computer plays for hands, and the Play button names the hand before you play.
- 2026-10-24, tried by Jonas: the scoring math is shown (multiplier × cards played = total, for damage and gold), each player has a full 52-card deck with J/Q/K worth 10, and "How to play" stays closed once closed.
- 2026-10-24: Stage C, tried by Jonas: face cards only count as part of a pair or better (refused with a message otherwise); Jack turns gold into damage, Queen heals half the damage, King shields against the next hit; players can pass.
- 2026-10-25, tried by Jonas: a turns-left clock under each gold total ("about 10 turns", then "Final 2 turns!" and "Last turn!"). Jonas's first game ended by knockout before the clock mattered.
- 2026-10-25, tried by Jonas: balance. Lower multipliers, 200 starting gold, and a smarter computer that discards weak hands and blocks straight and flush setups. Jonas: "a lot closer and longer game."
- 2026-10-25, tried by Jonas: discarded cards shuffle back into your deck (no lost turns), and sudden death once both decks are empty (damage ×2, then ×3, growing each round).
- 2026-10-29, tried by Jonas: a guided first turn. A new game offers a walkthrough (Show me / Skip) that highlights the hand, then the board, then Play, steers beginners off lone face cards, and then explains what their first card did. A Tutorial button replays it.
- 2026-10-29: On laptops the whole game fits in the window: the gold and the hand stay in view, and the rules and messages scroll between them. Built at the end of the last session; Jonas has played with it but hasn't checked it on purpose yet.
- 2026-10-29, tried by Jonas: a gap between the header (title, Tutorial, New game) and the gold boxes, the same size as the gap between the two gold boxes. Jonas: "there is a clear gap above the gold boxes now."
- 2026-11-01, tried by Jonas: a Rules side panel replaces the How to play box. A Rules button slides it in from the right with short sections (taking a turn, damage and gold, poker hands with example cards and multipliers, face cards, discard/pass/the end). It closes with ✕, Escape or a click outside, and the game is untouched. Jonas found Flush and closed it with the picked card still picked.
- 2026-11-01, tried by Jonas on 2026-11-02: two-player pass-and-play. New game asks vs Computer or 2 players; the hand shown is whoever's turn it is; between turns the cards are face down until the next player taps "I'm Player 2: show my cards"; messages, gold labels and the winner use Player 1 / Player 2. A page test plays Player 1's first turn through the hand-off. Jonas: "everything works", and Jonas especially liked the step where each player confirms before their cards show.
- 2026-11-02, tried by Jonas: hosted at https://card-clash-cs124.netlify.app. `npm run deploy` runs the tests, builds, and publishes. Jonas opened it on a phone and played.
- 2026-11-02, tried by Jonas: Stage D step 1, a run of 3 fights against the computer. "Fight 1 of 3" above the gold; winning carries your gold and deck into the next fight (the computer starts at 200); a loss or tie ends the run; winning fight 3 wins it. Two-player games stay single fights. A dashed "Dev: win fight" button, only on the local dev server, skips to the end of a fight for testing.
- 2026-11-02, tried by Jonas: Stage D steps 2–5, the shop. After winning a fight, "Go to the shop" shows 4 random offers that each name a card: +5 value (25 gold), change suit (20), remove a low card (15), add a card (20). Buying costs gold and can't take you to 0; upgraded cards show a "+5" tag and count 5 more. "Start fight N" carries the new deck and gold into the fight. Jonas saw gold drop and a different shop on the second visit.
- 2026-11-02, tried by Jonas: a suit change lets you pick any card. The offer names the suit ("Change any card to ♥"); Buy opens a picker of your whole deck, and you pay only once you pick. Cards already that suit, or in another unsold offer, are greyed out (so changing one can't break the other offer).
- 2026-11-02, tried by Jonas: the shop deals the next fight's opening hand early and shows it as "Your next hand"; the suit picker lists it above the rest of the deck. Changes to those cards carry into the fight's hand, and a removed one is replaced so the hand is still 8. The rest of the deck is shuffled at the fight's start, so only the hand is known.
- 2026-11-02: published the run and shop to https://card-clash-cs124.netlify.app with `npm run deploy` (tests, build, upload); checked the live site has the shop and not the dev button.
- 2026-11-02, tried by Jonas: hand cards keep a readable size in short windows (like the Claude app's browser pane). They stop shrinking at 4rem, and the side column scrolls if everything can't fit. Republished the same night; the live site has the fix.
- 2026-11-02, tried by Jonas: online lobby, the first piece of online two-player. New game → Online → Host a game shows a 4-letter room code; Join a game takes the code (any case) in another tab, and both screens show "2 of 2 players are in". Wrong codes and a third player are turned away. The lobby takes the fight's place (board greyed out, no hand or gold) and sits on top on narrow windows. Only works between tabs of one browser; no fight is played online yet.
- 2026-11-03, tried by Jonas: online play between devices. New game → Online → Host a game makes a room in Firebase with a 4-letter code; a friend on another device joins with it, and both play the same fight, each seeing only their own hand ("You" / "Your opponent"). Built test-first: 13 tests failed, then passed. Published, and Jonas finished a full game on two devices.
- 2026-11-03, tried by Jonas: "Your opponent left the game." When the other online player closes their tab, loses their connection, or presses Leave, the screen says so, stops taking moves, and offers Start a new game. Published.
- 2026-11-04, tried by Jonas: walkthrough and messages readable on laptops (found in the Say What You Saw lesson). The walkthrough box floats over the board's bottom-left corner instead of squeezing the messages to one scrolling line; the last move and "This turn" are one-line summaries ("Pair ×1.2: 14 damage to you") that open to the full math on click; only Play and Take back all show while cards are placed; and the hand cards shrink (down to 44px) so Play stays in view in short windows. Jonas checked that Play was on screen with two cards placed. Published.
- 2026-11-08, tried by Jonas: an animated kaleidoscope background. A honeycomb of mirrored tiles, mostly blue with purple accents, moves behind the game; each page load picks a random pattern, and every 25 seconds it fades into a new one over 8 seconds. The side column has no box; text on the background has a dark outline. Players who ask for reduced motion get a still picture. Published.
- 2026-11-08, tried by Jonas: Stage E, Jokers. Each shop visit offers one Joker you don't own (Sixth Card, Red Hot, Piggy Bank, Hitchhiker). It lasts the rest of the run, shows next to the fight number, and its effect appears in the turn's math. The Rules panel explains them. Published.
- 2026-11-12, tried by Jonas: the background is swirling currents instead of mirrored tiles (built in the Ask What Would Change lesson). Nothing in it is mirrored or repeated; soft bands of the same blues and purples curl and drift like ink in water. Random pattern per load, the fade, and the still picture for reduced motion are unchanged. Jonas: "The animation looks smooth and seems like there is no problem." Published; not yet tried on a phone.
- 2026-11-15: simulated players (picked by Jonas in the lesson on agents checking their work). `npm run simulate` has bots play 200 whole runs each with different shopping habits and prints how often each wins; results and what they suggest are under Validation plan. The computer's move search now counts Jokers when the seat it plays owns them, which only the bots do. Jonas read the results here; nothing in the game a player sees has changed.
- 2026-11-15, tried by Jonas: the game is named Board'em Hold'em, and a Shop button beside "Your hand" opens a shop during your turn (step 1 of moving the shop into the fight). It offers +5 on three cards you are holding for 25 gold each; the gold comes out of the fight, the card can be played the same turn, and the upgrade lasts the run. New offers each turn. Not published yet.
- 2026-11-15, tried by Jonas: every card you play has to be part of the hand, like tiles in a Scrabble word. A pair with an extra card is refused with a message naming the card; with no hand, one number card goes down alone. The computer follows the same rule, Sixth Card became "one extra number card outside the hand", and the clock shows cards left. Not published yet.
- 2026-11-15, tried by Jonas: the fight's shop sells one of each every turn: +5 on a card, a suit change for a card you pick from your hand, and removing your weakest card for a new draw. Not published yet.
- 2026-11-16, tried by Jonas: one Joker per fight in the fight's Shop, up to 5 ("it works").
- 2026-11-16: three new Jokers (7 in all): Wild Suit (spades and clubs are one suit for flushes), Short Straight (4 in a row is a straight), Lone Wolf (a card played alone counts double). Not yet tried by Jonas.
- 2026-11-16, tried by Jonas: no shop between fights. Winning a fight adds 50 gold and goes straight to "Start fight N". The Rules panel has a new "A run and the Shop" section.
- 2026-11-16: the practice fight replaces the first-turn walkthrough. "Practice fight" on a new page (or the Tutorial button) plays a scripted 10-step fight: red cards, building off the computer's cards, black cards, Kings and the shield, buying a Joker, a 4-card straight, discarding, and a Flush with a Queen that wins. Only the card it asks for can be picked, and only its spot glows. Jonas played it up to the Shop step ("works"); not yet tried by a friend.
- 2026-11-16: published everything from 2026-11-15 and 2026-11-16 to https://card-clash-cs124.netlify.app (the new name, the fight's shop, the "part of the hand" rule, the new Jokers, the win reward, the practice fight). Claude checked the live site shows the practice offer and the new Jokers in the Rules, and no dev button.
- 2026-11-23, tried by Jonas: the three Jokers from 2026-11-16 work ("The jokers work"), and so does the practice fight ("it works").
- 2026-11-23, tried by Jonas: cards can be dragged from the hand onto a glowing spot (everyone who tried the game tried to). The spot under the pointer lights up; letting go anywhere else puts the card back. A press that doesn't move is still a tap, so tap-then-tap works as before (Jonas: some like it). Rules panel and the practice's first step mention dragging. Published 2026-11-23.
- 2026-11-23, tried by Jonas: practice step 5 puts the Kings after the three 9s for a Full House made of the player's and the computer's cards, so the practice shows hands built across both players' cards. The computer's 10♦ reply and the final Flush moved to fit; the practice still ends with the Flush. Published 2026-11-23; Claude checked the live site's code has both.
- 2026-11-23, tried by Jonas: a run is 9 fights, and fights 3, 6 and 9 are bosses with more gold, labeled "Fight 3 of 9 · Boss" in red-orange. The message after fights 2, 5 and 8 warns a boss is next. Boss rules aren't built yet. Published.
- 2026-11-23, tried by Jonas: with all 5 Joker slots full, the fight's Joker can still be bought as a Swap: pick one of yours to give up, and the new one takes its slot. Published.
- 2026-11-23: Sixth Card says in the move's math which card it let in outside the hand ("Sixth Card: 9♦ is the extra card, outside the hand"), and its description is clearer. Jonas had thought a Two Pair plus a 9 was a bug. Published.
- 2026-11-23, tried by Jonas: the bosses have their rules. The Wall starts shielded and gets its shield back every 3rd turn; The Miser closes your Shop; The Thief turns your Jokers off (crossed out) for its fight. Each run meets all three in a random order. The label says only "Boss" until the rule first happens, then "Boss: The Wall" with a line saying what it does. Published, with the computer's gold tuned for 9 fights.
- 2026-11-23, tried by Jonas ("Feels smarter"): the computer looks ahead. For its best 8 moves it guesses the player's hand from cards it hasn't seen and counts the player's best reply, and it values a King's shield by the danger. It wins 57% of 400 fights against the old computer. `npm run versus` measures brains against each other. Published 2026-11-24.
- 2026-11-23, tried by Jonas ("Yes, same fight"): a run is saved in the browser after every move, so a refresh or a closed tab comes back to the same fight: board, hand, gold, Jokers, boss and this turn's shop offers (so refreshing isn't a free reroll). A finished run's result stays until a new game starts. 2-player, online and the practice clear the save. Cards placed but not yet played go back to the hand. Published 2026-11-24.
- 2026-11-23, tried by Jonas: Short Straight also gives every straight +0.5 on its multiplier (×2.5 becomes ×3), since it barely helped. Its line shows in the turn's math. Published.
- 2026-11-24: opening or closing a move's math box re-fits the side column, so Play stays in view (Jonas found he had to scroll after opening it; the column only re-fit on a full redraw). Checked by Claude in the browser at 1366×768. Published. Jonas tried it on 2026-11-28: no scroll bar when the math opens.
- 2026-11-24, tried by Jonas: move summaries use short words so they fit on one line ("Straight ×2.5: you −43 · computer +43"), ending in "…" if ever too long, since a wrapped summary pushed Play out of view. Jonas still sees the column scroll when the "blocked a setup" line shows (see Next 8). Published.
- 2026-11-24: five slow tests (whole games with the smarter computer) got longer time limits, since they timed out while a simulation kept the machine busy.
- 2026-11-24: published the smarter computer, run saving, the stronger Short Straight and the math-box fix, with the computer's gold lowered about 5% for the smarter computer (150, 170, **235**, 190, 210, **290**, 230, 245, **340**). The 200-run check of those numbers was still running.
- 2026-11-18: the practice box can be dragged by its "drag to move" grip on laptop screens, so it no longer blocks the part of the board the player needs. It stays inside the window, including when the window shrinks. Jonas tried both ("works"). Published the same day; Claude checked the live site shows the grip.
- 2026-11-28, tried by Jonas: no more scroll bar in the side column when a red "can't play this" message shows (like "A King only counts as part of a pair or better…"). Two causes: rounding left the column a fraction of a pixel too tall, so the scroll bar only jiggled (the cards now shrink one pixel at a time until it fits), and on Jonas's laptop the cards were already at their smallest. So the red message now takes the place of the line above the hand ("Add another card to the line, or press Play.") instead of adding a paragraph under Play, which saves about 32 px. Same wording, plain red with no outline (Jonas: simpler).
- 2026-11-28, tried by Jonas: no sideways scroll bar when several Jokers apply in one move. The one-line summary listing them held the math box wider than the column; it now cuts off with "…", and the math box below lists them all.
- 2026-11-28, tried by Jonas: the hand fills the empty space beside the board. Jonas saw big unused sides on his screen (3840×2160 at 250%, about 1536×740 in the browser) and the column still scrolling. The game now fits the hand both as two rows of four and as one row of eight and keeps whichever gives bigger cards. On wide, short windows like Jonas's that's one row, and the column widens into the space (cards 70 → 87 px, no scrolling even with the math open). Tall screens keep two rows, and the column widens there too (1920×1080: cards 105 → 190 px). 1366×768 and phones are unchanged.
- 2026-11-30, tried by Jonas: the column no longer snaps back to its narrow width when a tall math box is open (three or more Joker lines). Both hand shapes shrank to the smallest cards and tied, and a tie went to two rows, which narrowed the column and scrolled more. Now one row is kept when neither shape fits.
- 2026-11-30, tried by Jonas: Red Hot and Wild Suit boosted, since they won only 5% and 4% of runs (round 5), barely more than buying nothing. Red Hot now gives +3 damage for every red card (hearts and diamonds), mirroring Piggy Bank's black cards; Wild Suit gives every flush +0.5 on its multiplier, like Short Straight for straights. A straight flush with both Wild Suit and Short Straight gets both bonuses. Jonas saw the new lines in the math ("both seem right"). A 100-run check of the two is running; not published yet.
- 2026-11-30, tried by Jonas: the Shop button glows gold on your turn until you open it, whenever you can afford its cheapest offer. In his first real run Jonas lost fight 2 three times and realized he had forgotten the Shop was there, while the balance assumes players shop. Not in the practice fight, or once The Miser has shown the Shop is closed. The side column got room at its edges so the glow isn't cut off, and it keeps its width on the Shop screen (it had snapped back to the narrow column there, since the Shop has no hand to fit).
- 2026-11-30, tried by Jonas: the shop moved after the fight (Next 13). After each win it offers 3 Jokers you don't own; you buy one or none, paid from the gold you take into the next fight, and with 5 Jokers a new one is a swap. The Shop button in the fight, its glow and the card upgrades (+5, suit change, remove) are gone. No shop after beating The Miser, which that reveals; it's never the fight-9 boss. A reload in the shop brings back the same offers (older saves are ignored). The practice gives Short Straight on a Jokers step; the Rules panel and the bots follow the new shop. Published 2026-11-30.
- 2026-11-30, tried by Jonas on his phone: a phone layout (Next 14), from friends who found the phone screen too big and asked for a button that shows the cards. Below 900 px wide the page never scrolls: a thin top bar (Menu, fight number, gold), the board filling the middle, and a bottom bar with the status, "Your hand", Play, Discard and Pass. The hand is in a drawer that opens each turn and closes when you pick a card, and the board scrolls to the glowing spot. Laptops are unchanged.
- 2026-11-30: Claude played the practice and a run as a first-time player at 1536×740 before Jonas records his video. The practice's 10 steps work with the new Jokers step, the Rules panel matches the new shop and gold, and there were no console errors. The Rules now say discards are "3 times a fight", as the practice does. Playing one card a turn lost fight 1 in 4 turns (the computer saved up an 88-damage flush), which fits Jonas's first run: a player who doesn't build hands loses fast.
- 2026-12-01: published at https://boardem-holdem.web.app on Firebase Hosting, with everything from 2026-11-30 (the Joker shop after each win, the phone layout, the shop fit, the round 7 balance). Claude checked it on a laptop and at phone size, and hosting an online room got a code from the new address. Jonas played it on his laptop and phone: "Works on both."
- 2026-12-01: a YouTube thumbnail for Jonas's video (`thumbnail.png`, 1280×720), built from the game's own pieces by `thumbnail.html` and `src/thumbnail.ts`: the real game mid-fight in the background and a pair of the game's pixel aces in front. Jonas: "its beautiful"; at his request it leaves out the dev button and the "blocked a setup" line. Not part of the published game.

## Next

**Where things stand (2026-11-30).** The game is complete enough for Jonas's video on 2026-12-01. Open, smallest first:
- ~~**Publish.**~~ Done 2026-12-01 at **https://boardem-holdem.web.app** (Firebase Hosting; see Decisions). The old Netlify address still shows the 2026-11-30 version, so share the new link.
- **Balance:** Jonas approved the round 7 change (computer gold −5% to 145, 160, **225**, 180, 200, **275**, 220, 235, **325**; Red Hot 40 → 50; Wild Suit 30 → 45). It's committed and its tests pass. Round 7 (see Validation plan): the Joker-buying bot wins 25%, nearer the 30% target; Wild Suit and Red Hot are still the strongest single Jokers.
- **Phones (item 14):** a friend playing without help; bigger drawer cards (38 px wide); a drag-up drawer (Jonas picked tap only for now); an online game between two phones.
- **Ideas for later:** a move history beside the board (set aside 2026-11-28), Jokers of Jonas's own design, The Wall being the hardest boss, and the shop still scrolling a little in very short windows.

Stages A–E are from Jonas on 2026-10-22, inspired by Balatro. Each is playable on its own.

1. **Stage D: a run with a shop.** A run is 3 fights against the computer, with a shop between them. Your gold carries over (it's still health and money), and your deck carries over with everything you bought. Against the computer only. *Done when* Jonas wins a fight, sees a different shop each time, upgrades a card, and it hits harder in the next fight.
   1. ~~Run of 3 fights.~~ Done 2026-11-02.
   2. ~~The shop, +5 value, change suit, remove and add a card.~~ Done 2026-11-02 (built together, since each offer names its card).
   3. ~~Change suit: pick any card.~~ Done 2026-11-02.
   4. ~~See and change your next hand.~~ Done 2026-11-02.
   5. ~~Publish the run and shop.~~ Published 2026-11-02. Next: get a classmate's feedback on the shop prices and how hard the 3 fights are.
2. **Stage E: Jokers.** Bought in the shop, each an owned ability that lasts the rest of the run; up to 3 at once. *Done when* (Jonas, 2026-11-08) Jonas wins a fight, buys a Joker in the shop, sees it listed during the next fight, sees its effect in the turn's math or in what can be played, and it still applies in fight 3.
   1. ~~The four Joker rules.~~ Done 2026-11-08: Sixth Card (6 cards a turn), Red Hot (hearts +3 damage), Piggy Bank (black cards +2 gold), Hitchhiker (+0.5 multiplier when your hand uses the computer's cards).
   2. ~~Buying Jokers in the shop.~~ Done 2026-11-08.
   3. ~~Jokers on screen.~~ Done 2026-11-08.
   4. ~~Jonas tries it.~~ Done 2026-11-08: "Works as expected."
   5. ~~Publish Jokers.~~ Done 2026-11-08. Claude confirmed the live site's Rules panel lists them; the live shop itself hasn't been reached yet, since it takes winning a real fight.
   6. **Decide how to reach the limit of 3.** A run has 2 shop visits with one Joker each, so a player can only own 2 today. Options: offer more Jokers per visit, or wait for longer runs.
   7. **Tune prices and bonuses.** They're first guesses, and Jonas's check used the dev button, so they haven't been felt over real fights. Piggy Bank and Hitchhiker have only been checked by tests. *Done when* Jonas or a classmate has played a full run with Jokers and the prices feel fair. The 2026-11-15 simulation (see Validation plan) gives starting points, none decided yet: Piggy Bank and Hitchhiker are far stronger than Sixth Card and Red Hot but cost the same or less; card offers cost more gold than they win back; and fights 2 and 3 are no harder than fight 1. After any change, `npm run simulate` shows whether it moved the numbers.
3. **Smarter computer opponent (Jonas picked three kinds, 2026-11-23).** It already discards and blocks straights and flushes (2026-10-25). Today it scores each move as damage + gold + 15 for a shield + points for blocking, and never thinks past this turn. *Done when* (Jonas) the new brain wins clearly more than half of 200 games against the old one, and he plays a fight and feels it plan. Each idea is kept only if the head-to-head says it helped.
   1. ~~**Head-to-head test.**~~ Done 2026-11-23: `npm run versus`. Old against old came out at 48–50%.
   2. ~~**Saves good cards.**~~ Dropped 2026-11-23: it made the computer worse at every weight (51% at half strength, 30% at double), because holding cards back loses the damage race.
   3. ~~**Doesn't set you up.**~~ Done 2026-11-23, as a look-ahead: the first try (a penalty for open straight or flush setups) did nothing (43–51%), so instead the computer takes its best 8 moves, guesses the player's hand from cards it hasn't seen, finds their best reply, and picks the move that's best after it. 56% over 400 fights; looking at 16 moves did worse (49%).
   4. ~~**Smarter with Kings.**~~ Done 2026-11-23: no change alone (48%), but with the look-ahead it measured best, 57% over 400 fights, so both are on.
   5. ~~**Jonas plays a fight** against it.~~ Done 2026-11-23: "Feels smarter."
   6. ~~**Re-tune the computer's gold** to Jonas's 20% target, since a smarter computer makes runs harder.~~ Done 2026-11-30: against the smarter computer the best bot fell from 18% to 13% (100 runs), so the gold was lowered about 5% and published 2026-11-24 (150, 170, **235**, 190, 210, **290**, 230, 245, **340**). The 200-run check (round 5 under Validation plan) puts the best bot, Piggy Bank, at 23%, as Jonas predicted ("I think it will land more than 20%"). The stronger Short Straight rose from 1% to 8%, mid-pack. The simulated players keep the old brain, as a stand-in for a person.
   - Not picked: blocking pairs and sets.
4. **Bosses (designed by Jonas, 2026-11-23).** A run is 9 fights, and every third fight (3, 6 and 9) is a boss: more gold than a normal fight, plus a rule-breaker. The pool is The Wall (starts shielded, and the shield comes back every 3rd turn), The Miser (your Shop is closed for the fight) and The Thief (your Jokers don't work this fight). Each run meets all three in a random order. The rule is hidden at the start and revealed the first time it happens, so it's a surprise but doesn't look like a bug (Jonas picked this over keeping it hidden all fight). *Done when* (Jonas) he plays and sees 9 fights and 3 bosses, each boss with more gold and its rule broken.
   1. ~~**9 fights, bosses at 3, 6 and 9.**~~ Done 2026-11-23: Jonas reached fight 3 with the dev button and saw it marked a boss ("Both work"). The computer's gold is a first guess (200, 230, **320**, 260, 290, **400**, 320, 350, **480**), tuned in step 4.
   2. ~~**The three rules,** test-first, each revealed the first time it happens.~~ Done 2026-11-23 (12 tests in `src/bosses.test.ts`).
   3. ~~**Bosses on screen and in the Rules panel.**~~ Done 2026-11-23: Jonas reached a boss with the dev button and saw its rule revealed ("It works").
   4. ~~**Retune for 9 fights.**~~ Done 2026-11-23: Jonas set the target at about 20% of runs for a bot paying for one Joker. After 4 rounds the computer starts fights 1–9 with 160, 180, **250**, 200, 220, **305**, 240, 260, **360** (bosses in bold), and the best bot (Piggy Bank) wins 18%. See Validation plan.
   5. **Publish,** then Jonas plays a run. Published 2026-11-23; a real run not played yet.
   - Left over: **The Wall is the hardest boss for most bots**. Short Straight was nearly useless (1% of runs) until its +0.5 boost (8% in round 5). Real players can own several Jokers, which no bot tried, so runs may feel easier than the table says.
5. **Online two-player.** Each player on their own device, linked by a room code, playing each other (not the computer). *Done when* Jonas and a friend on two computers join one room and take turns in the same fight.
   1. ~~Lobby: host gets a room code, a second tab joins with it.~~ Done 2026-11-02 (same browser only).
   2. ~~Tests first.~~ Done 2026-11-03: 13 tests in `src/onlineMatch.test.ts` all failed ("Online fights aren't built yet").
   3. ~~Online match logic over a "room store".~~ Done 2026-11-03: the same 13 tests pass (`hostGame`/`joinGame` in `src/online.ts`).
   4. ~~Firebase project and the game's connection to it.~~ Done 2026-11-03 (project `card-clash-ed59f`, rules in `database.rules.json`).
   5. ~~The online fight on screen.~~ Built 2026-11-03. Claude checked it against the real Firebase: one tab hosted room GEKS, a second joined with "geks", and a bot in each tab played a whole game through the screen (60 cards on the board, both tabs showed the same gold and opposite results, no failed moves).
   6. ~~Two devices, full game.~~ Done 2026-11-03: Jonas played a full game between two devices on the live site.
   7. **"Your opponent left."** Built 2026-11-03, test-first (4 new tests failed, then all 100 passed). Each room records who's present; Firebase's `onDisconnect` marks a player gone when their tab closes or connection drops, and the other screen says "Your opponent left the game." with Start a new game. Claude checked it live: closing the guest's tab showed the message on the host at once. Done 2026-11-03: Jonas closed a tab mid-game and the other showed the message; published to the live site.
   8. **Clear out old rooms** so the database doesn't fill up with finished games.
6. ~~Walkthrough box readable on small screens.~~ Done 2026-11-04 (see Done). The 2026-11-03 attempt kept the box at full height but squeezed the messages to a sliver instead; Jonas's report in the lesson ("the box … only shows one line … requires a scroll bar") led to the fix.
7. ~~Kaleidoscope background (Jonas's pick from the 2026-11-03 group feedback).~~ Done and published 2026-11-08 (see Done). Jonas tried the live site on a phone: "Runs smoothly."
8. **Feedback from Jonas's friends (2026-11-15), not yet ordered or broken into steps.**
   - **Say what you're trying to do.** Friends were confused about how to play; the game should explain the rules and the goal up front.
   - **A tutorial that covers a whole game,** not only the first turn (two friends asked). Jonas: "they will be able to learn the entire thing."
   - ~~**Drag cards onto the board,** as well as tap-then-tap.~~ Done 2026-11-23 (see Done).
   - **Less text on screen.** One friend: the UI "has too much on it." Jonas, 2026-11-23: text is fine for now.
   - **Phone bugs.** One friend found it buggy on a phone; Jonas: a problem for later. What went wrong hasn't been described yet. Dragging hasn't been tried on a phone either. 2026-11-30: Claude checked at 375×812: the page is 1405 px tall, with the board at the top and the hand and Play about 1000 px below it, so after picking a card the glowing spot is off screen ("Now pick a glowing spot on the board" points at something you can't see), and every turn means scrolling up to place and back down to Play. The board also scrolls inside its own box, which is easy to confuse with scrolling the page. Next: Jonas and his friends play the published game on their phones and report what goes wrong, then the fixes are planned from that.
   - **The side column still scrolls on Jonas's laptop (2026-11-24).** Short move summaries fixed the wrapping, but the line "It blocked a straight or flush setup on the board!" adds enough height that the column scrolls again. Jonas: "fine for now… lets come back to it." Ideas to try: fold that line into the move summary, or make the top section (title, buttons, gold boxes) shorter on short screens. At 1100×640 the top section alone is 330 of 606 px. 2026-11-28: red messages no longer add a line, and on Jonas's screen the one-row hand left about 175 px to spare (see Done), so the blocked line may fit now; not checked with it showing. Jonas thought it wasn't in the published game; it is (blocking has been in since 2026-10-25).
   - **The title is wider than the side column in windows about 1000 px wide or less** (found 2026-11-28), which can show a sideways scroll bar there. Narrower than most laptops, so left for now.
   - **The shop during a fight instead of after it,** so gold and card swaps are a decision you make mid-game. Jonas agreed; it is item 9.

9. **The shop moves into the fight (Jonas, 2026-11-15).** A Shop button on your turn, any time, selling everything the between-fight shop sells now, Jokers included. Runs against the computer only. *Done when* Jonas can build a strategy mid-fight out of card offers and Jokers, and there is no shop screen between fights.
   1. ~~Shop button with +5 offers on hand cards.~~ Done 2026-11-15: Jonas tried it ("It does work"). He saw the button touching the top-right card; it is now smaller with a gap under it. *Done when* (agreed by Jonas) he opens the shop mid-fight, buys +5 on a card he is holding, sees his gold drop, plays that card the same turn, and the math shows the extra 5.
   2. ~~Suit change and remove offers.~~ Done 2026-11-15: Jonas bought a suit change and the card changed in his hand ("It changed"). Finishing a flush this way is covered by a test, not yet seen in play. The shop now shows one of each: +5 on a card, a suit change (you pick which card in your hand), and removing your weakest other card, which draws a new one. Claude's choices, open to change: always one of each kind instead of a random mix, so there is always something for a flush; removing is permanent, like the between-fight shop's, at the same 15 gold; with no cards left to draw, a second +5 replaces the removal. *Done when* Jonas changes a card's suit to finish a flush and it scores as one, and next turn's offers are different.
   3. ~~**Jokers in the fight shop, up to 5.**~~ Done 2026-11-16: Jonas bought one mid-fight and saw it carry on ("it works"). Each fight's shop has one Joker you don't own; it stays until you buy it, and the next fight offers a different one. The shop between fights no longer sells Jokers. *Done when* Jonas buys the Joker in the Shop during a fight, sees its name appear by the fight number, and sees a different Joker offered in fight 2.
      - ~~**More Jokers.**~~ Built 2026-11-16: Jonas took all three of Claude's ideas (Wild Suit, Short Straight, Lone Wolf) and will add his own when he has them. *Done when* Jonas buys one of the new three and sees its line in the turn's math.
   4. ~~**No shop between fights.**~~ Done 2026-11-16: Jonas picked a gold reward (+50 per win), won a fight with the dev button, and saw "plus 50 for the win" and Start fight 2.
   5. **The simulated player shops mid-fight,** then `npm run simulate` again. The bots shop during fights since 2026-11-16 (card offers only while they keep 120 gold, Claude's choice); the 200-run simulation was started that night and its table isn't recorded yet.
   6. ~~**Rules panel updated, then publish.**~~ Done 2026-11-16.
10. ~~Every card played has to be part of the hand (Jonas, 2026-11-15).~~ Done 2026-11-15: Jonas tried a pair with an extra card ("It refused it"). Not published yet. *Done when* Jonas puts down a pair with an extra card, sees the game name the extra card and refuse it, takes it back, and plays the pair.
11. **A tutorial that covers a whole game** (from item 8). Built 2026-11-16 as a scripted practice fight. *Done when* (Jonas) a friend who hasn't played plays the practice with no help, then finishes a real fight. Not yet tried by a friend.
12. ~~**Tune the new Jokers and the win reward.**~~ Done 2026-11-23 (see Validation plan and Decisions): every Joker's paying bot wins at most about 35% of runs, card offers beat buying nothing, and fight 3 is the hardest fight. Left over: **Short Straight is still weak** (9% of runs, against 8% for buying nothing) even at 20 gold, so it needs a stronger effect, not a lower price.
13. **A Joker shop after each win, in place of the shop in the fight (Jonas, 2026-11-30).** In his first real run Jonas lost fight 2 three times, forgot the Shop was there, and never bought upgrades: "they didnt seem worth spending gold on." His idea: the shop comes after the fight and sells only Jokers, one per visit, up to 5. *Done when* (Jonas) he wins a fight, picks one of 3 Jokers (or skips), sees it in the next fight, finds no Shop in the fight, and gets no shop after beating The Miser.
   1. ~~**Joker choice logic,**~~ Done 2026-11-30, test-first: 3 different Jokers you don't own after each win; buy one (or swap when your 5 slots are full), then the others are off. Gold comes from what you won with plus the 50 win reward. *Done when* the tests pass.
   2. ~~**The after-fight shop on screen,**~~ Done 2026-11-30, tried by Jonas ("Works"): and the fight's Shop, its glow and the card upgrades (+5, suit change, remove) taken out. A run saved between fights comes back to the same 3 offers. *Done when* Jonas wins a fight with the dev button, buys one of the 3, and sees it by the fight number in fight 2.
   3. ~~**The Miser:**~~ Done 2026-11-30, tried by Jonas ("it works"): no shop after you beat it, revealed when the fight ends. It's never the last boss, since there's no shop after fight 9 anyway (Claude's choice). *Done when* a test covers it and Jonas reads the message after beating it.
   4. ~~**The practice fight and the Rules panel.**~~ Done 2026-11-30 (tests): The practice gives you Short Straight on its Joker step instead of selling it mid-fight, and the Rules describe the new shop. *Done when* the practice tests pass and Jonas reads the step.
   5. **Bots shop after each win,** then a simulation round. Target (Jonas, 2026-11-30): the bot that buys a Joker after each win wins about 30% of runs, since a player who shops well should win now and then. Round 6 (2026-11-30, under Validation plan): the Joker-buying bot wins 23%, so not retuned yet: retune Red Hot (24%) and Wild Suit (38%), and check the best bot is near 20%. *Done when* the table is in Validation plan.
   6. **Publish,** then Jonas plays a real run. Published 2026-11-30 at Jonas's request, before the round 6 retune (so Wild Suit and Red Hot may still be too strong).
   - ~~Left over: on smaller laptops the shop doesn't fit beside the board.~~ Fixed 2026-11-30: Start fight moved beside the shop's heading, the gold you'll start with is said once (in the shop's line), the boss warning is one line, and the offers are a little tighter. Over 35 shops at 1366×768 none scrolls (it was up to 89 px); Jonas's screen and 1920×1080 fit too. Only very short windows still scroll a little (49 px at 1366×650, was 140).
14. **A phone layout with a hand drawer (Jonas's friends, 2026-11-30).** Friends who played on phones found the screen "too big and a bit confusing" (the laptop version was better) and asked for "a button that shows the cards or a drag up." Claude's check at 375×812 found the hand about 1000 px below the board, so every turn meant scrolling. Laptops stay as they are. *Done when* (Jonas) on his phone he plays a whole turn (pick, place, Play) without scrolling the page, and a friend can do it without being told how.
   1. ~~**A thin top bar**~~ Done 2026-11-30 on phones: fight number, both gold totals, and a menu button for Rules and New game, in place of the big title, buttons and gold boxes. *Done when* the board fills the screen between the bars.
   2. ~~**A hand bar at the bottom:**~~ Done 2026-11-30: the status line, a "Your hand" button and Play. Tapping opens a drawer with the cards, Discard, Pass, and the last move. Tap only for now (Jonas); drag-up maybe later. *Done when* Jonas opens and closes it on his phone.
   3. ~~**Picking a card closes the drawer**~~ Done 2026-11-30 (Jonas), so the board and its glowing spot are in view. *Done when* Jonas plays a whole turn without scrolling. Jonas, on his phone, from a preview link: "Yes, no scrolling."
   4. **The rest on phones:** the shop after a win, the practice box, discarding, pass-and-play and online. *Done when* each works on a phone-sized screen. Claude checked the menu, discarding, the shop, the practice, pass-and-play (the hand-off keeps the cards hidden, then the next player's drawer opens) and the online lobby at 375×812: each fits with no page scrolling. A real online game on two phones isn't tried yet. Left: a friend playing it without being told how. The cards in the drawer are about 38 px wide, a bit small for a thumb.

Order agreed 2026-11-23: finish balancing, then the bigger features (smarter computer, bosses, clearing old rooms).

## Validation plan

How we check that what gets built actually works. The standing rule is from 2026-11-02 (see "When to validate" under Decisions): Claude writes a failing test first and drives the game in the browser; Jonas plays through big changes and judges balance, fun, and game length.

**Ways agents could check the work** (listed 2026-11-15, from the lesson on agents checking their own work). Each says what it would catch that the others wouldn't.

1. **Tests.** Already in place: Vitest runs the rules, the shop, Jokers, the online match and the page itself before every publish. Gaps to fill:
   - No test plays a whole run through the screen (3 fights, 2 shop visits, a Joker bought and still working in fight 3).
   - Random-move tests: thousands of random legal and illegal moves, checking things that must always hold (each player always has 52 cards plus what they bought, gold never goes below 0, a refused move changes nothing).
   - *Catches:* a rule that breaks when something else changes.
2. **Simulated players.** A bot plays whole runs against the computer, hundreds of times, with different shopping habits (buys nothing, buys every Joker, only upgrades cards). It reports how often each wins each fight, gold left over, and which purchases mattered. The 100 computer-vs-computer games of 2026-10-25 were this idea for single fights.
   - *Catches:* balance problems that take hours of real play to feel: prices too cheap, a Joker that's useless, fight 3 no harder than fight 1. Answers Next 2.7 (tune prices and bonuses) with numbers.
3. **A simulated first-time user.** A fresh agent that's told nothing about the game opens the live site in a browser, tries to finish a turn and then win a fight, and writes down every moment it was unsure what to do. Run it at laptop and phone sizes.
   - *Catches:* what Gene hit on 2026-10-27 (not knowing how to take a turn), before a classmate has to. Also the live shop, which nobody has reached by really winning a fight.
4. **Logging.** The game keeps a move log: each turn's cards, the hand named, the math, and both gold totals before and after. A "Copy game log" button (or the browser console) hands it over when something looks wrong, and online games log every refused move with the reason.
   - *Catches:* "the damage looked wrong on turn 12" becomes something that can be replayed exactly instead of guessed at.
5. **An agent trying to break it.** An agent whose only job is to find a way to cheat or crash: writing straight to an online room in Firebase (move out of turn, change its own gold, join a full room), clicking Buy twice fast, buying down to exactly 0 gold, playing in a tiny window, pressing buttons mid-animation or during a hand-off.
   - *Catches:* things a careful player never does. The 2026-11-03 decision already admits a player can read the other hand from the network data; this would show what else is open.
6. **Another model reviewing it.** A second agent that didn't write the code reads it cold, two ways:
   - Rules against code: read the Rules panel as a player would, then read `game.ts`, `poker.ts` and `jokers.ts`, and list every place the game does something the rules don't say.
   - A review of each change before it's committed, looking for bugs.
   - *Catches:* mistakes Claude makes and then also writes into its own tests, which tests alone can never catch.

**Picked to run this week:** simulated players (Jonas, 2026-11-15).

**Simulated players, run 2026-11-15.** `npm run simulate` (`src/simulate.ts`, about 20 minutes) played 200 whole runs for each of 8 bots on the same 200 shuffles. The bot picks moves with the computer's own brain, so it's an even match for the computer, not a stand-in for Jonas.

| Bot | Won the run | Won fight 1 | Won fight 2 | Won fight 3 | Gold into fight 2 | Gold into fight 3 | Gold spent per run |
|---|---|---|---|---|---|---|---|
| Buys nothing | 10% | 49% | 41% | 48% | 186 | 194 | 0 |
| Buys only Jokers | 20% | 49% | 54% | 74% | 153 | 165 | 25 |
| Buys only card offers | 6% | 49% | 22% | 50% | 128 | 120 | 36 |
| Buys everything | 11% | 49% | 37% | 58% | 97 | 94 | 59 |
| Free Sixth Card | 28% | 59% | 67% | 70% | 226 | 241 | 0 |
| Free Red Hot | 28% | 64% | 69% | 64% | 197 | 226 | 0 |
| Free Piggy Bank | 51% | 76% | 74% | 91% | 239 | 293 | 0 |
| Free Hitchhiker | 48% | 78% | 79% | 77% | 230 | 267 | 0 |

Fight 2 and 3 percentages are of the runs that got there (about 100 and about 40 for the first four bots), so differences under about 15 points there could be luck. The "free" bots own that one Joker from fight 1 and buy nothing, which shows a Joker's strength apart from its price.

- **Jonas's prediction:** "the buy only jokers bot will win more than the nothing bot because the joker powerups will help in the long run, however, it can definitely shoot itself in the foot if low on gold." The first half held: twice the run wins (20% against 10%). The second half didn't show up on average: the Joker bot entered fight 2 with 33 less gold and still won it more often (54% against 41%).
- **Card offers cost more than they give back, for a bot that buys them all.** Buying only card offers was worse than buying nothing (6% against 10%), and its fight 2 win rate was about half (22% against 41%), because it walked in with 128 gold instead of 186. The bot buys without choosing (it will pay 25 gold for +5 on a 2), so a careful player would do better, but the prices give little room.
- **The Jokers aren't equal, and the prices are backwards.** Piggy Bank (30 gold) and Hitchhiker (35) each took a free-Joker bot to about half its runs won; Sixth Card (40, the dearest) and Red Hot (30) to 28%.
- **The fights don't get harder.** With no purchases the bot wins fight 1, 2 and 3 at about the same rate (49%, 41%, 48%). The computer is the same every fight.
- **What this can't say:** whether the game is fun, or how these numbers feel to a player who plans ahead. The bot never saves cards for a later hand, and its suit changes go on the first card that can take one.

**Simulated players, run 2026-11-23** (the game as of 2026-11-16: shop in the fight, +50 gold per win, 7 Jokers; 42 minutes). Turns per run counts the player's turns over the whole run, lost runs included. Gold at end is only over won runs.

| Bot | Won the run | Won fight 1 | Won fight 2 | Won fight 3 | Gold into fight 2 | Gold into fight 3 | Gold spent | Turns per run | Gold at end of won runs |
|---|---|---|---|---|---|---|---|---|---|
| Buys nothing | 22% | 53% | 62% | 68% | 234 | 279 | 0 | 20 | 241 |
| Buys only Jokers | 47% | 66% | 78% | 92% | 226 | 288 | 70 | 20 | 326 |
| Buys only card offers | 15% | 43% | 44% | 79% | 166 | 167 | 202 | 11 | 127 |
| Buys everything | 26% | 51% | 62% | 81% | 170 | 184 | 259 | 11 | 165 |
| Free Sixth Card | 51% | 72% | 79% | 89% | 287 | 366 | 0 | 20 | 400 |
| Free Red Hot | 48% | 78% | 73% | 85% | 237 | 279 | 0 | 22 | 267 |
| Free Piggy Bank | 59% | 79% | 85% | 87% | 274 | 353 | 0 | 28 | 367 |
| Free Hitchhiker | 53% | 77% | 81% | 85% | 261 | 310 | 0 | 25 | 330 |
| Free Wild Suit | 26% | 62% | 60% | 70% | 229 | 276 | 0 | 22 | 250 |
| Free Short Straight | 24% | 59% | 58% | 68% | 234 | 283 | 0 | 21 | 274 |
| Free Lone Wolf | 43% | 72% | 76% | 78% | 239 | 267 | 0 | 26 | 266 |

- **Piggy Bank is over Jonas's line** (59% of runs with it free). Hitchhiker (53%) and Sixth Card (51%) are just under it.
- **Wild Suit and Short Straight barely help** (26% and 24%, against 22% for no Joker).
- **Card offers still cost more than they give back.** The card-offer bot spends about 200 gold a run, wins less than buying nothing (15% against 22%), and its runs end after about 11 turns instead of 20.
- **Runs got easier since 2026-11-15.** Buying nothing now wins 22% of runs instead of 10%, mostly from the +50 gold per win: fights 2 and 3 are now won more often than fight 1.

**After the changes, 2026-11-23** (computer gold 200/260/320, Wild Suit covers red suits too, new prices; 200 runs each, run in parallel). Each "Pays" bot buys that one Joker at full price before its first turn. Piggy Bank was tested at 55 and then raised to 60 for a safety margin, so its row should be a little lower now.

| Bot | Won the run | Won fight 1 | Won fight 2 | Won fight 3 | Gold spent | Turns per run | Gold at end of won runs |
|---|---|---|---|---|---|---|---|
| Buys nothing | 8% | 53% | 49% | 29% | 0 | 20 | 263 |
| Buys only card offers | 14% | 50% | 47% | 60% | 227 | 13 | 180 |
| Pays 50 for Sixth Card | 21% | 66% | 53% | 59% | 50 | 19 | 319 |
| Pays 40 for Red Hot | 23% | 68% | 56% | 59% | 40 | 20 | 200 |
| Pays 55 for Piggy Bank | 34% | 67% | 69% | 74% | 55 | 26 | 293 |
| Pays 50 for Hitchhiker | 27% | 61% | 64% | 68% | 50 | 22 | 251 |
| Pays 30 for Wild Suit | 13% | 52% | 51% | 49% | 30 | 20 | 230 |
| Pays 20 for Short Straight | 9% | 55% | 39% | 42% | 20 | 20 | 273 |
| Pays 35 for Lone Wolf | 26% | 61% | 62% | 67% | 35 | 24 | 222 |

**9-fight runs with bosses, 2026-11-23.** Jonas's target: a bot paying for one Joker wins at most about 20% of runs. The report now shows normal against boss fights, and how often each boss is beaten (out of the runs that met it). Rounds 1–3 used 100 runs per bot:

| Round | Computer gold, fights 1–9 | Best bot's run wins |
|---|---|---|
| 1 | 200, 230, 320, 260, 290, 400, 320, 350, 480 | 5% (Piggy Bank) |
| 2 | 150, 160, 220, 170, 180, 250, 190, 200, 280 | 34% (Piggy Bank) |
| 3 | 165, 190, 265, 215, 240, 330, 265, 290, 400 | 13% (Piggy Bank) |
| 4 | 160, 180, 250, 200, 220, 305, 240, 260, 360 | 18% (Piggy Bank) |
| 5 (kept, smarter computer) | 150, 170, 235, 190, 210, 290, 230, 245, 340 | 23% (Piggy Bank) |

Round 4, 200 runs each:

| Bot | Won the run | Fights won | Won normal fights | Won boss fights | Beat The Wall | Beat The Miser | Beat The Thief | Gold spent | Turns per run |
|---|---|---|---|---|---|---|---|---|---|
| Buys nothing | 1% | 1.7 | 68% | 47% | 50% | 44% | 49% | 0 | 30 |
| Buys only card offers | 10% | 2.6 | 76% | 69% | 54% | 70% | 74% | 424 | 22 |
| Pays 50 for Sixth Card | 10% | 3.7 | 85% | 68% | 47% | 79% | 67% | 50 | 43 |
| Pays 40 for Red Hot | 8% | 3.2 | 82% | 65% | 48% | 81% | 56% | 40 | 40 |
| Pays 60 for Piggy Bank | 18% | 3.5 | 83% | 75% | 76% | 83% | 67% | 60 | 50 |
| Pays 50 for Hitchhiker | 13% | 3.3 | 82% | 70% | 70% | 80% | 62% | 50 | 45 |
| Pays 30 for Wild Suit | 4% | 2.5 | 77% | 60% | 50% | 67% | 56% | 30 | 37 |
| Pays 20 for Short Straight | 1% | 2.2 | 73% | 57% | 29% | 63% | 53% | 20 | 34 |
| Pays 35 for Lone Wolf | 8% | 2.6 | 76% | 67% | 75% | 79% | 56% | 35 | 41 |

Round 5, 2026-11-30, 200 runs each, against the smarter computer (look-ahead and Kings) with its gold lowered about 5% and the stronger Short Straight. Each bot ran as its own `VITE_SIM_ROWS=... npm run simulate` in parallel, which took about 13 hours:

| Bot | Won the run | Fights won | Won normal fights | Won boss fights | Beat The Wall | Beat The Miser | Beat The Thief | Gold spent | Turns per run |
|---|---|---|---|---|---|---|---|---|---|
| Buys nothing | 3% | 2.3 | 71% | 66% | 45% | 66% | 69% | 0 | 35 |
| Buys only card offers | 8% | 2.6 | 76% | 65% | 52% | 74% | 63% | 414 | 21 |
| Pays 50 for Sixth Card | 16% | 4.1 | 87% | 72% | 56% | 77% | 75% | 50 | 46 |
| Pays 40 for Red Hot | 5% | 2.9 | 79% | 64% | 36% | 77% | 62% | 40 | 37 |
| Pays 60 for Piggy Bank | 23% | 4.0 | 85% | 80% | 72% | 91% | 75% | 60 | 54 |
| Pays 50 for Hitchhiker | 14% | 3.1 | 81% | 70% | 79% | 77% | 61% | 50 | 40 |
| Pays 30 for Wild Suit | 4% | 2.6 | 79% | 57% | 44% | 63% | 54% | 30 | 37 |
| Pays 20 for Short Straight | 8% | 3.3 | 82% | 69% | 54% | 78% | 64% | 20 | 44 |
| Pays 35 for Lone Wolf | 10% | 2.6 | 78% | 66% | 77% | 80% | 49% | 35 | 39 |

- The best bot (Piggy Bank, 23%) lands near the 20% target, so the gold stays.
- Short Straight moved from last (1%) to the middle (8%), level with card offers and ahead of Red Hot and Wild Suit.
- Red Hot (5%) and Wild Suit (4%) are now barely better than buying nothing (3%), and The Wall is still the hardest boss for most bots.

Round 6, 2026-11-30, 100 runs each: the shop after each win (3 Jokers, buy one), Red Hot on every red card, Wild Suit +0.5 on flushes. The "Buys a Joker" bot takes the first affordable of the 3. About 2.5 hours with 9 bots at once:

| Bot | Won the run | Fights won | Won normal fights | Won boss fights | Beat The Wall | Beat The Miser | Beat The Thief | Gold spent | Turns per run |
|---|---|---|---|---|---|---|---|---|---|
| Buys nothing | 1% | 1.9 | 71% | 51% | 25% | 54% | 52% | 0 | 32 |
| Buys a Joker after each win | 23% | 3.0 | 81% | 75% | 100% | 83% | 57% | 83 | 34 |
| Pays 50 for Sixth Card | 18% | 4.0 | 88% | 71% | 75% | 70% | 69% | 50 | 43 |
| Pays 40 for Red Hot | 26% | 4.8 | 91% | 75% | 67% | 95% | 65% | 40 | 49 |
| Pays 60 for Piggy Bank | 21% | 3.9 | 86% | 76% | 81% | 88% | 64% | 60 | 54 |
| Pays 50 for Hitchhiker | 15% | 3.6 | 85% | 69% | 63% | 78% | 64% | 50 | 49 |
| Pays 30 for Wild Suit | 29% | 4.6 | 90% | 80% | 83% | 93% | 68% | 30 | 55 |
| Pays 20 for Short Straight | 10% | 3.4 | 83% | 68% | 77% | 67% | 67% | 20 | 46 |
| Pays 35 for Lone Wolf | 13% | 2.7 | 76% | 75% | 87% | 90% | 60% | 35 | 39 |

- The Joker-buying bot wins 23%, under Jonas's 30% target, so runs are a bit hard for a player who shops. Not retuned yet.
- Wild Suit (29% at 30 gold) and Red Hot (26% at 40) are the strongest one-Joker bots, and cheap for it; Short Straight (10%) and Lone Wolf (13%) the weakest.
- 100 runs per bot, so each number is about ±4 points.

Round 7, 2026-11-30, 100 runs each: the computer's gold down about 5% (145, 160, **225**, 180, 200, **275**, 220, 235, **325**), Red Hot 50, Wild Suit 45 (Jonas approved):

| Bot | Won the run | Fights won | Won normal fights | Won boss fights | Beat The Wall | Beat The Miser | Beat The Thief | Gold spent | Turns per run |
|---|---|---|---|---|---|---|---|---|---|
| Buys nothing | 2% | 2.3 | 74% | 58% | 29% | 59% | 63% | 0 | 35 |
| Buys a Joker after each win | 25% | 3.2 | 83% | 77% | 96% | 86% | 60% | 97 | 34 |
| Pays 50 for Sixth Card | 20% | 4.3 | 89% | 73% | 65% | 78% | 72% | 50 | 46 |
| Pays 50 for Red Hot | 29% | 4.8 | 91% | 77% | 78% | 92% | 65% | 50 | 47 |
| Pays 60 for Piggy Bank | 27% | 4.2 | 87% | 80% | 84% | 88% | 70% | 60 | 55 |
| Pays 50 for Hitchhiker | 16% | 3.5 | 85% | 69% | 64% | 80% | 63% | 50 | 47 |
| Pays 45 for Wild Suit | 31% | 4.8 | 90% | 81% | 79% | 95% | 71% | 45 | 55 |
| Pays 20 for Short Straight | 11% | 3.4 | 83% | 70% | 73% | 72% | 67% | 20 | 45 |
| Pays 35 for Lone Wolf | 12% | 2.7 | 76% | 75% | 75% | 82% | 68% | 35 | 39 |

- The Joker-buying bot rose from 23% to 25%, nearer Jonas's 30% but still under it. That bot takes the first Joker it can afford, not the best one, so a person choosing well should do better.
- The lower gold lifted every bot, so Wild Suit (31%) and Red Hot (29%) are still the strongest single Jokers even at their higher prices; Short Straight (11%) and Lone Wolf (12%) the weakest. Not changed further: Jonas's call next time.

## Decisions

- **2026-12-01: The game moved from Netlify to Firebase Hosting.** Netlify's free plan ran out of publishes on 2026-11-30, and Jonas found it doesn't reset without a paid plan. Claude suggested Firebase Hosting, since online play already uses the Firebase project `card-clash-ed59f` and its free plan includes hosting; Cloudflare Pages and Vercel were the alternatives (new accounts), and GitHub Pages wasn't ours to turn on, as the repository belongs to the course's organization. Jonas wanted the game's name in the address, so it's a second site in the project, `boardem-holdem` (addresses can't have an apostrophe). `npm run deploy` still tests and builds before uploading.

- **2026-11-30: The shop moved after the fight and sells only Jokers (Jonas).** In his first real run Jonas lost fight 2 three times, forgot the Shop mid-fight, and found the card upgrades "didnt seem worth spending gold on." His idea: a shop after each fight, Jokers only, one per visit, up to 5. He picked a choice of 3 Jokers over a single offer, dropping the upgrades over keeping them somewhere, and The Miser closing the shop after its fight (Claude's addition: it's never the last boss, where that would do nothing). This undoes the 2026-11-16 move of the shop into the fight. The Shop button glow built the same day went with it.

- **2026-11-30: Boosting Red Hot and Wild Suit (Jonas picked option A for both).** Red Hot counts every red card rather than raising its bonus to +6 for hearts only, because it then mirrors Piggy Bank (red cards for damage, black for gold) and is simple to explain. Wild Suit adds +0.5 to every flush rather than letting 4 cards make a flush, the same fix that lifted Short Straight from 1% to 8% of runs. Aim: each Joker's paying bot wins about 8–15% of runs, below Piggy Bank's 23%; prices change if they overshoot.

- **2026-11-28: A wider side column (and a one-row hand) instead of a move history.** Jonas saw empty space beside the board and compared filling it with a move history against widening the column. He picked the column: a small, safe change that makes the cards bigger, where a history would add text (a friend already found the screen busy), only fit on very wide screens, and touch saves and online play. Widening alone did nothing on his screen, because short windows limit the cards by height, so the hand switches to one row there (Jonas agreed; he had reverted an overlapping hand on 2026-10-23, so the hand's shape was his call). A move history stays an idea for later.

- **2026-10-22: Pivoted to a card game.** Ideas considered and dropped the same day:
  - ClassHub (grade calculator): Jonas wasn't passionate about it, and Canvas already weights grades.
  - An announcement due-date finder: Jonas wasn't passionate about it either and wanted something somewhat unique.
  - A whole-trip vacation planner: dropped again. It was already rejected on 2026-10-06 because Jonas doesn't travel enough to use it.
  - Trackers (lifts, practice, stats): Jonas doesn't want to keep anything up to date.
  - A pickup game tracker: it would need players first.

  Jonas likes games and wanted cards, gold, and turn-based strategy.
- **2026-10-22: Poker on a Scrabble-style board, not Balatro-style hands.** Jonas felt poker hands played from your hand (like Balatro) would be a knock-off. Also considered:
  - Suits as actions (♠ attack, ♣ block, ♥ heal, ♦ gold).
  - A solo 3×3 grid with rummy combos.
  - Blackjack duels.

  Jonas picked the shared board because building off the opponent's cards adds strategy.
- **2026-10-22: Combos are poker hands, not rummy.** Jonas knows poker hands and was unsure how rummy works.
- **2026-10-22: Gold is health.** It's also the money for deckbuilding. Jonas isn't fully sure about it yet, so it's kept easy to change.
- **2026-10-22: First-fight rules (Claude's choice, open to change):**
  - The board is 7×7, and the first card goes in the center.
  - Both players draw from one shared deck of number cards 2–10 (aces and face cards come later).
  - Each turn you play one card and draw one back.
  - Each player starts with 50 gold.
  - If the deck and both hands run out, whoever has more gold wins.
- **2026-10-22: Keep the stack: web app, TypeScript + Vite, no UI framework, Vitest for tests.** Carried over from ClassHub (chosen 2026-10-13 for being small and mainstream; React was the alternative). The board is a grid of HTML buttons, which is simpler than drawing on a canvas and works with a keyboard. A web app lets a classmate play from a link.
- **2026-10-22: Stage A rules.**
  - From Jonas:
    - Cards played in one turn go in one straight line, like a Scrabble word.
    - Poker hands use the whole line, including the opponent's cards.
    - Face cards only count in a pair or better.
    - Players can discard.
    - Each player starts with 100 gold.
  - Claude's choices, open to change:
    - Each player has their own deck. A shared deck would run out in about 4 turns, and deckbuilding needs a deck that's yours.
    - The board grows to 9×9 so both decks fit.
    - 3 discards per fight that don't use up your turn, like Balatro.
- **2026-10-22: Pixel-art style.**
  - Jonas found the first look too bland and asked for pixel art.
  - Fonts: "Press Start 2P" for the title, numbers, and card ranks, and "Pixelify Sans" for body text. Both are installed as npm packages (`@fontsource`), so the game doesn't depend on Google Fonts.
  - Suits and the gold coin are pixel sprites drawn as text grids in `src/sprites.ts`, because the ♠♥ symbols in normal fonts look smooth.
  - Boxes get notched pixel frames, and the felt table has a checkerboard dither.
- **2026-10-22: 15×15 board, blue table, bigger cards (Jonas).**
  - On wide screens the board fills the window height on the left, and everything else is in a column on the right, with the hand as 2 rows of 4 large cards.
  - On phones the board scrolls inside a box about half the screen tall.
  - This replaces the 9×9 board and the single centered column.
- **2026-10-23: How poker hands score (Stage B).**
  - From Jonas:
    - The multipliers: pair ×1.5, two pair ×2, three of a kind ×2.5, straight or flush ×3, full house ×4, four of a kind ×5, straight flush ×8.
    - In a line longer than 5, score the best 5 in a row that include a card played this turn.
  - Claude's choices, open to change:
    - Only your own cards played this turn add damage or gold, multiplied by the hand. Board cards (anyone's) only help form the hand.
    - Results are rounded to whole gold.
    - A single card is checked along its row and its column, and the better hand counts, like Scrabble.
    - Aces joined the deck now (worth 11, high or low in straights), so straights like 10-J-Q-K-A will work once face cards arrive.
  - Hand rules live in `src/poker.ts`; line scoring is `scoreTurn` in `src/game.ts`.
- **2026-10-23: The computer tries several card orders.**
  - It tries biggest-first, matching-ranks-first, and each suit first, from every starting spot and direction, and plays the best-scoring move.
  - That's a few thousand tries per turn, about 6 ms. It doesn't block Jonas yet.
- **2026-10-23: Overlapping hand tried and reverted.** Jonas asked for the top row of the hand to overlap the second, with hovering or clicking showing a card. Claude built it (with corner labels on each card), then Jonas asked to revert it. The hand is back to two separate rows of 4.
- **2026-10-24: Two full decks (Jonas).**
  - Each player has a standard 52-card deck, 104 cards in all (Jokers come later).
  - Until Stage C, J, Q, and K are plain cards worth 10 (Claude's choice, like Balatro), ranked 11–13 so straights like 10-J-Q-K-A work.
- **2026-10-24: Face-card powers (Stage C).**
  - Jonas's ideas, with Claude's balance notes:
    - **Jack** turns gold into damage (a fair trade: no free value).
    - **Queen** heals. A plain heal would just copy black cards, so it's lifesteal: heal half the damage dealt.
    - **King** shields. Picked over doubling the multiplier, which could make a straight flush ×16 and end games in one turn.
  - Rules Jonas agreed to:
    - Only face cards played this turn trigger powers.
    - Duplicates don't stack.
    - A face card must actually be part of the hand: the matching cards of a pair or set, or any card of a straight, flush, or full house. Being a bystander in the window isn't enough.
  - Order: Jack converts first, then the multiplier, then the Queen heals half the damage. A blocked hit heals nothing.
  - Claude's addition: a **Pass** button, because a hand of unpairable face cards could otherwise leave a player stuck. Two passes in a row end the game, and more gold wins. The computer passes when it has no legal move.
- **2026-10-25: Lower multipliers and 200 starting gold (Jonas's choice of levers; the exact numbers are Claude's).**
  - Multipliers: pair ×1.2, two pair ×1.5, three of a kind ×2, straight or flush ×2.5, full house ×3, four of a kind ×3.5, straight flush ×4.
  - Starting gold is 200.
  - Measured over 100 computer-vs-computer games, before → after:

    | | Before | After |
    |---|---|---|
    | Average turns per game | 8 | 19 |
    | Games over within 2 turns | 21 | 0 |
    | Median hit | 54 | 42 |
    | Biggest hit | 408 | 204 |
    | Games ending at 0 gold | 94 | 40 |

    The other 60 games now end when the cards run out.
  - Other levers not used yet: a weaker computer, or a cap on damage per turn.
- **2026-10-25: Running out of cards stays as the game's clock.**
  - Jonas asked whether games should end when the cards run out, and how Balatro does it.
  - Balatro's clock is a fixed number of hands per round, with the deck reshuffled every round.
  - We kept the deck as the clock:
    - It stops games from dragging on (black cards keep healing).
    - It makes discards a real choice, since a discard burns through your deck.
    - It will reset each fight in Stage D, like Balatro's rounds.
  - Jonas picked showing the clock (turns left) so players can plan a final push, with sudden death to come later.
- **2026-10-25: Make the computer smarter rather than weakening big hands.**
  - Jonas's game showed the issue: Jonas saved cards and discarded for royal and straight flushes, while the computer never discarded or blocked.
  - Lowering hands again or capping damage would punish good play.
  - Jonas picked: A, the computer discards weak hands, and B, it blocks straight and flush setups. Jonas expected A alone would still be too easy.
  - Blocking values: spoiling a 4-card setup is worth 40 gold to the computer, a 3-card setup 20. A player can add up to 5 cards a turn, so even 3-card setups are live threats.
  - Discarded cards now go to a discard pile in the game state (out of the game), which the "no card lost" test counts.
- **2026-10-25: Discards shuffle back into the deck (Jonas's call).**
  - Losing discarded cards shrank the deck, which is the game's clock, so discarding cost turns and nobody would use it.
  - Options considered: shuffle back in (picked), put them on the bottom of the deck, or keep the loss but pay gold per card.
  - The discard pile added for the computer's discards was removed.
- **2026-10-25: Sudden death grows each round.**
  - Jonas picked a growing multiplier over a flat ×2 or a Fortnite-style shrinking zone.
  - Claude's choices, open to change:
    - It starts once both decks are empty.
    - It grows per round (both players get ×2, then both ×3) so neither side gets the bigger number first.
    - It multiplies damage only, so healing can't stall the game.
- **2026-10-27: Classmate feedback leads to a guided first turn.**
  - Gene (not a poker player) didn't know how to take a turn. He picked a card and pressed Pass turn instead of placing it and pressing Play, and found the How to play text hard to follow.
  - Jonas wanted a tutorial first and a rules side panel second. The walkthrough covers only the first turn (pick, place, Play), because nothing else matters until a player can finish a turn.
  - Claude's choices, open to change:
    - How to play starts closed while the walkthrough is offered, and Skip opens it.
    - Pass and Discard still work during the walkthrough, so nobody is trapped.
    - The highlighted part scrolls into view, because Play was below the fold on a laptop.
    - It asks for a number card, since a lone face card can't be played.
  - The step shown is worked out from the screen (card picked? card placed?), so it can't fall out of step with the game.
- **2026-11-01: Rules as a slide-out panel.**
  - From Gene's feedback: people didn't know poker or Scrabble, and the How to play paragraph was hard to follow. Jonas also wanted the space it took up back.
  - Jonas picked a slide-out from the right over an always-visible third column (squeezes the board on a laptop) or a centered pop-up (hides the board).
  - Claude's choices, open to change:
    - Hands are listed weakest first, with example cards, so beginners start with the easy ones.
    - The panel is built once and shown or hidden, not redrawn with the page, so it keeps its scroll while the computer plays.
    - Skip in the walkthrough no longer opens the rules; the offer points to the Rules button instead.
    - The header buttons wrap under the title on phones (three buttons were wider than the screen).
- **2026-11-01: Two-player is pass-and-play first, online later (Jonas).** Same-device play needs no server and fits in a session or two; online needs hosting and a server first.
- **2026-11-01: How pass-and-play fits in.** Claude's choices, open to change:
  - The rules in game.ts are unchanged: Player 1 is "player" and Player 2 is "computer" inside the code, and the computer simply never moves in 2-player mode.
  - A hand-off happens only when the turn changes hands (not after a discard, and not when the other player is out of cards).
  - The Tutorial button is hidden in 2-player games, since the walkthrough is about playing the computer.
  - The page still opens against the computer with the walkthrough offer; New game and Play again ask for the mode.
- **2026-11-02: Hosting on Netlify, published from the laptop.**
  - Jonas wanted hosting before Stage D, so classmates can try two-player from a link.
  - GitHub Pages was passed over because the repo belongs to the course organization, whose settings Jonas likely can't change (not confirmed).
  - Netlify, Cloudflare Pages and Vercel were close. Claude recommended Netlify for its one-command upload; Jonas chose to stay with it after asking why.
  - Deploying from the laptop (`npm run deploy`) means no connection to the course repo is needed.
- **2026-11-02: Stage D rules (Jonas).**
  - A run is 3 fights: short enough to finish in one sitting, and bosses can become fight 3 later. Also considered: 5 fights, or endless.
  - Gold carries over between fights, so shopping makes you stronger but more fragile. The computer starts each fight at 200. Resetting to 200 each fight was the alternative.
  - Two kinds of upgrade, as separate shop items: +5 value, and change a card's suit.
  - The shop also sells removing a card and adding a card.
  - Shop details (Jonas agreed): 4 offers a visit; each names its card ("+5 to 7♥"), so the random cards make each visit different, rather than generic items with a deck picker; prices +5 25, suit 20, remove 15, add 20, to tune after playing. Claude's choice: "remove" only offers cards of 6 or lower.
  - Claude's choices when building step 1, open to change: a tie ends the run (the player didn't win); the run lives in `src/run.ts`, separate from the single-fight rules in `game.ts`.
- **2026-11-03: How the online match logic works (Claude's design).** Each player keeps the latest copy of the room from the store. A move is refused unless both players are in, the game isn't over, and it's that player's turn; otherwise it's worked out with the same `playTurn`/`passTurn`/`discardCards` as every other game and saved, and the store tells the other player. The whole game, both hands included, is in the room, so a player who digs into the network data could see the other hand; stopping that needs a server, which is more than a class game needs.
- **2026-11-03: The in-browser lobby was replaced, not extended.** Firebase reaches other devices, so the BroadcastChannel lobby and its 5 tests were removed; the new tests cover the same things (4-letter code, lowercase codes, wrong code, third player). Firebase loads only when someone opens Online, so vs-computer games stay as fast. Claude's choices, open to change: online messages say "You" and "Your opponent", your own gold box comes first, and a second click while a move is still sending is refused.
- **2026-11-03: "Opponent left" uses Firebase presence (Claude's choice).** A closed tab can't send a goodbye, so each player asks Firebase's server in advance to mark them gone if their connection drops (`onDisconnect`), and marks themselves here again after a reconnect. The message clears if they come back. Rules now allow a `present` part in each room; Jonas republished them. A phone that sleeps may take up to about a minute to count as gone, since the server waits out the connection.
- **2026-11-02: Online lobby first, over BroadcastChannel (Claude's choice, during the Validate What It Built lesson).** Jonas asked for online multiplayer where two players join. Real online play needs a server, so the first piece is a lobby whose room messages go over the browser's BroadcastChannel (tabs of one browser). `src/online.ts` keeps that behind `hostRoom`/`joinRoom`, so a real service can replace it later.
  - Jonas first asked for a test that two-player games have no shop, but the game already did that (2-player games have no run), so a red-green test would have passed at once.
- **2026-11-03: Online play uses Firebase, built test-first (Jonas).**
  - The live site is only files, so moves need a service between devices. Jonas picked Firebase (works on any network, including campus wifi) over PeerJS (no account, but direct device-to-device links are often blocked on school wifi).
  - Jonas asked for the tests to come first and fail ("make sure people can connect, then play each other and fail"), then the feature that makes them pass.
  - Claude's design, open to change: the match logic only talks to a small "room store" interface, so tests use a fake in-memory store and the real game uses Firebase. The fight is built straight on it rather than on the in-browser channel first. The host is Player 1 and goes first.
- **2026-11-04: The laptop layout fits with no scrolling.**
  - Jonas: the walkthrough should "pop out of the screen so it doesn't require everything to be pushed together", so it floats over the board. Claude picked the bottom-left corner, away from the center where the first cards go.
  - Jonas picked a compact one-line summary of each move over floating the messages over the board too (which would cover board cells). Claude made the math open on click/tap rather than hover, since hover doesn't work on phones.
  - Claude's choice: Discard and Pass hide while cards are placed (take them back first), keeping the buttons to one row.
  - Claude's choice: the game shrinks the hand cards after each redraw until the column fits, instead of trimming lines one at a time, because the column's height changes every turn (shields, warnings, longer messages). If even 44px cards don't fit, the column shows its bottom (hand and Play) and the title row slides out of view.
- **2026-11-08: How Jokers work.**
  - From Jonas: a Joker is an owned ability, not a wild card on the board (wild cards could still come later); up to 3 at once rather than 2 or no limit; all four of the suggested Jokers.
  - Claude's choices, open to change: the prices (40, 30, 30, 35) and bonus sizes; one of the shop's 4 offers is always a Joker, leaving 3 card offers; the computer has no Jokers; online and pass-and-play games have none; chips sit on the fight number's line to save height on laptops.
  - Jokers are left out of a game's saved data when there are none, because Firebase refuses empty values in online rooms.
- **2026-11-12: The background became unsymmetrical swirling currents.**
  - Jonas's reason: "it will look a lot more pleasing to the eye and be less trippy." He suggested swirling clouds or crashing waves and picked Claude's "slow swirling currents, like ink in water."
  - Jonas asked first what it would change. Claude predicted 4 times the drawing work (the mirrored picture only needed a quarter worked out), color balance needing re-tuning, and a possible return of the grainy look. The work prediction held (about 5 times per frame); the other two didn't: the blue/purple tests passed untouched and neighboring spots differ about 8 times less than before.
  - The file keeps the name `kaleidoscope.ts`: Jonas said "a Kaleidoscope does not have to be symmetrical so the name can stay."
  - Claude's choices, open to change: background pixels twice as big (8 screen pixels, at most 180 across) to pay for drawing every pixel, which the soft shapes hide; three swirl pushes per point; currents sized by `ZOOM` 0.0038.
- **2026-11-08: How the kaleidoscope background ended up (Jonas's feedback, round by round).**
  - Jonas picked "slow, subtle" first. After seeing it: the pattern was "simplistic" and lacked color, and it felt "grainy" and low quality. So the pixel-art background (chunky pixels, flat color bands, checkerboard dither) became a smooth, blended one. The cards and buttons stay pixel art.
  - Then it was too slow to see movement, and Jonas wanted blue and purple equally. Then it was too dark and bland, and Jonas didn't like "one big circle with lines going out", so one central set of mirrors became a repeating honeycomb with the screen's middle between tiles, in brighter colors.
  - Jonas had it dimmed a little (`BRIGHTNESS` 0.8), tried a see-through box behind the side column, then asked to remove the box because it blocked the background.
  - Jonas found one background boring, so each load picks a random pattern and patterns fade into each other.
  - Finally Jonas wanted more blue because it looks more appealing, replacing "equal": purple now averages about 26% of the screen.
  - Claude's choices, open to change: a dark outline on text that sits on the background (replacing the box's job); 25-second hold and 8-second fade; speed 2.5× the first version's; a see-through board (50%); a still picture for reduced motion. The picture is mirrored, so only a quarter is calculated and copied.
- **2026-11-02: When to validate (Jonas, in the lesson).** "I will still go to check and validate every time you make a change, but only big changes like these." Small features skip full runthroughs; bugs get caught in the bigger runthroughs. Claude writes the test first and checks it fails, and drives the game in the browser with screenshots, so Jonas can play less often; Jonas still judges balance, fun, and how long a game takes.
- **2026-11-02: A dev-only "win fight" button (Claude's choice).** Winning a fight takes about 20 turns, too long to check each shop step. The button shows only under `npm run dev` (`import.meta.env.DEV`), and the published build doesn't contain it.
- **2026-10-24: Page tests use happy-dom.** A simulated browser page lets Vitest click through the real screen code (`src/main.test.ts`), for bugs that only show up on screen.
- **2026-10-29: Fix a problem before reverting it.** From the Correct It Early lesson: when a change has a problem, Jonas will say what's wrong and we try to fix it, and revert only if that fails. Recorded as a Standing correction in CLAUDE.md. (The stacked card rows of 2026-10-23 were reverted when the front card blocked the back one; fixing the overlap would have kept the layout.)
- **2026-11-15: The whole shop moves into the fight, Jokers too, with a limit of 5 Jokers.**
  - A friend suggested the shop mid-game "instead of after the fight", to make players more strategic about gold and about when to change a card.
  - Claude suggested splitting it: card offers mid-fight, Jokers between fights as the reward for winning. Jonas chose to move everything, Jokers included: "you should be able to stack jokers up to a limit (5 to match). That way, people can build a strategy with jokers and the card offerings."
  - Jonas picked a Shop button open any time on your turn over a shop that opens at set points.
  - The 2026-11-15 simulation supports the move for card offers: bought between fights, they cost more gold than they won back.
  - Order (Jonas): the shop and Jokers first, then the whole-game tutorial, "since most things will be in place."
  - Claude's choices in step 1, open to change: 3 offers, each on a different card in your hand; offers change every turn and after a discard, and reopening the shop the same turn shows the same ones; buying doesn't use your turn; the shop is hidden during the first-turn walkthrough. The Shop button sits beside the "Your hand" heading, because a fourth button under the hand pushed the buttons onto two rows on a laptop and shrank the cards. The fight shop explains +5 once above the offers instead of in each one, and Back to the fight is beside its heading, so all three offers fit on a laptop (checked at 1366×657) and there is less text.
- **2026-11-15: Every card you play has to be part of the hand.**
  - Jonas noticed a player could add cards to the end of a hand that don't belong to it and still get their damage and gold. He was "debating whether to keep or remove, but I think removing is better because it isnt in scrabble."
  - Jonas chose that with no hand at all, only one card can go down (a High Card), over keeping up to 5 unmatched cards.
  - Claude's choices, open to change: the play is refused with a message naming the extra card, like a lone face card, instead of letting it sit on the board for nothing; a card put beside a hand it isn't part of gets no multiplier from it; Sixth Card now means one extra number card that doesn't have to be part of the hand (six cards can never all be in a 5-card hand); the clock under the gold shows cards left with no turn estimate, because a turn now uses anywhere from 1 to 5 cards.
  - The computer's move search was rebuilt around plays that can be hands (single cards, matching ranks, one suit, neighbouring ranks), and it now finds straights it used to miss.
  - Claude predicted much longer fights. Measured over 30 computer-vs-computer fights each way, that was wrong: 16 turns before, 19 after; cards per turn 4.6 → 3.5; average hit 62 → 46. The computer makes real hands most turns, so nothing was retuned. A person who plays more single cards may see longer fights.
- **2026-11-15: One Joker per fight (Jonas).** Claude offered one per fight (simple, a big decision each time, but at most 3 in a 3-fight run) or a new one every few turns (reaches the limit of 5, more to track) and recommended every few turns. Jonas picked one per fight. The limit is 5 as he asked; reaching it needs longer runs or more than one Joker a fight later.
  - Claude's choices, open to change: the Joker row leaves the shop once bought; the fight shop is drawn tighter (smaller cards, no "Your turn" line while it's open) so four offers fit a laptop; the simulated player that wants Jokers buys each fight's Joker on its first turn.
- **2026-11-15: The game is named Board'em Hold'em (Jonas).** The title, browser tab, walkthrough and README changed. The name is longer, so on phones the title shrinks to stay on one line. The web address (card-clash-cs124.netlify.app) and the Firebase project keep the old name, so links friends already have still work.
- **2026-11-16: Winning a fight gives 50 gold, and the shop between fights is gone (Jonas).** Jonas picked a gold reward over a free Joker (the 2026-11-15 simulation showed Jokers are strong) or healing back to 200 (a close win would feel the same as a big one). Claude's choices, open to change: 50 gold; the "add a card" offer went with the old shop, since the fight's shop only sells changes to cards you're holding.
- **2026-11-16: Three new Jokers (Jonas took Claude's ideas).** Claude's choices, open to change: prices Wild Suit 30, Short Straight 35, Lone Wolf 25; Short Straight's 4-card straight scores as a Straight (×2.5), not a Straight Flush, even in one suit; Lone Wolf doubles the card's value before the multiplier, so a lone card on a pair also counts double. Two Jokers change what counts as a hand, so poker.ts takes optional "hand rules".
- **2026-11-16: The whole-game tutorial is a scripted practice fight (Jonas).** Jonas picked it over tips that pop up during a real fight, and set the finish line as a friend learning the game from it. Claude's choices, open to change:
  - It replaces the first-turn walkthrough instead of sitting beside it, so there is one tutorial; the new-page offer and the Tutorial button both start it.
  - The board, both decks and the computer's replies are fixed, and only the card a step asks for can be picked, so every step can name its card and spot. The computer starts at 120 gold so it ends in 9 turns.
  - Its shop sells only Short Straight, and the Joker is kept only for the practice: "Start a real run" begins with none.
  - Longer plays grow to the right, because the box covers the board's bottom-left corner on laptops.
- **2026-11-18: The practice box is moved by dragging (Jonas).** Jonas found it covered the board's bottom-left corner and forced players out of the tutorial; their finish line was being able to move it around. Jonas kept all of Claude's choices: only the grip line drags (so the buttons still click), the box can't leave the window, phones don't get the grip (the box sits in the column there), and the spot is forgotten on refresh.
- **2026-11-23: Balance from the simulation (Jonas).** Jonas first set 55–60% of runs as overpowered, then lowered it: "games like this win percent needs to be lower otherwise its too easy." He picked about 35% as the most a bot paying for one Joker should win. He felt gold snowballed and made later fights easier, so he picked giving the computer more gold over shrinking the +50 reward (bosses come later). Results:
  - The computer starts fights 1, 2 and 3 with 200, 260 and 320 gold (Claude's numbers, checked by the simulation).
  - Joker prices: Sixth Card 50 (was 40), Red Hot 40 (30), Piggy Bank 60 (30), Hitchhiker 50 (35), Wild Suit 30, Short Straight 20 (35), Lone Wolf 35 (25). Jonas asked for the first three; Claude raised Red Hot and Lone Wolf too since the 35% line covers every Joker, and suggested 60 for Piggy Bank as a margin over its 34% at 55.
  - Card offers: +5 for 15 (was 25), suit change 12 (20), remove 10 (15), since they cost more than they won back (Jonas).
  - Wild Suit is stronger instead of cheaper: hearts and diamonds count as one suit too (Claude's suggestion; Jonas was open to cheaper or stronger).
- **2026-11-23: A full set of Jokers can swap one out (Jonas).** With 9-fight runs, players reach the 5-Joker limit. Jonas's finish line: a player at the cap can replace one. Claude's choices, open to change: the swap costs the new Joker's full price and the old one is given up with no refund (a refund would make swaps nearly free); the new Joker takes the old one's place in the list; the simulated bots don't swap.
- **2026-11-23: Sixth Card stays as it is (Jonas).** Jonas thought it only let you play a 6th card, and saw a Two Pair plus a 9 as a bug. It has allowed one extra card outside the hand since the 2026-11-15 "part of the hand" rule (otherwise a 6th card could never be played). Jonas: "if it is a feature keep it… Maybe reword it." So it's worded more clearly and the move's math names the extra card. Options not taken: only after a 5-card hand, or back to just 6 cards.
- **2026-11-23: How the boss rules work (Claude's choices, open to change).** The boss's name is hidden with its rule, since "The Thief" gives the rule away. The Wall is revealed when its shield first blocks you, The Miser when you open the Shop, The Thief on your first play while owning a Joker (with no Jokers it does nothing and stays hidden). The Thief also takes Sixth Card's extra card. Bots don't need changes: the Miser's closed Shop and the Thief's Joker rule apply to them too.
- **2026-11-23: The smarter computer is measured, not guessed (Jonas).** Jonas picked three ideas (save good cards, don't set the player up, smarter Kings) and the finish line "beats the old computer clearly more than half the time". Each idea was kept only if `npm run versus` showed it helped, so saving cards was dropped even though Jonas picked it. Claude's choices, open to change: the look-ahead checks 8 moves; it guesses the player's hand from cards they haven't played, never their real hand; the simulated players keep the old brain as a stand-in for a person, so re-tuning shows how much harder the smarter computer made runs.
- **2026-11-23: Runs are saved in the browser (Jonas).** With 9-fight runs, losing one to a refresh would hurt most. Jonas's finish line: refresh mid-fight and be back in the same fight; a finished run keeps its result showing (he picked that over clearing it). Claude's choices, open to change: localStorage on this device only (no account or server); shop offers are saved so a refresh can't reroll them; leaving for 2-player, online or the practice clears the save; a broken or old-version save is ignored.
- **2026-12-02: The game is licensed under Apache 2.0 (Jonas).** In the Take Responsibility lesson Jonas wanted people to be able to make videos of the game and use it as long as they credit Jonas, and chose a permissive license because copies are inevitable if the game spreads. Jonas picked Apache, a permissive license like MIT. Copyleft (GPL) and keeping all rights reserved were considered. `LICENSE` has the official text and `NOTICE` the copyright line (Jonas Gregory, 2026) and the third-party licenses.
- **2026-10-13: Collaboration style is Explained.** Jonas wants to understand the code Claude writes.

## Problems

- **2026-11-18: The dragged practice box slid off-screen and squeezed into a column of words when the window shrank.** Jonas found it. It was only kept in bounds on redraws, measured before it was on the page (size 0), and its width was free to shrink against the edge. Now it is placed after drawing and on every resize, and has a set width. The edge math is in keepOnScreen.ts with tests.
- **2026-11-16: The game didn't load at all in a window 0 pixels wide.** Found when the browser pane was hidden: the background asked for a 0-pixel image, which throws, and that stopped the rest of the page. A tab opened in the background could hit the same thing. The background now uses at least 1 pixel each way; a test fails on the old code.
- **2026-11-16: The 20-game computer test ran past its 20-second limit,** with or without tonight's changes (27 s on the old code), since the move search was rebuilt on 2026-11-15. Cut to 10 games, as on 2026-10-23.
- **2026-11-08: Claude couldn't see the background move.** Browsers pause animation frames on hidden pages, and the app's browser pane was often hidden, so a check showed 0 pixels changing. Tests that step the animation loop by hand and screenshots seconds apart stood in for it, and Jonas judged the motion. Some screenshots also came out zoomed in; the canvas data was still correct, so this looks like a quirk of the screenshot tool (not proven).
- **2026-11-08: The color balance kept swinging.** Purple's share ran from 2% to 72% over time, because the whole screen drifted through the color cycle together. Stretching the color waves so each screen spans the whole cycle fixed most of it. Testing 8 random patterns then caught dull, too-dark color picks, fixed by taking one color from each of several groups. Purple can still reach about 54% at some moments.
- **2026-11-08: A backing box broke the laptop layout.** Padding on the side column's box wrapped the header buttons, shrank the cards to their minimum and clipped the title. Found by checking with a card placed; fixed, and the box was later removed.

- **2026-11-04: Each fix for the side column pushed the overflow somewhere else.** Moving the walkthrough out (2026-11-03) squeezed the messages to a sliver; showing the messages in full pushed Play below the fold; a compact last move fixed that until cards were placed, when "This turn" and a second row of buttons pushed Play down again. Measuring the column in the browser at 1366×657 at each step found each cause. Fitting the card size to the leftover space handles all of them; Claude checked Play stayed in view over 6 turns (16 checks).

- **2026-11-02: The first online lobby passed every check but wasn't what Jonas wanted.** Claude's tests and two-tab browser check only covered joining. When Jonas played after joining, each tab was still a vs-computer fight labeled "Fight 1 of 3", and the lobby box pushed the hand down so every turn needed scrolling. Fixed by having the lobby replace the fight (as the shop does) and putting it above the board on narrow windows; the page test now checks the fight is hidden.

- **2026-11-02: Cards shrank to about 31px in the Claude app's browser pane.** Jonas saw it after upgrading a card; Chrome was fine. The cause was the window, not the upgrade: on laptop widths, card size was `(window height − 32rem) × 5/14` with no minimum, and the pane is short (about 630px). The header buttons wrapping and the new "Fight 1 of 3" label had also used up some of that 32rem. Fixed with a 4rem minimum and a scrolling side column. Page tests can't measure real sizes (happy-dom does no layout), so this was checked in the browser instead.
- **2026-11-02: Publishing to Netlify hit two snags.**
  - PowerShell refused `npx` ("running scripts is disabled"). Rather than change the Windows security setting, the terminal uses `npx.cmd`; npm scripts aren't affected.
  - The new site was locked to Netlify team members (a login page for everyone else). Jonas set Visitor access to public in the Netlify dashboard.
- **2026-10-24: "How to play" reopened whenever Jonas picked a card.** The page is rebuilt on every click, and it was rebuilt open whenever no move had been made yet. Now the game remembers whether the player opened or closed it. A page test covers it; it fails on the old code.

- **2026-10-23: The 50-game computer test started timing out.** Scoring poker hands made each computer move about 6 ms, so 50 whole games took about 6 s, over Vitest's 5 s limit. Cut the test to 20 games (about 2 s).

- **2026-10-13: Node.js wasn't installed.** Installed Node 24 LTS with `winget`.
- **2026-10-13: Build error "Cannot find module './style.css'".** TypeScript didn't know CSS imports are allowed. Fixed by adding `src/vite-env.d.ts`, which references Vite's types.

## Earlier: ClassHub (2026-10-06 to 2026-10-22)

The first idea was ClassHub, a grade calculator that knew each syllabus's weighting rules, with grade import (paste or picture OCR), a calendar, and syllabus import from PDF. Its full code and plan are in git history up to commit `49faa35`. The announcement due-date finder was planned on 2026-10-22 but never built.
