# Rainbow Forest

A pastel pixel art jump and run game in fifteen parts, for one or two players on one screen, or two players on two devices.

Open `index.html` in a browser, or serve this folder with any static web host. There is no build step.

- `game.js`: rules, levels and scenes. The list of parts is `PARTS`, and the names in the story are at the top.
- `art.js`, `audio.js`: all pictures and sounds, made in code. Clothes, glasses and hats are in `WEAR`.
- `board.js`: where the top 10 and the player names are kept.
- `net.js`: online play. Both devices run the same game and only exchange button presses.
- `peerjs.min.js`: [PeerJS](https://peerjs.com) (MIT licence, see `peerjs-LICENSE.txt`), which links the two devices.

Play it here: https://hiddenchamp.github.io/rainbow-forest/

When a script changes, raise the `?v=` number in `index.html`, so browsers load the new one.
