// node src/build.js            собрать index.html
// node src/build.js --check F  проверить одну главу
const fs=require('fs'),path=require('path'),D=__dirname;
const S={};for(const f of fs.readdirSync(D+'/sources').sort()){try{const m=require(D+'/sources/'+f);for(const k in m){if(S[k]&&S[k][1]!==m[k][1])console.log('DUP key',k,f);S[k]=m[k]}}catch(e){console.log('source file broken',f,e.message)}}
const MAP=Object.fromEntries(fs.readFileSync(D+'/map.txt','utf8').trim().split('\n').map(l=>{const[a,p,t]=l.split('|'),[n,id]=a.split(' ');return[id,{n,p,t}]}));
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const used=new Set;
function chapter(m,file){const bad=[],id=(m.match(/^\s*<section class="ch" id="([\w-]+)"/)||[])[1],M=MAP[id];
 if(!M)return{bad:['bad section or id'],id};
 if(!m.includes(`data-p="${M.p}"`)||!m.includes(`data-t="${M.t}"`))bad.push(`need data-p="${M.p}" data-t="${M.t}"`);
 if((m.match(/<\/section>/g)||[]).length!==1)bad.push('need one </section>');
 const Q=[],ks=[];
 m=m.replace(/<quiz>([\s\S]*?)<\/quiz>/,(_,t)=>{let q;for(const l of t.trim().split('\n')){if(!l.trim())continue;const c=l.trim()[0],x=l.trim().slice(1).trim();if(c=='?')Q.push(q={q:x,o:[],e:''});else if(!q)bad.push('quiz '+l);else if(c=='+')q.o.unshift(x);else if(c=='-')q.o.push(x);else if(c=='!')q.e=x;else bad.push('quiz '+l)}return'<h3>Проверьте себя</h3><div class="quiz"></div>'});
 if(Q.length<8)bad.push('quiz '+Q.length+' <8');Q.forEach(q=>{if(q.o.length<3||!q.e||new Set(q.o).size<q.o.length)bad.push('quiz item: '+q.q)});
 const longest=Q.filter(q=>q.o[0].length>1.25*Math.max(...q.o.slice(1).map(x=>x.length))).length;if(longest>Q.length*.4)bad.push(`correct answer clearly longest in ${longest}/${Q.length}`);
 const st=[];for(const t of m.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*?(\/?)>/gi)){const n=t[2].toLowerCase();if(['input','br','img','hr'].includes(n)||t[3])continue;if(!t[1])st.push(n);else if(st.pop()!==n){bad.push('tag mismatch near '+m.slice(t.index-50,t.index+20).replace(/\n/g,' '));break}}
 if(/<(script|style|img|iframe|sup)\b/i.test(m))bad.push('forbidden tag');if(/colspan|rowspan/.test(m))bad.push('colspan');
 for(const a of m.matchAll(/href="#([\w-]+)"/g))if(!MAP[a[1]])bad.push('no chapter #'+a[1]);
 for(const c of['class="ex"','class="study"','class="sum"','class="terms"','class="do"'])if(!m.includes(c))bad.push('missing '+c);
 const words=m.replace(/<h3>Проверьте[\s\S]*/,'').replace(/<[^>]+>|\[\[.*?\]\]/g,' ').split(/\s+/).filter(x=>/[а-яa-z]/i.test(x)).length;if(words<2600)bad.push('only '+words+' words');
 m=m.replace(/\s*\[\[([\w, ]+)\]\]/g,(_,k)=>'<sup>'+k.split(',').map(x=>{x=x.trim();if(!S[x]){bad.push('no source '+x);return''}used.add(x);let i=ks.indexOf(x);if(i<0)i=ks.push(x)-1;return`<a href="${esc(S[x][1])}" target="_blank" rel="noopener" title="${esc(S[x][0])}">${i+1}</a>`}).join(' ')+'</sup>');
 if(/\[\[|\]\]/.test(m))bad.push('stray [[ ]]');
 m=m.replace(/<\/section>\s*$/,(ks.length?`<details class="src"><summary>Источники главы (${ks.length})</summary><ol>${ks.map(k=>`<li><a href="${esc(S[k][1])}" target="_blank" rel="noopener">${esc(S[k][0])}</a></li>`).join('')}</ol></details>`:'')+'\n</section>\n');
 return{id,html:m,Q,bad,words,src:ks.length}}
if(process.argv[2]==='--check'){let e=0;for(const f of process.argv.slice(3)){const r=chapter(fs.readFileSync(f,'utf8'),f);console.log(path.basename(f),r.bad.length?'PROBLEMS:\n  '+r.bad.join('\n  '):'OK',`words ${r.words}, sources ${r.src}, quiz ${r.Q?.length}`);e|=r.bad.length}process.exit(e?1:0)}
let body='',Q={},W=0,err=0;const have=new Set;
for(const f of fs.readdirSync(D+'/chapters').filter(f=>f.endsWith('.html')).sort()){const r=chapter(fs.readFileSync(D+'/chapters/'+f,'utf8'),f);if(r.bad.length){err++;console.log(f,r.bad)}if(!r.html)continue;have.add(r.id);body+=r.html;Q[r.id]=r.Q;W+=r.words;console.log(f,r.words,'words',r.src,'src',r.Q.length,'q')}
for(const k in MAP)if(!have.has(k))console.log('MISSING',k);
const nq=Object.values(Q).flat().length;
fs.writeFileSync(D+'/../index.html',fs.readFileSync(D+'/shell.html','utf8').replace('<!--BODY-->',()=>body).replace('/*QUIZ*/',()=>JSON.stringify(Q).replace(/</g,'\\u003c')).replaceAll('{{NSRC}}',used.size).replaceAll('{{NQ}}',nq).replaceAll('{{NCH}}',have.size).replaceAll('{{HOURS}}',Math.round(W/100/60)));
console.log({chapters:have.size,words:W,questions:nq,sources:used.size,problems:err});
