# Research routes

A curated reading list, not a systematic review. The papers support the
method. None of them validates the Bangkok rules.

## Route 1  Rules as data, geometry by calculation      <- we build this
1. Eastman, Lee, Jeong, Lee (2009). Automatic rule-based checking of
   building designs. Automation in Construction 18(8), 1011-1033.
   Take: interpret rule -> prepare model -> run check -> report.
2. Knowles, Berry (1980). Solar envelope concepts. SERI report.
   Take: an allowed volume bounded by sloping planes; intersect half-spaces.
3. Adhikary, ZamaniGoldeh (2026). AI for early-stage zoning and massing
   compliance: a lightweight prototype for BNBC 2020. CAADRIA 2026.
   Take: language model reads the code, deterministic engine does the checks.

## Route 2  Procedural shape grammars                   <- borrow vocabulary
4. Mueller, Wonka, Haegler, Ulmer, Van Gool (2006). Procedural modeling of
   buildings. SIGGRAPH. Take: footprint -> extrude -> set back -> extrude.
5. Wilson, Danforth, Cerezo Davila, Harvey (2019). How to generate a
   thousand master plans. SimAUD. Take: few inputs, many scored options.
6. Sun, Dogan (2023). Generative methods for urban design and rapid
   solution space exploration. Environment and Planning B 50(6).

## Route 3  Search and optimisation                     <- borrow a sweep
7. Nagy, Villaggi, Benjamin (2018). Generative urban design. SimAUD.
   Take: two designs should win on two different goals.
8. Koenig, Miao, Aichinger, Knecht, Konieva (2020). Integrating urban
   analysis, generative design and evolutionary optimization.
   Environment and Planning B 47(6). Take: representation is the hard part;
   for one plot, brute force is enough.

## Route 4  Learned generators                          <- mention only
9. Chang et al. (2021). Building-GAN. ICCV. arXiv:2104.13316.
   Take: generates volumes inside a given design space. Enforcing FAR
   is left to future work, so it is not a compliance checker.
10. Maslov et al. (2026). CoMa: Contextual Massing Generation with
    Vision-Language Models. arXiv:2601.08464. (CoMa-20K is the dataset.)

## Bangkok anchors
- Cherdsuriya, Tochaiwat (2024). A study of the criteria used to determine
  the maximum height of Thai buildings compared with other countries.
  BUILT 22(2).
- Chulalongkorn University thesis on FAR 10 plots in the Bangkok CBD under
  the Comprehensive Plan and building control law (Thai).

## What we say in the write-up
Deterministic engine for anything a client will rely on. AI for reading
and structuring the regulations, with a human checking each number against
the source. Learned generators are the next step once the envelope is right.
