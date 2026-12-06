/* 统一查词入口；左侧图面筛选，右侧记录检索；浏览历史只保存在本次页面会话。 */
const graphHistory={items:[],at:-1,depth:0,restoring:false};
function copyGraphView(v){if(v instanceof Set)return new Set([...v].map(copyGraphView));if(v instanceof Map)return new Map([...v].map(([k,x])=>[k,copyGraphView(x)]));if(Array.isArray(v))return v.map(copyGraphView);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,copyGraphView(x)]));return v;}
function inspectorTab(which){const tools=document.getElementById('inspectorTools');if(!tools)return;tools.hidden=which!=='tools';document.getElementById('detailBody').hidden=which==='tools';document.querySelectorAll('[data-inspector-tab]').forEach(b=>b.classList.toggle('on',b.dataset.inspectorTab===which));document.getElementById('detail').classList.add('open');}
function graphViewSnapshot(){
 const body=document.getElementById('detailBody'),heading=body.querySelector('h2')?.textContent||'';
 return {state:copyGraphView(state),option:copyGraphView(chart.getOption()),html:body.innerHTML,open:document.getElementById('detail').classList.contains('open'),scroll:document.getElementById('detail').scrollTop,toolTab:!document.getElementById('inspectorTools').hidden,
  forms:{formKind,formPage,formMemberPage,formMemberQuery,morOriginWord,collocationPage},controls:[...document.querySelectorAll('.layout input[id],.layout select[id],#kwSearch')].map(e=>({id:e.id,value:e.value,checked:e.checked})),
  signature:[state.focus?.word,state.fullFormFocus,state.morSenseFocus,state.structureFocus,state.fullCollocationFocus,heading].join('|'),title:body.querySelector('h2')?.firstChild?.textContent?.trim()||state.focus?.word||'起始页面'};
}
function refreshGraphHistory(){const h=graphHistory;document.getElementById('graphBack').disabled=h.at<=0;document.getElementById('graphForward').disabled=h.at>=h.items.length-1;document.getElementById('graphHistoryLabel').textContent=h.items[h.at]?.title||'';}
function recordGraphNavigation(fn,args){
 const h=graphHistory;if(h.restoring||h.depth)return fn(...args);
 if(h.at>=0)h.items[h.at]=graphViewSnapshot();h.depth++;
 try{return fn(...args);}finally{h.depth--;inspectorTab('detail');const next=graphViewSnapshot();if(h.at>=0&&h.items[h.at].signature===next.signature)h.items[h.at]=next;else{h.items.splice(h.at+1);h.items.push(next);h.at=h.items.length-1;if(h.items.length>40){h.items.shift();h.at--;}}refreshGraphHistory();}
}
function restoreGraphNavigation(step){
 const h=graphHistory,target=h.at+step;if(target<0||target>=h.items.length)return;
 h.items[h.at]=graphViewSnapshot();const saved=h.items[target];h.restoring=true;clearInterval(flashTimer);
 try{
  for(const k of Object.keys(state))delete state[k];Object.assign(state,copyGraphView(saved.state));
  ({formKind,formPage,formMemberPage,formMemberQuery,morOriginWord,collocationPage}=saved.forms);
  for(const c of saved.controls){const e=document.getElementById(c.id);if(e){e.value=c.value;if(e.type==='checkbox')e.checked=c.checked;}}
  renderCandList();renderCollocationList();document.getElementById('detailBody').innerHTML=saved.html;
  chart.setOption(copyGraphView(saved.option),true);const series=saved.option.series?.[0];updateStats(series?.data?.length||0,(series?.links||series?.edges||[]).length);
  inspectorTab(saved.toolTab?'tools':'detail');document.getElementById('detail').classList.toggle('open',saved.open);document.getElementById('detail').scrollTop=saved.scroll;
  document.getElementById('focusDisplayControls').style.display=readableFocusEnabled()?'flex':'none';
  h.at=target;refreshGraphHistory();if(typeof syncRelationBrowser==='function')syncRelationBrowser();
 }finally{h.restoring=false;}
}
const initBeforeGraphNavigation=init;
init=function(){
 initBeforeGraphNavigation();state.lySense=true;state.morSenseFocus=state.morSenseFocus||null;
 const style=document.createElement('style');style.textContent=`
 .layout>aside{width:220px;min-width:220px;padding:14px}.graph-filter-card{border:1px solid #d9e2ec;border-radius:8px;padding:12px;margin-bottom:12px;background:#f8fafc}.graph-filter-card h3{font-size:15px;color:#243b53;margin:0 0 8px}.graph-filter-card label{display:flex;gap:7px;align-items:center;margin:8px 0;font-size:14px}.graph-filter-card input{accent-color:#386587}.graph-filter-title{font-size:16px;margin:2px 0 12px}.graph-history{display:flex;align-items:center;gap:7px;flex-wrap:wrap}.graph-history span{max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#475569;font-size:13px}#detail .inspector-tabs{display:flex;gap:8px;position:sticky;top:-16px;background:#fff;padding:12px 24px 12px 0;z-index:3;border-bottom:1px solid #dce5ee;margin-bottom:12px}.inspector-tabs button.on{background:#345e7c;color:white}#inspectorTools[hidden],#detailBody[hidden]{display:none!important}#inspectorTools>details{border:1px solid #d9e2ec;border-radius:8px;padding:12px;margin:10px 0}#inspectorTools summary{cursor:pointer;font-weight:600;font-size:15px}#inspectorTools input[type=text],#inspectorTools input:not([type]),#inspectorTools select{max-width:100%;box-sizing:border-box}.cooc-direction{border-top:1px solid #dce5ee;padding:9px 0}.cooc-direction h4{font-size:14px;color:#35566f;margin:4px 0}.cooc-direction>div{padding:4px 0}.cooc-direction button{font-size:14px;padding:3px 5px}.cooc-direction small{white-space:nowrap}#detail .close{z-index:5}#detailBody h3{font-size:16px}.graph-filter-note{color:#526578;font-size:12px;line-height:1.6}
 @media(max-width:860px){.layout>aside{width:100%;min-width:0;max-height:28%;display:flex;flex-wrap:wrap;gap:8px;padding:8px;box-sizing:border-box}.graph-filter-title,.graph-filter-note{display:none}.graph-filter-card{flex:1 1 140px;margin:0;padding:8px}.graph-filter-card h3{font-size:13px}.graph-filter-card label{font-size:12px;margin:4px 0}.graph-history span{max-width:100px}.graph-history button{padding:5px 9px}}
 `;document.head.append(style);
 const sidebar=document.querySelector('.layout>aside'),oldGroups=[...sidebar.querySelectorAll(':scope > details.relation-group')];
 const formPanel=document.getElementById('formSearch').closest('.sec'),synPanel=document.getElementById('cilinView').closest('.sec'),antPanel=document.getElementById('antonymPanel'),colPanel=document.getElementById('collocationSearch').closest('.sec');
 const filterNodes={};for(const id of ['lyFam','lyCand','cilinEnabled','antonymEnabled','lyCo','lyCol','lyTheme','edgeLabel'])filterNodes[id]=document.getElementById(id).closest('label');
 const tools=document.createElement('div');tools.id='inspectorTools';tools.hidden=true;
 function tool(title,nodes){const d=document.createElement('details');d.innerHTML='<summary>'+title+'</summary>';for(const n of nodes)d.append(n);tools.append(d);return d;}
 const formTool=tool('共同字形词群：成分与位置',[formPanel]),meaningTool=tool('意义关系：查看范围',[synPanel,antPanel]),colTool=tool('搭配记录：类型与词语检索',[colPanel]);formTool.id='formRecordTools';colTool.id='collocationRecordTools';
 for(const n of tools.querySelectorAll('.cilin-examples'))n.remove();
 const tabs=document.createElement('div');tabs.className='inspector-tabs';tabs.innerHTML='<button data-inspector-tab="detail" class="on">词条与例句</button><button data-inspector-tab="tools">关系检索与筛选</button>';
 document.getElementById('detail').prepend(tabs);tabs.after(tools);
 const archive=document.createElement('div');archive.hidden=true;archive.style.display='none';archive.id='archivedGraphControls';
 while(sidebar.firstChild)archive.append(sidebar.firstChild);document.body.append(archive);sidebar.innerHTML='<h2 class="graph-filter-title">图谱关系筛选</h2>';
 function card(title,labels){const c=document.createElement('section');c.className='graph-filter-card';c.innerHTML='<h3>'+title+'</h3>';labels.forEach(l=>c.append(l));sidebar.append(c);return c;}
 const senseLabel=document.createElement('label');senseLabel.innerHTML='<input type="checkbox" id="lySense" checked>同素（按语素义）';card('形式层 · 同素',[filterNodes.lyFam,senseLabel]);
 card('意义层',[filterNodes.cilinEnabled,filterNodes.antonymEnabled]);card('使用层',[filterNodes.lyCo,filterNodes.lyCol]);card('显示设置',[filterNodes.lyTheme,filterNodes.edgeLabel]);
 const note=document.createElement('p');note.className='graph-filter-note';note.textContent='顶部查词；此处控制图中关系；右侧查看记录、例句及出处。';sidebar.append(note);
 for(const id of ['lyFam','cilinEnabled','antonymEnabled']){const l=filterNodes[id];for(const t of l.childNodes)if(t.nodeType===Node.TEXT_NODE)t.textContent=t.textContent.replace('图中显示形式联系','同素（按字形）').replace('图中显示近义关系','近义关联').replace('图中显示反义关系','反义关联');}
 senseLabel.querySelector('input').addEventListener('change',e=>{state.lySense=e.target.checked;render();});
 tabs.addEventListener('click',e=>{const b=e.target.closest('[data-inspector-tab]');if(b)inspectorTab(b.dataset.inspectorTab);});
 const history=document.createElement('div');history.className='graph-history';history.innerHTML='<button id="graphBack" disabled>返回</button><button id="graphForward" disabled>前进</button><span id="graphHistoryLabel"></span>';document.querySelector('.search-row').append(history);
 document.getElementById('graphBack').addEventListener('click',()=>restoreGraphNavigation(-1));document.getElementById('graphForward').addEventListener('click',()=>restoreGraphNavigation(1));
 const navFocusWord=focusWord;focusWord=function(w,...args){return recordGraphNavigation(()=>{document.getElementById('kwSearch').value=w;const r=navFocusWord(w,...args);const input=document.getElementById('morSearch');input.value=w;input.dispatchEvent(new Event('input'));document.getElementById('collocationSearch').value=w;collocationPage=0;renderCollocationList();return r;},[]);};
 const navShowDetail=showDetail;showDetail=function(...args){return recordGraphNavigation(navShowDetail,args);};
 const navSense=showMorSense;showMorSense=function(...args){return recordGraphNavigation(navSense,args);};
 const navForm=focusFullFormGroup;focusFullFormGroup=function(...args){return recordGraphNavigation(navForm,args);};
 const navCol=focusCollocationRecord;focusCollocationRecord=function(...args){return recordGraphNavigation(navCol,args);};
 const navClear=clearSearch;clearSearch=function(...args){return recordGraphNavigation(navClear,args);};
 document.getElementById('detailBody').addEventListener('click',e=>{if(e.target.closest('#allWordCollocations')){const w=state.focus?.word;if(w){document.getElementById('collocationSearch').value=w;collocationPage=0;renderCollocationList();}colTool.open=true;inspectorTab('tools');}});
 chart.on('click',p=>{if(p.dataType==='node'&&p.data.morphemeSense)showMorSense(p.data.morphemeSense);});
 graphHistory.items=[graphViewSnapshot()];graphHistory.at=0;refreshGraphHistory();
 const params=new URLSearchParams(location.search),word=params.get('word')||params.get('mor');if(wordIndex.has(word)&&!params.get('morSense'))setTimeout(()=>focusWord(word),0);
};
