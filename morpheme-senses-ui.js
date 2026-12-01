/* 外部语素义资料：保留词义选项，不自动判定教材中的具体义项。 */
const morSenseById=new Map(MORPHEME_SENSES.senses.map(r=>[r.id,r]));
const morMembers=new Map();
for(const [word,analyses] of Object.entries(MORPHEME_SENSES.words))for(const a of analyses)for(const u of a.units){
 if(u.senseIds.length!==1)continue;
 const id=u.senseIds[0];if(!morMembers.has(id))morMembers.set(id,new Map());morMembers.get(id).set(word,u.position);
}
function morSource(){return '<a href="'+MORPHEME_SENSES.source+'" target="_blank" rel="noopener">MiCLS / MorInv 作者资源</a>';}
function morWordButton(w){return '<button type="button" data-mor-word="'+escapeHtml(w)+'" style="margin:3px;padding:5px 9px">'+escapeHtml(w)+'</button>';}
function morSenseHTML(s){
 const peers=[...(morMembers.get(s.id)||new Map())].filter(([w])=>wordIndex.has(w)).sort((a,b)=>wordIndex.get(b[0])[5]-wordIndex.get(a[0])[5]);
 return '<details class="kv"><summary><b>'+escapeHtml(s.form)+' · '+escapeHtml(s.pos)+'</b>　'+escapeHtml(s.definition)+'</summary><small>'+escapeHtml(s.id)+' · MorInv 第'+s.sourceLine+'行</small>'+['前位','后位'].map(p=>{const ws=peers.filter(x=>x[1]===p);return ws.length?'<h4>'+p+'词语 · '+ws.length+'</h4>'+ws.map(x=>morWordButton(x[0])).join(''):'';}).join('')+'</details>';
}
function morWordHTML(w){
 const analyses=MORPHEME_SENSES.words[w]||[];const chars=new Set(Array.from(w));const senses=MORPHEME_SENSES.senses.filter(s=>chars.has(s.form));
 if(!analyses.length&&!senses.length)return '';
 return '<section class="relblock"><h3>语素义资料</h3><p class="note">外部词典义项与词内分析；点击成员查看教材用例。此处保留词义选项，未将外部分析自动认定为本课用义。</p>'+analyses.map(a=>'<details class="kv"><summary>'+escapeHtml(a.definition)+'</summary><p>构词结构：'+escapeHtml(a.formation)+'</p>'+a.units.map(u=>'<p><b>'+escapeHtml(u.form)+' · '+u.position+'</b>：'+escapeHtml(u.definition)+(u.senseIds.length===1?' <button data-mor-sense="'+escapeHtml(u.senseIds[0])+'">查看该义词群</button>':'')+'</p>').join('')+'<small>MiCLS '+a.sourceFile+' 第'+a.sourceLine+'行；正标签记录</small></details>').join('')+'<details class="kv"><summary>字形对应的语素义目录</summary>'+senses.map(morSenseHTML).join('')+'</details><p class="note">'+morSource()+'</p></section>';
}
const detailBeforeMorphemes=showDetail;
showDetail=function(w,...args){detailBeforeMorphemes(w,...args);document.getElementById('detailBody').insertAdjacentHTML('beforeend',morWordHTML(w));};
function showMorSense(id){
 const s=morSenseById.get(id);if(!s)return;
 document.getElementById('detailBody').innerHTML='<h2>'+escapeHtml(s.form)+'：'+escapeHtml(s.definition)+'</h2><p class="note">按资源中相同语素义组织教材词形，前位、后位分列；各词的教材用义可点击查看。</p>'+morSenseHTML(s)+'<p>'+morSource()+'</p>';
 document.getElementById('detailBody').querySelector('details').open=true;document.getElementById('detail').classList.add('open');
 const members=[...(morMembers.get(id)||new Map())].filter(([w])=>wordIndex.has(w)).sort((a,b)=>wordIndex.get(b[0])[5]-wordIndex.get(a[0])[5]);
 const shown=members.slice(0,36), root='morsense:'+id;
 const nodes=[{id:root,name:s.form+'：'+s.definition,symbol:'roundRect',symbolSize:[180,42],itemStyle:{color:'#e3d7ed',borderColor:'#76558e',borderWidth:2},label:{show:true,color:'#382546',fontSize:13}}];
 const edges=[];shown.forEach(([w,pos])=>{nodes.push({id:'w:'+w,name:w,wordData:wordIndex.get(w),symbolSize:30,itemStyle:{color:typeof wordLevelColor==='function'?wordLevelColor(wordIndex.get(w)):'#487aa3'},label:{show:true,color:'#243b53'}});edges.push({source:root,target:'w:'+w,label:{show:true,formatter:pos,color:'#51356c'},lineStyle:{color:'#8b69a4'},edgeLabel:pos});});
 chart.setOption({series:[{id:'vocabGraph',type:'graph',layout:'force',data:nodes,links:edges,force:{repulsion:450,edgeLength:150},roam:true}]},false);
 if(members.length>36)document.getElementById('detailBody').insertAdjacentHTML('afterbegin','<p class="note">小图显示词频较高的36词，完整成员见下方列表。</p>');
}
const initBeforeMorphemes=init;
init=function(){initBeforeMorphemes();
 const panel=document.createElement('details');panel.className='relation-group';panel.innerHTML='<summary>语素义资源</summary><p class="note">已连接'+MORPHEME_SENSES.counts.matchedWords+'个教材词形的外部词内分析。</p><input id="morSearch" aria-label="检索语素义" placeholder="输入单字，如电、波、子" style="width:100%;padding:8px"><div id="morResults"></div><p class="note">'+morSource()+'</p>';document.querySelector('aside').prepend(panel);
 document.getElementById('morSearch').addEventListener('input',e=>{const q=e.target.value.trim();const ss=MORPHEME_SENSES.senses.filter(s=>s.form===q);document.getElementById('morResults').innerHTML=ss.map(s=>'<button style="display:block;width:100%;text-align:left;margin:5px 0" data-mor-sense="'+escapeHtml(s.id)+'">'+escapeHtml(s.pos)+' · '+escapeHtml(s.definition)+'</button>').join('');});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-mor-sense]');if(b){showMorSense(b.dataset.morSense);return;}const w=e.target.closest('[data-mor-word]');if(w)focusWord(w.dataset.morWord);});
};
