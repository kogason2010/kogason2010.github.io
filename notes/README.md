# Beverage studies

Three independent interactive companions to Shimadzu Application News. The studies use original illustrations and charts. For original chromatograms, experimental detail and research-use limitations, follow the source links.

| Open a study | Instrument and source | What to check |
| --- | --- | --- |
| [Tea Leaf Catechins](tea-catechins/index.html) | Nexera X3 · [M. Kawashima, L583A](https://www.shimadzu.com/an/sites/shimadzu.com.an/files/pim/pim_document_file/applications/application_note/13995/an_l583_en.pdf) | Tables 1–5 give targets, pump settings, standard ranges, repeatability and leaf concentrations. The difference is calculated only for two quantified values. |
| [Coffee by Aroma](coffee-aroma/index.html) | GCMS-TQ8040 NX · [N. Maeshima et al., 01-01123-EN](https://www.shimadzu.com/an/sites/shimadzu.com.an/files/pim/pim_document_file/applications/application_note/26499/an_01-01123-en.pdf?download=true) | Tables 1–4 and Figs. 4, 7 and 8 connect the compounds to the reported transitions and holdout scores. The model view replays published results. It cannot classify a new sample. |
| [Beer Color & Bitterness](beer-uv-vis/index.html) | UV-1900i · [K. Kawahara and K. Maruyama, A622](https://www.shimadzu.com/an/sites/shimadzu.com.an/files/pim/pim_document_file/applications/application_note/13131/jpa120020.pdf) | Tables 1–3 give sample readings and reported results. Figs. 3 and 5 give the equations. Sample D's filtered A₇₀₀ of 0.051 exceeds 0.039 × 1.078 = 0.042042. The calculator flags this while retaining the source values. |

## Controls

**Tour** plays from the current chapter through the end. **Loop** repeats the tour, including selected examples within each chapter. A click in the content, a manual scroll or a switch to another chapter stops playback. Hidden notes stop playing. Use **D** for a single tour, **L** to loop, **Escape** to stop, or the arrow keys to change chapters. With the illustration focused, arrow keys rotate the model and **Home** resets it.

## Maintenance

Serve the repository root with `python -m http.server 8000` and open a study under `/notes/`. Each folder is a standalone page. The shared scripts use the existing Three.js viewer library and fall back to the study icon if WebGL is unavailable. No new runtime packages or external data requests are required.

- `specimen.js` builds the illustrations. `tour.js` builds the navigation, tours and program charts. To add a guided example, put `data-tour` on the corresponding select option.
- Each local `study.js` contains the published data and study-specific calculations. Keep missing values distinct from measured zeros.
- Register notes in `js/library/catalog.js` and `os/js/config.js`. Use a relative `run` path for the desktop and a canonical `url` for the public index. Keep these files outside the synced app copies.
- Run `node os/tools/build-index.mjs` and `node --test notes/studies.test.mjs` at the repository root. Check that each shelf, catalogue search and desktop window launches its study. Let Loop return to the opening plate, then test manual takeover and closing the reader.
