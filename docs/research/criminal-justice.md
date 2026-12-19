# Criminal justice

## Sources
- Bureau of Justice Statistics (prisoners, sentencing, courts): https://bjs.ojp.gov/
- FBI Crime Data Explorer: https://cde.ucr.cjis.gov/
- Sentencing Project and state sentencing commissions (state sentencing rules, mandatory minimums): https://www.sentencingproject.org/

## Findings used
Policing, prosecution, courts, sentencing and corrections are overwhelmingly state and local; federal drug and immigration law is separate. Prison population follows admissions and sentence length, so it responds to policy slowly.

## Design decisions
State baselines are real: violent crime per 100,000 from the FBI Crime Data Explorer (2024 table, U.S. 359.1) and total incarceration per 100,000 from the Prison Policy Initiative's 2024 compilation of BJS counts (U.S. 608), both read from https://en.wikipedia.org/wiki/List_of_U.S._states_and_territories_by_violent_crime_rate and .../by_incarceration_and_correctional_supervision_rate (secondary; verify against FBI/BJS originals). `JDAT` in `src/justice.js` holds both numbers per state. Violent offending scales with the FBI ratio; property and drug offending use damped powers (0.35, 0.25) because no state series is loaded; sentencing intensity is incarceration relative to what crime predicts, so Louisiana and Maine differ on both dials. Existing saves keep their stored multipliers. No parole boards, pardons, private prisons or federal prisons. See DEVELOPMENT.md known issues.
