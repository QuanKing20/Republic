# Executive departments (governing accuracy audit, December 2026)

Real federal cabinet: fifteen executive departments (Agriculture, Commerce, Defense, Education, Energy, Health and Human Services, Homeland Security, Housing and Urban Development, Interior, Justice, Labor, State, Transportation, Treasury, Veterans Affairs) plus cabinet-level offices. Source to read: https://www.whitehouse.gov/administration/cabinet/ (not opened by the author; the list is from general knowledge and is **to verify**).

The game models seven agencies (`AGD` in `exec.js`) because each one drives a spending area and an effect on the economy (`s.agf`). The omissions are deliberate simplifications: Defense, State, Treasury, Homeland Security, Energy, Interior, Agriculture and Veterans Affairs are federal matters handled elsewhere (`foreign.js`, `fiscal.js`, `energy.js`) or not modeled.

Names used: Education; Health and Human Services; Transportation; Labor; Housing and Urban Development (federal) / Housing (state); Commerce; Justice (the Attorney General). The old "Labor and Welfare" and "Health" were not real department names. Welfare programs (TANF, SNAP) really sit with Health and Human Services and Agriculture; in the game the welfare spending area is still administered by the Labor agency, a documented simplification.
