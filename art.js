// Four original screen-print covers, composed from vector shapes.
const ivory='#fff1ce',ink='#162738',gold='#ffbf54',red='#c5382a'
const ring=(x,y,r,color,w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${color}" fill="none" stroke-width="${w}"/>`
const disc=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const star=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0-1Q.06-.06 1 0Q.06.06 0 1Q-.06.06-1 0Q-.06-.06 0-1" fill="${ivory}"/>`
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const back=(c,d)=>`<rect width="320" height="270" fill="${c}"/><path fill="${d}" d="M0 260L320 60V270H0Z"/>`
const ticks=(x,y,r,n)=>times(n,i=>`<path transform="rotate(${360*i/n} ${x} ${y})" d="M${x} ${y-r}v${i%5?4:9}" stroke="${ivory}" opacity=".6"/>`)
const card=(x,y,r,j,s,c)=>`<g transform="translate(${x},${y}) rotate(${r})">
<rect x="-52" y="-74" width="110" height="162" rx="8" fill="#350d19" opacity=".6"/>
<rect x="-55" y="-81" width="110" height="162" rx="8" fill="${ivory}"/>
<rect x="-49" y="-75" width="98" height="150" rx="4" fill="none" stroke="${c}"/>
<g fill="${c}" font-family="Georgia,serif" font-size="22" font-weight="bold">${times(2,i=>`<g transform="rotate(${180*i})"><text x="-44" y="-51">${j}</text><text x="-44" y="-34" font-size="15">${s}</text></g>`)}
<text x="0" text-anchor="middle" y="25" font-size="84">${s}</text></g></g>`
const tile=(x,y,r,t,c,d)=>`<g transform="translate(${x} ${y}) rotate(${r})"><path fill="#372536" opacity=".4" d="M-37 40L-15 71H65V-15L37-40Z"/>
<rect x="-38" y="-30" width="76" height="78" rx="9" fill="${d}"/>
<rect x="-38" y="-40" width="76" height="78" rx="9" fill="${c}"/>
<rect x="-32" y="-34" width="64" height="66" rx="5" stroke="${d}" fill="none"/>
<text x="0" y="19" text-anchor="middle" fill="${d}" font-family="Georgia,serif" font-size="59" font-weight="bold">${t}</text></g>`
const stone=(x,y,w)=>`<g transform="translate(${x} ${y})">
${disc(6,12,23,'#0b3038')}${disc(0,6,23,w?'#d48b53':'#071627')}${disc(0,0,23,w?ivory:ink)}${ring(0,0,18,w?'#dda767':'#819694',1.5)}</g>`
const covers={
scope:back('#cb4432','#992435')+disc(157,132,108,'#a42626')+ticks(157,132,116,80)+
card(118,132,-19,'7','♠',ink)+card(192,138,12,'A','♦',red)+
`<g stroke="${ink}" stroke-width="3.5"><path d="M191 64v41m0 66v41m-74-74h41m66 0h41"/></g>`+ring(191,138,53,ink,4)+ring(191,138,46,ink,1.5)+disc(191,138,5,ink)+star(270,48,14)+star(44,196,10),
sum:back('#e6a338','#cf7227')+disc(160,136,101,'#f7bf4b')+
`<g opacity=".48">${times(36,i=>`<path stroke="${ivory}" transform="rotate(${i*10} 160 136)" d="M160 42V-100"/>`)}</g>`+
tile(97,95,-13,'8',ivory,ink)+tile(209,81,13,'×',ink,gold)+tile(215,181,-9,'3',ivory,ink)+tile(111,194,14,'+',red,ivory)+star(273,131,15)+star(49,158,11),
mill:back('#287e77','#166260')+ring(160,135,120,'#6aa399')+ring(160,135,112,'#6aa399')+
`<g transform="translate(160 132) rotate(-13)"><g fill="none" stroke="${ivory}" stroke-width="3">${[94,64,34].map(r=>`<rect x="-${r}" y="-${r}" width="${r*2}" height="${r*2}"/>`).join('')}<path d="M0-94v60M0 34v60M-94 0h60M34 0h60"/></g>
${[94,64,34].map(r=>times(8,i=>`<g transform="rotate(${i*45})">${disc(0,i%2?r*1.414:r,4,ivory)}</g>`)).join('')}
${stone(-64,-64,0)+stone(0,-64,0)+stone(94,-94,1)+stone(-34,0,1)+stone(-94,0,1)+stone(34,34,0)+stone(0,94,1)}</g>`+star(276,199,13)+star(45,70,10),
tiger:back('#212b48','#101d32')+disc(160,132,107,'#e49d53')+ring(160,132,115,'#c89760')+
`<g transform="translate(160 134)">${times(2,i=>`<g transform="scale(${i?-1:1} 1)">
<path fill="#10192a" d="M0-80Q-30-80-51-65C-81-108-128-64-91-23L-109 26L-89 20L-95 47L-63 68L-38 82L0 94Z"/>
${disc(-79,-56,17,'#ed7b32')}${disc(-77,-52,11,ink)}
<path fill="#ec7933" d="M1-77Q-72-78-86-22L-96 8L-75 2L-85 41L-45 67L1 80Z"/>
<path fill="#111a2a" d="M-8-77L0-34L1-77M-50-67L-16-58L-9-30ZM-74-46L-34-38L-20-14ZM-87-26L-62-11L-92-11ZM-88 15L-54 12L-86 33ZM-71 46L-40 28L-55 60Z"/>
<path fill="${ivory}" d="M-68-24Q-25-23-15 9L-46-2ZM-48 22Q-29 8-19 22L1 43V77Q-20 87-44 62Q-63 56-48 22Z"/>
<path fill="#10192a" d="M-65-15Q-28-13-17 15Q-50 11-65-15M-22 31H1V67L-26 56L-5 55Z"/>
<path fill="${gold}" d="M-51-7Q-35-4-27 7Q-47 4-51-7"/>${disc(-39,-1,3,ink)}
<path stroke="${ivory}" stroke-width="1.5" d="M-34 42L-116 33M-39 47L-122 54M-38 53L-108 75"/>
</g>`).join('')}</g>`+star(47,53,11)+star(265,37,8)
}
export function cover(k){
 return `<svg aria-hidden="true" class="cover" viewBox="0 0 320 270" xmlns="http://www.w3.org/2000/svg">${covers[k]}<filter id="grain-${k}"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" opacity=".17" filter="url(#grain-${k})" style="mix-blend-mode:overlay"/></svg>`
}
