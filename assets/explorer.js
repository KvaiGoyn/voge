/* A single WebGL document stays mounted across the presentation and detail views. */
'use strict';
(()=>{
	const d=ids('studio');if(!d)return;
	const gallery=typeof motorGallery!=='undefined'&&motorGallery?.canShow?motorGallery:null;
	const frame=one('.studio-frame',d),loader=one('.studio-load',d),note=one('[role=status]',d);
	const mount=ids('stage-mount'),config=one('[data-model="cu-625"]');
	const details=one('.stage-detail',d),buttons=all('.stage-tabs button',d);
	const cap=one('.display-bike',config||document);
	const primary=config&&one('[data-studio]',config),label=primary?.innerHTML;
	if(mount)mount.append(d);
	let iframe,timer,mode='',selected='',lastTone='black',clicked=null,cameFromInline=false;
	const send=(key,data={})=>iframe?.contentWindow?.postMessage({type:'voge:'+key,...data},location.origin);
	function chooseTone(color,sync=false){
		lastTone=color==='red'?'red':'black';
		els('[data-tone]',b=>b.setAttribute('aria-pressed',String(b.dataset.tone===lastTone)),d);
		send('paint',{color:lastTone});
		if(sync){
			if(gallery)gallery.fromViewer(lastTone);
			else if(config){
				const swatch=one('.paint-panel [data-swatch="'+(lastTone==='red'?1:0)+'"]',config);
				if(swatch&&swatch.getAttribute('aria-pressed')!=='true')swatch.click();
			}
			if(mode==='inline'&&config)updateQuery({color:lastTone==='red'?'1':''});
		}
	}
	function setDetail(id){
		const active=buttons.find(b=>b.dataset.focusNode===id);
		selected=active?id:'';
		details.hidden=!selected;
		els('[data-describe]',el=>el.hidden=el.dataset.describe!==selected,d);
		buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.focusNode===selected)));
		const bar=one('.stage-tabs',d);
		if(active&&active.offsetParent)bar.scrollTo({left:active.offsetLeft-bar.offsetLeft-bar.clientWidth/2+active.offsetWidth/2,behavior:reduced.matches?'auto':'smooth'});
		if(mode==='inline'&&config)updateQuery({mode:'3d',node:selected,color:lastTone==='red'?'1':''},true);
	}
	function discard(){
		clearTimeout(timer);iframe?.remove();iframe=null;
	}
	function fallback(){
		gallery?.failed();discard();
		if(mode==='cover'){
			d.removeAttribute('open');mode='';
		}else{
			note.textContent='Не удалось запустить 3D. В этом браузере можно посмотреть фотографии.';
			loader.hidden=false;one('a',loader).hidden=false;
		}
	}
	function attach(isCover){
		if(iframe)return;
		const shot=gallery?.snapshot();
		const query=new URLSearchParams({embed:mode==='inline'||isCover?'1':'0',guide:'1',paint:isCover?shot.paint:lastTone,node:isCover?'':selected});
		if(shot)query.set('light',shot.light?'1':'0');
		if(isCover){
			query.set('gallery','1');query.set('yaw',shot.view.yaw);query.set('pitch',shot.view.pitch);
		}
		iframe=document.createElement('iframe');
		if(isCover)iframe.dataset.view=JSON.stringify(shot.view);
		if(urlParams().has('audit'))query.set('audit','1');
		iframe.title='Интерактивная модель VOGE CU 625';
		iframe.allow='fullscreen';iframe.tabIndex=isCover?-1:0;
		iframe.src='/voge/assets/scene/viewer.html?'+query;
		iframe.onerror=fallback;frame.append(iframe);timer=setTimeout(fallback,65000);
	}
	function cover(){
		if(!gallery||mode&&mode!=='cover'||iframe&&mode==='cover')return;
		mode='cover';d.inert=true;d.classList.remove('inline-stage');d.classList.add('cover-stage');
		d.setAttribute('open','');loader.hidden=true;mount.hidden=false;
		if(!iframe)attach(true);
		else{
			iframe.tabIndex=-1;
			const shot=gallery.snapshot();send('gallery',{on:true,...shot});send('paint',{color:shot.paint});
		}
	}
	function switchLayout(inline){
		if(mount)mount.hidden=false;
		if(d.classList.contains('cover-stage')){d.removeAttribute('open');d.classList.remove('cover-stage');d.inert=false;}
		else if(d.open)d.close();
		mode=inline?'inline':'modal';d.classList.toggle('inline-stage',inline);
		if(iframe){iframe.tabIndex=0;send('embed',{embed:inline});}
		if(inline){
			if(!gallery&&cap&&config)cap.hidden=true;
			if(primary&&!gallery){primary.innerHTML=glyph('camera')+'Смотреть фото';primary.setAttribute('aria-label','Перейти к фото');}
			mount.hidden=false;d.show();
		}else d.showModal();
	}
	function launch(button,forceInline=false){
		const inline=!!mount&&(forceInline||button?.hasAttribute('data-open-here')||(button===primary&&!gallery));
		if(inline&&d.open&&mode==='inline'&&button===primary){d.close();return;}
		clicked=button;cameFromInline=false;
		const wasCover=mode==='cover';
		stopSound();gallery?.detail(inline);switchLayout(inline);
		const palette=button?.closest('.vehicle,.exhibit')||config;
		const tone=palette&&one('[aria-pressed=true][data-swatch]',palette);
		if(wasCover)send('gallery',{on:false,embed:inline,...gallery.snapshot()});
		chooseTone(tone?(tone.dataset.swatch==='1'?'red':'black'):gallery?.snapshot().paint||'black');
		const node=button?.dataset.node??(urlParams().get('node')||'');
		setDetail(node);
		if(inline&&!forceInline&&!gallery){
			const r=mount.getBoundingClientRect();
			if(r.top<0||r.top>innerHeight*.28||r.bottom>innerHeight+40)mount.scrollIntoView({block:'start',behavior:reduced.matches?'auto':'smooth'});
		}
		if(iframe?.classList.contains('ready')){if(!wasCover||selected)send('focus',{id:selected});return;}
		const img=one('img',loader);img.src=img.dataset.poster;
		loader.hidden=false;note.textContent='Загружаем 3D-модель…';one('a',loader).hidden=true;
		attach(false);
	}
	function shut(){
		if(mode==='modal'&&mount&&cameFromInline){cameFromInline=false;switchLayout(true);setDetail(selected);return;}
		d.close();
	}
	window.addEventListener('message',ev=>{
		if(!iframe||ev.source!==iframe.contentWindow||ev.origin!==location.origin)return;
		if(ev.data==='close'&&mode!=='cover'){shut();return;}
		if(ev.data==='ready'){
			clearTimeout(timer);
			if(mode==='cover'){
				const shot=gallery.snapshot();
				send('gallery',{on:true,...shot});send('paint',{color:shot.paint});
			}else{
				if(gallery)send('gallery',{on:false,embed:mode==='inline',...gallery.snapshot()});
				send('paint',{color:lastTone});
				if(selected)send('focus',{id:selected});
			}
			iframe.classList.add('ready');loader.hidden=true;
			gallery?.ready();
		}
		if(ev.data==='failed')fallback();
		if(ev.data?.type==='voge:node'&&mode!=='cover')setDetail(ev.data.id);
	});
	document.addEventListener('click',ev=>{
		const b=ev.target.closest('[data-studio]');
		if(b){ev.preventDefault();launch(b);return;}
		const c=ev.target.closest('.paint-panel [data-swatch]');
		if(c){
			const color=c.dataset.swatch==='1'?'red':'black';
			if(gallery&&gallery.snapshot().paint!==color)gallery.fromViewer(color);
			if(d.open&&mode!=='cover')chooseTone(color);
		}
	});
	els('[data-tone]',b=>b.onclick=()=>chooseTone(b.dataset.tone,true),d);
	els('[data-focus-node]',b=>b.onclick=()=>{setDetail(b.dataset.focusNode);send('focus',{id:selected});},d);
	one('[data-enlarge]',d).onclick=()=>{cameFromInline=true;switchLayout(false);};
	d.addEventListener('close',()=>{
		if(d.open)return;
		stopSound();mode='';
		if(mount){
			if(cap&&config)cap.hidden=false;
			if(primary&&!gallery){primary.innerHTML=label;primary.setAttribute('aria-label','Смотреть CU 625 в 3D');}
			if(!gallery)mount.hidden=true;
			if(config)updateQuery({mode:'',node:'',color:lastTone==='red'?'1':''},urlParams().has('mode'));
		}
		if(gallery){
			if(iframe)cover();
			gallery.restore();
		}else discard();
		if(location.hash==='#3d')history.replaceState(null,'',location.pathname+location.search);
		if(clicked?.isConnected)clicked.focus({preventScroll:true});
	});
	if(mount&&'IntersectionObserver' in window)new IntersectionObserver(items=>{
		if(mode==='inline'&&!items[0].isIntersecting)send('suspend');
	},{rootMargin:'90px'}).observe(mount);
	const route=()=>{if(location.hash==='#3d'||(mount&&urlParams().get('mode')==='3d'))launch(null,!!mount&&(!gallery||gallery.isProduct));};
	window.addEventListener('hashchange',route);
	gallery?.connect(send,cover);
	route();
})();
