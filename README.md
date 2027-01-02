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
- `src/rules/economy.ts`: the chest, craft queue, gear, selling, the workshop, levels, stage wins, and the "Next up" hint
- `src/rules/pacing.test.ts`: a simulated player, comparing one visit a day, two, and hourly
- `src/ui/Home.tsx`: the home screen, top bar and bottom menu, which the other screens open inside
- `src/ui/Heroes.tsx`, `Craft.tsx`, `Gear.tsx`, `Shop.tsx` (the workshop), `Stash.tsx` (the chest), `Settings.tsx`: one screen each
- `src/ui/Gateway.tsx`: the stone gateway on the home screen, with a view for each stage
- `src/ui/Reveal.tsx`: everything that just finished, on one screen
- `src/ui/bits.tsx` and `icons.tsx`: shared tiles and panels, and the drawn icons, battlefield, forge and anvil
- `src/ui/FightScreen.tsx`: the fight and its result

## How crafting works

- A chest fills on its own for up to 30 hours with gold, iron, wood and cloth, plus parts once stages are beaten. What
  has been collected has no limit.
- Three slots work through one queue with no length limit. A piece is paid for when it is queued, and its quality is
  settled then too, so reloading cannot change it. Finished pieces wait to be revealed.
- Any unfinished piece can be cancelled for a full refund, even one being worked on. The rest of the queue moves up.
- Each line has a plain piece (1-2 minutes), then stronger ones (half an hour to 5 hours) that use up earlier pieces and
  parts from the chest. Missing plain pieces are made along the way for their materials. Great and Epic pieces are never
  used up.
- Quality is Common 65%, Good 25%, Great 8% or Epic 2%. Making 6 of a piece halves its time, 12 cuts its materials by a
  quarter, and 20 doubles the chance of Great and Epic.
- Spare pieces go in a bag with limited room, and can be sold for gold.
- The workshop has five stations, improved one at a time over hours or days. They make gear stronger, add a craft slot,
  swap parts, and make the bag and chest bigger.
- Each stage can be retried until it is won, then never fought again. A win pays nothing by itself; it makes the chest
  fill faster for good. Hours already in the chest keep the old rate.

## Elements and gear

- Water beats Fire, Fire beats Nature, and Nature beats Water. The right element deals double damage.
- A hero's first skill uses their weapon's element. The other two use the hero's own element, or the weapon's if the hero
  has none. Zoe is Fire; Beorn, Troy and Revere have none.
- Heroes wear a weapon, head, chest, boots and a trinket. Each armor piece with an element takes a sixth off damage from
  the element it beats, and adds a sixth to damage from the element that beats it. A full set is half less or half more.
  Pieces add up, so nobody becomes immune.
- Each material has a character: Fire hits hard, Water protects, Silk is quick, Bark is tough but slow, and Inferno hits
  hardest but slows its hero down.
- Trinkets have no element: Mending heals each turn, Swift brings the first turn forward, and Focus strengthens the
  second and third skills.
- Older saves turn each suit of armor into a cap, vest and boots that together give the same power.

## Hero stats

Each hero has stamina, power, defense, speed and crit, set in `content.ts`. Levels raise stamina and power; gear can
add to any stat. Heroes' hits can crit for double damage;
enemies' hits, burns and heals cannot. The fight tests against `balance/` run with crits off and without Zoe's own element,
since the paper fights came before both.

## Placeholder numbers

All costs, times, odds, crit chances and gear bonuses were picked as starting points. They are in `items.ts`, `economy.ts` and `content.ts`.
In the simulation on auto, a player who swaps gear to suit each stage usually beats the boss around day 5 visiting twice
a day, or day 7 visiting once.

## Not in yet

Workers, daily orders, Nature gear, hero ranks, summons, the recruiter and the scripted tutorial.
