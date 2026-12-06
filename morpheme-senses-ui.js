/* 外部语素义资料：保留词义选项，不自动判定教材中的具体义项。 */
const morSenseById=new Map(MORPHEME_SENSES.senses.map(r=>[r.id,r]));
let morOriginWord='';
const morMembers=new Map();
for(const [word,analyses] of Object.entries(MORPHEME_SENSES.words))for(const a of analyses)for(const u of a.units){
 if(u.senseIds.length!==1)continue;
 const id=u.senseIds[0];if(!morMembers.has(id))morMembers.set(id,new Map());morMembers.get(id).set(word,u.position);
}
function morSource(){return '<a href="'+MORPHEME_SENSES.source+'" target="_blank" rel="noopener">MiCLS / MorInv 作者资源</a>';}
function morWordButton(w){return '<button type="button" data-mor-word="'+escapeHtml(w)+'" style="margin:3px;padding:5px 9px">'+escapeHtml(w)+(wordIndex.has(w)?' <small>'+wordIndex.get(w)[5]+'次</small>':'')+'</button>';}
function morSenseHTML(s){
 const peers=[...(morMembers.get(s.id)||new Map())].filter(([w])=>wordIndex.has(w)).sort((a,b)=>wordIndex.get(b[0])[5]-wordIndex.get(a[0])[5]);
 return '<details class="kv"><summary><b>'+escapeHtml(s.form)+' · '+escapeHtml(s.pos)+'</b>　'+escapeHtml(s.definition)+'</summary><small>'+escapeHtml(s.id)+' · MorInv 第'+s.sourceLine+'行</small>'+['前位','后位'].map(p=>{const ws=peers.filter(x=>x[1]===p);return ws.length?'<h4>'+p+'词语 · '+ws.length+'</h4>'+ws.map(x=>morWordButton(x[0])).join(''):'';}).join('')+'</details>';
}
function morAnalysisHTML(w,includeWordButton=false){
 const analyses=MORPHEME_SENSES.words[w]||[];
 if(!analyses.length)return includeWordButton&&wordIndex.has(w)?'<h3>'+escapeHtml(w)+'</h3>'+morWordButton(w):'';
 const prefix=includeWordButton?'<h3>'+escapeHtml(w)+'</h3>'+morWordButton(w):'';
 return prefix+'<section class="relblock"><h3>词内语素义</h3><p class="note">来源：MiCLS已有词内分析；同一词的不同词义分别展示。</p>'+analyses.map((a,i)=>'<div class="kv"><h4>分析'+(i+1)+'</h4>'+a.units.map(u=>'<p><b>'+escapeHtml(u.form)+' · '+u.position+'</b><br>语素义：'+escapeHtml(u.definition)+(u.senseIds.length===1&&(morMembers.get(u.senseIds[0])?.size||0)>=2?' <button data-mor-sense="'+escapeHtml(u.senseIds[0])+'" data-mor-origin="'+escapeHtml(w)+'">查看同素词</button>':'')+'</p>').join('')+'<details><summary>对应的整词释义与构词分析</summary><p>整词释义：'+escapeHtml(a.definition)+'</p><p>构词结构：'+escapeHtml(a.formation)+'</p></details><small>MiCLS '+a.sourceFile+' 第'+a.sourceLine+'行</small></div>').join('')+'<p>'+morSource()+'</p></section>';
}
function morWordHTML(w){return morAnalysisHTML(w);}
function morSearchWordHTML(w){return wordIndex.has(w)?morAnalysisHTML(w,true):'';}
const detailBeforeMorphemes=showDetail;
showDetail=function(w,...args){detailBeforeMorphemes(w,...args);document.getElementById('detailBody').insertAdjacentHTML('beforeend',morWordHTML(w));};
function showMorSense(id){
 const s=morSenseById.get(id);if(!s)return;
 document.getElementById('detailBody').innerHTML=(morOriginWord?'<p>起点词语：'+morWordButton(morOriginWord)+'</p>':'')+'<h2>'+escapeHtml(s.form)+'：'+escapeHtml(s.definition)+'</h2><p class="note">按MorInv与MiCLS已有分析组织同素词，前位、后位分列；点击词语查看教材例句。</p>'+morSenseHTML(s)+'<p>'+morSource()+'</p>';
 document.getElementById('detailBody').querySelector('details').open=true;document.getElementById('detail').classList.add('open');
 state.morSenseFocus=id;state.focus=null;state.fullFormFocus=null;state.structureFocus=null;state.fullCollocationFocus=null;
 state.lySense=true;if(document.getElementById('lySense'))document.getElementById('lySense').checked=true;
 render();
}
function morSenseGraph(id){
 const s=morSenseById.get(id);
 const members=[...(morMembers.get(id)||new Map())].filter(([w])=>wordIndex.has(w)).sort((a,b)=>wordIndex.get(b[0])[5]-wordIndex.get(a[0])[5]);
 const shown=members.slice(0,36), root='morsense:'+id;
 const nodes=[{id:root,name:s.form+' · '+s.pos+'\n'+s.definition.slice(0,12)+(s.definition.length>12?'…':''),symbol:'roundRect',symbolSize:[210,62],itemStyle:{color:'#e3d7ed',borderColor:'#76558e',borderWidth:2},label:{show:true,color:'#382546',fontSize:13}}];
 const edges=[];shown.forEach(([w,pos])=>{nodes.push({id:'w:'+w,name:w,wordData:wordIndex.get(w),symbolSize:30,itemStyle:{color:typeof wordLevelColor==='function'?wordLevelColor(wordIndex.get(w)):'#487aa3'},label:{show:true,color:'#243b53'}});edges.push({source:root,target:'w:'+w,label:{show:state.edgeLabel,formatter:pos,color:'#51356c'},emphasis:{label:{show:true,formatter:pos}},lineStyle:{color:'#8b69a4'},edgeLabel:pos});});

 const result={nodes:nodes.filter(n=>n.wordData),edges:[]},hub=result.nodes.find(n=>n.name===morOriginWord)||result.nodes[0];
 if(hub&&state.lySense!==false)for(const n of result.nodes)if(n!==hub)connectSameWords(result,hub.name,n.name,{kind:'sense',id,form:s.form,fromPosition:morMembers.get(id).get(hub.name),toPosition:morMembers.get(id).get(n.name)});
 return result;
}
const buildBeforeMorphemeGroups=buildGraph;
buildGraph=function(w,h){return state.morSenseFocus?morSenseGraph(state.morSenseFocus):buildBeforeMorphemeGroups(w,h);};
const focusBeforeMorphemeGroups=focusWord;
focusWord=function(w,...args){state.morSenseFocus=null;return focusBeforeMorphemeGroups(w,...args);};
const clearBeforeMorphemeGroups=clearSearch;
clearSearch=function(...args){state.morSenseFocus=null;return clearBeforeMorphemeGroups(...args);};

const initBeforeMorphemes=init;
init=function(){initBeforeMorphemes();
 const panel=document.createElement('details');panel.className='relation-group';panel.innerHTML='<summary>同素词（按语素义）</summary><p class="note">输入教材词语，查看词义与构词分析，再选择成分的具体意义查看同素词。</p><input id="morSearch" aria-label="检索同素词的起点词语" placeholder="输入完整词语，如电流、原子" style="width:100%;padding:8px"><div id="morResults"></div><p class="note">'+morSource()+'</p>';document.querySelector('aside').prepend(panel);
 document.getElementById('morSearch').addEventListener('input',e=>{const q=e.target.value.trim();morOriginWord=q;document.getElementById('morResults').innerHTML=morSearchWordHTML(q);});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-mor-sense]');if(b){morOriginWord=b.dataset.morOrigin||morOriginWord;showMorSense(b.dataset.morSense);return;}const w=e.target.closest('[data-mor-word]');if(w)focusWord(w.dataset.morWord);});
 const params=new URLSearchParams(location.search),initial=params.get('mor');
 if(initial){const input=document.getElementById('morSearch');input.closest('details').open=true;input.value=initial;input.dispatchEvent(new Event('input'));const id=params.get('morSense');if(id&&morSenseById.has(id))setTimeout(()=>showMorSense(id),0);}

};

function addMorphemeWordLinks(graph,w){
 if(state.lySense===false)return;
 const used=new Set();
 for(const a of MORPHEME_SENSES.words[w]||[])for(const u of a.units){
  if(u.senseIds.length!==1)continue;const id=u.senseIds[0];if(used.has(id)||(morMembers.get(id)?.size||0)<2)continue;used.add(id);
  for(const [peer,position] of morMembers.get(id)||[])connectSameWords(graph,w,peer,{kind:'sense',id,form:u.form,fromPosition:u.position,toPosition:position});
 }
}
