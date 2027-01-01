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
- `src/ui/Home.tsx`: the home screen, top bar and bottom menu, which the other screens open inside
- `src/ui/Heroes.tsx`, `Forge.tsx`, `Settings.tsx`: one screen each; `Stash.tsx` holds the chest, fuse and gear screens
- `src/ui/Gateway.tsx`: the stone gateway on the home screen, with a view for each stage
- `src/ui/Reveal.tsx`: finished pieces, shown one at a time
- `src/ui/bits.tsx` and `icons.tsx`: shared tiles and panels, and the drawn icons, battlefield, forge and anvil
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

## Elements and gear

- Water beats Fire, Fire beats Nature, and Nature beats Water. The right element deals double damage.
- A hero's first skill uses their weapon's element. The other two use the hero's own element, or the weapon's if the hero
  has none. Zoe is Fire; Beorn, Troy and Revere have none.
- Heroes wear a weapon, head, chest, boots and a trinket. Each armor piece with an element takes a sixth off damage from
  the element it beats, and adds a sixth to damage from the element that beats it. A full set is half less or half more.
  Pieces add up, so nobody becomes immune. Silk and Bark have no element, but give more stamina and power.
- Trinkets have no element: Mending heals each turn, Swift brings the first turn forward, and Focus strengthens the
  second and third skills.
- Older saves turn each suit of armor into a cap, vest and boots that together give the same power.

## Hero stats

Each hero has stamina, power, defense, speed and crit, set in `content.ts`. Levels and gear raise stamina and power only.
Their combined size is shown as **Rating**, where 100 is a brand new hero. Heroes' hits can crit for double damage;
enemies' hits, burns and heals cannot. The fight tests against `balance/` run with crits off and without Zoe's own element,
since the paper fights came before both.

## Placeholder numbers

All costs, times, odds, crit chances and gear bonuses were picked as starting points. They are in `items.ts`, `economy.ts` and `content.ts`.
In the simulation on auto, visiting once a day, twice a day or hourly all give about the same power after 10 and 20 days,
and usually beat the boss around day 3 or 4.

## Not in yet

Workers, daily orders, Nature gear, hero ranks, summons, the recruiter and the scripted tutorial.
