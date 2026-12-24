# The Solstice Wheel

A private divination wheel. Hold a question, cast the Sun for the situation, then the Moon for your response to it.

**[Open the Solstice Wheel](https://irspaceman.github.io/solstice-wheel/)**

![The stone wheel in its three places: a plain, a desert and an asteroid belt](docs/preview.jpg)

Each cast lands on one of the wheel's 360 degrees and gives you:

- **Tarot:** the card of that decan, its ruling planet and the sign's major arcana card.
- **Yijing:** the hexagram at that degree, and its shadow from the opposite side of the wheel. A planet within 3.5° of an aspect to your cast moves the line it sits on, so a hexagram can have several moving lines or none.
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

## Changing it

Edit the files in `src/`, then run `python3 build_page.py` to rebuild `solstice-wheel.html`. The 3D models come from the two Blender scripts in `models/`, which you only need if you want to reshape them.

## Credits and licence

The code and artwork are under the [MIT License](LICENSE). The page includes [three.js](https://threejs.org) (MIT) and the fonts Michroma and Jost (SIL Open Font License); their licences are in [`licenses/`](licenses). Planet positions use JPL's approximate orbital elements.

The look is inspired by the art of Dan McPharlin, who is not connected with this project.
