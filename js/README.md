# How the lab's code is organised

`index.html` loads these scripts, and each instrument's `instruments/<name>/model.js`, in order. They share one scope, so a name defined in an earlier file can be used by any later one.

| To change… | Edit |
|---|---|
| Words in the info panels (lab, basement) | `content.js` |
| Words in NCA's panels | `chemistry/content.js` |
| **App notes in the library** (add one here) | `library/catalog.js` |
| **Instruments**: the look of each one (HPLC, IC, SFC, NCA's instruments, the robot arm…) | `../instruments/<name>/model.js` (see `instruments/README.md`) |
| Renderer, camera, room size, choosing the level of detail | `core/scene.js` |
| **Graphics settings** (resolution and detail) | `ui/graphics.js` |
| Richer rendering on High and Medium graphics: contact shadows and glow indoors | `core/post.js` |
| Shadows that are kept instead of drawn every frame, how they're looked up, and what's drawn first | `core/shadows.js` |
| Getting a view ready behind the loading card (shaders, shapes, pictures), a little at a time | `core/warm.js` |
| The campus's film look, glow, contact shade and blurred distance | `campus/finish.js`, `LOOK_GLSL` in `core/scene.js` |
| Colours (`C`), materials and the modelling helpers every instrument uses (`box`, `cyl`, `plane`, `mat`, `tex`, `module`, `lcModule`…) | `core/helpers.js` |
| **Glassware**: beakers, flasks, bottles, vials and what's in them, bent and coloured as light really would be; the printed labels and their facts (`REAGENTS`); `Ware`, which gathers up a shelf so it's drawn together | `core/glassware.js` |
| **Things on the benches**: pipettes, tips, racks, stirrer, balance, clamps, gloves, binders, cartons, carboys, gas cylinders, keyboards, stools | `core/benchware.js` |
| Lights and the Lights on/off switch | `core/lights.js` |
| Floating molecules behind the dioramas (eight real ones, `BG_MOLS`) | `core/background.js` |
| Going up and down stairs | `core/levels.js` |
| **Kogason lab** room, floor, window, the name on the wall, exit door; cabinet fronts | `lab/room.js` |
| How light behaves indoors: ceiling panels, windows, strips and lamps, sunbeam, soft shadows, reflections. A room describes itself once with `roomLight({…})` | `core/room-light.js`, worked out in a worker by `core/bake.js` |
| Each room's own description, with its day and night colours | `lab/light.js`, `basement/light.js`, `chemistry/light.js`, `math/light.js` |
| Back bench, stool, shelf | `lab/workstation.js` |
| Island bench, glassware, stools | `lab/island.js` |
| Lab coat and waste bin | `lab/wall-items.js` |
| Robot vacuum's brain (mapping, cleaning, docking); its look is `../instruments/lab-robot-vacuum/model.js` | `lab/robot.js` |
| Desktop portfolio, live KogasonOS on the monitor | `lab/desktop.js`, `lab/os-monitor.js` |
| IC workstation app | `lab/ic-workstation.js` |
| Particle mode, distillation vapour | `lab/effects.js` |
| **Basement**: stair, room, bench | `basement/basement.js` |
| The NMR bay: the magnet, its 5 gauss line, the desk and the caffeine spectrum (`NMR_PEAKS`) | `basement/nmr.js` |
| SFC chemistry and its workstation app | `basement/sfc.js` |
| Tags, hovering, clicking, the info sheet | `ui/labels.js` |
| **Campus** constants and toolkit | `campus/setup.js` |
| Sky, ground and paths, the pond, plaza, buildings | `campus/sky.js`, `ground.js`, `water.js`, `plaza.js`, `buildings.js` |
| The fountain: its stone, dolphins, buckyball and water | `campus/fountain.js` (the stone's look is `aged("fount")` in `stone.js`) |
| The DNA sculpture, its round bench, and the design of all the benches | `campus/helix.js` |
| The café: house, shopfront, room, terrace, the robots in it; steam and chimney smoke | `campus/cafe.js` |
| The cars' designs (five kinds, from one coachbuilder) | `campus/coachwork.js` |
| The car park, lane and gate, and the two cars that come and go | `campus/cars.js` |
| Curved panels, wires and strips that the cars, fountain and sculpture are shaped with | `campus/sculpt.js` |
| Weathered brick, stone, plaster, slate, tiles, timber, copper and paving (`aged("brick")` and the rest) | `campus/stone.js` |
| The kit every old building is put together with: walls with openings, windows and the rooms behind them, roofs, chimneys, doors, ivy (`mason()`) | `campus/masonry.js` |
| The outside of each building | `campus/library-front.js`, `nca-front.js`, `math-front.js`, `lab-front.js`; the plots, steps and what the robot bumps into are in `buildings.js` |
| Trees (EZ-Tree port), shrubs, hedge | `campus/plants.js` |
| Lamps, grass, wildlife | `campus/lamps.js`, `grass.js`, `life.js` |
| What the walking robots look like (campus, café, cars, library): shells, hands, visor, eyes, what they carry | `campus/robot.js` |
| What they do all day, and how they walk | `campus/bots.js` |
| Messes and lost items outside | `campus/gameplay.js` |
| Build order and mesh merging | `campus/build.js` |
| Day/night outside, the sun's shadow patch, adaptive resolution | `campus/atmosphere.js` |
| Drawing only what's in view, and simpler shapes further off | `campus/cull.js` (the lawn's part is in `campus/grass.js`) |
| Driving and flying, camera, HUD, the campus map (`paintMinimap` paints it, `drawMinimap` adds what moves), going in and out | `campus/drive.js` |
| **Space** (in the Places menu, or hold Space for 10 s outside): arriving, flying, the camera, the panel, the way back | `space/space.js` |
| Its orbit (real height, speed and tilt, ten times too fast), where the Sun and Moon are today, and what's underneath | `space/orbit.js` |
| Its stars, Milky Way, Sun and Moon | `space/sky.js` |
| The Earth: land, sea, clouds, city lights, air, airglow, northern lights | `space/earth.js` |
| The outside of the orbital lab: the Blender model, its wheel, wings and arm, the hatch underneath, lamps, what you bump into | `space/station.js` (to change the model: `tools/station/README.md`) |
| The eight gates, the lights between them, and meteors | `space/gates.js` |
| The asteroid (made like Bennu) and the robot on a spacewalk | `space/rocks.js` |
| Going aboard the station: the hatch and its **Go aboard** tag, floating about, the camera, the tags and what they say | `space/aboard.js` |
| The rooms inside: racks, hatches, the hub and the cupola | `space/inside.js` |
| The round windows, and the sunbeams that come in by them (where the windows are: `STN.windows` in `space/station.js`) | `space/windows.js` |
| The exhibits: instruments, the quadrupole, the GC, the spectrometer and its samples (`SPECS`) | `space/exhibits.js` |
| The buttons and sliders in those three exhibits' panels | `space/play.js` |
| The doors between the rooms, when they open, and what's painted on them (the outer hatch is in `space/station.js`) | `space/doors.js` |
| Spacesuits, the berth, the cargo hold, stickers, laptops; what's loose, and the crew | `space/living.js` |
| What the inside is made of, its lamps, and how daylight falls on it | `space/cabin.js` |
| Sunlight, earthshine and floodlights on all of those; the camera's exposure | `space/light.js` |
| Glow and the Sun in the lens (High and Medium) | `space/finish.js` |
| The maps and the star list | `assets/space/` (where they're from: `assets/CREDITS.md`) |
| Intro panel folding away | `ui/intro.js` |
| The Places menu and travelling between rooms | `ui/places-menu.js` |
| **Guided tour**: its stops and captions (`TOUR_STOPS`), the caption card and letterbox | `ui/tour.js` |
| Merging the lab's static meshes (fewer draw calls) | `lab/merge.js` |
| **Mathematics** hall: the Yang–Mills exhibits | `math/room.js` |
| A sculpture for each of the seven Millennium Prize Problems, worked out from its own mathematics | `math/sculptures.js` |
| Its live SU(2) lattice simulation | `math/lattice.js` |
| Its panels (problem, evidence, prize rules) | `math/content.js` |
| Entering it, camera and lattice controls | `math/visit.js` |
| Indoor places you drive into (shared enter/leave) | `core/places.js` |
| **NCA** (chemistry building) LC lab room | `chemistry/room.js` |
| Its benches, and the order its instruments are built in | `chemistry/instruments.js` |
| The robot assembly line (conveyor, pallets, driving the arms) | `chemistry/assembly.js` |
| The hall round the line: the arms' cell, racks, display, the lane and its carriers, the dispatch door, plants, bots | `chemistry/hall.js` |
| "Inside a column": the six-meter glass column that plays the UHPLC's run | `chemistry/column.js` |
| The LC model and LC workstation app | `chemistry/lc.js` |
| Entering and leaving it | `chemistry/visit.js` |
| **Library** reading room: walls, gallery, columns, windows, dome, floor, the emblems and names, bookcases and books | `library/rotunda.js` |
| Its reading desks, chairs, lamps, card catalogue, and the orrery (planets at their true relative speeds) | `library/furniture.js` |
| What it's made of (marble, walnut, gold, leather) and the shapes everything is cut from, near and far versions | `library/kit.js` |
| Its light: sun and moon through the windows, lamps, reflections, day and night colours (`LIB_DAY`, `LIB_NIGHT`) | `library/light.js`, worked out in the background by `library/bake.js` |
| Its sunbeams, dust, glow, floor mirror and film look (High and Medium) | `library/finish.js` |
| Library life: robot readers, librarian and shelving drone; books on the desks, trucks, lamps, runner, globes | `library/life.js` |
| Shelf panels, catalogue search, the note reader | `library/reader.js` |
| Entering the library, its camera and lighting | `library/visit.js` |
| Main loop, resize, camera easing, start-up | `main.js` |

Styles are in `css/style.css`; textures for trees are in `assets/` (credits in `assets/CREDITS.md`).

## Adding an app note to the library

Copy one entry in `APP_NOTES` in `library/catalog.js` and change its fields: `id` (unique), `shelf` (one of the `LIB_SHELVES` ids), `cover` (book colour), `title`, `subtitle`, `summary`, `sources` (the application-note numbers it is based on) and `url`. The note appears on the table at its alcove, in that alcove's panel, in the catalogue at the central desk, and in the reader. A shelf with no notes shows "Coming soon". To add a shelf, add it to `LIB_SHELVES` (seven fit; the eighth arch is the entrance).

## Keeping it fast

- **Only what's in view is drawn.** Anything new that repeats should be an `InstancedMesh`: the campus's "Tidying up" step
  splits it by area. Things fixed to a wall go through `masonry.js` (`lay`, `inst`), which leaves them out from behind.
- **Shadows of still things are drawn once.** If something new on the campus moves and casts a shadow, add it to
  `campusMovers` in `campus/atmosphere.js` (in the lab: `labShadows` in `lab/merge.js`; in the library: `libMovers` in `library/visit.js`), or its shadow will stay behind.
- **Lamps cost every pixel.** three.js works out each visible light for everything, however far away. The small lab lamps
  are switched off everywhere else (`roomLamps` in `core/lights.js`).
- **First looks happen behind the loading card.** `warmUp()` gets a view ready; call it after the view is set up.
