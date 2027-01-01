# HNY 2027 final: "First cup of the year"

Same framing, timing and text layout as the approved wireframe (../docs/SPEC.md, ../wireframe/index.html).
Different story objects and look from the reference, so it is clearly our own piece.

| Reference | Ours |
|---|---|
| Gift box | Giant takeaway coffee cup with dome lid and a red ribbon tied round it |
| Red parrot | Original baby elephant, soft cream-grey felt, party hat, green scarf |
| Sparkler in hand | Sparkler held up in the curled trunk |
| Strawberry drink | Small iced coffee cup in the other side's front foot |
| Black stage to plain mint | Night market before dawn, to a warm sunrise: navy, then peach and gold low, soft aqua high |
| Empty background | Market stall: green/cream striped awning, bunting, warm string lights, fruit crates, low hills |
| Paper confetti only | Coffee beans, green leaves, gold stars, paper strips |
| Glossy green/red balloon text | Glossy balloon text: Happy deep green, New Year warm red, 2027 gold-amber |

Beats (s): 0-2 cup in the dark, wiggle, steam leaks, squash at 1.9. 2-3 lid pops, flies up-left tumbling; golden light,
steam and beans burst out. 3-4.5 elephant springs out of the cup, trunk up, hangs, drops in front (lands 4.5, squash).
4.5-5.8 sunrise: a warm light sweep rises from the horizon, the sky turns, the big cup sinks out of frame QUICKLY (gone by 5.1,
opaque, never see-through), stall rises 4.9-5.6 after it. Nothing fades half-transparent over something else.
5.8-7.9 title. 7.9-8.3 branch sticker. Hold to 12, particles clear by 11.5.

No real brand logo or wordmark anywhere. main.js draws assets/logo.png in the logo slot if it exists, else nothing.
Palette: night #0B1B2E/#14324A, aqua #BFE6DF, peach #FFD3A6, gold #FFB938, green #1F8A4C, red #E0392F, cream #FFF4E0.

## Module contract (three 0.170, ES modules)
World units: picture plane z=0 is 1080 x 1350 px = 10.8 x 13.5 units, origin at centre, y up. px(x,y) in core.js converts
picture pixels to world at z=0. PerspectiveCamera at z=30 framed so z=0 fits exactly. Floor is y=-5.9 (feet, pixel y 1265).
Every module: `export async function create(ctx)` returns `{update(t)}`; ctx = {scene, camera, renderer, fonts}. Add to ctx.scene.
update(t) must be a pure function of t: no clocks, no accumulated state, seeded rng only.
Depth: sky -20, stall -6 to -3, big cup about -1, elephant 0 to 1.5, title 3 (compensate scale for perspective), particles -4 to 5.
Owners: lights.js, cup.js, elephant.js, title.js = HERO agent. world.js (sky, ground, stall), particles.js, overlay.js (2D canvas: branch sticker, disclaimer), audio = WORLD agent.
Shared: core.js, main.js, index.html, render.mjs (owned by lead; ask in your report if they need a change).
