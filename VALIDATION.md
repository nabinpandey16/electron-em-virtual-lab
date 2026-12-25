# Validation

- JavaScript syntax verified using Node.
- Model assertions verify limiting cases, finite-coil quadrature at midpoint, exact circular trajectories, numerical uniform-field benchmark and finite-coil step refinement, instrument noise/quantization, sensitivity and analytic inversion for randomized setups.
- Physical apparatus validation has not been performed. Numerical benchmark differences are single-case checks, not global error bounds.
11462 assertions passed. Default B=1.558572 mT; radius=3.059795 cm. Uniform numerical intercept error=3.585e-7 m. Finite-coil intercept refinement difference=2.816e-8 m; default circular-estimator bias=-0.89428%. Randomized maximum relative analytic inversion error=6.661e-16.

## Live GitHub Pages checks
- Deployment succeeded; the published page loaded and the desktop layout was inspected in Chrome.
- Default synthetic caliper readings −1.0 and 60.5 mm at 200 V / 2 A inferred r = 3.075 cm, |e/m| = 1.7415e11 C/kg with illustrative random σ = 3.95e9 C/kg.
- Reversing current changed the displayed field direction and sign of the opposite-axis reading. Three synthetic observations gave mean 1.7450e11 C/kg, descriptive origin-fit 1.7476e11 C/kg, and free-intercept R² = 0.9995.
- Finite-coil mode produced a numerical trajectory returning near launch; radial field profile and recording worked. With +100 µT ambient field, a single synthetic estimate was 1.7584e11 C/kg when corrected and 1.9901e11 C/kg when ignored (same reading).
- With zero coil current and +100 µT ambient field the beam hit the tube wall and unusable measurement controls were disabled. Blind mode hid reference/model speed. CSV download triggered; exported contents not opened in browser. No application-origin console errors observed. Mobile-device testing and physical validation were not performed.
