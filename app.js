/* Cost model calibrated to Octopus public examples as of Aug 2025
Sources used to calibrate price points:
- 2 panel panel only £6163
- 10 panel + 5 kWh essential battery £8477
- 10 panel + 5 kWh smart battery £10193
- 36 panel + Tesla Powerwall 13.5 kWh £16854 to £17876 typical depending on snapshot
This app uses the higher snapshot for Tesla fit quality

We solve a simple linear model:
Cost = F + P*panels + E*bat_kwh  for essential
Cost = F + P*panels + S*bat_kwh  for smart
Cost = F + P*panels + T*bat_kwh  for Tesla

Pick P so that Tesla per kWh is realistic and greater than smart.
Using panel slope P approx 60, we get:
F = 6043, E = 366.8 per kWh, S = 710 per kWh, T = 716.52 per kWh
This reproduces the above anchors within a small error.
*/

const MODEL = {
  fixed: 6043,
  perPanel: 60,
  essentialKwh: 366.8,
  smartKwh: 710.0,
  teslaKwh: 716.52,
  panelWatt: 405,
};

/* Yield model, MCS style rough approximation
kWh per kWp baseline by orientation and pitch multipliers
Baseline for UK south 35deg ~ 950 kWh per kWp gross, 0.8 derate baked into tables
These are simplified multipliers, not a substitute for MIS 3002 tables
*/
const ORIENT_MUL = {
  "S": 1.00,
  "SE": 0.95,
  "SW": 0.95,
  "E": 0.85,
  "W": 0.85,
  "N": 0.65
};

function pitchMultiplier(pitchDeg){
  const d = Math.abs(pitchDeg - 35);
  if(d <= 5) return 1.00;
  if(d <= 10) return 0.97;
  if(d <= 15) return 0.94;
  if(d <= 20) return 0.90;
  return 0.85;
}

function formatGBP(n){
  return n.toLocaleString("en-GB",{style:"currency", currency:"GBP", maximumFractionDigits:0});
}

function recommend(){
  const size = document.getElementById("houseSize").value;
  const usage = Number(document.getElementById("usage").value||0);
  let panels = 10, batteryKwh = 5, batteryType = "smart";

  if(size==="small"){ panels = 6; batteryKwh = usage>2500?5:0; batteryType = batteryKwh? "essential":"none"; }
  if(size==="medium"){ panels = 10; batteryKwh = usage>3000?5:5; batteryType = "smart"; }
  if(size==="large"){ panels = 14; batteryKwh = usage>4200?10:7.5; batteryType = "smart"; }

  document.getElementById("panels").value = panels;
  document.getElementById("batteryKwh").value = batteryKwh;
  document.getElementById("batteryType").value = batteryType;
}

function estimate(){
  const panels = Math.max(2, Math.min(36, Number(document.getElementById("panels").value || 0)));
  const batteryType = document.getElementById("batteryType").value;
  let batteryKwh = Math.max(0, Number(document.getElementById("batteryKwh").value || 0));
  if(batteryType==="none") batteryKwh = 0;
  if(batteryType==="tesla" && batteryKwh===0) batteryKwh = 13.5;

  const { fixed, perPanel, essentialKwh, smartKwh, teslaKwh, panelWatt } = MODEL;

  const kWp = panels * panelWatt / 1000;
  const orient = document.getElementById("orientation").value;
  const pitch = Number(document.getElementById("pitch").value || 35);
  const baselineKk = 950;
  const gen = kWp * baselineKk * ORIENT_MUL[orient] * pitchMultiplier(pitch);

  const usage = Number(document.getElementById("usage").value || 0);
  // Simple self use heuristic
  const baseSelfUse = Math.min(0.5, usage / Math.max(1, gen + usage)) + 0.1;
  const battBoost = Math.min(0.35, batteryKwh / Math.max(5, kWp*2 + 4)) * 0.5;
  const selfUseShare = Math.min(0.95, baseSelfUse + battBoost);

  // Cost model
  let price = fixed + perPanel * panels;
  if(batteryType==="essential") price += essentialKwh * batteryKwh;
  if(batteryType==="smart") price += smartKwh * batteryKwh;
  if(batteryType==="tesla") price += teslaKwh * batteryKwh;

  // Savings quick view based on a sample tariff set
  const importRate = 0.2573; // 25.73 p
  const exportRate = batteryType==="tesla" ? 0.2461 : 0.15; // close to examples
  const selfUsed = Math.min(gen, usage) * selfUseShare + Math.max(0, gen - usage) * 0.2 * selfUseShare;
  const exported = Math.max(0, gen - selfUsed);
  const annualBenefit = selfUsed * importRate + exported * exportRate;
  const paybackYears = annualBenefit > 0 ? price / annualBenefit : null;

  // Update UI
  document.getElementById("price").textContent = formatGBP(price);
  document.getElementById("sizeKw").textContent = kWp.toFixed(2) + " kWp";
  document.getElementById("annualGen").textContent = Math.round(gen).toLocaleString("en-GB") + " kWh";
  document.getElementById("selfUse").textContent = Math.round(selfUseShare*100) + "%";
  document.getElementById("payback").textContent = paybackYears ? paybackYears.toFixed(1) + " years" : "n a";

  const pc = document.getElementById("postcode").value.trim() || "your area";
  const batteryText = batteryType==="none" ? "no battery" : `${batteryKwh} kWh ${batteryType}`;
  document.getElementById("summary").textContent =
    `For ${pc}: ${panels} panels, ${batteryText}. Orientation ${orient}, pitch ${pitch} deg. Usage ${usage} kWh.`;
}

document.getElementById("recommend").addEventListener("click", recommend);
document.getElementById("estimate").addEventListener("click", estimate);

// Initial compute
estimate();
