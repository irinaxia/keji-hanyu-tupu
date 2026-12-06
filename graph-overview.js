/* 全库总览使用固定位置，避免全量数据持续进行力学运算。 */
let overviewGraphCache=null;
let overviewLabelTimer=null;
const overviewSyncBefore=syncRelationBrowser;
syncRelationBrowser=function(){
 overviewSyncBefore();const select=document.getElementById('overviewLayout');if(select)select.value=state.overviewLayout||'dynamic';if(!state.overview)return;
 document.getElementById('primaryCollocationControl').hidden=state.relationMode!=='col';
 document.getElementById('relationViewStatus').textContent=state.overviewLayout==='all'?'全量视图：'+DATA.words.length.toLocaleString()+'个词语，可缩放查看。':'动态总览：120个高频词，优先显示各词的一条联系；完整记录可查词查看。';
 document.querySelectorAll('[data-relation-mode]').forEach(b=>{const on=b.dataset.relationMode==='overview';b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
};
function overviewGraph(){
 if(overviewGraphCache)return overviewGraphCache;
 const nodes=[],edges=[],ids=new Set(),words=[...DATA.words].sort((a,b)=>b[5]-a[5]);
 const place=(i,n)=>{const angle=i*2.399963229728653,r=40+680*Math.sqrt(i/Math.max(1,n));return {x:r*Math.cos(angle),y:r*Math.sin(angle)};};
 let labelRank=0;
 words.forEach((r,i)=>{const id='w:'+r[0];ids.add(id);const rank=!isFunc(r[0])&&r[0].length>1?labelRank++:Infinity,show=rank<120;
 nodes.push({id,name:r[0],wordData:r,overviewLabelRank:rank,...place((i*7919)%words.length,words.length),symbolSize:show?Math.min(14,6+Math.log2(r[5]+1)*.6):2,itemStyle:{color:wordLevelColor(r),opacity:show?.95:.20},label:{show,fontSize:13,fontWeight:500,position:'right',distance:4,color:'#203b53',backgroundColor:'rgba(255,255,255,.9)',padding:[2,3],borderRadius:2}});});
 function link(a,b,type,kind,color,extra={}){if(ids.has(a)&&ids.has(b))edges.push({source:a,target:b,edgeLabel:type,overviewKind:kind,lineStyle:{color,opacity:kind==='co'?.008:.025,width:.45},...extra});}
 for(const c of DATA.cooccurrences)link('w:'+c[0],'w:'+c[1],'共现：'+c[0]+'→'+c[1],'co','#64748b',{frequency:c[2],sent:c[5],lesson:c[4]});
 const seen=new Set();
 for(const r of collocationRecords){if(r.full&&!r.graphEnabled)continue;if(r.first&&r.second){const k=[r.type,r.first,r.second].join('|');if(seen.has(k))continue;seen.add(k);link('w:'+r.first,'w:'+r.second,r.type,'col',COLLO_TYPE_COLOR[r.type],{collocationId:r.id});}}
 const sameGraph={nodes,edges};
 for(const g of fullFormIndex.values()){
  const members=sortedFormMembers(g,'全部'),hub=members[0];if(!hub)continue;
  for(const m of members.slice(1))connectSameWords(sameGraph,hub[0],m[0],{kind:'form',id:g.id,form:g.form,fromPosition:hub[1].replaceAll('词首','前位').replaceAll('词尾','后位'),toPosition:m[1].replaceAll('词首','前位').replaceAll('词尾','后位')});
 }
 for(const [id,group] of morMembers){
  const members=[...group].filter(([w])=>wordIndex.has(w)).sort((a,b)=>wordIndex.get(b[0])[5]-wordIndex.get(a[0])[5]),hub=members[0],s=morSenseById.get(id);if(!hub||!s)continue;
  for(const m of members.slice(1))connectSameWords(sameGraph,hub[0],m[0],{kind:'sense',id,form:s.form,fromPosition:hub[1],toPosition:m[1]});
 }
 for(const e of edges)if(e.sameWordRelation){e.overviewKind='form';e.lineStyle={color:'#8b69a4',opacity:.025,width:.45};}
 const semantic=new Set();for(const [w,groups] of cilinSynonymIndex)for(const g of groups)for(const peer of g.members){if(w===peer)continue;const k=[w,peer].sort().join('|');if(semantic.has(k))continue;semantic.add(k);link('w:'+w,'w:'+peer,'近义','syn','#a78bfa',{cilinRelation:{word:w,peer}});}
 for(const r of ANTONYMS.records)link('w:'+r.words[0],'w:'+r.words[1],'反义','ant','#fb7185',{antonymRelation:r});
 overviewGraphCache={nodes,edges};return overviewGraphCache;
}
const overviewRenderBefore=render;
render=function(){
 if(!state.overview){overviewRenderBefore();return;}
 const all=overviewGraph(),active=new Set();if(state.lyFam||state.lySense)active.add('form');if(state.cilinEnabled)active.add('syn');if(state.antonymEnabled)active.add('ant');if(state.lyCo)active.add('co');if(state.lyCol)active.add('col');
 const edges=all.edges.filter(e=>active.has(e.overviewKind)&&(e.overviewKind!=='col'||state.collocationType==='全部'||e.edgeLabel===state.collocationType));
 const linked=new Set(edges.flatMap(e=>[e.source,e.target]));let nodes=all.nodes.filter(n=>n.wordData||linked.has(n.id));
 if(state.overviewLayout!=='all'){
  const selected=nodes.filter(n=>n.wordData&&!isFunc(n.name)).sort((a,b)=>b.wordData[5]-a.wordData[5]).slice(0,120),keep=new Set(selected.map(n=>n.id));
  const links=edges.filter(e=>keep.has(e.source)&&keep.has(e.target));
  const edgeScore=e=>(e.morphemeSense?70:e.overviewKind==='syn'||e.overviewKind==='ant'?60:e.overviewKind==='form'?45:e.overviewKind==='col'?30:10)+Math.log2((e.frequency||1)+1);
  const choices=new Map();for(const e of links){if(e.overviewKind==='co'&&(e.frequency||0)<2)continue;for(const id of [e.source,e.target]){const current=choices.get(id);if(!current||edgeScore(e)>edgeScore(current))choices.set(id,e);}}
  const pair=new Map();for(const e of choices.values()){const key=[e.source,e.target].sort().join('|');if(!pair.has(key))pair.set(key,e);}
  nodes=selected.map(n=>({...n,symbolSize:Math.min(34,10+Math.log2(n.wordData[5]+1)*1.1),itemStyle:{color:wordLevelColor(n.wordData),opacity:.95},label:{show:true,fontSize:12,color:'#243b53',position:'right',distance:4}}));
  chart.setOption({animation:false,tooltip:{formatter:p=>escapeHtml(p.data.wordData?p.data.name+' · '+p.data.wordData[5]+'次':p.data.edgeLabel||p.data.name)},series:[{id:'vocabGraph',type:'graph',layout:'force',roam:true,draggable:true,force:{repulsion:330,gravity:.035,edgeLength:[95,180],friction:.22,layoutAnimation:true},data:nodes,links:[...pair.values()].map(e=>({...e,lineStyle:{...e.lineStyle,opacity:.38,width:1.1}})),label:{show:true},labelLayout:{hideOverlap:true},edgeLabel:{show:false},emphasis:{focus:'adjacency',label:{show:true}},lineStyle:{curveness:.08}}]},true);
  document.getElementById('focusDisplayControls').style.display='none';updateStats(nodes.length,pair.size);syncRelationBrowser();return;
 }
 chart.setOption({animation:false,tooltip:{formatter:p=>escapeHtml(p.data.wordData?p.data.name+' · '+p.data.wordData[5]+'次':p.data.edgeLabel||p.data.name)},series:[{id:'vocabGraph',type:'graph',layout:'none',roam:true,draggable:false,left:35,right:35,top:35,bottom:35,data:nodes,links:edges,labelLayout:{hideOverlap:true},label:{show:false},edgeLabel:{show:false},lineStyle:{curveness:0},emphasis:{disabled:true},silent:false}]},true);
 document.getElementById('focusDisplayControls').style.display='none';updateStats(nodes.length,edges.length);syncRelationBrowser();
 document.getElementById('relationViewStatus').textContent=state.overviewLayout==='all'?'全量视图：'+DATA.words.length.toLocaleString()+'个词语，可缩放查看。':'动态总览：120个高频词，优先显示各词的一条联系；完整记录可查词查看。';
 document.querySelectorAll('[data-relation-mode]').forEach(b=>{const on=b.dataset.relationMode==='overview';b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
};
function showGraphOverview(){
 state.overview=true;state.focus=null;state.fullFormFocus=null;state.morSenseFocus=null;state.structureFocus=null;state.fullCollocationFocus=null;state.relationWord=null;state.relationMode='none';state.relationOverlay=false;state.collocationType='全部';
 for(const id of Object.keys(RELATION_FLAGS))state[id]=true;
 document.getElementById('kwSearch').value='';document.getElementById('detail').classList.remove('open');render();
}
function updateOverviewLabels(){
 if(!state.overview||state.overviewLayout!=='all')return;
 const series=chart.getOption().series[0],zoom=series.zoom||1,limit=Math.min(DATA.words.length,Math.round(120*zoom*zoom));
 const data=series.data.map(n=>{if(!n.wordData)return n;const show=n.overviewLabelRank<limit;return {...n,symbolSize:show?Math.min(14,6+Math.log2(n.wordData[5]+1)*.6):2,itemStyle:{...n.itemStyle,opacity:show?.95:.20},label:{...n.label,show}};});
 chart.setOption({series:[{id:'vocabGraph',data}]});
}
const overviewInitBefore=init;
init=function(){
 overviewInitBefore();
 state.overviewLayout='dynamic';
 const layoutControl=document.createElement('div');layoutControl.style.cssText='margin:12px 0';layoutControl.innerHTML='<label for="overviewLayout" style="font-size:13px;display:block;margin-bottom:6px">总览显示</label><select id="overviewLayout" style="width:100%;padding:7px"><option value="dynamic">动态总览</option><option value="all">全量视图</option></select>';
 document.getElementById('relationModes').after(layoutControl);
 document.getElementById('overviewLayout').addEventListener('change',e=>{state.overviewLayout=e.target.value;showGraphOverview();});
 chart.on('graphroam',()=>{if(!state.overview)return;clearTimeout(overviewLabelTimer);overviewLabelTimer=setTimeout(updateOverviewLabels,180);});
 const btn=document.createElement('button');btn.type='button';btn.dataset.relationMode='overview';btn.textContent='全图';btn.setAttribute('aria-pressed','false');document.getElementById('relationModes').prepend(btn);
 btn.addEventListener('click',e=>{e.stopImmediatePropagation();recordGraphNavigation(showGraphOverview,[]);});
 const focusBefore=focusWord;focusWord=function(w,...args){return recordGraphNavigation(()=>{state.overview=false;return focusBefore(w,...args);},[]);};
 const clearBefore=clearSearch;clearSearch=function(...args){return recordGraphNavigation(()=>{clearBefore(...args);showGraphOverview();},[]);};
 const senseBefore=showMorSense;showMorSense=function(...args){return recordGraphNavigation(()=>{state.overview=false;return senseBefore(...args);},[]);};
 const formBefore=focusFullFormGroup;focusFullFormGroup=function(...args){return recordGraphNavigation(()=>{state.overview=false;return formBefore(...args);},[]);};
 const colBefore=focusCollocationRecord;focusCollocationRecord=function(...args){return recordGraphNavigation(()=>{state.overview=false;return colBefore(...args);},[]);};
 showGraphOverview();graphHistory.items=[graphViewSnapshot()];graphHistory.at=0;refreshGraphHistory();
};
