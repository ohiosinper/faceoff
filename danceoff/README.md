# Danceoff

A Bollywood-style dance battle in a club, on phone and computer. Pick a dancer, pick a track, and win the crowd with special moves. Dance solo or open a room for up to four friends. No login needed.

**Play:** https://ohiosinper.github.io/faceoff/danceoff/

## How it works

- Dancers groove on their own. The Moves button reloads every 3 seconds: open it and pick one of four tricks.
- Do the move the crowd wants for triple points. Repeat a recent move and you get less than half.
- Four fresh moves in a row unlock Mirchi throw, which slows everyone else's button.
- Battles last 90 seconds. The last 10 seconds are double points.
- Pause opens a menu with Accept defeat. In a friend room the battle keeps going while the menu is open, and if everyone else gives up, the last dancer wins.
- Computer: Space opens the button, 1 to 4 pick a move, Esc pauses.

## Good to know

- The four tracks are original and are generated in the browser. "Dance to your own song" reads a song file on your own device and never uploads it. It works in solo only.
- Friends meet through public MQTT relays (EMQX, HiveMQ, Eclipse), with a direct connection through [PeerJS](https://peerjs.com) as a second route. Dancer names and scores pass through them, so don't use a private name.
- Everything is in `index.html`. There is no build step.
