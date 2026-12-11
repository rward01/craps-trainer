# Craps Trainer

A craps game and learning tool. Roll the dice, place bets on a realistic-looking craps table, and learn how each bet pays, all with pretend money.

> **Status:** early days. The game rules are being built first, and the screens come after.

## What it will do

- **Play craps alone.** Roll the dice and watch the puck turn ON and OFF by the real craps rules.
- **A table that looks real.** Pass line, don't pass, come, don't come, field, horn, and bets on 2, 3, 11 and 12, plus a C&E bet.
- **Lots of bets.** Pass line with odds (3-4-5x), place, buy, hardways, the world bet, and other popular bets.
- **Pretend casino chips.** $1, $5, $25, $100, $500 and $1000. Only proper bet amounts are allowed.
- **Bankroll tracking.** Keeps score of your bets, wins and losses. If your bankroll hits zero, it's game over, and you can press restart.
- **Tell the dealer to turn bets off** when you want.

## Learning while you play

- **Tap for help.** Tap any bet to see what it is and what it pays.
- **Live roll coach.** Explains what happened after every roll. You can switch it on or off.

## Plans for later

- Play with friends (more than one player). The game rules are kept separate from the screen so this can be added without starting over.
- Your own photos of a craps table and dice.

## How it is built

- Next.js app, to be run on Vercel
- TypeScript
- Vitest for tests

## Run the tests

```bash
npm install
npm test
```
