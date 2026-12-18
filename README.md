# FACEOFF

![FACEOFF](share-v2.jpg)

A shooting game for 2 to 6 players, on phone and computer. Make a room, send the link to your friends, and fight for 120 seconds. No login needed.

**Play:** https://ohiosinper.github.io/faceoff/

## How it works

- Each player has 100 HP. Everyone fights for themselves. The last one standing wins. If 120 seconds run out, the most HP wins.
- Fighters: Rizzler Zahi, Saddy Waddy, Gulshan Aunty, Kala Manik, NPC Kutta, Bhitu Bilai. They differ only in looks.
- Guns: Desert Eagle, Sniper, AK-47, Double Revolver, Uzi, M14, Shotgun.
- Team mode: with 4 or 6 players the room maker can turn on teams of 2. Teammates can't hurt each other, and the last team standing wins.
- Damage is highest on the head, then chest, belly, legs and feet.

## Controls

| | Phone | Computer |
|---|---|---|
| Move | Left stick | A / D |
| Run | Push the left stick all the way | Hold Shift |
| Jump | Left stick up | W or Space |
| Squat | Hold left stick down | S |
| Hide behind cover | Hide | E |
| Aim | Orange stick | Mouse |
| Look around | Slide on the right side of the screen | Move the mouse |
| Fire | Hold the red Fire button | Left click |
| Scope | Sniper only: hold the aim | Right click or Q |
| Reload | Reload | R |
| Taunt | Taunt | T |

## Files

- `game.js`: rules, arena, physics, bot, match flow. Gun stats are in the `GUNS` list at the top.
- `art.js`: characters, guns and scenery.
- `sound.js`: sound effects.
- `voice/`: taunts, hits and the win line. Hindi taunt: Piper `hi_IN-priyamvada` voice (dataset by AI4Bharat, CC BY-NC-SA 4.0, so keep this game free). English taunt: Piper `en_US-libritts_r` voice (LibriTTS-R, CC BY 4.0). Bangla lines, made with the Coqui VITS `bn/custom/vits_female` speech model, then reshaped into a shout. To use your own voice, replace an mp3 and keep its name.
- `net.js`: online rooms. Players meet through public MQTT relays (EMQX, HiveMQ, Eclipse) and switch to a direct connection when the network allows it, using [PeerJS](https://peerjs.com) (`peerjs.min.js`, MIT licence). Player names and moves pass through those relays, so don't use a private name.

The home screen shows how many players have played so far. Each browser is counted once, the first time it starts a match, on a free [Abacus](https://abacus.jasoncameron.dev) counter. No names or other details are sent. The number shown adds 10 players from before the counter existed (`EARLIER` in `game.js`).

There is no build step. Each player's browser reports its own hits, so this is a game for friends, not a cheat-proof one.
