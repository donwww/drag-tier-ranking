// ==UserScript==
// @name         从夯到拉 · 网页拖拽排行榜
// @namespace    local.drag.tier
// @version      1.9.1
// @description  将网页图片、链接和选中文字拖入跨站保存的排行榜，导出 PNG
// @match        http://*/*
// @match        https://*/*
// @noframes
// @grant        GM_listValues
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_xmlhttpRequest
// @connect      *
// @grant        GM_unregisterMenuCommand
// @grant        GM_registerMenuCommand
// ==/UserScript==
(() => {
  'use strict';
  const defaults = ['夯','顶级','人上人','NPC','拉完了'];
  const colors = ['#ff9997','#ffbc86','#ffdc88','#cde69b','#9ad8ec'];
  const host = document.createElement('div');
  host.style.cssText = 'all:initial!important;position:fixed!important;left:0!important;top:0!important;transform-origin:top left!important;z-index:2147483647!important';
  document.documentElement.append(host);
  const root = host.attachShadow({mode:'closed'});
  root.innerHTML = `<style>
    *{box-sizing:border-box}
    section,dialog{font:14px/1.4 "Segoe UI","Microsoft YaHei",system-ui,sans-serif;color:#242824;color-scheme:light}
    section{width:410px;position:relative;overflow:hidden;container-type:inline-size;border:1px solid #373e36;border-radius:14px;background:#f7f7f2;box-shadow:0 14px 42px #151c2438,0 2px 7px #151c2429}
    section:not([hidden]){display:flex;flex-direction:column}
    button,input{font:inherit}button{cursor:pointer;border:0;border-radius:6px;padding:5px 9px;color:inherit;background:#e7e9e1}
    :focus-visible{outline:2px solid #207c70;outline-offset:-2px}
    header{position:relative;z-index:2;display:flex;align-items:center;gap:5px;padding:9px 10px;flex:none;background:#252d29;color:#f5f6ed;cursor:move;touch-action:none;user-select:none}
    header strong{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:650;letter-spacing:.02em}
    header button{background:#39423c;color:#f2f4ec;font-size:12px;white-space:nowrap}header button:hover{background:#49554d}
    #save{background:#d7ee98;color:#223422;font-weight:650}#save:hover{background:#e2f6ac}
    #close{background:transparent;font-size:19px;line-height:1;padding:4px 6px}#close:hover{background:#49554d}
    main{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:5px 6px;scrollbar-width:thin;scrollbar-color:#a2ab9e transparent}
    article,#add{zoom:var(--content-scale,1)}
    article{display:flex;position:relative;min-height:52px;border-bottom:1px solid #d6dbcf;padding:3px 0;gap:4px}
    article.over{background:#e2efdf;outline:2px solid #538774;outline-offset:-2px}
    .row-title{width:74px;flex:none;display:grid;place-items:center;text-align:center;overflow-wrap:anywhere;padding:4px;font-weight:700;border-radius:6px}
    .row-title img{width:100%;height:46px;object-fit:contain}.row-title:hover{box-shadow:inset 0 0 0 2px #28362942}
    .items{flex:1;min-width:0;display:flex;align-items:center;align-content:center;flex-wrap:wrap;padding:3px;gap:4px}
    .card{position:relative;display:grid;place-items:center;width:var(--card-width,54px);height:var(--card-height,48px);border-radius:5px;overflow:hidden;overflow-wrap:anywhere;background:#e6e8df;color:#263126;font-size:11px;text-align:center;cursor:grab;box-shadow:inset 0 0 0 1px #303b3215}
    .card img{width:100%;height:100%;min-height:0;object-fit:contain}
    .card:hover{box-shadow:0 2px 6px #25322738}.card:active{cursor:grabbing}
    .card.before::after,.card.after::after{content:"";position:absolute;inset:0 auto 0 0;width:4px;background:#137864;pointer-events:none}.card.after::after{inset:0 0 0 auto}
    .remove{opacity:0;pointer-events:none;position:absolute;right:1px;top:1px;padding:0;width:18px;height:18px;border-radius:50%;background:#252d29ed;color:white;font:16px/18px system-ui}
    .card:hover .remove,.remove:focus-visible{opacity:1;pointer-events:auto}
    #add{display:block;width:100%;margin-top:4px;padding:6px;background:transparent;color:#506253;border:1px dashed #a8b4a4}#add:hover{background:#e9eee2}
    #candidate{flex:none;max-height:45%;overflow:auto;overscroll-behavior:contain;background:#e8ece2;border-top:1px solid #afb9a8;padding:3px 6px}
    .pool{min-height:60px;border:0}.pool .items{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin}.pool .card{flex:none;background:#f7f8f1}.pool .row-title{max-height:76px;overflow:hidden}
    dialog{width:min(340px,92vw);padding:20px;background:#f7f7f2;border:1px solid #a2ad9e;border-radius:14px;box-shadow:0 18px 60px #18241e38}
    dialog::backdrop{background:#18241e55}dialog form,dialog label{display:grid;gap:5px}dialog form{gap:12px}dialog h3{margin:0;font-size:18px}
    dialog input{width:100%;padding:5px;background:white;color:#263126;border:1px solid #b3bdae;border-radius:5px}dialog input[type=color]{height:32px;padding:2px}
    dialog output{display:grid;min-height:58px;place-items:center;padding:6px;border-radius:6px;font-weight:700;overflow-wrap:anywhere}dialog output img{width:90px;height:50px;object-fit:contain}
    dialog footer{display:flex;justify-content:flex-end;gap:6px}dialog button[type=submit]{background:#294b3c;color:white}
    @container(max-width:340px){header{gap:3px;padding:7px}header button{padding:4px 6px}}
    .edge{position:absolute;z-index:4;touch-action:none;user-select:none}
    .edge[data-edge*="n"]{top:0;height:5px}.edge[data-edge*="s"]{bottom:0;height:5px}
    .edge[data-edge*="w"]{left:0;width:5px}.edge[data-edge*="e"]{right:0;width:5px}
    .edge[data-edge="n"],.edge[data-edge="s"]{left:10px;right:10px;cursor:ns-resize}
    .edge[data-edge="e"],.edge[data-edge="w"]{top:10px;bottom:10px;cursor:ew-resize}
    .edge.corner{width:11px;height:11px}.edge[data-edge="nw"],.edge[data-edge="se"]{cursor:nwse-resize}
    .edge[data-edge="ne"],.edge[data-edge="sw"]{cursor:nesw-resize}
    main .row-title{touch-action:none;user-select:none}
    article.lifted{opacity:.68;outline:2px solid #568674;outline-offset:-2px}
    article.insert-top{box-shadow:inset 0 3px #137864}article.insert-bottom{box-shadow:inset 0 -3px #137864}
    #reset-actions{position:absolute;right:8px;top:calc(100% - 2px);padding:5px;background:#f9faf4;border:1px solid #c1cbbb;border-radius:8px;box-shadow:0 6px 20px #21332429}
    #reset-actions button{display:block;width:100%;background:transparent;color:#25342b;text-align:left;padding:7px 10px}
    #reset-actions button:hover{background:#e6ecdf}#reset-actions #clear{color:#943e39}
    @keyframes appear{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
    @media(prefers-reduced-motion:no-preference){
      section:not([hidden]),dialog[open],#reset-actions:not([hidden]){animation:appear 150ms ease-out}
      button,.card,.remove{transition:background-color 120ms,box-shadow 120ms,opacity 120ms}
      article{transition:background-color 120ms,opacity 120ms}
    }
    </style><section hidden><header><strong title="拖动标题移动面板 · Alt＋滚轮缩放内容">从夯到拉排行榜</strong><button id="save">导出 PNG</button><button id="reset" aria-expanded="false" aria-controls="reset-actions">重置 ▾</button><div id="reset-actions" hidden><button id="rainbow">按当前顺序重排彩虹底色</button><button id="clear">完全重置排行榜…</button></div><button id="close" aria-label="收起">×</button></header><main></main><div id="candidate"></div></section>`;
  const panel = root.querySelector('section');
  const main = root.querySelector('main');
  const candidate = root.querySelector('#candidate');
  const addRow=document.createElement('button');
  addRow.id='add'; addRow.type='button'; addRow.textContent='添加新的一栏…';
  const sizes=[60,75,90,100,110,125,150,175,200];
  let zoomIndex=sizes.indexOf(100);
  function applyContentScale(percent){
    zoomIndex=sizes.indexOf(sizes.includes(percent)?percent:100);
    panel.style.setProperty('--content-scale',String(sizes[zoomIndex]/100));
  }
  let wheelDistance=0, lastWheel=0;
  panel.addEventListener('wheel',event=>{
    if(!event.altKey || !event.deltaY){wheelDistance=0;return;}
    event.preventDefault(); event.stopPropagation();
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?panel.clientHeight:1);
    if(event.timeStamp-lastWheel>240 || Math.sign(delta)!==Math.sign(wheelDistance))wheelDistance=0;
    lastWheel=event.timeStamp; wheelDistance+=delta;
    if(Math.abs(wheelDistance)<24)return;
    const next=Math.max(0,Math.min(sizes.length-1,zoomIndex-Math.sign(wheelDistance)));
    wheelDistance=0;
    if(next!==zoomIndex){
      applyContentScale(sizes[next]); GM_setValue('contentZoomPercent',sizes[next]);
    }
  },{passive:false});
  const levels = () => GM_getValue('levels', defaults);
  const entries = () => GM_listValues().filter(k=>k.startsWith('item:')).map(key=>({key,...GM_getValue(key,{})})).filter(x=>x.title).sort((a,b)=>a.order-b.order);
  let dragged = null;
  let moving = null;
  const clean = value => String(value || '').trim().slice(0,200);
  function capture(element) {
    const selected=window.getSelection();
    if(selected && !selected.isCollapsed && selected.containsNode(element,true)){
      const text=clean(selected.toString());
      if(text)return {title:text,url:''};
    }
    const img = element.closest('img') || element.querySelector('img');
    const url = img?.currentSrc || img?.src || getComputedStyle(element).backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
    const title = clean(img?.alt || element.getAttribute('aria-label') || element.title || element.innerText || (url ? '图片' : element.tagName));
    return {title, source:img, url: /^(https?:|blob:|data:image\/)/i.test(url || '') ? url : ''};
  }
  function thumbnail(image) {
    if (!image?.naturalWidth) return '';
    const ratio = Math.min(1, 360 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    try {
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/png');
    } catch { return ''; }
  }
  const pending = new Map();
  const attempted = new Set();
  async function cacheImage(key, item) {
    let data = thumbnail(item.source);
    if (!data) {
      let blob;
      if (/^https?:/i.test(item.url)) {
        blob = await new Promise((resolve,reject)=>GM_xmlhttpRequest({
          method:'GET', url:item.url, responseType:'blob', timeout:15000,
          headers:{Referer:item.referer || location.origin+'/'},
          onload:r=>r.status>=200 && r.status<300 ? resolve(r.response) : reject(),
          onerror:reject, ontimeout:reject, onabort:reject
        }));
      } else {
        blob = await (await fetch(item.url)).blob();
      }
      const local = URL.createObjectURL(blob);
      try {
        const image = new Image(); image.src = local;
        await image.decode(); data = thumbnail(image);
      } finally { URL.revokeObjectURL(local); }
    }
    if (!data) throw Error('无法生成缩略图');
    if (GM_getValue(key)) GM_setValue('cache:'+key,data);
  }
  function ensureCache(key,item) {
    if (!item.url || item.url.startsWith('data:image/') || GM_getValue('cache:'+key) || attempted.has(key)) return;
    attempted.add(key);
    const job = cacheImage(key,item).then(()=>{
      if (!panel.hidden && !dragged) render();
    }).catch(()=>{}).finally(()=>pending.delete(key));
    pending.set(key,job);
  }
  const imageURL = item => GM_getValue('cache:'+item.key) || item.url;
  // Allocate space between neighbours, including legacy timestamp-based ranks.
  function insertionOrder(row, key, targetKey, after) {
    const others = entries().filter(item => item.row === row && item.key !== key);
    const found = others.findIndex(item => item.key === targetKey);
    const pos = found < 0 ? others.length : found + Number(after);
    const low = others[pos - 1]?.order;
    const high = others[pos]?.order;
    if (low === undefined) return (high ?? 1024) - 1024;
    if (high === undefined) return low + 1024;
    const mid = low + (high - low) / 2;
    if (mid > low && mid < high) return mid;
    others.forEach((item, i) => GM_setValue(item.key, {...item, order:i * 1024}));
    return pos * 1024 - 512;
  }
  function insertionTarget(event) {
    const card = event.target.closest('.card');
    if (!card) return {};
    const box = card.getBoundingClientRect();
    return {card, after:event.clientX >= box.left + box.width / 2};
  }
  function clearMarker(row) {
    row.querySelectorAll('.before,.after').forEach(card=>card.classList.remove('before','after'));
  }
  function rowTitle(index, defaultText) {
    const saved = GM_getValue('rowTitle:'+index, {});
    return {
      text:saved.text || defaultText,
      image:saved.image || '',
      color:saved.color || (index < 0 ? '#c6c8d4' : colors[index % colors.length])
    };
  }
  function ink(color) {
    const [r,g,b] = color.slice(1).match(/../g).map(hex => {
      const c = parseInt(hex,16)/255;
      return c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4;
    });
    return 0.2126*r + 0.7152*g + 0.0722*b > 0.179 ? '#111' : '#fff';
  }
  function showTitle(element, title) {
    element.style.backgroundColor=title.color;
    element.style.color=ink(title.color);
    element.textContent=title.text;
    if(title.image){
      const image=new Image(); image.alt=title.text; image.draggable=false;
      image.src=title.image; element.replaceChildren(image);
    }
  }
  function editTitle(index, current) {
    const dialog=document.createElement('dialog');
    dialog.innerHTML=`<form><h3>编辑栏标题</h3>
      <label>文字或符号<input name="caption" maxlength="200" placeholder="例如 ★ 或 🏆"></label>
      <label>标题图片<input name="picture" type="file" accept="image/*"></label>
      <button type="button" name="removeImage">移除标题图片</button>
      <label>标题底色<input name="color" type="color"></label><output aria-label="标题预览"></output>
      <footer><button type="button" name="dismiss">取消</button><button name="apply" type="submit">保存</button></footer></form>`;
    root.append(dialog);
    const form=dialog.querySelector('form');
    const {caption,picture,color,removeImage,dismiss,apply}=form.elements;
    const preview=form.querySelector('output');
    let image=current.image;
    caption.value=current.text; color.value=current.color;
    function draft(){return {text:clean(caption.value),color:color.value,image};}
    function update(){
      showTitle(preview,draft()); removeImage.hidden=!image;
      apply.disabled=!image && !clean(caption.value);
    }
    caption.oninput=color.oninput=update;
    removeImage.onclick=()=>{image='';picture.value='';update();};
    picture.onchange=async()=>{
      const file=picture.files[0]; if(!file)return;
      const url=URL.createObjectURL(file);
      form.inert=true;
      try {
        const decoded=new Image(); decoded.src=url; await decoded.decode();
        const data=thumbnail(decoded); if(!data)throw Error();
        image=data;
      } catch { if(dialog.open) alert('图片读取失败，请选择浏览器可打开的图片。'); }
      finally { URL.revokeObjectURL(url); form.inert=false; update(); }
    };
    dismiss.onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    form.onsubmit=e=>{
      e.preventDefault();
      if(form.inert || apply.disabled)return;
      const value=draft(); value.text ||= current.text;
      GM_setValue('rowTitle:'+index,value); dialog.close(); render();
    };
    update(); dialog.showModal();
  }
  function rowOrder(names) {
    const ids=names.map((_,i)=>i);
    const saved=GM_getValue('rowOrder',[]);
    return [...new Set([...saved.filter(id=>ids.includes(id)),...ids])];
  }
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let rowGesture=null;
  main.addEventListener('pointerdown',event=>{
    const title=event.target.closest('.row-title');
    if(!title || event.button!==0 || rowGesture)return;
    const row=title.closest('article');
    const g={title,row,id:event.pointerId,x:event.clientX,y:event.clientY,active:false};
    rowGesture=g;
    title.setPointerCapture(event.pointerId);
    g.timer=setTimeout(()=>{
      g.active=true; row.classList.add('lifted'); g.frame=requestAnimationFrame(trackRow);
    },400);
  });
  function trackRow(){
    const g=rowGesture;
    if(!g?.active)return;
    const box=main.getBoundingClientRect();
    if(g.y<box.top+24)main.scrollTop-=7;
    else if(g.y>box.bottom-24)main.scrollTop+=7;
    updateTarget(g);
    g.frame=requestAnimationFrame(trackRow);
  }
  function updateTarget(g){
    const rows=[...main.querySelectorAll('article')];
    const row=rows.find(el=>g.y<el.getBoundingClientRect().bottom) || rows.at(-1);
    const box=row.getBoundingClientRect();
    const after=g.y>=box.top+box.height/2;
    if(g.target!==row || g.after!==after){
      g.target?.classList.remove('insert-top','insert-bottom');
      if(row!==g.row)row.classList.add(after?'insert-bottom':'insert-top');
      g.target=row; g.after=after;
    }
  }
  main.addEventListener('pointermove',event=>{
    const g=rowGesture;
    if(!g || g.id!==event.pointerId)return;
    if(!g.active && Math.hypot(event.clientX-g.x,event.clientY-g.y)>7){finishRow(false);return;}
    if(g.active){g.y=event.clientY;updateTarget(g);}
  });
  function finishRow(commit){
    const g=rowGesture;
    if(!g)return;
    rowGesture=null;clearTimeout(g.timer);cancelAnimationFrame(g.frame);
    if(!g.active)return;
    g.row.classList.remove('lifted');
    g.target?.classList.remove('insert-top','insert-bottom');
    const before=new Map();
    if(commit && g.target && g.target!==g.row && !reduceMotion.matches){
      for(const row of main.querySelectorAll('article'))before.set(row.dataset.row,row.getBoundingClientRect().top);
    }
    if(commit && g.target && g.target!==g.row){
      const id=Number(g.row.dataset.row);
      const order=rowOrder(levels()).filter(value=>value!==id);
      order.splice(order.indexOf(Number(g.target.dataset.row))+Number(g.after),0,id);
      GM_setValue('rowOrder',order);
    }
    // Replace the pressed button so the release click cannot open its editor.
    render();
    if(before.size){
      for(const row of main.querySelectorAll('article')){
        const offset=(before.get(row.dataset.row)-row.getBoundingClientRect().top)/(sizes[zoomIndex]/100);
        if(offset)row.animate([{transform:'translateY('+offset+'px)'},{transform:'none'}],{duration:175,easing:'ease-out'});
      }
    }
  }
  main.addEventListener('pointerup',event=>{
    const g=rowGesture;
    if(g?.id!==event.pointerId)return;
    if(g.active){g.y=event.clientY;updateTarget(g);}
    finishRow(true);
  });
  for(const type of ['lostpointercapture','pointercancel'])main.addEventListener(type,event=>{
    if(rowGesture?.id===event.pointerId)finishRow(false);
  });
  main.addEventListener('contextmenu',event=>{if(rowGesture)event.preventDefault();});
  function render() {
    if(rowGesture)return;
    const scroll = main.scrollTop;
    const offset = candidate.querySelector('.items')?.scrollLeft || 0;
    main.replaceChildren(); candidate.replaceChildren();
    const all = entries();
    const names=levels();
    [...rowOrder(names),-1].forEach(index=>{
      const name=index<0?'图片候选区':names[index];
      const row = document.createElement('article');
      row.dataset.row = index;
      const label = document.createElement('button');
      label.className='row-title'; label.type='button';
      const title=rowTitle(index,name);
      label.title=index<0?'编辑候选区标题':'点击编辑，长按上下拖动：'+title.text;
      showTitle(label,title);
      label.onclick=()=>editTitle(index,title);
      if(index === -1) row.className='pool';
      const items = document.createElement('div');
      items.className = 'items';
      for(const item of all.filter(x=>x.row===index)){
        const card = document.createElement('div');
        card.dataset.key=item.key; card.className='card'; card.draggable=true; card.title=item.title;
        card.textContent=item.title;
        if(item.url){
          const image = new Image(); image.alt=item.title; image.draggable=false;
          image.onerror=()=>image.replaceWith(document.createTextNode(item.title));
          image.src=imageURL(item); card.replaceChildren(image); ensureCache(item.key,item);
        }
        card.ondragstart=e=>{moving=item; dragged=item; e.dataTransfer.setData('text/plain',item.title);};
        const remove=document.createElement('button'); remove.className='remove'; remove.textContent='×';
        remove.title='删除「'+item.title+'」'; remove.setAttribute('aria-label',remove.title);
        remove.onclick=()=>{GM_deleteValue(item.key); GM_deleteValue('cache:'+item.key); render();};
        card.oncontextmenu=e=>{e.preventDefault(); if(confirm(remove.title+'？'))remove.click();};
        card.append(remove);
        items.append(card);
      }
      row.append(label,items); (index === -1 ? candidate : main).append(row);
      row.ondragover=e=>{
        if (!dragged) return;
        e.preventDefault(); row.classList.add('over'); clearMarker(row);
        const {card,after}=insertionTarget(e);
        if(card && card.dataset.key!==moving?.key)card.classList.add(after?'after':'before');
      };
      row.ondragleave=e=>{
        if(!row.contains(e.relatedTarget)){row.classList.remove('over');clearMarker(row);}
      };
      row.ondrop=e=>{
        if(!dragged)return;
        e.preventDefault(); e.stopPropagation();
        const key=moving?.key || 'item:'+Date.now()+'-'+Math.random();
        const {card,after}=insertionTarget(e);
        if(card?.dataset.key===key){dragged=moving=null; render(); return;}
        const order=insertionOrder(index,key,card?.dataset.key,after);
        const item={title:dragged.title,url:dragged.url,referer:moving?.referer || location.origin+'/',row:index,order};
        GM_setValue(key,item); ensureCache(key,{...item,source:dragged.source});
        dragged=moving=null; render();
        if(!reduceMotion.matches){
          const landed=panel.querySelector('[data-key="'+CSS.escape(key)+'"]');
          landed?.animate([{opacity:.55,transform:'scale(.92)'},{opacity:1,transform:'scale(1)'}],{duration:160,easing:'ease-out'});
        }
      };
    });
    main.append(addRow);
    main.scrollTop=scroll;
    candidate.querySelector('.items').scrollLeft=offset;
  }
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const minWidth = () => Math.min(264, innerWidth);
  const minHeight = () => Math.min(180, innerHeight);
  let layout;
  let gesture;
  function place(x,y,width,height) {
    width=clamp(width,minWidth(),innerWidth);
    height=clamp(height,minHeight(),innerHeight);
    x=clamp(x ?? innerWidth-width-12,0,innerWidth-width);
    y=clamp(y ?? innerHeight-height-12,0,innerHeight-height);
    panel.style.setProperty('--card-width',clamp(width*0.13,48,68)+'px');
    panel.style.setProperty('--card-height',clamp(width*0.117,43,60)+'px');
    panel.style.width=width+'px'; panel.style.height=height+'px';
    panel.style.maxHeight='none';
    host.style.setProperty('left',x+'px','important');
    host.style.setProperty('top',y+'px','important');
    layout={x,y,width,height};
  }
  function open() {
    applyContentScale(GM_getValue('contentZoomPercent',100));
    render(); panel.hidden=false;
    const prior=GM_getValue('panelLayout') || layout || GM_getValue('panelSize') || {};
    place(prior.x,prior.y,prior.width ?? 410*(prior.scale || 1),prior.height ?? 390);
  }
  window.addEventListener('resize',()=>{
    if(!panel.hidden && layout)place(layout.x,layout.y,layout.width,layout.height);
  });
  for(const direction of ['n','s','e','w','ne','nw','se','sw']){
    const edge=document.createElement('div');
    edge.dataset.edge=direction; edge.className=direction.length===2?'edge corner':'edge';
    panel.append(edge);
  }
  panel.onpointerdown=event=>{
    if(event.button!==0 || gesture)return;
    const direction=event.target.dataset.edge;
    if(!direction && (!event.target.closest('header') || event.target.closest('button,select,option')))return;
    gesture={direction,id:event.pointerId,startX:event.clientX,startY:event.clientY,box:panel.getBoundingClientRect()};
    panel.setPointerCapture(event.pointerId); event.preventDefault();
  };
  panel.onpointermove=event=>{
    if(gesture?.id!==event.pointerId)return;
    const {direction,box}=gesture;
    const dx=event.clientX-gesture.startX,dy=event.clientY-gesture.startY;
    if(!direction){place(box.left+dx,box.top+dy,box.width,box.height);return;}
    let {left,right,top,bottom}=box;
    if(direction.includes('w'))left=clamp(left+dx,0,right-minWidth());
    if(direction.includes('e'))right=clamp(right+dx,left+minWidth(),innerWidth);
    if(direction.includes('n'))top=clamp(top+dy,0,bottom-minHeight());
    if(direction.includes('s'))bottom=clamp(bottom+dy,top+minHeight(),innerHeight);
    place(left,top,right-left,bottom-top);
  };
  panel.onlostpointercapture=event=>{
    if(gesture?.id!==event.pointerId)return;
    gesture=null; GM_setValue('panelLayout',layout);
  };
  GM_registerMenuCommand('打开排行榜',open);
  root.querySelector('#close').onclick=()=>panel.hidden=true;
  const reset=root.querySelector('#reset'), actions=root.querySelector('#reset-actions');
  function toggleReset(show){actions.hidden=!show;reset.setAttribute('aria-expanded',String(show));}
  reset.onclick=()=>toggleReset(actions.hidden);
  document.addEventListener('pointerdown',e=>{if(!actions.hidden && e.target!==host)toggleReset(false);},true);
  root.addEventListener('pointerdown',e=>{if(!actions.hidden && e.target!==reset && !actions.contains(e.target))toggleReset(false);});
  root.addEventListener('keydown',e=>{if(e.key==='Escape' && !actions.hidden){toggleReset(false);reset.focus();}});
  root.querySelector('#rainbow').onclick=()=>{
    const order=rowOrder(levels());
    order.forEach((id,i)=>{
      const hue=order.length===1?0:300*i/(order.length-1);
      const channel=n=>{
        const k=(n+hue/30)%12;
        return Math.round(255*(0.75-0.20*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');
      };
      const key='rowTitle:'+id;
      GM_setValue(key,{...GM_getValue(key,{}),color:'#'+[0,8,4].map(channel).join('')});
    });
    toggleReset(false);render();
  };
  root.querySelector('#clear').onclick=()=>{
    toggleReset(false);
    if(!confirm('完全重置排行榜？所有等级、卡片、候选图片、标题样式和导出署名都会清除，并恢复默认五栏。此操作无法撤销。'))return;
    for(const key of GM_listValues()){
      if(['levels','rowOrder','author'].includes(key) || /^(item:|cache:|rowTitle:)/.test(key))GM_deleteValue(key);
    }
    attempted.clear();render();
  };
  addRow.onclick=()=>{
    const name=clean(prompt('新等级名称')); if(name){GM_setValue('levels',[...levels(),name]); render();}
  };
  const autoShow=()=>GM_getValue('autoShowOnDrag',true);
  let menuId;
  function refreshDragMenu(){
    if(menuId!=null)GM_unregisterMenuCommand(menuId);
    menuId=GM_registerMenuCommand('拖动时显示排行榜：'+(autoShow()?'开':'关'),()=>{
      GM_setValue('autoShowOnDrag',!autoShow()); refreshDragMenu();
    });
  }
  refreshDragMenu();
  let pointerDrag=null;
  function endPointer(){
    const state=pointerDrag;
    if(!state)return;
    pointerDrag=null;
    if(state.forced){
      if(state.previous===null)state.element.removeAttribute('draggable');
      else state.element.setAttribute('draggable',state.previous);
    }
    if(state.active)dragged=null;
    state.row?.classList.remove('over');
  }
  function source(event){
    if(event.target===host)return null;
    const raw=event.composedPath()[0];
    const el=raw instanceof Element?raw:raw?.parentElement;
    if(!el || el.closest('input,textarea,select,button,[role="textbox"]') || el.isContentEditable)return null;
    return el;
  }
  window.addEventListener('pointerdown',e=>{
    endPointer();
    if(!e.isTrusted || !e.isPrimary || e.button!==0 || e.pointerType==='touch' || (panel.hidden && !autoShow()))return;
    const el=source(e);
    if(!el)return;
    const element=el.closest('img,a[href],[draggable="true"]') || el;
    const selected=window.getSelection();
    const image=element.matches('img') || getComputedStyle(element).backgroundImage.startsWith('url(');
    if(!image && !e.altKey && !element.matches('a[href],[draggable="true"]') &&
       !(selected && !selected.isCollapsed && selected.containsNode(el,true)))return;
    const forced=element instanceof HTMLElement && (image || e.altKey) && !element.draggable;
    pointerDrag={element,id:e.pointerId,x:e.clientX,y:e.clientY,forced,previous:element.getAttribute('draggable')};
    if(forced)element.draggable=true;
  },true);
  window.addEventListener('pointermove',e=>{
    const state=pointerDrag;
    if(!state || e.pointerId!==state.id || !e.isTrusted)return;
    if(!(e.buttons&1) || (panel.hidden && !autoShow())){endPointer();return;}
    if(!state.active){
      if(Math.hypot(e.clientX-state.x,e.clientY-state.y)<9)return;
      state.active=true; moving=null;dragged=capture(state.element);
      if(panel.hidden)open();
    }
    const hit=root.elementFromPoint(e.clientX,e.clientY);
    const row=hit?.closest('article');
    if(state.row!==row){state.row?.classList.remove('over');row?.classList.add('over');state.row=row;}
  },true);
  window.addEventListener('pointerup',e=>{
    const state=pointerDrag;
    if(!state || e.pointerId!==state.id)return;
    if(state.active && e.isTrusted && !panel.hidden && document.elementFromPoint(e.clientX,e.clientY)===host){
      const hit=root.elementFromPoint(e.clientX,e.clientY);
      const row=hit?.closest('article');
      if(row)row.ondrop({target:hit,clientX:e.clientX,preventDefault(){},stopPropagation(){}});
    }
    endPointer();
  },true);
  window.addEventListener('pointercancel',endPointer,true);
  window.addEventListener('blur',endPointer);
  window.addEventListener('keydown',e=>{if(e.key==='Escape')endPointer();},true);
  window.addEventListener('dragstart',e=>{
    if(!e.isTrusted || (panel.hidden && !autoShow()))return;
    const element=source(e);
    if(!element)return;
    moving=null;dragged=capture(element);
    if(panel.hidden)open();
    // A native drag sends pointercancel. Preserve its payload through that event.
    if(pointerDrag)pointerDrag.active=false;
  },true);
  window.addEventListener('dragend',()=>{endPointer();dragged=moving=null;clearMarker(panel);panel.querySelectorAll('.over').forEach(row=>row.classList.remove('over'));},true);
  window.addEventListener('focus',()=>{if(!panel.hidden)render();});
  root.querySelector('#save').onclick=async()=>{
    const author=prompt('导出署名（留空可匿名）',GM_getValue('author',''));
    if(author===null)return;
    GM_setValue('author',author.trim());
    await Promise.allSettled([...pending.values()]);
    const names=levels(), all=entries(), columns=8, cell=80, left=138;
    const heights=names.map((_,i)=>Math.max(1,Math.ceil(all.filter(x=>x.row===i).length/columns))*cell);
    const canvas=document.createElement('canvas'); canvas.width=left+columns*cell; canvas.height=48+heights.reduce((a,b)=>a+b,0);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#222329';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.font='bold 22px sans-serif';ctx.fillStyle='white';ctx.fillText('从夯到拉排行榜',14,32);
    if(author.trim()){
      ctx.save();ctx.textAlign='right';ctx.font='16px system-ui';ctx.fillText('作者：'+author.trim(),canvas.width-14,31,canvas.width/2);ctx.restore();
    }
    let top=48;
    const jobs=[];
    for(const index of rowOrder(names)){
      const name=names[index];
      const title=rowTitle(index,name);
      ctx.fillStyle=title.color;ctx.fillRect(0,top,left,heights[index]);
      let painted=false;
      if(title.image){
        const badge=new Image(); badge.src=title.image;
        try {
          await badge.decode();
          const ratio=Math.min((left-16)/badge.naturalWidth, (Math.min(heights[index],100)-12)/badge.naturalHeight);
          const w=badge.naturalWidth*ratio,h=badge.naturalHeight*ratio;
          ctx.drawImage(badge,(left-w)/2,top+(heights[index]-h)/2,w,h); painted=true;
        } catch {}
      }
      if(!painted){
        ctx.save();ctx.fillStyle=ink(title.color);ctx.textAlign='center';
        ctx.fillText(title.text,left/2,top+heights[index]/2+7,left-16);ctx.restore();
      }
      ctx.fillStyle='#555';ctx.fillRect(left,top,canvas.width-left,1);
      all.filter(item=>item.row===index).forEach((item,n)=>{
        const x=left+n%columns*cell,y=top+Math.floor(n/columns)*cell;
        jobs.push((async()=>{
          if(item.url){
            const image=new Image(); image.crossOrigin='anonymous';image.src=imageURL(item);
            try{
              await Promise.race([image.decode(),new Promise((_,reject)=>setTimeout(reject,8000))]);
              const scale=Math.min(76/image.naturalWidth,76/image.naturalHeight);
              const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
              ctx.drawImage(image,x+(cell-w)/2,y+(cell-h)/2,w,h);return;
            }catch{}
          }
          ctx.save();ctx.fillStyle='#fff';ctx.font='14px sans-serif';
          const chars=Array.from(item.title);
          for(let line=0;line<4 && chars.length;line++)ctx.fillText(chars.splice(0,5).join(''),x+4,y+17+line*16,72);
          ctx.restore();
        })());
      });
      top+=heights[index];
    }
    await Promise.all(jobs);
    canvas.toBlob(blob=>{
      if(!blob){alert('导出失败，榜单可能过大');return;}
      const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='从夯到拉排行榜.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    });
  };
})();
