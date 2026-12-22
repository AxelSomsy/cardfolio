import Link from "next/link";
import type { Metadata } from "next";
import { hadesArticle } from "@/lib/articles";

export const metadata: Metadata = { title: hadesArticle.title + " — Cardfolio", description: hadesArticle.summary };

const weapons = ["Gauntlet", "Shield", "Blade", "Spear", "Bow", "Railgun"];
const affinities: (number | null)[][] = [
  [null, 2, 0, 1, -1, -2],
  [-2, null, 2, 0, 1, -1],
  [0, -2, null, -1, 2, 1],
  [-1, 0, 1, null, -2, 2],
  [1, -1, -2, 2, null, 0],
  [2, 1, -1, -2, 0, null],
];
const cardTypes = [
  { type: "Hero", card: hadesArticle.cards.hero, description: "Represents the player. A hero has a starting power and a special effect, fights every encounter and carries weapons." },
  { type: "Weapon", card: hadesArticle.cards.weapon, description: "Adds a power bonus and may change the battle through a special effect. Its background indicates its predilection area." },
  { type: "Monster", card: hadesArticle.cards.monster, description: "Weakens the opposing hero during their escape. Monsters have a power value, an area and potentially special or Elite effects." },
];

export default function HadesRulesPage() {
  return <main className="shell article-page">
    <nav className="article-breadcrumb" aria-label="Breadcrumb"><Link href="/articles">← All articles</Link></nav>
    <article>
      <header className="article-heading">
        <p className="eyebrow">HADES · FAN MINI-GAME</p>
        <h1>Escape Hades <em>Mini-game rules</em></h1>
        <p className="article-lede">{hadesArticle.summary}</p>
        <p className="muted">Axel Somsy · Original concept published 18 &amp; 25 July 2022</p>
      </header>
      <div className="article-body">
        <nav className="article-contents" aria-label="On this page">
          <h2>Contents</h2>
          <a href="#concept">The concept</a><a href="#cards">Card types</a><a href="#setup">Preparation</a><a href="#escape">Escape and clash</a><a href="#battle">Battle rules</a><a href="#bonuses">Bonuses</a><a href="#progression">Integration into Hades</a>
        </nav>
        <section id="concept">
          <h2>The concept</h2>
          <p>Escape is a proposed trading card mini-game for Hades. Inspired by Zagreus's repeated attempts to leave the Underworld, it imagines the shades creating a card game for the inhabitants of the House of Hades.</p>
          <p>Two heroes attempt to escape, each facing the monsters chosen by the other player. Surviving the encounters builds toward a direct confrontation. The system was balanced around a human player facing an AI; each encounter is intended to feel like a puzzle, rewarding careful deck construction, weapon sequencing and resource management.</p>
        </section>
        <section id="cards">
          <h2>Three types of cards</h2>
          <div className="article-card-types">
            {cardTypes.map(({type,card,description}) => <div key={type} className="article-card-type"><Link href={"/card/" + card.id} className="article-card-art"><img src={card.image} alt={card.name + " card"} loading="lazy"/></Link><h3>{type}</h3><p>{description}</p><Link className="article-text-link" href={"/card/" + card.id}>{card.name} →</Link></div>)}
          </div>
          <p>Names and numerical values are at the top of each card, with effects at the bottom. Heroes and monsters display power, whereas weapons display a bonus. The background colour of monsters and weapons identifies their associated area.</p>
        </section>
        <section id="setup">
          <h2>1. Preparation</h2>
          <div className="deck-recipe" aria-label="Each deck contains nine cards"><div><strong>1</strong><span>Hero</span></div><div><strong>3</strong><span>Weapons</span></div><div><strong>5</strong><span>Monsters</span></div></div>
          <ol><li>Reveal both players' decks at the beginning of the game.</li><li>Arrange your five monster cards in the order you want your opponent to encounter them, forming your monster pile.</li><li>Take your three weapon cards into your hand. Both heroes are ready to begin their escape.</li></ol>
        </section>
        <section id="escape">
          <h2>2. The escape</h2>
          <h3>Normal encounters</h3>
          <p>Each player reveals the top monster of their opponent's monster pile, chooses a weapon from their hand and fights that monster. Discard the weapon after the encounter. Repeat this process for three normal encounters, unless a hero is defeated earlier. After the normal encounters, both players retrieve their three weapons.</p>
          <h3>Elite encounters</h3>
          <p>Fight the two remaining monsters in the same manner, but activate the monsters' Elite effects whenever applicable. Discard the weapon used in each encounter. Each surviving hero should have one weapon left when the monster piles are empty.</p>
          <h2>3. The clash</h2>
          <p>Equip your final weapon and fight the opposing hero. Apply the weapon-affinity modifiers. The clash ends as soon as at least one hero reaches zero power or lower; the hero with the greater remaining power wins. A hero who reaches zero or less during the escape loses before the clash.</p>
        </section>
        <section id="battle">
          <h2>Resolving a battle</h2>
          <ol><li>Trigger applicable effects and calculate the combatants' power, including weapon bonuses and area or affinity modifiers.</li><li>Both combatants normally deal damage simultaneously, reducing the other combatant's current power by their own power. Card effects may modify this order or the damage dealt.</li><li>Repeat until one combatant's power is zero or lower.</li><li>Resolve any applicable end-of-battle effects and discard the weapon used in a monster encounter.</li></ol>
          <div className="battle-example"><h3>Example: Zagreus vs. Wretched Lout</h3><p>Zagreus begins with 15 power, equips the Stygian Blade for +2 and receives another +2 for matching the monster's area.</p><div className="battle-calculation"><span>15 <small>Hero</small></span><b>+</b><span>2 <small>Weapon</small></span><b>+</b><span>2 <small>Area</small></span><b>=</b><strong>19 <small>Power</small></strong></div><p>The Wretched Lout has 5 base power. Its effect blocks the first hit, illustrating why card effects must be taken into account before resolving damage.</p><Link className="article-text-link" href="/card/3e0df6df-37b3-4d01-a7be-098b72cfa4e5">See Wretched Lout →</Link></div>
          <p className="article-note">The original prototype does not specify every timing edge case (including an exact tie in the clash) or how temporary modifiers are carried between encounters.</p>
        </section>
        <section id="bonuses">
          <h2>Power bonuses</h2>
          <h3>Predilection area</h3>
          <p>A hero gains <strong>+2 power</strong> when the monster belongs to the area associated with the equipped weapon. Use the background colour of the cards to identify a matching area.</p>
          <h3>Weapon affinity</h3>
          <p>In the final clash, each weapon is stronger or weaker against particular opposing weapon types. Choose the weapon for your hero in the row, and your opponent's weapon in the column. The value is added to your hero's power.</p>
          <div className="affinity-scroll" tabIndex={0} role="region" aria-label="Weapon affinity table, scroll horizontally if needed"><table className="affinity-table"><caption>Weapon affinity modifiers</caption><thead><tr><th scope="col">Your weapon</th>{weapons.map(w => <th scope="col" key={w}>{w}</th>)}</tr></thead><tbody>{affinities.map((row,i) => <tr key={weapons[i]}><th scope="row">{weapons[i]}</th>{row.map((value,j) => <td key={weapons[j]} className={value === null ? "affinity-na" : value > 0 ? "affinity-positive" : value < 0 ? "affinity-negative" : "affinity-neutral"}>{value === null ? "—" : value > 0 ? "+" + value : value === 0 ? "0" : "−" + Math.abs(value)}</td>)}</tr>)}</tbody></table></div>
          <p className="muted">Very weak −2 · Weak −1 · Neutral 0 · Strong +1 · Very strong +2. The original chart leaves same-weapon matchups blank.</p>
        </section>
        <section id="progression">
          <h2>Integration into the House of Hades</h2>
          <p>The mini-game was designed for the time between escape attempts, giving the House's inhabitants another reason to interact with Zagreus. Characters can challenge him depending on story progress and previous victories; once defeated, a challenger does not repeat the same challenge.</p>
          <p>There are three proposed ways to acquire cards:</p><ul><li>Receive cards from characters after building a bond with them.</li><li>Trade cards with other inhabitants of the Underworld.</li><li>Receive packs from the shades at progression milestones.</li></ul>
          <p>The original design also identified a limitation: the card game ties naturally into Hades' relationship system, but not directly into dungeon crawling. Unlocking new keepsakes through the mini-game was suggested as a possible way to connect it more closely to the main game.</p>
        </section>
        <section className="article-sources">
          <h2>Original design posts</h2>
          <ul><li><a href="https://www.instagram.com/p/CgKRgvJo94P/" target="_blank" rel="noopener noreferrer">Part 1 — Concept and design process (18 July 2022) ↗</a></li><li><a href="https://www.instagram.com/p/Cgcv6Lwo68J/" target="_blank" rel="noopener noreferrer">Part 2 — Game system (25 July 2022) ↗</a></li></ul>
          <p className="muted">Unofficial fan-design concept inspired by Hades by Supergiant Games.</p>
        </section>
      </div>
    </article>
    <footer>CARDFOLIO <span>— A game design portfolio</span></footer>
  </main>;
}
