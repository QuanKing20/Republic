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

## Baseline data (rounded; starting prices for all 50 states were replaced on 2027-01-02 by EIA's 2024 averages, https://www.eia.gov/electricity/state/; the figures below are the first version's)
Generation mix by state (`EMIX`) and retail price (`EPR`) in `src/energy.js` are rounded approximations of EIA state profiles, not downloaded values.

## Design decisions
One dominant regulated utility per state; one price per state; power sector only; costs and build times are rounded engineering figures; health damage is a per-TWh coefficient. See DEVELOPMENT.md known issues.

## Reserve margin shown to the player ("planners want 15 to 20%") — verified 2026-12-28
Sources opened and read on 2026-12-28:
- NERC default Reference Margin Level, 15% for "predominately thermal" systems when a region supplies none (ERCOT primer quoting NERC): https://www.ercot.com/files/docs/2017/05/16/ERCOT_Primer_on_the_NERC_ReferenceMarginLevel_5-15-2017.pdf
- PJM (the grid operator for most of Ohio): 2026/2027 Installed Reserve Margin 18.6% (third incremental auction; 19.1% in the base auction): https://www.pjm.com/-/media/DotCom/committees-groups/committees/mrc/2026/20260122/20260122-item-01---1-2026-2027-3rd-ia-fpr-and-irm-results---presentation.pdf
What the game does: spare capacity under 8% is "dangerously thin", under 15% "thin", 15 to 20% "adequate", above 20% "comfortable" (src/elections.js `cpEnergyH`, src/ch76-workspace.js lead).
The under-8% "dangerously thin" line is the game's own cut-off (no source; chosen to mark a reserve that would not cover the largest plant outage in the model).
Deliberate simplification: one 15 to 20% band for every state. Real targets differ by region: the ERCOT primer (opened above) records ERCOT's board-approved Reference Margin Level of 13.75%, below the band, while PJM's 2026/27 IRM of 18.6% to 19.1% (opened above) sits inside it. The band spans the NERC 15% default and the PJM level, so it is right for thermal-heavy states; per-region targets are not modelled because the game has no regional-operator layer. Not claimed without a source we opened: MISO's value, PJM's 2027/28 value, and targets for hydro-heavy regions.
