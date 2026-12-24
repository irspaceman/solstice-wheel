# The Solstice Wheel

A private divination wheel. Hold a question, cast the Sun for the situation, then the Moon for your response to it.

**[Open the Solstice Wheel](https://irspaceman.github.io/solstice-wheel/)**

![The stone wheel in its three places: a plain, a desert and an asteroid belt](docs/preview.jpg)

Each cast lands on one of the wheel's 360 degrees and gives you:

- **Tarot:** the card of that decan, its ruling planet and the sign's major arcana card.
- **Yijing:** the hexagram at that degree, and its shadow from the opposite side of the wheel. A planet within 3.5° of an aspect to your cast moves the line it sits on, so a hexagram can have several moving lines or none.
- **Sun-Moon dialogue:** the aspect between your two casts, what their signs share, and their hexagrams compared line by line, with an open question to reflect on. You can also calculate their midpoint. A line moves in its hexagram where both casts show the same energy, yin or yang, before and after their own changes. If either cast is still, so is the midpoint.
- **Considerations:** contacts with the planets now, and with your birth chart if you enter one.

You can add your reflections and save the reading as a Markdown note. Everything runs in your browser. Your questions, birth chart and notes are never uploaded.

## On a phone

Open the [link above](https://irspaceman.github.io/solstice-wheel/), then add it to your home screen:

- **iPhone or iPad (Safari):** tap Share, then **Add to Home Screen**.
- **Android (Chrome, Brave or Firefox):** open the browser menu, then tap **Add to Home screen** or **Install**.

Open it once from the new icon while you are online. After that it also works without a connection.

To keep a reading, use **Save to Obsidian** if you have the Obsidian app, **Save file**, or **Copy** to paste it into any notes app.

## On a computer

Use the link above, or keep your own copy:

1. Download [`solstice-wheel.html`](https://github.com/irspaceman/solstice-wheel/raw/main/solstice-wheel.html) (right-click the link and choose **Save Link As**).
2. Double-click the file to open it in your browser.

That one file is the whole app, about 5 MB, and needs no installation or internet connection. The 3D view needs WebGL 2; without it, you get a simple flat wheel and the same readings.

**Saving notes:** choose **Save to Obsidian**, **Save file** or **Copy**. The page's "Saving options" explains how to pick a folder.

**Saving straight to a folder (optional):** with Python 3 installed, download the whole project (**Code > Download ZIP**), then run this inside its folder:

```
python3 solstice_server.py
```

On Windows, use `python` instead of `python3`. The page opens in your browser with a box for the folder path.

## The notes

Notes are filed by date and named after the question, such as `2026/December/2026-12-23 2327 - Should I take the new role.md`. "Saving options" lets you pick another folder style. An existing note is never overwritten.

Each note starts with properties that Obsidian can search and sort:

| Property | Meaning |
|---|---|
| `type`, `schema_version` | `divination-cast`, and the version of this format (1) |
| `id` | The same for every copy of one cast |
| `cast_at` | Local time of the Sun cast, with its offset from UTC |
| `question` | Your question, or empty |
| `sun_longitude`, `moon_longitude` | The cast degree, from 0 up to 360. Signs, cards and hexagrams follow from it |
| `sun_sign`, `sun_major`, `sun_minor` | Its sign and cards (and the same for `moon_`) |
| `sun_hexagram`, `sun_resulting_hexagram` | King Wen numbers; the second is empty when no line moves |
| `sun_changing_lines` | Line numbers, counted from the bottom |
| `sun_moon_aspect` | `conjunction`, `sextile`, `square`, `trine`, `opposition` or `none` |
| `midpoint_longitude` | Only if you calculated the midpoint. Exactly opposite casts have two |
| `midpoint_changing_lines`, `midpoint_resulting_hexagram` | The midpoint's own moving lines, and what they make of its hexagram |
| `line_rule` | `sky` when planets moved the lines; `degree` for the first version, which always moved one |
| `degree_precision` | Only on updated older notes, which recorded whole degrees |

The Moon properties are empty for a Sun-only cast. The text lists the planets' positions, so the moving lines can be checked later. Your birth date and chart are never written, only the contacts they make. If you share a note, remember that those contacts still hint at your chart.

**Notes from the first version:** with [Node.js](https://nodejs.org) installed, this shows how your older notes would be renamed and updated, without changing anything:

```
node tools/tidy-notes.mjs "/path/to/your/vault"
```

Close Obsidian and add `--apply` to go ahead. It first copies your whole vault beside the original.

## Changing it

Edit the files in `src/`, then run `python3 build_page.py` to rebuild `solstice-wheel.html`. Check the calculations and notes with `node --test tests/`. The 3D models come from the two Blender scripts in `models/`, which you only need if you want to reshape them.

## Credits and licence

The code and artwork are under the [MIT License](LICENSE). The page includes [three.js](https://threejs.org) (MIT), [js-yaml](https://github.com/nodeca/js-yaml) (MIT) and the fonts Michroma and Jost (SIL Open Font License); their licences are in [`licenses/`](licenses). Planet positions use JPL's approximate orbital elements.

The look is inspired by the art of Dan McPharlin, who is not connected with this project.
