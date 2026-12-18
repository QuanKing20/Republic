"use strict";
const {Bot}=require("./bot");

// Explicit player for runs that model opening Draft. The historical headless
// player never opened it. Changing that action silently changes frozen careers.
class DesktopBot extends Bot {
  file(text,title){
    // vD() runs this selection before analysis. Never replace a valid choice
    // (e.g. either chamber for an executive), or grant a citizen filing rights.
    this.g.run("(()=>{const choices=introOpts();if(choices.length&&!choices.includes(ICH))ICH=choices[0]})()");
    return super.file(text,title);
  }
}
module.exports={DesktopBot};
