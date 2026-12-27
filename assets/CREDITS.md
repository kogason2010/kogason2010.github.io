# Campus asset credits

## Trees (`trees/`)
- Tree generator in `index.html` is adapted from **EZ-Tree** by Daniel Greenheck
  (https://github.com/dgreenheck/ez-tree), MIT License, Copyright (c) 2024 Daniel Greenheck.
- Leaf textures (`*_leaves.png`, `pine_needles.png`) come from the EZ-Tree package (MIT), resized;
  `aspen_leaves.png` is a hue-shifted copy of its aspen texture.
- Bark textures (`*_bark_*.jpg`) come from the EZ-Tree package, resized. Original sources:
  birch https://www.texturecan.com/details/221/, pine https://www.texturecan.com/details/588/,
  oak https://polyhaven.com/a/bark_brown_02 (CC0).

MIT License text (applies to the EZ-Tree portions):

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
associated documentation files (the "Software"), to deal in the Software without restriction,
including without limitation the rights to use, copy, modify, merge, publish, distribute,
sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or
substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT
NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT
OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Space (`space/`)
- `station*`: the space station, made for this site in Blender. `tools/station/build.py` writes these files.
- `earth-day*.webp`: land and sea colours from **Blue Marble: Next Generation**, NASA Earth Observatory (Reto Stöckli),
  in the copy that ships with the `three-globe` package. Resized and recompressed.
- `earth-coast*.webp`: distance to the nearest coast, worked out from **Natural Earth** 1:10m land (public domain,
  https://www.naturalearthdata.com), through the `world-atlas` package (ISC). Large lakes come from the Blue Marble.
- `earth-lights*.webp`: city lights from the Earth night map by **Solar System Scope**
  (https://www.solarsystemscope.com/textures/), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changed: the dark
  land and sea were taken out, and the brightness was stretched.
- `earth-clouds*.webp`: the cloud map from **Natural Earth III** by Tom Patterson (https://www.shadedrelief.com), made from
  NASA imagery. Resized and recompressed.
- `places.json`: country outlines from **Natural Earth** 1:50m (public domain) and US states from the US Census Bureau, through
  the `world-atlas` and `us-atlas` packages (ISC), turned into a half-degree grid of names.
- `stars.bin`: 8,874 stars down to magnitude 6.5 from **XHIP, the Extended Hipparcos Compilation** (Anderson & Francis, 2012),
  as prepared for `d3-celestial` by Olaf Frohn (BSD 3-Clause, below).
- `milky-way.webp`: drawn from the **Milky Way Outline Catalogs** by Jose R. Vieira, from the same package.

Copyright (c) 2015, Olaf Frohn. All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following
conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following
   disclaimer in the documentation and/or other materials provided with the distribution.
3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived
   from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT
NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL
THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE
OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
