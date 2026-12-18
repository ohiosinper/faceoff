# Danceoff

A Bollywood-style dance battle in a club, on phone and computer. Pick a dancer, pick a track, and win the crowd with special moves. Dance solo or open a room for up to four friends. No login needed.

**Play:** https://ohiosinper.github.io/faceoff/danceoff/

## How it works

- Tap the floor on the beat to build hype: x2, x3, then x4 on every point. A miss drops you one level.
- Swipe left, right, up or down on the beat for a freestyle step worth extra.
- Snacks fly over the floor: golgappa for points, chai to reload Moves, a star for hype, mirchi to slow your rivals. In solo, your rival can grab them first.
- The Moves button reloads every 3 seconds with four big tricks. The crowd's request scores triple.
- Two dance duels, at 1:00 and 0:30: tap as fast as you can for 5 seconds. The winner gets 1,500.
- Battles last 90 seconds, and the last 10 are double points. Pause opens Accept defeat.
- Computer: tap on the beat with J, F or Enter, arrow keys for steps, Space for Moves and 1 to 4 to pick one.
- Nine original tracks, including chill desi pop (Rangeen Shaam), lo-fi R&B (Lahore Lights), desi trap (808 Dhamaal), Bangla folk fusion (Dotara Dhoom) and phonk (Phonk Fuchka). For a real hit, use Dance to your own song with a file on your phone (solo only).
- Easy, Medium and Hard. On Easy a mistimed tap never costs hype. The game learns each phone's sound delay as you tap.
- A How to play guide, in English and Bangla, opens before your first battle.

## Good to know

- The four tracks are original and are generated in the browser. "Dance to your own song" reads a song file on your own device and never uploads it. It works in solo only.
- Friends meet through public MQTT relays (EMQX, HiveMQ, Eclipse), with a direct connection through [PeerJS](https://peerjs.com) as a second route. Dancer names and scores pass through them, so don't use a private name.
- Everything is in `index.html`. There is no build step.
