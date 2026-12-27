# The space station model

The outside of KOGASON-1 is a Blender model, **Lagrange Mk II**. `build.py` turns the `.blend` into the files the website
loads. The `.blend` itself isn't in this repository, and the script never changes it.

## After changing the model

You need Blender 5.3 or later (the version it was made in) and [Node](https://nodejs.org). From the top folder of this repository:

```
blender -b path/to/Lagrange-MkII.blend -P tools/station/build.py
```

On Windows, if `blender` isn't found, use its full path in quotes, such as
`"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"`.

It takes about five minutes, most of it working out the light from the windows. For a quick look, add `-- --draft` to the end of the
line: that takes under a minute, but the light comes out grainy, so run it again without before you publish. It writes:

| File | What it is |
|---|---|
| `assets/space/station-high.glb.gz` | the whole model, for High graphics |
| `assets/space/station-medium.glb.gz` | about half the triangles, for Medium |
| `assets/space/station-light.glb.gz` | about a third, for Light |
| `assets/space/station.json` | the colors and finishes, where things turn, and where the lamps are |

Then look at it: serve the folder (`python -m http.server`), open `http://localhost:8000/?go=space` and fly round it.

## What the script goes by

It finds things by the names they have in Blender, so keep these:

- **`LAGRANGE Mk II`**, the collection that holds the station, and **`00   LAGRANGE   |   Pose controls`**, the empty at its root.
  Every joint is set to 0 first. The site turns them itself: the wheel all the time, the wings to follow the Sun, the arm a little.
- **`10   Centrifuge   |   driven Z`**: anything under it turns with the wheel.
- **`05 Arm shoulder`** and **`06 Arm elbow`**: the arm.
- **`Photovoltaic blanket …`**: the wings. One pair is saved and drawn four times, so a change has to be made to all of them.
- Names starting **`Forward hub`**, **`Life sciences`**, **`Crew transfer`**, **`Hatch`** or **`Canadarm mount`** wrap the rooms you can go into, so
  they're hidden while you're inside. **`Telescope laboratory`**, **`Ranging array`** and **`Observation cupola`** are hidden too, or they'd fill the view from the
  cupola inside.
- Materials: base color, metallic, and a color ramp on roughness are read from each one. Anything with an Emission node
  glows. Loose pieces in **`Floods`** and **`Navigation / red`** also get a lamp's halo. Images aren't used.

Anything else you add comes along by itself. Two things don't: what the robot bumps into is listed by hand at the end of
`buildStation` in `js/space/station.js`, and so is the way in (`buildPort` and `STN.dock`).

## A door of your own

The way in now is a port that `js/space/station.js` adds under the arm that points along **+X** in Blender. If you model one instead,
take `buildPort` out and set `STN.dock` to where yours is. On the site one Blender meter is 1.6 m, and the directions change:

| Blender | Site |
|---|---|
| +X | +z |
| +Y | −x |
| +Z | −y (down, toward the Earth) |

The middle of the site's station is at Z = 6.34 in Blender.
