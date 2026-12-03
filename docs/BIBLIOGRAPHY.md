# Bibliography

Every link was requested on 3 Dec 2026. Each entry records what came back:

- **checked**: the link loaded and the details below match it (for papers, the
  metadata was read from Crossref or arXiv).
- **DOI registered; publisher page refused**: Crossref confirms the details, but the
  publisher's page answered a scripted request with HTTP 403. Open it in a browser.
- **unverified**: the page could not be read, or a detail could not be confirmed.

Citation style: Authors (year). *Title*. Venue, volume(issue), pages. Identifier.

## A. Primary legal texts

Titles and links from research/regulations.md and CHALLENGE.md. The Royal Gazette site
(ratchakitcha.soc.go.th) blocks scripted fetches, so the links are faithful copies; the
Gazette citation is given so each can be checked by hand.

1. **Bangkok Comprehensive Plan B.E. 2556 (CP2556).** กฎกระทรวงให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร
   พ.ศ. 2556. Royal Gazette vol. 130, part 41 ก, 16 May 2013; corrigendum vol. 130,
   part 91 ก, 9 Oct 2013, p. 65. Gazette scan via the Association of Siamese
   Architects (ASA): https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf
   (checked: PDF served). The zoning map is in the same regulation.
   - **Used by the tool:** ข้อ 4 (FAR and OSR definitions); ข้อ 17 (zone ย.10: FAR 8,
     OSR 4%, half of open space planted; no condo restriction; hotels over 80 rooms and
     offices over 10,000 m² need a 12 m road or a station within 500 m, (8) and (10));
     ข้อ 37 (station distance).
   - **Zoning map used:** a third-party GeoJSON extraction, KNS.MAP,
     https://github.com/Kanesuan/KNS.MAP (checked); file
     https://raw.githubusercontent.com/Kanesuan/KNS.MAP/main/public/data/bkk-zoning-current.geojson
     (checked). No licence stated (data/SOURCES.md).
2. **Ministerial Regulation No. 33 (MR 33), B.E. 2535**, with amendments No. 42
   (2537), No. 50 (2540) and No. 69 (2564). ASA consolidated copy:
   https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf (checked: PDF served).
   - **Used by the tool:** ข้อ 1 (high-rise ≥ 23 m; extra-large ≥ 10,000 m²); ข้อ 2
     (12 m frontage on a road ≥ 10 m, ≥ 18 m over 30,000 m², continuous onward road,
     12 m strip); ข้อ 3 (6 m fire road); ข้อ 4 (6 m from boundaries and the public
     road); ข้อ 6 (open space 30% of the plot for housing, 10% otherwise); ข้อ 29
     (10 × 10 m roof deck); ข้อ 29/1 (fire-engine pad and ambulance bay, amendment 69).
3. **Ministerial Regulation No. 55 (MR 55), B.E. 2543.** Royal Gazette vol. 117, part
   75 ก, 7 Aug 2000. ข้อ 48 amended by No. 61 (2550). Consolidated copy (Yotathai):
   https://data.yotathai.org/legacy/uploads/2/8/0/3/28039899/%E0%B8%81%E0%B8%8E%E0%B8%81%E0%B8%A3%E0%B8%B0%E0%B8%97%E0%B8%A3%E0%B8%A7%E0%B8%87%E0%B8%89%E0%B8%9A%E0%B8%B1%E0%B8%9A%E0%B8%97%E0%B8%B5%E0%B9%88_55_%E0%B8%9E%E0%B8%A3%E0%B8%9A.%E0%B8%84%E0%B8%A7%E0%B8%9A%E0%B8%84%E0%B8%B8%E0%B8%A1%E0%B8%AD%E0%B8%B2%E0%B8%84%E0%B8%B2%E0%B8%A3_update.pdf
   (checked: PDF served); index page https://www.yotathai.com/yotanews/rule55-buildinglaw
   (checked).
   - **Used by the tool:** ข้อ 33 (open space 30% of the largest floor); ข้อ 41 (road
     setbacks: 3 m or 6 m from the centreline, one tenth of the width, 2 m); ข้อ 44
     (height ≤ 2 × distance to the far side of the nearest public road, measured to the
     highest part).
   - **Not modelled:** ข้อ 45 and 46 (corner and two-road plots: flagged "needs
     review"), ข้อ 42 (waterways), ข้อ 50 (walls with openings, beyond the 3 m side
     distance assumption).
   - **MR 68 (2020), amending MR 55 ข้อ 44: unverified.** No text was found on 3 Dec
     (RULES.md). It may exclude some rooftop structures from height. No link is given
     because none was found.
4. **Bangkok Metropolitan Administration Building Control Ordinance B.E. 2544
   (BMA 2544).** ข้อบัญญัติกรุงเทพมหานคร เรื่อง ควบคุมอาคาร พ.ศ. 2544. Royal Gazette
   vol. 118, special part 75 ง, 3 Aug 2001. Digitised text (contains OCR typos):
   https://lawplayer.com/th/act/pythainlp_913eb25903dfb0d1 (checked: page served).
   ASA scan, not read by the project: https://download.asa.or.th/03media/04law/cba/bb/bb44-03.pdf
   (checked: PDF served).
   - **Used by the tool:** ข้อ 52(1) (30% of the plot open for residential); ข้อ 55
     (2 m clear all round over 15 m); ข้อ 84(3) and 84(16) (parking: 1 per flat of
     60 m² or more; 1 per 120 m² for a large building). Medium confidence.
5. **Building Control Act B.E. 2522 (1979)**, under which MR 33 and MR 55 are issued.
   **unverified:** research/ and CHALLENGE.md name it (as "the Building Control Act")
   but give no title, Gazette citation or link, and no clause of the Act itself is
   used directly. No link is given rather than one guessed.
6. **Fourth revision of the Bangkok plan (draft, not in force).** Official portal:
   https://plan4bangkok.com/process/ (checked). Used only to state that the 2013 plan
   is still in force.

## B. Research

One line each on what the project took. None of these papers validates the Bangkok
rules. Where an earlier draft claimed more, the audit corrected it (AI-MISSES 28).

1. Eastman, C., Lee, J., Jeong, Y., Lee, J. (2009). *Automatic rule-based checking of
   building designs*. Automation in Construction, 18(8), 1011–1033.
   doi:10.1016/j.autcon.2009.07.002. Checked (Crossref; DOI resolves to Elsevier).
   **Took:** the four stages: interpret the rule, prepare the model, run the check,
   report.
2. Knowles, R. L., Berry, R. D. (1980). *Solar envelope concepts: moderate density
   building applications. Final report*. Solar Energy Research Institute,
   SERI/SP-98155-1. https://www.osti.gov/biblio/6736314. Checked (OSTI page metadata).
   **Took:** the idea of an allowed volume bounded by sloping planes. An analogy, not a
   source for the Thai rule.
3. Adhikary, ZamaniGoldeh (2026). *AI for early-stage zoning and massing compliance: a
   lightweight prototype for BNBC 2020*. CAADRIA 2026.
   https://orca.cardiff.ac.uk/id/eprint/189550/. **unverified:** the repository answered
   HTTP 403 to a scripted request, and no other record was checked. Title, authors and
   venue are as given in RESEARCH.md. **Took:** the split of a language model reading
   the code and a deterministic engine doing the checks (ROADMAP.md, research).
4. Müller, P., Wonka, P., Haegler, S., Ulmer, A., Van Gool, L. (2006). *Procedural
   modeling of buildings*. ACM Transactions on Graphics, 25(3), 614–623 (SIGGRAPH 2006).
   doi:10.1145/1141911.1141931. DOI registered; publisher page refused. **Took:** the
   vocabulary of footprint, extrude, set back, extrude.
5. Wilson, L., Danforth, J., Cerezo Davila, C., Harvey, D. (2019). *How to generate a
   thousand master plans*. SimAUD 2019. https://ui.kpf.com/simaud-2019. Checked (page
   title "How To Generate A Thousand Master Plans: SimAUD 2019"; authors not read on the
   page). **Took:** few inputs, many scored options.
6. Sun, Y., Dogan, T. (2023). *Generative methods for urban design and rapid solution
   space exploration*. Environment and Planning B: Urban Analytics and City Science,
   50(6), 1577–1590. doi:10.1177/23998083221142191. arXiv:2212.06783. Checked (Crossref
   and arXiv). **Took:** background on generating and comparing many options.
7. Nagy, D., Villaggi, L., Benjamin, D. (2018). *Generative urban design: integrating
   financial and energy goals for automated neighborhood layout*. SimAUD 2018.
   doi:10.22360/simaud.2018.simaud.025. DOI registered; publisher page refused.
   **unverified:** Crossref lists the title and venue but no authors; the authors are as
   given in RESEARCH.md. **Took:** two designs should win on two different goals.
8. Koenig, R., Miao, Y., Aichinger, A., Knecht, K., Konieva, K. (2020). *Integrating
   urban analysis, generative design, and evolutionary optimization for solving urban
   design problems*. Environment and Planning B: Urban Analytics and City Science, 47(6),
   997–1013. doi:10.1177/2399808319894986. DOI registered; publisher page refused.
   **Took:** for one plot, an exhaustive search is enough; representation is the hard
   part.
9. Chang, K.-H., Cheng, C.-Y., Luo, J., Murata, S., Nourbakhsh, M., Tsuji, Y. (2021).
   *Building-GAN: graph-conditioned architectural volumetric design generation*. ICCV
   2021, 11936–11945. arXiv:2104.13316. Checked (arXiv; Crossref). **Took:** a contrast:
   it generates volumes inside a given design space and does not enforce FAR, so it is
   not a compliance checker.
10. Maslov, E., Vabnits, A., Vorona, V., Antsiferova, A., Khrulkov, V., Volkova, A.,
    Gusarov, A., Kuznetsov, A. (2026). *CoMa: contextual massing generation with
    vision-language models*. arXiv:2601.08464. Checked (arXiv). **Took:** mentioned only,
    as a learned route not taken.
11. Cherdsuriya, Tochaiwat (2024). *A study of the criteria used to determine the
    maximum height of Thai buildings compared with other countries*. International
    Journal of Building, Urban, Interior and Landscape Technology (BUILT), 22(2), article
    255703. doi:10.56261/built.v22.255703. Checked (Crossref; DOI resolves to ThaiJO).
    **Took:** context on how Thai height limits are set. No rule value comes from it.
12. เจนหัตถการกิจ, วีรภัทร (Jenhatakarnkij) (2020). Chulalongkorn University thesis,
    แนวทางการปรับปรุงกายภาพที่ดินเพื่อให้สามารถพัฒนาตามอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดิน (FAR)
    ของผังเมืองรวม: กรณีศึกษาย่านพาณิชยกรรมศูนย์กลางเมืองกรุงเทพมหานคร (on improving plot
    conditions so development can reach the plan's FAR: Bangkok CBD case study).
    doi:10.58837/CHULA.THE.2020.621. Checked (Crossref; DOI resolves to Chulalongkorn's
    repository). **Took:** context that physical plot constraints keep many CBD plots
    below their permitted FAR. No rule value comes from it.

## C. Data and software used

### Data

| Item | Source | Licence | Link |
|---|---|---|---|
| Base map, buildings, road lines | OpenFreeMap vector tiles (styles `liberty`, `positron`), built from OpenStreetMap | Map data © OpenStreetMap contributors, ODbL 1.0 | https://openfreemap.org (checked); https://www.openstreetmap.org/copyright (checked) |
| Stations and platforms (`data/stations.geojson`) | OpenStreetMap via Overpass, prepared offline 3 Dec | ODbL 1.0 | as above |
| Building heights (`data/heights.json`) | OpenStreetMap via Overpass, prepared offline 3 Dec; not used by the map at 75a758d | ODbL 1.0 | as above |
| Zoning slice (`data/zoning-demo.geojson`) | KNS.MAP extraction of the BMA 2556 plan | none stated | see A.1 |

### Software (versions from package.json and node_modules at 75a758d)

| Package | Version | Licence | Use |
|---|---|---|---|
| maplibre-gl | 6.20.0 | BSD-3-Clause | map, camera, neighbour extrusions |
| @deck.gl/core, layers, mapbox, mesh-layers | 9.4.2 | MIT | the 3D scene over the map |
| terra-draw | 1.40.0 | MIT | drawing and editing the plot |
| terra-draw-maplibre-gl-adapter | 1.5.0 | MIT | Terra Draw on MapLibre |
| polygon-clipping | 0.15.7 | MIT | polygon intersection and difference |
| earcut | 3.2.4 | ISC | triangulating the mesh |
| zod | 4.6.7 | MIT | validating rules.json and cases.json |
| zustand | 5.1.0 | MIT | state store |
| react, react-dom | 19.3.1 | MIT | interface |
| @fontsource/ibm-plex-sans, -sans-thai, -mono | 5.3.0 | OFL-1.1 | bundled fonts |
| vite | 8.4.1 | MIT | build and dev server |
| @vitejs/plugin-react | 6.3.1 | MIT | React in Vite |
| vitest | 4.1.12 | MIT | tests |
| typescript | 7.0.2 | Apache-2.0 | types |
| playwright | 1.65.2 | Apache-2.0 | smoke test, screenshots, frame rate |
| oxlint | 1.96.0 | MIT | lint |

Licences were read from each package's own `package.json` in `node_modules`.
Hosting: Vercel (no package).
