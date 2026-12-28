# OSRIC Character Builder

A HeroLab-style character builder for **OSRIC 3.0**. It walks you through making a character by the rules (abilities, ancestry, class, alignment and hit points, details, equipment, spells), keeps your characters, levels them up and prints a character sheet.

It is a plain static web page: HTML, CSS and JavaScript with no build step and no dependencies.

## Running it

The page loads `spells.json` with `fetch`, so it must be served over HTTP. Opening `index.html` straight from disk (`file://`) mostly works, but the spell lists and descriptions won't load.

Pick any one of these from the repository folder, then open http://localhost:8000 in a browser.

```sh
# Python 3 (macOS and most Linux have it)
python3 -m http.server 8000

# Node.js
npx serve -l 8000 .
```

On Windows without either installed, install Python from python.org and use the first command, or use any static file server you like.

### Hosting it for your group

Because it is only static files, you can host it anywhere that serves files, such as GitHub Pages (Settings > Pages > deploy from the `main` branch root), Netlify or an ordinary web server.

## Where characters are saved

- **Run from this repository:** characters are saved in your browser's local storage, so they stay on that browser on that computer. Use **Export** on a character to save a `.json` file and **Import file** to load one (for backups or to move a character to another device).
- **The claude.ai artifact version:** when the page runs as a Claude artifact, it uses that platform's shared storage instead, so the whole party sees each other's characters and each player can edit only their own.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page layout and all styles, including the print styles for the character sheet |
| `rules.js` | Tables transcribed from the OSRIC 3.0 Player Guide: ability tables, ancestries, classes, XP, saves, to-hit, thief skills, turn undead, weapons, armour and gear |
| `engine.js` | Works out every derived number (AC, saves, attacks, hit points, thief skills, spell slots, proficiencies, class features) from a character |
| `app.js` | The user interface: roster, the nine-step editor, level-up, daily spells and the printable sheet |
| `spells.json` | The spell list with stat blocks, short summaries and book excerpts |

## Features

- Permanent changes to maximum hit points (for example a +3 granted by the GM), with a reason, on the Play page; listed with the rolls on the hit points step
- Ability rolling (several methods), ancestry and class requirements, multi-classing, level limits and prime requisite XP bonuses
- Equipment shop with encumbrance and movement, weapon and armour restrictions, and proficiency slots
- **Money earned or spent:** type an amount and coin (for example 47 gp) and the builder adds it to the purse, or spends it and makes change; on the Equipment step and above the character sheet, with the last few entries shown
- **GM exceptions** for house rules, such as letting a cleric use a spear
- Spell books and **spells memorised today**, with cast tick boxes and a "New day" reset; the sheet prints the full book description of each memorised spell (`text` in `spells.json`, taken from the Player Guide; tables that did not extract cleanly point to the page instead)
- Level-up with XP awards, an optional **GM XP bonus** (default 10%) and hit point rolls, plus a history log
- A **Play** page for the table: track hit points (damage, healing, unconscious and dead at −10), tick off memorised spells as you cast them with their full text to hand, keep session notes, track carried items and magic items (potions, rings, wands and so on, with type, notes and charges; magic items also get their own box on the printed sheet), with ability scores, the attack matrix, saves and weapons to hand, and add or spend money, all on one page and saved as you go
- Printable character sheet with saves, attacks, thief skills, turn undead and a **Class abilities** box showing only the numbers for the current level

## Rule readings

Where the book is unclear, the builder makes these choices: AC is shown both ways, as in `6 [14]`; age adjustments are optional; multi-class characters roll starting gold for their best class; multi-class first-level hit points are each class's die plus CON, summed and then divided by the number of classes; levels stop at 20; and the GM XP bonus adds to the prime requisite bonus. Dual-classing is not built yet.

This is an unofficial fan tool and is not affiliated with the OSRIC authors or publisher.
