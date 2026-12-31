# Forge & Fortune 2

Chapter 1 as a phone-sized web page: a one-screen home menu, five fights, and queued crafting. Fights follow a
separate design doc. Crafting and crits follow newer decisions that the doc does not describe yet.

```
npm install
npm run dev      # play it
npm run phone    # serve it to phones on the same Wi-Fi, port 5200
npm test         # rules, checked against the paper fights in balance/
npm run build    # static site in dist/
```

Saves live in the browser. Settings has a **Copy test log** button. **Tester tools** (skip time, open stages, add
resources, set power) show in development, or on a built page with `?test` on the end of the address.

## Where things are

- `src/rules/content.ts`: heroes, skills, enemies and stages
- `src/rules/fight.ts`: the fight engine, with no interface code
- `src/rules/items.ts`: blueprints, costs, times, qualities, and what each stage adds to the chest
- `src/rules/economy.ts`: the chest, craft queue, fusing, gear, levels, stage wins, and the "Next up" hint
- `src/rules/pacing.test.ts`: a simulated player, comparing one visit a day, two, and hourly
- `src/ui/Home.tsx`: the one-screen menu; `sheets.tsx` holds the panels that open over it, `Reveal.tsx` the finished-piece reveal
- `src/ui/FightScreen.tsx`: the fight and its result

## How crafting works

- A chest fills on its own for up to 30 hours with gold, iron, wood and cloth, plus parts once stages are beaten. What
  has been collected has no limit.
- Three slots work through one queue with no length limit. A piece is paid for when it is queued, and its quality is
  settled then too, so reloading cannot change it. Finished pieces wait to be revealed.
- Any unfinished piece can be cancelled for a full refund, even one being worked on. The rest of the queue moves up.
- Each line has a plain piece (2 minutes), then stronger ones (1-5 hours) that use up earlier pieces and parts
  from the chest. Better ingredients raise the odds of a better result.
- Three of the same piece and quality fuse into one of the next quality.
- Each stage can be retried until it is won, then never fought again. A win pays nothing by itself; it makes the chest
  fill faster for good. Hours already in the chest keep the old rate.

## Hero stats

Each hero has stamina, power, defense, speed and crit, set in `content.ts`. Levels and gear raise stamina and power only.
Their combined size is shown as **Rating**, where 100 is a brand new hero. Heroes' hits can crit for double damage;
enemies' hits, burns and heals cannot. The fight tests against `balance/` run with crits off.

## Placeholder numbers

All costs, times, odds, crit chances and gear bonuses were picked as starting points. They are in `items.ts`, `economy.ts` and `content.ts`.
In the simulation on auto, twice a day is about 4% behind the power of hourly visits after 10 days and 2% after 20. Once a
day is about 6% and 3% behind. Both usually beat the boss around day 5, and hourly visits around day 3.

## Not in yet

Workers, daily orders, armor elements, trinkets, hero ranks, summons, the recruiter and the scripted tutorial.
