# Danceoff

A Bollywood-style dance battle in a club, on phone and computer. Pick a dancer, pick a track, and tap the arrows on the beat. Dance solo or open a room for up to four friends. No login needed.

**Play:** https://ohiosinper.github.io/faceoff/danceoff/

## Controls

- Phone: tap a lane when its arrow lands on the ring. Tap the Tadka button when it is full.
- Computer: arrow keys or D F J K. Space throws tadka. Esc pauses.

## Good to know

- The four tracks are original and are generated in the browser. "Dance to your own song" reads a song file on your own device and never uploads it. It works in solo only.
- Friends meet through public MQTT relays (EMQX, HiveMQ, Eclipse). Dancer names and scores pass through them, so don't use a private name.
- Everything is in `index.html`. There is no build step.
