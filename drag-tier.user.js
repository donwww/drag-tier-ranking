// ==UserScript==
// @name         从夯到拉 · 网页拖拽排行榜
// @namespace    local.drag.tier
// @version      1.6.1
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
    *{box-sizing:border-box} section{font:14px/1.4 system-ui;color:#eee;background:#202127;border:1px solid #53545b;border-radius:12px;width:min(410px,85vw);max-height:80vh;overflow:auto;box-shadow:0 6px 28px #0005}
    header,footer{display:flex;align-items:center;gap:8px;padding:10px} strong{flex:1}button{font:inherit;cursor:pointer;border:0;border-radius:5px;padding:4px 8px}article{display:flex;border-top:1px solid #484950;min-height:52px}article.over{outline:3px solid white;outline-offset:-3px}.row-title{width:74px;flex:none;color:#202127;display:grid;place-items:center;text-align:center;overflow-wrap:anywhere;padding:4px;font-weight:bold;cursor:pointer}.items{display:flex;align-items:center;flex-wrap:wrap;padding:3px;gap:3px}.card{width:54px;height:48px;background:#383941;display:grid;place-items:center;text-align:center;font-size:11px;overflow:hidden;overflow-wrap:anywhere;cursor:grab}.card img{width:100%;height:100%;object-fit:contain}
    section{width:410px;max-height:calc(100vh - 24px)}header{position:sticky;top:0;background:#202127;z-index:2;flex-wrap:wrap;cursor:move;touch-action:none;user-select:none}.card{position:relative}.card:hover .remove,.remove:focus-visible{opacity:1;pointer-events:auto}.card.before{outline:3px solid #82dcff;outline-offset:-3px;border-left:5px solid #82dcff}.card.after{outline:3px solid #82dcff;outline-offset:-3px;border-right:5px solid #82dcff}.remove{opacity:0;pointer-events:none;position:absolute;top:0;right:0;border-radius:50%;width:18px;height:18px;padding:0;background:#26262ae8;color:white;font:16px/18px system-ui}.items{min-width:0;flex:1}.pool{border-top:3px solid #888;min-height:66px}.row-title{border-radius:0;font:700 14px/1.4 system-ui}.row-title img{width:100%;height:46px;object-fit:contain}
    dialog{width:min(330px,90vw);border:1px solid #565962;border-radius:12px;padding:18px;color:#eee;background:#27282e;font:14px/1.4 system-ui}dialog::backdrop{background:#0006}dialog form{display:grid;gap:12px}dialog h3{margin:0}dialog label{display:grid;gap:4px}dialog input{max-width:100%;font:inherit}dialog output{display:grid;place-items:center;min-height:58px;padding:6px;font-weight:bold;overflow-wrap:anywhere}dialog output img{width:90px;height:50px;object-fit:contain}dialog footer{justify-content:flex-end;padding:0}
    section:not([hidden]){display:flex;flex-direction:column}
    section{position:relative;overflow:hidden;container-type:inline-size}
    header,#candidate{flex:none}main{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}
    .card{width:clamp(48px,13cqw,68px);height:clamp(43px,11.7cqw,60px)}
    .pool .items{flex-wrap:nowrap;overflow-x:auto;overscroll-behavior:contain}
    .pool .card{flex:none}.pool .row-title{max-height:76px;overflow:hidden}
    article{zoom:var(--content-scale,1)}
    .card{width:var(--card-width,54px);height:var(--card-height,48px)}
    header select{font:inherit;cursor:pointer;max-width:6em}
    @container (max-width:380px){header{gap:4px;padding:6px}header strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
    #candidate{max-height:45%;overflow:auto;overscroll-behavior:contain}
    .edge{position:absolute;z-index:4;touch-action:none;user-select:none}
    .edge[data-edge*="n"]{top:0;height:5px}.edge[data-edge*="s"]{bottom:0;height:5px}
    .edge[data-edge*="w"]{left:0;width:5px}.edge[data-edge*="e"]{right:0;width:5px}
    .edge[data-edge="n"],.edge[data-edge="s"]{left:10px;right:10px;cursor:ns-resize}
    .edge[data-edge="e"],.edge[data-edge="w"]{top:10px;bottom:10px;cursor:ew-resize}
    .edge.corner{width:11px;height:11px}.edge[data-edge="nw"],.edge[data-edge="se"]{cursor:nwse-resize}
    .edge[data-edge="ne"],.edge[data-edge="sw"]{cursor:nesw-resize}
    </style><section hidden><header><strong title="拖动标题移动面板">从夯到拉排行榜</strong><select id="content-scale" title="内容大小" aria-label="内容大小"></select><button id="add">加一级</button><button id="save">导出 PNG</button><button id="close" aria-label="收起">×</button></header><main></main><div id="candidate"></div></section>`;
  const panel = root.querySelector('section');
  const main = root.querySelector('main');
  const candidate = root.querySelector('#candidate');
  const scaleControl=root.querySelector('#content-scale');
  const sizes=[60,75,90,100,110,125,150,175,200];
  for(const percent of sizes)scaleControl.add(new Option(percent+'%',String(percent)));
  function applyContentScale(percent){
    const size=sizes.includes(percent)?percent:100;
    scaleControl.value=String(size);
    panel.style.setProperty('--content-scale',String(size/100));
  }
  scaleControl.onchange=()=>{
    const percent=Number(scaleControl.value);
    applyContentScale(percent);
    GM_setValue('contentZoomPercent',percent);
  };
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
  function render() {
    const scroll = main.scrollTop;
    const offset = candidate.querySelector('.items')?.scrollLeft || 0;
    main.replaceChildren(); candidate.replaceChildren();
    const all = entries();
    const names=levels();
    [...names,'图片候选区'].forEach((name,position)=>{
      const index = position === names.length ? -1 : position;
      const row = document.createElement('article');
      row.dataset.row = index;
      const label = document.createElement('button');
      label.className='row-title'; label.type='button';
      const title=rowTitle(index,name);
      label.title='编辑栏标题：'+title.text;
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
      };
    });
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
  root.querySelector('#add').onclick=()=>{
    const name=clean(prompt('新等级名称')); if(name){GM_setValue('levels',[...levels(),name]); render();}
  };
  let forced=null;
  function restore(){
    if(!forced)return;
    const {element,previous}=forced;
    if(previous===null)element.removeAttribute('draggable'); else element.setAttribute('draggable',previous);
    forced=null;
  }
  window.addEventListener('pointerdown',e=>{
    restore();
    if(e.button!==0 || e.target===host || !(e.target instanceof HTMLElement))return;
    const element=e.target;
    if(element.closest('input,textarea,select') || element.isContentEditable)return;
    if(e.altKey || element.matches('img') || getComputedStyle(element).backgroundImage.startsWith('url(')){
      forced={element,previous:element.getAttribute('draggable')}; element.draggable=true;
    }
  },true);
  window.addEventListener('pointerup',restore,true);
  window.addEventListener('pointercancel',restore,true);
  window.addEventListener('dragstart',e=>{
    const element=e.target instanceof Element ? e.target : e.target?.parentElement;
    if(!e.isTrusted || !element || element===host || element.closest('input,textarea') || element.isContentEditable)return;
    moving=null; dragged=capture(element); open();
  },true);
  window.addEventListener('dragend',()=>{restore(); dragged=moving=null; clearMarker(panel); panel.querySelectorAll('.over').forEach(row=>row.classList.remove('over'));},true);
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
    for(const [index,name] of names.entries()){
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
