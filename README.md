# Solar on top estimator

This is a simple single page estimator that mirrors the feel of the Octopus solar journey and follows the same broad logic:
- You give home facts and pick a system
- The app prices the system from a calibrated cost model
- It also gives a quick generation and payback view using MCS style assumptions

## Cost model and sources

We calibrate to publicly shared Octopus examples as of Aug 2025, notably:
- Panel only 2 panels: £6163
- 10 panels plus 5 kWh essential battery: £8477
- 10 panels plus 5 kWh smart battery: £10193
- 36 panels plus Tesla Powerwall 13.5 kWh: £17876 snapshot used for calibration, with site text citing £16854 in other snapshots

We fit a simple linear model:
Cost = F + P × panels + K × battery_kWh
with K changing by battery type.

F = 6043
P = 60 per panel
K essential = 366.8 per kWh
K smart = 710 per kWh
K Tesla = 716.52 per kWh

This reproduces those anchors within rounding. It is a pragmatic proxy for the private pricing table that powers the live site and is only for early estimates.

## Yield model

Generation uses a baseline of 950 kWh per kWp per year for South 35°, scaled by simple orientation and pitch multipliers, loosely aligned with MCS MIS 3002 practice. Replace with proper MIS 3002 tables for production.

## How to run

Open index.html in a browser. No build step.
