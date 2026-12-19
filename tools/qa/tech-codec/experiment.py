from pathlib import Path
p=next(Path('exact').glob('*/Game/src/pack.js'));t=p.read_text()
a='  const n = src.length;\n'; b='          while (l < maxLen && src[c + l] === src[i + l]) l++;'; assert t.count(a)==1 and t.count(b)==1
for label,repl in [('word4','          while(l+4<=maxLen&&dv.getUint32(c+l,true)===dv.getUint32(i+l,true))l+=4;\n'+b),('word8','          while(l+8<=maxLen&&dv.getUint32(c+l,true)===dv.getUint32(i+l,true)&&dv.getUint32(c+l+4,true)===dv.getUint32(i+l+4,true))l+=8;\n          while(l+4<=maxLen&&dv.getUint32(c+l,true)===dv.getUint32(i+l,true))l+=4;\n'+b)]:
 Path(label+'.js').write_text(t.replace(a,a+'  const dv=new DataView(src.buffer,src.byteOffset,src.byteLength);\n').replace(b,repl))
# TextDecoder on valid UTF-8 only, preserving BOM and legacy permissive behavior for invalid byte sequences; current PK byte stream unchanged.
s='function pkStr(b) {\n'; assert t.count(s)==1
Path('native-decode.js').write_text(t.replace(s,s+'  if(typeof TextDecoder==="function"){try{return new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(b)}catch(e){/* retain legacy behavior on malformed strings */}}\n'))
