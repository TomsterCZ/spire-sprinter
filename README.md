# Spire Sprinter

An endless tower-climbing game for macOS and the browser. Run to build speed, turn speed into height, chain the floors and stay ahead of the dark.

**[Download for Mac](https://tomstercz.github.io/spire-sprinter/)**

## The game

- Three climbers who take turns every 1000 floors, each ending in a boss fight, each with their own jump physics, music and world: Pip the lightbearer, Lyra the harp maiden and Nutmeg the squirrel. Clear all three worlds and they climb on together, hand in hand
- Momentum jumping, wall bounces, an air jump, fast fall, and a jump that grows with a clean combo
- Now and then a magnet: touch it and everything on the screen flies to you. Rarely, a flying cloud: for six seconds go up, down or just hover. Each world has three animals of its own: dodge them, or they knock you back down
- Lion-head coins in bronze, silver and gold, five kinds of gems, and magic chests that burst when you land on them (the locked ones need a key)
- Collect three magic berries for a 100-floor flight, or save six for a 300-floor mega flight. Animals cross your flight too and shove you aside. There is no flying away from a boss: in a fight three berries rocket you up into it, and the hit takes a fifth of its health
- Each boss has two moves of its own: the Night Warden closes rings of orbs and sends hungry shadows, the Storm Crow calls lightning and gales, the Old Owl swoops and throws bouncing acorns
- A boss every 1000 floors (press `B` on the title screen to practise)

## Keys

| Key | Action |
| --- | --- |
| `←` `→` / `A` `D` | Run, and steer in the air |
| `↑` / `W` | Jump, again in the air |
| `↓` / `S` | Fast fall |
| `Space` | Berry flight (3 berries, or 6 for the mega flight) |
| `X` | Shoot, in a boss fight |
| `P` `M` `T` `F` | Pause, music, physics tuning, full screen |
| `Esc` | Close the window (Mac app); pause in a browser |

## Run

Open `index.html` in a browser, or build the Mac app (needs the Xcode command line tools):

```sh
./build-app.sh      # makes "Spire Sprinter.app" next to the script
./package.sh        # makes the installer, SpireSprinter.pkg
node --test         # tests the physics and the level rules
```

No dependencies and no asset files: the graphics are drawn in code and the music is synthesised live.

## Layout

| Path | What is in it |
| --- | --- |
| `js/physics.js` | Game rules at a fixed 120 steps per second, no DOM |
| `js/characters.js` | How each climber moves |
| `js/art.js`, `js/render.js` | Worlds, heroes, bosses, effects and screens |
| `js/music.js` | Tunes and sound effects |
| `app/` | The small Swift window around the game, and the icon |
| `docs/` | The download page |
