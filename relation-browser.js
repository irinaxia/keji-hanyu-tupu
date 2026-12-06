/* 一次查看一种关系；只调整显示，不改动词语和关系资料。 */
const RELATION_MODES={none:'词条',form:'同素',syn:'近义',ant:'反义',co:'共现',col:'搭配'};
const RELATION_FLAGS={lyFam:'form',lySense:'form',cilinEnabled:'syn',antonymEnabled:'ant',lyCo:'co',lyCol:'col'};
function syncRelationBrowser(){
 if(!document.getElementById('relationModes'))return;
 document.querySelectorAll('[data-relation-mode]').forEach(b=>{const on=b.dataset.relationMode===state.relationMode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
 for(const id of Object.keys(RELATION_FLAGS))document.getElementById(id).checked=!!state[id];
 const col=state.relationMode==='col'||state.lyCol;
 document.getElementById('primaryCollocationControl').hidden=!col;
 document.getElementById('primaryCollocationType').value=state.collocationType==='全部'?'主谓':state.collocationType;
 document.getElementById('relationOverlayToggle').checked=!!state.relationOverlay;
 document.getElementById('relationOverlayOptions').hidden=!state.relationOverlay;
 const active=[...new Set(Object.entries(RELATION_FLAGS).filter(([id])=>state[id]).map(([,m])=>RELATION_MODES[m]))];
 document.getElementById('relationViewStatus').textContent=active.length?'当前显示：'+active.map(n=>n==='搭配'?'搭配 · '+state.collocationType:n).join('、'):'当前仅显示目标词；请选择一种关系。';
}
function setRelationMode(mode){
 state.relationMode=mode;state.relationOverlay=false;
 for(const [id,m] of Object.entries(RELATION_FLAGS))state[id]=m===mode;
 state.lyTheme=false;document.getElementById('lyTheme').checked=false;
 document.getElementById('cilinView').value='combined';
 if(mode==='col'&&state.collocationType==='全部')state.collocationType='主谓';
 document.getElementById('collocationType').value=state.collocationType;
 syncRelationBrowser();
}
function refreshRelationWord(){
 const word=state.focus?.word||state.relationWord;
 if(word&&wordIndex.has(word)){state.relationModeApplying=true;try{focusWord(word);}finally{state.relationModeApplying=false;}}
 else render();
 syncRelationBrowser();
}
const buildBeforeRelationBrowser=buildGraph;
buildGraph=function(w,h){
 state.lyTheme=false;
 const graph=buildBeforeRelationBrowser(w,h);
 graph.edges=graph.edges.filter(e=>{
  if(e.source.startsWith('t:')||e.target.startsWith('t:'))return false;
  if(e.sameWordRelation)return e.sameWordEvidence.some(b=>b.kind==='sense'?state.lySense:state.lyFam);
  if(e.fullFormGroup||e.source.startsWith('f:'))return state.lyFam;
  if(e.morphemeSense||e.source.startsWith('morsense:'))return state.lySense;
  if(e.cilinRelation)return state.cilinEnabled;
  if(e.edgeLabel==='反义')return state.antonymEnabled;
  if((e.edgeLabel||'').startsWith('共现'))return state.lyCo;
  if(e.collocationId||e.structureId||COLLOCATION_TYPES.includes(e.edgeLabel))return state.lyCol&&(state.collocationType==='全部'||state.collocationType===e.edgeLabel);
  return false;
 });
 const linked=new Set(graph.edges.flatMap(e=>[e.source,e.target]));
 graph.nodes=graph.nodes.filter(n=>linked.has(n.id)||n.id==='w:'+state.focus?.word||(!state.focus&&(n.id.startsWith('morsense:')||n.id.startsWith('fullform:'))));
 return graph;
};
const renderBeforeRelationBrowser=render;
render=function(){renderBeforeRelationBrowser();syncRelationBrowser();};
const initBeforeRelationBrowser=init;
init=function(){
 initBeforeRelationBrowser();
 const side=document.querySelector('.layout>aside'),archive=document.getElementById('archivedGraphControls');
 const labels=Object.keys(RELATION_FLAGS).map(id=>document.getElementById(id).closest('label'));
 const edgeLabel=document.getElementById('edgeLabel').closest('label');
 labels.forEach(l=>archive.append(l));archive.append(edgeLabel);archive.append(document.getElementById('lyTheme').closest('label'));
 side.innerHTML='<h2 class="graph-filter-title">查看关系</h2><div id="relationModes">'+Object.entries(RELATION_MODES).map(([id,name])=>'<button type="button" data-relation-mode="'+id+'" aria-pressed="false">'+name+'</button>').join('')+'</div><div id="primaryCollocationControl" hidden><label for="primaryCollocationType">搭配类型</label><select id="primaryCollocationType">'+COLLOCATION_TYPES.map(t=>'<option>'+t+'</option>').join('')+'</select></div><p id="relationViewStatus" role="status"></p><label class="overlay-toggle"><input id="relationOverlayToggle" type="checkbox">叠加其他关系</label><div id="relationOverlayOptions" hidden></div><div id="relationLabelControl"></div>';
 labels.forEach(l=>document.getElementById('relationOverlayOptions').append(l));
 const sameLabel=document.getElementById('lyFam').closest('label');for(const n of sameLabel.childNodes)if(n.nodeType===Node.TEXT_NODE)n.textContent='同素';
 archive.append(document.getElementById('lySense').closest('label'));
 document.getElementById('relationLabelControl').append(edgeLabel);
 const style=document.createElement('style');style.textContent=`#relationModes{display:grid;grid-template-columns:1fr 1fr;gap:8px}#relationModes button{padding:10px 8px;font-size:15px;background:white;color:#344e65;border:1px solid #d4e0ea;border-radius:7px}#relationModes button.on{background:#355f7d;border-color:#355f7d;color:white}#relationViewStatus{font-size:13px;color:#526578;line-height:1.6;margin:14px 0}.overlay-toggle,#relationOverlayOptions label,#relationLabelControl label{display:flex;align-items:center;gap:7px;font-size:13px;margin:12px 0}#relationOverlayOptions{padding:0 10px;border:1px solid #dce5ee;border-radius:7px;background:#f8fafc}#relationOverlayOptions[hidden],#primaryCollocationControl[hidden]{display:none!important}#primaryCollocationControl{margin-top:14px}#primaryCollocationControl label{display:block;font-size:13px;margin-bottom:6px}#primaryCollocationType{width:100%;padding:8px}#relationLabelControl{margin-top:16px;border-top:1px solid #e2e8f0}#relationOverlayOptions .sw{display:inline-block;width:10px;height:10px;border-radius:2px;flex:none}@media(max-width:860px){.layout>aside{display:block;max-height:34%;overflow:auto}#relationModes{grid-template-columns:repeat(6,1fr)}#relationModes button{font-size:12px;padding:7px 2px}#relationViewStatus{margin:7px 0}.overlay-toggle,#relationLabelControl label{margin:7px 0}#relationLabelControl{margin-top:7px}}`;document.head.append(style);
 // 旧的视图选择由左侧单类关系浏览代替，原控件保留给现有模块读取。
 document.getElementById('cilinView').closest('.row').hidden=true;
 document.getElementById('collocationType').closest('.row').hidden=true;
 const oldFocus=focusWord;focusWord=function(word,...args){
  if(!wordIndex.has(word))return oldFocus(word,...args);
  // 在记录浏览历史前切换模式；历史仍保存离开前的完整状态。
  return recordGraphNavigation(()=>{if(!state.relationModeApplying)setRelationMode('none');state.relationWord=word;const result=oldFocus(word,...args);syncRelationBrowser();return result;},[]);
 };
 const oldSense=showMorSense;showMorSense=function(...args){return recordGraphNavigation(()=>{state.relationWord=state.focus?.word||morOriginWord||state.relationWord;setRelationMode('form');return oldSense(...args);},[]);};
 const oldForm=focusFullFormGroup;focusFullFormGroup=function(...args){return recordGraphNavigation(()=>{state.relationWord=state.focus?.word||state.relationWord;setRelationMode('form');return oldForm(...args);},[]);};
 const oldCol=focusCollocationRecord;focusCollocationRecord=function(id,...args){return recordGraphNavigation(()=>{const r=collocationRecordIndex.get(id);if(r){state.relationWord=state.focus?.word||r.first;state.collocationType=r.type;setRelationMode('col');}return oldCol(id,...args);},[]);};
 side.addEventListener('click',e=>{const b=e.target.closest('[data-relation-mode]');if(!b)return;setRelationMode(b.dataset.relationMode);refreshRelationWord();});
 side.addEventListener('change',e=>{
  const id=e.target.id;
  if(id==='primaryCollocationType'){state.collocationType=e.target.value;document.getElementById('collocationType').value=e.target.value;collocationPage=0;renderCollocationList();refreshRelationWord();return;}
  if(id==='relationOverlayToggle'){state.relationOverlay=e.target.checked;if(!state.relationOverlay){const mode=state.relationMode;setRelationMode(mode);refreshRelationWord();}else syncRelationBrowser();return;}
  if(id in RELATION_FLAGS){e.stopImmediatePropagation();state[id]=e.target.checked;if(id==='lyFam'){state.lySense=e.target.checked;document.getElementById('lySense').checked=e.target.checked;}if(id==='lyCol'&&state.lyCol&&state.collocationType==='全部')state.collocationType='主谓';document.getElementById('collocationType').value=state.collocationType;refreshRelationWord();}
 },true);
 // 右侧状态筛选继续使用原有处理，但不改变左侧的关系浏览模式。
 document.getElementById('collocationStatus').addEventListener('change',e=>{e.stopImmediatePropagation();state.collocationStatus=e.target.value;collocationPage=0;renderCollocationList();refreshRelationWord();},true);
 setRelationMode('none');render();
};
