begin;
create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  subtitle text not null default '' check (char_length(subtitle) <= 200),
  summary text not null default '' check (char_length(summary) <= 1000),
  category text not null default '',
  byline text not null default '',
  cover_url text,
  body text not null default '',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint article_published_content check (status <> 'published' or (published_at is not null and length(btrim(body)) > 0))
);
alter table public.articles enable row level security;
revoke all on table public.articles from public, anon, authenticated;
grant select on table public.articles to anon, authenticated;
grant insert, update on table public.articles to authenticated;
create policy "Published articles are publicly readable" on public.articles for select to anon, authenticated using (status = 'published');
create policy "Admins can read all articles" on public.articles for select to authenticated using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can create articles" on public.articles for insert to authenticated with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can update articles" on public.articles for update to authenticated using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create index articles_public_listing on public.articles(published_at desc) where status = 'published';

-- Migrate the already-public Hades rules article without changing its URL.
insert into public.articles(slug,title,subtitle,summary,category,byline,cover_url,body,status,published_at)
values ('hades-mini-game','Escape Hades','Mini-game rules','A fan-designed card game for the House of Hades: build your deck, survive monster encounters and face your rival in a final clash.','Hades · Fan mini-game','Axel Somsy · Original concept published 18 & 25 July 2022','https://qeiccsxvwkgkagjobjdz.supabase.co/storage/v1/object/public/card-image/38c1e44b-166a-49bb-bbcc-891f9bd0c6a2-00_H_Zagreus.png','## The concept

Escape is a proposed trading card mini-game for Hades. Inspired by Zagreus''s repeated attempts to leave the Underworld, it imagines the shades creating a card game for the inhabitants of the House of Hades.

Two heroes attempt to escape, each facing the monsters chosen by the other player. Surviving the encounters builds toward a direct confrontation. The system was balanced around a human player facing an AI; each encounter is intended to feel like a puzzle, rewarding careful deck construction, weapon sequencing and resource management.

## Three types of cards

| Hero | Weapon | Monster |
| :--- | :--- | :--- |
| [![Zagreus card](https://qeiccsxvwkgkagjobjdz.supabase.co/storage/v1/object/public/card-image/38c1e44b-166a-49bb-bbcc-891f9bd0c6a2-00_H_Zagreus.png)](/card/51dc41f3-0488-49f1-875d-d1e31f8d49fc) | [![Sword card](https://qeiccsxvwkgkagjobjdz.supabase.co/storage/v1/object/public/card-image/bce38b17-067e-498d-a1c9-6eff1eba7158-05_W_Sword-2-.webp)](/card/ac2edd1d-1fd6-45e7-ac99-122289adf6b9) | [![Wretched Thug card](https://qeiccsxvwkgkagjobjdz.supabase.co/storage/v1/object/public/card-image/6abf1fbc-36fe-4466-a691-ce0bf81ee782-12_M_Wretched-Thug.webp)](/card/39714e26-01f7-4126-a85d-cd30e9677e83) |
| Represents the player. A hero has a starting power and a special effect, fights every encounter and carries weapons. | Adds a power bonus and may change the battle through a special effect. Its background indicates its predilection area. | Weakens the opposing hero during their escape. Monsters have a power value, an area and potentially special or Elite effects. |
| [Zagreus →](/card/51dc41f3-0488-49f1-875d-d1e31f8d49fc) | [Sword →](/card/ac2edd1d-1fd6-45e7-ac99-122289adf6b9) | [Wretched Thug →](/card/39714e26-01f7-4126-a85d-cd30e9677e83) |

Names and numerical values are at the top of each card, with effects at the bottom. Heroes and monsters display power, whereas weapons display a bonus. The background colour of monsters and weapons identifies their associated area.

## 1. Preparation

| Heroes | Weapons | Monsters |
| :---: | :---: | :---: |
| **1** | **3** | **5** |

1. Reveal both players'' decks at the beginning of the game.
2. Arrange your five monster cards in the order you want your opponent to encounter them, forming your monster pile.
3. Take your three weapon cards into your hand. Both heroes are ready to begin their escape.

## 2. The escape

### Normal encounters

Each player reveals the top monster of their opponent''s monster pile, chooses a weapon from their hand and fights that monster. Discard the weapon after the encounter. Repeat this process for three normal encounters, unless a hero is defeated earlier. After the normal encounters, both players retrieve their three weapons.

### Elite encounters

Fight the two remaining monsters in the same manner, but activate the monsters'' Elite effects whenever applicable. Discard the weapon used in each encounter. Each surviving hero should have one weapon left when the monster piles are empty.

## 3. The clash

Equip your final weapon and fight the opposing hero. Apply the weapon-affinity modifiers. The clash ends as soon as at least one hero reaches zero power or lower; the hero with the greater remaining power wins. A hero who reaches zero or less during the escape loses before the clash.

## Resolving a battle

1. Trigger applicable effects and calculate the combatants'' power, including weapon bonuses and area or affinity modifiers.
2. Both combatants normally deal damage simultaneously, reducing the other combatant''s current power by their own power. Card effects may modify this order or the damage dealt.
3. Repeat until one combatant''s power is zero or lower.
4. Resolve any applicable end-of-battle effects and discard the weapon used in a monster encounter.

### Example: Zagreus vs. Wretched Lout

Zagreus begins with 15 power, equips the Stygian Blade for +2 and receives another +2 for matching the monster''s area.

**15 (Hero) + 2 (Weapon) + 2 (Area) = 19 power**

The Wretched Lout has 5 base power. Its effect blocks the first hit, illustrating why card effects must be taken into account before resolving damage.

[See Wretched Lout →](/card/3e0df6df-37b3-4d01-a7be-098b72cfa4e5)

> The original prototype does not specify every timing edge case (including an exact tie in the clash) or how temporary modifiers are carried between encounters.

## Power bonuses

### Predilection area

A hero gains **+2 power** when the monster belongs to the area associated with the equipped weapon. Use the background colour of the cards to identify a matching area.

### Weapon affinity

In the final clash, each weapon is stronger or weaker against particular opposing weapon types. Choose the weapon for your hero in the row, and your opponent''s weapon in the column. The value is added to your hero''s power.

| Your weapon | Gauntlet | Shield | Blade | Spear | Bow | Railgun |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Gauntlet | — | +2 | 0 | +1 | −1 | −2 |
| Shield | −2 | — | +2 | 0 | +1 | −1 |
| Blade | 0 | −2 | — | −1 | +2 | +1 |
| Spear | −1 | 0 | +1 | — | −2 | +2 |
| Bow | +1 | −1 | −2 | +2 | — | 0 |
| Railgun | +2 | +1 | −1 | −2 | 0 | — |

Very weak −2 · Weak −1 · Neutral 0 · Strong +1 · Very strong +2. The original chart leaves same-weapon matchups blank.

## Integration into the House of Hades

The mini-game was designed for the time between escape attempts, giving the House''s inhabitants another reason to interact with Zagreus. Characters can challenge him depending on story progress and previous victories; once defeated, a challenger does not repeat the same challenge.

There are three proposed ways to acquire cards:

- Receive cards from characters after building a bond with them.
- Trade cards with other inhabitants of the Underworld.
- Receive packs from the shades at progression milestones.

The original design also identified a limitation: the card game ties naturally into Hades'' relationship system, but not directly into dungeon crawling. Unlocking new keepsakes through the mini-game was suggested as a possible way to connect it more closely to the main game.

## Original design posts

- [Part 1 — Concept and design process (18 July 2022) ↗](https://www.instagram.com/p/CgKRgvJo94P/)
- [Part 2 — Game system (25 July 2022) ↗](https://www.instagram.com/p/Cgcv6Lwo68J/)

*Unofficial fan-design concept inspired by Hades by Supergiant Games.*','published',now());
commit;