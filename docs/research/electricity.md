# Electricity and the environment

## Sources
- U.S. EIA, State Electricity Profiles and Electric Power Monthly (generation by source, retail prices by state): https://www.eia.gov/electricity/state/ and https://www.eia.gov/electricity/monthly/
- EPA eGRID (plant emissions and generation): https://www.epa.gov/egrid
- NERC, Long-Term Reliability Assessment (reserve margins, planning targets): https://www.nerc.com/pa/RAPA/ra/Pages/default.aspx
- FERC (wholesale markets, interstate transmission) https://www.ferc.gov/ ; NRC (reactor licensing) https://www.nrc.gov/
- Lazard, Levelized Cost of Energy (public summaries): https://www.lazard.com/research-insights/levelized-cost-of-energy-levelized-cost-of-storage-and-levelized-cost-of-hydrogen/

## Findings used
- Retail rates are set by state public utility commissions in rate cases that follow a utility's costs and allowed return; fuel costs are passed through a fuel-adjustment clause. Federal government regulates wholesale markets and reactor licensing, not retail rates or plant siting.
- Planning reserve margins of about 15–20% are the usual reliability target; coal and gas retirements outpace replacements in several regions.

## Baseline data (rounded; **to verify against EIA tables**)
Generation mix by state (`EMIX`) and retail price (`EPR`) in `src/energy.js` are rounded approximations of EIA state profiles, not downloaded values.

## Design decisions
One dominant regulated utility per state; one price per state; power sector only; costs and build times are rounded engineering figures; health damage is a per-TWh coefficient. See DEVELOPMENT.md known issues.
