"use strict";
// The settings Federalis is played with. One list for both ways of starting: PLAY-FEDERALIS (tools/runtime-profile/launch.cjs reads it) and
// index.html opened by double-click, which adds the list to its own address before any other script runs. Loaded first in index.html.
// A page address that already carries settings is left alone; "?plain=1" shows the page without them (used by tests of single settings).
const PLAY_SETTINGS="storage=idb&saveworker=1&tfui=1&pid75=1&ch80=1&ch79=on&ch76=on&ch70c=B&ch70h=A&ch67l=A&ch67s=B&ch59=on&ch59v=A&elx=1&ofx=1&ch89=1&ch57cat=1&ch92=1&ch94=1&ch95=1&ch96=1&ch97=1&ch98=1&ch100=1&ch101=1&ch102=1&ch103=1&ch104=1&ch105=1&ch106=1&ch107=1&ch109=1&techsave=1";
if(typeof location!=="undefined"&&location.protocol==="file:"&&!location.search){
 // Chrome and Edge change the address in place. A browser that refuses (it may treat every file as its own site) loads the page once more instead.
 try{history.replaceState(null,"",location.pathname+"?"+PLAY_SETTINGS+location.hash)}catch(e){}
 if(!location.search)location.replace(location.pathname+"?"+PLAY_SETTINGS+location.hash);
}
if(typeof module!=="undefined"&&module.exports)module.exports={PLAY_SETTINGS};
