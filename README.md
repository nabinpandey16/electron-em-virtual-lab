# Electron e/m Virtual Laboratory

**Nabin Pandey — B.Sc. Physics, Tri-Chandra Multiple Campus, Tribhuvan University, Nepal**

I am developing a collection of interactive virtual physics laboratories to help students connect theory, observation and quantitative measurement when access to equipment is limited. This project implements the fine-beam tube and Helmholtz coil method for measuring the electron specific charge, not the crossed-field Thomson method.

**Live laboratory:** https://nabinpandey16.github.io/electron-em-virtual-lab/

## Experiments and features

- **Measure e/m:** vary the virtual accelerating voltage and coil current, reverse current, observe the glowing electron trajectory and measure the orbit diameter with two adjustable ruler cursors. Read synthetic voltmeter and ammeter values. Record measurements and compare a mean estimate with CODATA.
- **Map the magnetic field:** change coil radius, spacing and turns. Inspect the axial and midplane profiles. Switch between ideal uniform-field dynamics and a finite-coil numerical trajectory to study deviations from the circular approximation.
- **Investigate errors:** include or ignore an adjustable axial ambient field; change instrument resolution, random reading noise, caliper zero offset and scale error. Compare the effect on the inferred quantity.
- Guided inquiry, blind measurement (hides reference and model speed), a manually adjustable ruler, synthetic virtual caliper readings, through-origin regression visualization, uncertainty diagnostics, CSV and notes export.

Open `index.html` in a modern browser or visit GitHub Pages. No backend, installation, dependencies or external assets are required. Only a virtual simulation is involved; it does not operate or provide instructions for wiring actual electrical equipment.

## Physics and conventions

We report the magnitude |e/m|; the electron itself has negative charge. NIST 2022 CODATA gives the signed electron charge-to-mass quotient −1.75882000838 × 10¹¹ C/kg. The model uses its magnitude k and the nonrelativistic speed v = sqrt(2kV). The scalar acceleration voltage V is positive. For the ideal magnetic field perpendicular to the beam, the radius is r = v/(k|B|) and k = 2V/(B²r²). Current reversal reverses the direction of curvature, not the radius for zero ambient field.

Thin circular coils of equal radius R, turns N, current I and separation S produce a signed field along their common axis:

B(z) = (μ₀ N I R²/2) [(R²+(z−S/2)²)^(-3/2) + (R²+(z+S/2)²)^(-3/2)].

At the midpoint with S=R, this reduces to B(0)=(4/5)^(3/2) μ₀NI/R. The ambient offset is a uniform axial field added in the model. Geometry controls use cm; lengths are converted to m internally. The model approximates μ₀ as 4π×10⁻⁷ H/m. With the default 200 V, 2 A, R=S=15 cm and N=130, the center field is about 1.558572 mT and the ideal radius is 3.059795 cm. At 50–350 V, classical dynamics are a reasonable approximation; relativistic corrections are not included.

In the midplane between two symmetric coils, radial components cancel. The axial field at radius ρ is computed from the thin-loop Biot–Savart integral

Bz(ρ) = μ₀ N I/(2π) ∫₀²π (R²−Rρ cos φ)/(R²+ρ²−2Rρ cos φ+(S/2)²)^(3/2) dφ.

We evaluate the periodic integral with 192 angular samples, tabulate radial values at 240 intervals across the 12 cm virtual tube, and linearly interpolate. Numerical trajectories use a midpoint field and local circular-arc step with Δs=0.3 mm. The heading change per step is Δθ=kBzΔs/v, a consequence of the negative electron charge for the stated coordinate convention (v initially +x, positive B out of page). The integrator preserves prescribed speed and terminates at the tube boundary, return near launch, or 2 m path length. The opposite crossing of the vertical ruler is linearly interpolated. It is not generally a true diameter of a circular orbit when the field is nonuniform; applying the circular formula can then be biased. An orbit reaching the wall is not eligible for diameter measurement.

The display depicts an educational idealized midplane, with a central launch point, 12 cm tube radius, field-direction symbols and centimeter grid. The visible trace represents a fine-beam tube glow; tracer speed and glow width are illustrative, not based on real gas scattering or electron travel times. No electric-field fringing, space charge, gas energy loss, coil winding cross-section, 3D beam dynamics, magnetic shielding, relativistic correction or real apparatus calibration are modeled.

## Synthetic measurement and analysis

The virtual meter draws independent Gaussian perturbations with adjustable σ and rounds to the selected resolution; the caliper independently applies Gaussian errors to two ruler crossings and rounds them to its graduation. It can also apply a common zero offset (which cancels in their difference) and a multiplicative scale bias (which does not cancel). Manual cursor positioning is also available; the illustrative σ is not a complete uncertainty budget for manual observations.

We propagate random uncertainty using independent first-order terms, with rounding modeled approximately as uniform error and standard deviation equal to display step / √12:

σ_k / k ≈ sqrt[(σ_V/V)² + (2σ_B/B)² + (2σ_r/r)²].

The field term derives from the current reading only, using exact assumed coil geometry and ambient correction if enabled. The radius term combines independent endpoint errors and divides the diameter uncertainty by two. Near zero field, very small radius, or large errors, this linearization is unreliable. Geometry, field calibration, ambient uncertainty, caliper scale bias and model misspecification are not included. Per-row σ is illustrative, not a confidence interval. No real measurements are claimed.

The graphical fit shows 2V against (Br)², scaled by 10¹⁰ on the x-axis. The slope through the origin multiplied by 10¹⁰ gives C/kg. The fit is descriptive because both axes contain errors; repeated observations can share meter readings or systematic settings. A free-intercept OLS R² and sample SD are descriptive, not statistical validation. Geometry, ambient, correction, model or calibration changes begin a new setup; previous rows remain available but current summary and fit use only the latest setup. Recorded data include all model/instrument settings, seed and Gaussian draw index. A seed reset restarts the random sequence. Results are held in the current browser session, so export before refreshing. Blind mode is educational rather than secure assessment.

## Run and verify

```sh
node --check model.js
node --check app.js
node test-model.js
```

Tests cover analytic limiting cases, sign, field center and axial symmetry, field integral at center, energy and radius, clipping, exact orbit, numerical trajectory against analytical uniform orbit, finite-coil step refinement, uncertainty, seed reproducibility, calibration effects and randomized configurations. See VALIDATION.md for executed results.

## References
- [UCLA Physics & Astronomy: Charge-to-Mass Ratio of the Electron](https://demoweb.physics.ucla.edu/content/experiment-6-charge-mass-ratio-electron).
- [William & Mary: e/m ratio lab](https://ixnovi.people.wm.edu/phys251/web_manuals/emratio.pdf) — Helmholtz pair and beam-radius equations.
- [Indiana University: Laboratory #13](https://meyer1.pages.iu.edu/TAB_2/web_p309f06/experiments/13_e_over_m.pdf) — field midpoint formula and ambient-field consideration.
- [NIST CODATA 2022 electron charge-to-mass quotient](https://physics.nist.gov/cgi-bin/cuu/Value?esme%7Csearch_for=charge).
- [Ankara University: Magnetic Field of Helmholtz Coils](https://acikders.ankara.edu.tr/pluginfile.php/108093/mod_resource/content/0/PEN156_Magnetic%20Field%20of%20Helmholtz%20Coils.pdf) — axial field comparison for varying spacing.

## Acknowledgement

Created under my name, Nabin Pandey, as part of my educational virtual laboratory initiative. I acknowledge OpenAI's ChatGPT for AI-assisted design, implementation, numerical testing and documentation. This is an original, idealized model based on cited physics, not a calibrated instrument or a recreation of an existing simulator.
