/* js/content.js — Text shown in the info panels when you click a tag in the lab (About, Projects, HPLC, ...). Edit the words here.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

/* ---------- Panel content ---------- */
const SECTIONS = {
  about: {
    kicker: "Reagent cabinet · about",
    title: "Reading the fine print",
    html: `
      <p>I take application notes, the short technical write-ups that show an instrument solving a real analytical problem, and rebuild them as interactive web pages.</p>
      <p>The rule for every page is the same: stay factual and accurate to the source. The interactivity is there to make the method easier to follow, not to dress it up.</p>
      <div class="chips"><span class="chip">HTML</span><span class="chip">JavaScript</span><span class="chip">GitHub Pages</span><span class="chip">Three.js</span></div>
      <a class="cta" href="https://kogason2010.github.io/os/" target="_blank" rel="noopener" data-launch="showcase">Explore the desktop</a>
      <p class="also">Curious how it works? See <button class="as-link" type="button" data-section="build">how the lab is made</button>, with credits for the pictures it uses.</p>`
  },
  ic: {
    kicker: "Instrument bench · IC",
    title: "Nexera IC",
    html: `
      <p>Nexera IC is Shimadzu's ion chromatograph, launched in February 2026. Ion chromatography separates charged species, such as the anions in drinking water, on an ion-exchange column.</p>
      <p>Shimadzu highlights a compact design, low maintenance, a simpler interface, and software that watches system status and results to help prevent errors.</p>
      <div class="row"><span class="k">Featured applications</span><span class="v">Drinking-water analysis following EPA Method 300.1 · high-sensitivity analysis with a cation suppressor</span></div>
      <div class="row"><span class="k">IC workstation</span><span class="v">The computer on the bench compares column types, scales a method and shows a typical separation</span></div>
      <a class="cta" href="https://kogason2010.github.io/nexera-ic/" target="_blank" rel="noopener" data-launch="nexera-ic">Open the Nexera IC project</a>
      <p>Also see <a href="https://kogason2010.github.io/nexera-ic-applications/" target="_blank" rel="noopener" data-launch="nexera-ic-applications">Nexera IC Applications</a>, <a href="https://kogason2010.github.io/lithium-carbonate-ic/" target="_blank" rel="noopener" data-launch="lithium-carbonate-ic">Anions in Lithium Carbonate</a> and <a href="https://www.shimadzu.com/an/products/liquid-chromatography/ion-chromatograph/nexera-ic/index.html" target="_blank" rel="noopener">Shimadzu's product page</a>. For research use only.</p>`
  },
  hplc: {
    kicker: "Back bench · HPLC",
    title: "Separation first",
    html: `
      <p>High-performance liquid chromatography carries a dissolved sample through a packed column at high pressure. Compounds move through the column at different speeds, so they reach the detector one after another.</p>
      <div class="row"><span class="k">Stack, top to bottom</span><span class="v">Solvent bottles · system controller · degasser · detector · pump · autosampler, with the column oven in the tower beside it</span></div>
      <a class="cta" href="https://kogason2010.github.io/hplc-detectors/" target="_blank" rel="noopener" data-launch="hplc-detectors">Related project: Inside the HPLC Detector</a>
      <p class="also">Also: <a href="https://kogason2010.github.io/HPLC-tools/" target="_blank" rel="noopener" data-launch="hplc-tools">HPLC Tools</a>, browser calculators for everyday HPLC work.</p>`
  },
  toc: {
    kicker: "Island bench · TOC analyzer",
    title: "Carbon in water",
    html: `
      <p>A total organic carbon analyzer measures how much organically bound carbon is in a water sample.</p>
      <p>A common method oxidizes the sample over a heated catalyst, which turns the carbon into CO₂, then measures that CO₂ with a non-dispersive infrared (NDIR) detector.</p>
      <div class="row"><span class="k">Turntable</span><span class="v">Rotates sample vials to the injection needle, one at a time</span></div>
      <a class="cta" href="https://kogason2010.github.io/os/" target="_blank" rel="noopener" data-launch="showcase">Explore the desktop</a>`
  },
  build: {
    kicker: "About · this site",
    title: "How the lab is made",
    html: `
      <p>Nearly everything here is drawn in code with Three.js: the instruments, the buildings and the rooms aboard the station are built as you arrive. The outside of the station is a model made in Blender.</p>
      <div class="row"><span class="k">Light</span><span class="v">Rays are followed through each room to work out where its light goes, once, on your own computer</span></div>
      <div class="row"><span class="k">Seen from space</span><span class="v">The Earth is NASA's Blue Marble, with Natural Earth coastlines and clouds, and city lights by Solar System Scope (CC BY 4.0). The 8,874 stars are from the XHIP catalog, each in its real place.</span></div>
      <div class="row"><span class="k">Trees</span><span class="v">Grown with EZ-Tree by Daniel Greenheck (MIT), which also supplied the leaves and bark</span></div>
      <div class="row"><span class="k">Particles</span><span class="v">The lab's surfaces are sampled into a point cloud, then a custom shader morphs every point into a ball-and-stick caffeine molecule</span></div>
      <div class="row"><span class="k">Interaction</span><span class="v">Points near your cursor's ray are pushed aside on the GPU</span></div>
      <div class="row"><span class="k">More particles</span><span class="v">A CPU-driven system shows vapor rising through the still in the fume hood</span></div>
      <button class="btn primary" type="button" data-particles>Try particle mode</button>
      <p class="also">Every source and license is in the <a href="https://github.com/kogason2010/kogason2010.github.io/blob/main/assets/CREDITS.md" target="_blank" rel="noopener">credits</a>.</p>`
  },
  nmr: {
    kicker: "Basement · NMR",
    title: "What’s in the fraction?",
    html: `
      <p>The SFC over there separates a mixture and collects each part in its own bottle. Nuclear magnetic resonance then says what each part is. In a strong enough field, hydrogen nuclei pick up and give back radio waves, and the exact frequency depends on where each hydrogen sits in the molecule.</p>
      <div class="row"><span class="k">On the screen</span><span class="v">Caffeine in heavy water. Three methyl groups give three lines of the same size, at 3.23, 3.40 and 3.88 ppm. The one hydrogen on the ring comes at 7.88 ppm, a third as big. (<a href="https://bmrb.io/metabolomics/mol_summary/show_data.php?id=bmse000206" target="_blank" rel="noopener">BMRB</a>)</span></div>
      <div class="row"><span class="k">64 scans</span><span class="v">Each scan adds to the signal, while the noise grows only as the square root of how many there are. So 64 scans are 8 times as clear as one.</span></div>
      <div class="row"><span class="k">400 MHz</span><span class="v">The frequency hydrogen answers at in this magnet, about 9.4 tesla. The Earth’s field is around 0.00005 tesla.</span></div>
      <div class="row"><span class="k">Kept cold</span><span class="v">The coil carries its current for years without a power supply, as long as it sits in liquid helium at 4.2 K. Liquid nitrogen at 77 K round the outside slows the helium boiling away.</span></div>
      <div class="row"><span class="k">The red line</span><span class="v">Where the stray field drops to 5 gauss. Anyone with a pacemaker stays outside it, and so does loose steel. The magnet is always on.</span></div>`
  },
  co2: {
    kicker: "Basement · gas supply",
    title: "Where the CO₂ comes from",
    html: `
      <p>SFC runs on carbon dioxide drawn from cylinders fitted with a dip tube, so the pump is fed liquid CO₂ rather than gas.</p>
      <div class="row"><span class="k">Chilled pump head</span><span class="v">Keeps the CO₂ liquid while it is metered. The chiller on the floor circulates the coolant.</span></div>
      <div class="row"><span class="k">Back-pressure regulator</span><span class="v">Holds the column above CO₂'s critical pressure. Past it, the CO₂ expands back to a gas and goes up the extraction snorkel.</span></div>
      <div class="row"><span class="k">CO₂ monitor</span><span class="v">CO₂ is heavier than air and can collect in low rooms like basements. OSHA's workplace limit is 5,000 ppm averaged over 8 hours.</span></div>
      <p>Methanol is the usual modifier: a few percent to a few tens of percent mixed into the CO₂ to move polar compounds along.</p>`
  },
  sfc: {
    kicker: "Basement · SFC suite",
    title: "Chromatography with CO₂",
    html: `
      <p>Supercritical fluid chromatography (SFC) uses supercritical carbon dioxide as the main mobile phase, usually with some methanol mixed in. The CO₂ is dense enough to dissolve compounds but flows almost like a gas, so runs are fast and use far less organic solvent than HPLC.</p>
      <div class="row"><span class="k">Flow path</span><span class="v">CO₂ pump and modifier pump · mixer · autosampler · column oven · PDA detector · back-pressure regulator · fraction bottles</span></div>
      <div class="row"><span class="k">Good at</span><span class="v">Chiral separations, fast screening, polarity measurements such as EPSA, and purification: the CO₂ turns back into gas, so collected fractions hold little solvent to remove</span></div>
      <button class="cta" type="button" data-sfcapp>Open the SFC workstation</button>
      <p class="also">Related project: <a href="https://kogason2010.github.io/nexera-uc-epsa/" target="_blank" rel="noopener" data-launch="nexera-uc-epsa">Exposed Polar Surface</a>, measuring EPSA on the Nexera UC</p>`
  },
  contact: {
    kicker: "Whiteboard · contact",
    title: "Contact me",
    html: `
      <p>Hey there! You can find out more about me on my own site.</p>
      <div class="row"><span class="k">Profile</span><span class="v">trentkoga.com</span></div>
      <a class="cta" href="https://trentkoga.com/" target="_blank" rel="noopener">Visit profile</a>`
  }
};
