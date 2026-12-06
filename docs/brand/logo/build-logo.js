const fs=require('fs'),path=require('path'),opentype=require('opentype.js');
const {Resvg}=require('D:/Downloads/project_isda/.claude/skills/app-icon-gen/scripts/node_modules/@resvg/resvg-js');
const OUT='D:/Downloads/project_isda/docs/brand/logo';
const font=opentype.parse(fs.readFileSync(path.join(__dirname,'node_modules/@fontsource/inter/files/inter-latin-700-normal.woff')).buffer);
const size=540, track=-0.022*size, text='Linaw';
// glyph outlines with tracking
let x=0; const parts=[]; const glyphs=[...text].map(c=>font.charToGlyph(c));
glyphs.forEach((g,i)=>{const p=g.getPath(x,0,size);parts.push(p.toPathData(2));x+=g.advanceWidth*size/font.unitsPerEm+(i<glyphs.length-1?track+(font.getKerningValue(g,glyphs[i+1])*size/font.unitsPerEm):0);});
const capH=font.tables.os2.sCapHeight*size/font.unitsPerEm;
const wordW=x;
// mark: icon coords shifted by -212 -> 600 box
const mark=(disc,fg,eye)=>`<g><circle cx="300" cy="300" r="300" fill="${disc}"/><clipPath id="c"><circle cx="300" cy="300" r="300"/></clipPath><path clip-path="url(#c)" d="M-16 192 C36 156 88 156 140 192 S244 228 296 192 S400 156 452 192 S556 228 616 192" fill="none" stroke="${fg}" stroke-width="44"/><path d="M114 378 C114 308 308 238 428 354 L512 292 Q482 378 512 464 L428 402 C308 518 114 448 114 378 Z" fill="${fg}"/><circle cx="176" cy="360" r="18" fill="${eye}"/></g>`;
const gap=124, pad=0, W=600+gap+wordW, H=600;
const baseline=300+capH/2;
const lockup=(disc,fg,ink,bg)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W.toFixed(1)} ${H}" width="${W.toFixed(0)}" height="${H}"><title>Linaw</title>${bg?`<rect width="100%" height="100%" fill="${bg}"/>`:''}${mark(disc,fg,disc)}<path transform="translate(${600+gap} ${baseline.toFixed(2)})" d="${parts.join(' ')}" fill="${ink}"/></svg>`;
const markOnly=(disc,fg)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600"><title>Linaw mark</title>${mark(disc,fg,disc)}</svg>`;
const files={
 'linaw-logo.svg':lockup('#005A9C','#FFFFFF','#1D1D1F'),
 'linaw-logo-dark.svg':lockup('#4DA3E8','#000000','#F5F5F7'),
 'linaw-mark.svg':markOnly('#005A9C','#FFFFFF'),
 'linaw-mark-dark.svg':markOnly('#4DA3E8','#000000'),
};
for(const [n,s] of Object.entries(files)){fs.writeFileSync(path.join(OUT,n),s);
 const bg=n.includes('dark')?'#000000':'#FFFFFF';
 fs.writeFileSync(path.join(OUT,n.replace('.svg','.png')),new Resvg(s,{fitTo:{mode:'height',value:n.includes('mark')?512:400}}).render().asPng());}
// review sheet
const sheet=`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="450" fill="#fff"/><rect y="450" width="1600" height="450" fill="#000"/><g transform="translate(120 105) scale(0.4)">${files['linaw-logo.svg'].replace(/^<svg[^>]*>/,'').replace('</svg>','')}</g><g transform="translate(120 555) scale(0.4)">${files['linaw-logo-dark.svg'].replace(/^<svg[^>]*>/,'').replace('</svg>','').replace('id="c"','id="c2"').replace('url(#c)','url(#c2)')}</g><g transform="translate(1180 135) scale(0.3)">${files['linaw-mark.svg'].replace(/^<svg[^>]*>/,'').replace('</svg>','').replace('id="c"','id="c3"').replace('url(#c)','url(#c3)')}</g><g transform="translate(1400 195) scale(0.1)">${files['linaw-mark.svg'].replace(/^<svg[^>]*>/,'').replace('</svg>','').replace('id="c"','id="c4"').replace('url(#c)','url(#c4)')}</g></svg>`;
fs.writeFileSync(path.join(__dirname,'sheet.png'),new Resvg(sheet).render().asPng());
console.log({wordW,capH,W});
