# Savy Circuit Lab

Learn electrical circuits by wiring them. Watch an animated demo, build the circuit yourself on a workbench, and see the bulbs light up with live volts and amps.

## Run it
No install, no server, no API key. Put all the files in one folder and **double-click `index.html`**.
(Or run `python -m http.server 8000` in the folder and open http://localhost:8000.)

## Files
| File | What it is |
|---|---|
| `index.html` | Landing page (scroll-lit neon sign, about, lesson plan) |
| `learn.html` | The lessons and workbench |
| `lab.css` | Styles for the workbench and lessons |
| `sim.js` | The circuit engine and editor (nodal analysis, wiring, flow animation) |
| `course.js` | The course registry: the list of lesson files, "coming soon" cards, free build |
| `content/circuits.js` | **Lesson 1: Electric circuits** (6 parts). Edit its text, goals and quizzes here |
| `content/_template.js` | Copy this to start your next lesson |
| `learn.js` | Course map, part panel, self-checking goals, saved progress, guided demo |

## How the course is organised
**Course → Lessons → Parts.** A lesson is a big topic from class (Lesson 1 is Electric circuits). Each lesson is split into short parts, and a part can have a demo, things to learn, goals that check themselves, and a quiz.

### Adding a new lesson after you learn something new
1. Copy `content/_template.js` to `content/<name>.js` (for example `content/wire-sizes.js`).
2. Fill in the title, a one-line blurb, and its parts. The template shows both kinds of part:
   - a **reading-only** part (`bench: false`, no workbench): good for code rules, safety, tools
   - a **workbench** part with goals the app checks
3. Open `course.js` and add the name to the list: `const FILES = ['circuits', 'wire-sizes'];`

The landing page, course map, next-part buttons and progress bar all update on their own. Part ids must be unique, so start them with the lesson id (`wire-sizes-1`, `wire-sizes-2`).

## Using the workbench
- **Add** a part from the toolbar, drag it by its body to move it.
- **Wire**: pick **Red +** or **Black −** in the toolbar (or press W), then drag from one small circle (terminal) to another. On a touch screen, tap one terminal, then tap another.
- **Polarity matters:** red wires belong on the positive side and black on the negative side. Joining red to black, putting a black wire on the + side (or red on the − side), or wiring + straight to − is a short circuit and the battery blows. Select it and press Replace battery after you fix the wiring.
- Click a **switch** to open or close it. Select a part to rotate it, delete it, change a battery's voltage, or unscrew a bulb.
- **Numbers** shows volts and amps. **Flow** shows current moving along the wires.
- Progress and your build for each lesson save in the browser.

## How the simulator works
Every terminal is a node. Wires and closed switches are 0.01 Ω, bulbs are 10 Ω, and batteries are ideal sources with 0.05 Ω internal resistance. Node voltages come from nodal analysis (Gaussian elimination), so series, parallel and mixed circuits work with any number of bulbs. A bulb burns out above 2.5x its rated power, and a wire joining a battery's + and − is flagged as a short circuit.

Battery-level DC only. Real building wiring can kill: practise on real circuits only with training, supervision, and the power locked out.

## Test equipment (Lesson 2: Electrical test equipment)
Part types you can use in any lesson's `start`/`answer` states: `dmm` (multimeter: `mode` V/A/R/C, `fuse`, `bad`), `clamp`, `prover` (known 9 V source), `megger` (`tv`, `testing`), `cable` (`ir` = hidden insulation in megohms).
Hidden faults: bulb `dead:true`, wire `open:true`, switch `stuck:true`. A switch can be `locked:true` (padlock). Any part can show a `label`.
Per-part options in a lesson file: `tools: ['dmm','clamp','prover','megger','cable']` (which Test buttons appear), `numbers:false` (hide on-screen volts/amps), `hint:'...'` (collapsible hint).
Task checks get `stats.meters`, `stats.meggers`, `stats.clamps`, `stats.switches[].locked`, `stats.hidden`, `stats.blownFuses`. Each meter has `across` (parts it is directly across), `onProver`, `live`, `v`, `text`.

## Boxes and devices (Lesson 3)
Thirteen short parts introduce box identification and selection, followed by ten
hands-on activities on the original SVG workbench: wire a receptacle feed, add
grounding pigtails, repair crossed conductors, wire a switch, complete its neutral
and ground, operate the light, branch a junction box, finish its splices, route
conductors through a pull box, and bond the pull box. A final inspection quiz
reviews the finished assembly.

Wires attach directly to colored screw terminals on the receptacle, switch and
light socket. The metal enclosure has a separate grounding/bonding screw.
The supply is drawn as a cable with stripped conductor ends. Junction-box
connections land on connectors inside the open box.

Each activity has its own demo, starting components/wires, answer, goals and saved
workspace. Drag components by their bodies; select a conductor function and drag
between terminal circles. Click switches to operate them. Undo, deletion,
rotation, zoom, fit and touch tap-to-connect use the same editor as earlier lessons.

The new component types and connection checks live in `boxes-wiring.js` and
integrate with `sim.js`. These are connection models, not mains-voltage or AC
power calculations. Existing battery and test-equipment lessons keep their
original numerical solver. Fixture glow is a teaching indicator.

Live wiring goals update as connections change. Building-wiring parts require
all goals and answered quizzes. Each step saves separately in browser storage.

Run dependency-free checks with Node.js:

```sh
node tests/boxes-wiring.cjs
```

## Conductors, cables and cable fishing (Lesson 4)
Twenty parts include eighteen hands-on activities with isolated practice specimens.
Explore NM-B, UF-B, MC, THHN/THWN-2, Cat 6, coax and SOOW. Read cable legends,
measure and cut cable, use a combination stripper to cut a conductor, open a
jacket, strip insulation, reject/repair damage, prepare armor, secure a twist-on
connector and practice a terminal screw connection.

The wall model separates route surveying, feeding the fish tape, attaching a
smooth tapered joint, pulling through the approved opening and recovering from
a snag. Pointer paths are checked against the stud bay, blocking and pipe.
These are procedure models, not code approval or physical force/torque models.

Run the added checks with `node tests/cable-lab.cjs`. Earlier-lesson checks remain
in `node tests/boxes-wiring.cjs`. No packages or network access are required.

## Wiring circuits from the panel (Lesson 5)
Seventeen parts: two readings, fourteen live-circuit activities and a wrap-up. Every
activity starts at the breaker panel: breaker → device → load → neutral bar, with the
equipment ground back to the ground bar. Activities: measure the panel with a multimeter,
install a breaker, panel to receptacle (with a plug-in tester), test the receptacle,
GFCI with a protected downstream receptacle (TEST/RESET), fix a GFCI fed on LOAD,
half-switched receptacle, single-pole switch, troubleshoot an open neutral, two 3-way
switches, a 4-way switch, a dimmer, a 240 V water heater on a double-pole breaker, and
find a short before energizing.

`house-wiring.js` adds the parts (`panel`, `panel240`, `threeway`, `fourway`, `dimmer`,
`houselamp`, `housemeter`, `gfci`, `splitrec`, `waterheater`) and an energized-circuit model on top of `boxes-wiring.js`. The breaker
feeds the hot (a double-pole breaker feeds L1 and L2, 240 V apart); neutral and ground
bars are bonded at the panel; a GFCI only latches with power on LINE and trips on a
downstream ground fault; switches, 3-ways and
dimmers open and close contacts. Hot touching neutral or ground is a dead short: arc
flash, scorched conductor and a tripped breaker (reset: tripped → OFF → ON). The model
also flags switched neutrals, reversed polarity, missing grounds, white wires used as hot
and two wires under one screw. The multimeter reads V~ (120/0 V) and Ω (short, lamp or OL,
de-energized only). Click the panel, switches, dimmer and meter to operate them; draw
**Meter test lead** wires from the meter's VΩ/COM jacks to probe.

Run `node tests/house-wiring.cjs`.

## Wire a house, NYC (Lesson 6)
A two-story New York City one-family house with a basement and attached garage, wired room by
room. It follows the 2025 NYC Electrical Code (the 2020 NEC with NYC amendments, in effect
December 21, 2025): NM cable only in dwellings up to 3 floors, an A/C receptacle on its own
circuit in living rooms, bedrooms and dining rooms, 5% voltage drop, DOB permit and inspections.
Fifteen parts: two readings (with a floor plan that lights up finished rooms, and the panel
schedule), twelve activities and a wrap-up. Activities: service entrance and grounding,
AFCI bedroom, NYC A/C circuit (undersized-breaker fire hazard), living room 3-ways, kitchen
countertop overload, 50 A range, bathroom GFCI/light/fan, interconnected smoke/CO alarms,
240 V dryer with 2-pole GFCI, garage subpanel, doorbell, and a final inspection.

`house-six.js` adds the hardware (`meterbase`, `servicepanel`, `groundrod`, `waterpipe`,
`panelafci`, `subpanel`, `range`, `dryer`, `fan`, `smokealarm`, `xfmr`, `bellbtn`, `chime`) and
appliances that plug into receptacles. The engine in `house-wiring.js` adds wire sizes (chosen in
the toolbar, drawn thicker), load current, overloads that trip after a delay, wires that smoke
above their rating, loose connections that arc, AFCI and dual-function breakers, subpanel bonding,
service bonding and grounding electrodes, smoke alarm interconnect and the 16 V doorbell loop.
Click a breaker (outlined in gold) to switch it; click elsewhere on a panel to select it.

Run `node tests/wire-a-house.cjs`.
