# Beverage studies

Three independent interactive companions to Shimadzu Application News. The studies use original illustrations and charts. For original chromatograms, experimental detail and research-use limitations, follow the source links.

| Open a study | Instrument and source | What to check |
| --- | --- | --- |
| [Tea Leaf Catechins](https://kogason2010.github.io/os/apps/tea-catechins/) | Nexera X3 · [M. Kawashima, L583A](https://www.shimadzu.com/an/sites/shimadzu.com.an/files/pim/pim_document_file/applications/application_note/13995/an_l583_en.pdf) | Tables 1–5 give targets, pump settings, standard ranges, repeatability and leaf concentrations. The difference is calculated only for two quantified values. |
| [Coffee by Aroma](https://kogason2010.github.io/os/apps/coffee-aroma/) | GCMS-TQ8040 NX · [N. Maeshima et al., 01-01123-EN](https://www.shimadzu.com/an/sites/shimadzu.com.an/files/pim/pim_document_file/applications/application_note/26499/an_01-01123-en.pdf?download=true) | Tables 1–4 and Figs. 4, 7 and 8 connect the compounds to the reported transitions and holdout scores. The model view replays published results. It cannot classify a new sample. |
| [Beer Color & Bitterness](https://kogason2010.github.io/os/apps/beer-uv-vis/) | UV-1900i · [K. Kawahara and K. Maruyama, A622](https://www.shimadzu.com/an/sites/shimadzu.com.an/files/pim/pim_document_file/applications/application_note/13131/jpa120020.pdf) | Tables 1–3 give sample readings and reported results. Figs. 3 and 5 give the equations. Sample D's filtered A₇₀₀ of 0.051 exceeds 0.039 × 1.078 = 0.042042. The calculator flags this while retaining the source values. |

## Controls

**Tour** plays from the current chapter through the end. **Loop** repeats the tour, including selected examples within each chapter. A click in the content, a manual scroll or a switch to another chapter stops playback. Hidden notes stop playing. Use **D** for a single tour, **L** to loop, **Escape** to stop, or the arrow keys to change chapters. With the illustration focused, arrow keys rotate the model and **Home** resets it.

## Maintenance

Each study now has its own repository, including the runtime, illustrations, source data and numerical tests.

| Shelf | Source repository | Bundled reader |
| --- | --- | --- |
| Liquid chromatography | [tea-catechins](https://github.com/kogason2010/tea-catechins) | [Tea](../os/apps/tea-catechins/) |
| GC and GC-MS | [coffee-aroma](https://github.com/kogason2010/coffee-aroma) | [Coffee](../os/apps/coffee-aroma/) |
| Spectroscopy | [beer-uv-vis](https://github.com/kogason2010/beer-uv-vis) | [Beer](../os/apps/beer-uv-vis/) |

Make study edits and run the scientific tests in the respective source repositories. The portfolio's existing app sync copies the sites from their default branches into `os/apps/`. It keeps the checked-in copies when a repository has no root `index.html` yet. The reader, standalone link and desktop use the same bundled study. Old `notes/<id>/` URLs redirect to it.

After changes to the catalogue or desktop registry, run `node os/tools/build-index.mjs` and `node --test notes/studies.test.mjs` in the portfolio root. To refresh only these bundles after their source PRs merge, run `node os/tools/sync-apps.mjs tea-catechins coffee-aroma beer-uv-vis` or use the scheduled sync.
