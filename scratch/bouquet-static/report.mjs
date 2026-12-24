import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const {langs,mapping,count,build,unpack}=JSON.parse(fs.readFileSync('audit.json'))
const bench=JSON.parse(fs.readFileSync('bench.json'))
const refs=fs.readFileSync(path.join(os.tmpdir(),'bouquet143-wiki.html'),'utf8').replace(/<[^>]+>/g,'').replace(/&#39;/g,"'").split('\n').filter(s=>s.length<1700)
const norm=t=>t.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}]/gu,'').replace(/[\u0301\u0591-\u05c7\u064b-\u0652]/gu,'')
const groups=[...new Set(mapping.map(m=>m.group))].filter(g=>g!=='caption')
const points=rows=>rows.reduce((sum,m)=>sum+m.points,0)
if(points(mapping)!==count||new Set(langs.map(x=>x.id)).size!==143)throw Error('count')
const rows=langs.map(({id,name,text})=>{
 const matches=mapping.filter(m=>m.language===id)
 if(!matches.length)throw Error(id)
 const source=refs.find(l=>norm(l).includes(norm(text)))
 const status=id==='en'?'Original':!source?'Review needed':source.includes('please verify')?'Source flags review':'String found'
 return '<tr><td>'+id+'<td>'+name+'<td><bdi>'+text+'</bdi><td>'+status+'<td>'+matches.length+'<td>'+points(matches)+groups.map(g=>'<td>'+matches.filter(m=>m.group===g).length).join('')+'<td><details><summary>Surfaces</summary>'+[...new Set(matches.map(m=>m.group+' / '+m.part))].join('<br>')+'</details></tr>'
})
console.log(rows.filter(r=>r.includes('String found')).length,points(mapping.filter(m=>m.group!=='caption')))
fs.writeFileSync('report.html',`<!doctype html><meta charset=utf-8><title>143 languages · geometry audit</title>
<style>body{background:#100b10;color:#f9eeee;font:15px/1.5 system-ui;margin:4%}h1,h2{font-family:Georgia;font-weight:400;color:#ffb4c1}a,summary{color:#f7aaba}summary{cursor:pointer}table{border-collapse:collapse;font-size:13px}td,th{padding:7px;text-align:left;border-bottom:1px solid #493642}th{position:sticky;top:0;background:#431f2f}tr:hover{background:#351a28}p{max-width:90ch}img{max-width:100%}.pair{display:grid;grid-template-columns:1fr 1fr;gap:14px;background:black}label{align-self:center;text-align:center}input{display:block;margin:1em auto}</style>
<h1>Section 9.5 · Static approval frame</h1>
<p>The original was visible in chat only. The comparison panel accepts a local reference image without uploading it. The right side is the browser render. The six blooms follow the reference positions. Small text, petal contours, shading and ribbon density differ.</p>
<div class=pair><label>Reference image<input type=file accept="image/*" onchange="this.parentElement.innerHTML='<img src='+URL.createObjectURL(this.files[0])+'>'"></label><img src="full.png"></div>
<p><a href="crown.png">Crown</a> · <a href="petal.png">Petal detail</a> · <a href="letters.png">Individual points</a> · <a href="audit.json">Complete point ranges</a></p>
<h2>Render test</h2><p>${count.toLocaleString()} glyph-derived points including 15,811 caption points. Zero decorative dots. One WebGL draw. No continuous rendering. Sampling took ${build.toFixed(1)} ms offline. Packed geometry decoded in ${unpack.toFixed(1)} ms excluding fetch and shader initialization.</p>
<p>Chrome, ${bench.gpu}. 1200 × 1300, five warm-ups then 20 forced redraws per scene with pixel readback. Median / 95th percentile in ms. Previous canvas bouquet 27.1 / 31.6 with 2,755 image draws. New bouquet 1.3 / 1.5. Proposal at 23.75 seconds with 121,000 points 1.3 / 1.5. This measures redraw cost, not end-to-end animation or mobile performance.</p>
<h2>143 unique language IDs · 143 with retained points</h2>
<p>Location counts include partially occluded placements. They measure point ranges after masking, not guaranteed readable words. Each row expands to list folds. The JSON contains every range and its zero-based starting point. Identical wording across languages is attributed by ID.</p>
<p>Language review is preliminary. “String found” means the phrase occurs somewhere in the <a href="https://en.wiktionary.org/wiki/I_love_you">Wiktionary translation list</a> after normalizing punctuation, case and selected pronunciation marks. It does not verify language assignment, grammar, gender, dialect or native font coverage. “Source flags review” means the matching line includes a verification warning. Unmatched phrases require further review. Other checks include the <a href="https://www.teanglann.ie/en/eid/love">Irish dictionary</a> and <a href="https://www.hausadictionary.com/ina_son_ki">Hausa addressee forms</a>. Hausa currently addresses a male.</p>
<table><thead><tr>${['ID','Language','Phrase','Cross-check','Placements','Points',...groups,'Details'].map(h=>'<th>'+h).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`)

