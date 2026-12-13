'use strict';
const one=(selector,root=document)=>root.querySelector(selector);
const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
const els=(selector,action,root=document)=>all(selector,root).forEach(action);
const glyph=id=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="/voge/assets/icons.svg#${id}"></use></svg>`;
const escapeHTML=value=>String(value??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
const normalize=s=>String(s??'').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^a-zа-я0-9]/gi,'');
const asText=el=>el?.textContent.trim()||'';
const cash=price=>price?new Intl.NumberFormat('ru-RU',{useGrouping:'always',maximumFractionDigits:2}).format(price)+' ₽':'По запросу';
const ids=s=>document.getElementById(s);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ruCount=(n,a,b,c)=>n+' '+(n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c);
const urlParams=()=>new URLSearchParams(location.search);
function updateQuery(params,changeHash=false){
	const url=new URL(location.href);
	Object.entries(params).forEach(([key,value])=>value?url.searchParams.set(key,value):url.searchParams.delete(key));
	if(changeHash)url.hash='';
	history.replaceState(history.state,'',url);
}
function downloadURL(url,filename){
	const a=document.createElement('a');a.href=url;a.download=filename;
	document.body.append(a);a.click();a.remove();
}
function multiMatch(hay,needle){
	const normal=normalize(hay);return String(needle).trim().split(/\s+/).map(normalize).filter(Boolean).every(s=>normal.includes(s));
}
async function loadJSON(file){
	const response=await fetch('/voge/assets/data/'+file+'.json');
	if(!response.ok)throw Error('Не удалось загрузить данные');
	return response.json();
}
let feedbackHandle;
function notify(text,href,label){
	const feedback=one('.feedback');
	feedback.replaceChildren(document.createTextNode(text));
	if(href){const a=document.createElement('a');a.href=href;a.textContent=label;feedback.append(a);}
	feedback.hidden=false;
	clearTimeout(feedbackHandle);feedbackHandle=setTimeout(()=>feedback.hidden=true,3800);
}
function swipe(el,cb){
	if(!el)return;
	let start;
	el.addEventListener('touchstart',ev=>{
		if(ev.touches.length!==1||ev.target.closest('button,input,select,.rail,.enlarged,.no-swipe')){start=null;return;}
		const t=ev.touches[0];start=[t.clientX,t.clientY];
	},{passive:true});
	el.addEventListener('touchend',ev=>{
		if(!start)return;
		const t=ev.changedTouches[0],dx=t.clientX-start[0],dy=t.clientY-start[1];
		start=null;
		if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.6)cb(dx>0?-1:1);
	},{passive:true});
	el.addEventListener('touchcancel',()=>start=null,{passive:true});
}
function showPanel(d){
	const active=one('.drop[open]');
	if(active)active.open=false;
	if(!d.open)d.showModal();
}
els('[data-close]',b=>b.addEventListener('click',()=>b.closest('dialog').close()));
els('dialog',d=>d.addEventListener('click',ev=>{
	if(ev.target!==d)return;
	const r=d.getBoundingClientRect();
	if(ev.clientY<r.top||ev.clientY>r.bottom||ev.clientX<r.left||ev.clientX>r.right)d.close();
}));
document.addEventListener('click',ev=>els('.drop[open]',d=>{if(!d.contains(ev.target))d.open=false;}));
document.addEventListener('keydown',ev=>{
	if(ev.key==='Escape'){const d=one('.drop[open]');if(d){d.open=false;one('summary',d).focus();}}
});
document.addEventListener('focusin',ev=>els('.drop[open]',d=>{if(!d.contains(ev.target))d.open=false;}));
one('[data-menu]').addEventListener('click',()=>showPanel(ids('navigation')));
window.addEventListener('pageshow',ev=>{
	if(ev.persisted){els('dialog[open]:not(.cover-stage)',d=>d.close());els('.drop[open]',d=>d.open=false);}
});


let activeSound=null,context=null;
function stopSound(){
	if(!activeSound)return;
	const {sound,button,src}=activeSound;
	activeSound=null;
	sound.pause();if(sound.readyState)sound.currentTime=0;
	src?.disconnect();
	button.setAttribute('aria-pressed','false');
	const label=one('.listen-name',button);if(label)label.textContent='Звук мотора';
	els('.wave i',b=>b.style.removeProperty('height'),button);
}
async function toggleSound(button){
	const same=activeSound?.button===button;
	stopSound();if(same)return;
	const sound=new Audio(button.dataset.sound);
	const job={sound,button};activeSound=job;
	sound.onended=()=>{if(activeSound===job)stopSound();};
	button.setAttribute('aria-pressed','true');
	const label=one('.listen-name',button);if(label)label.textContent='Остановить';
	if(window.AudioContext&&!reduced.matches){
		try{
			context=context||new AudioContext();
			context.resume();
			const node=context.createMediaElementSource(sound),analyser=context.createAnalyser();
			analyser.fftSize=1024;analyser.smoothingTimeConstant=.73;
			node.connect(analyser);analyser.connect(context.destination);job.src=node;
			const data=new Uint8Array(analyser.frequencyBinCount),bars=all('.wave i',button);
			const paint=()=>{
				if(activeSound!==job)return;
				analyser.getByteFrequencyData(data);
				bars.forEach((b,i)=>b.style.height=(9+91*data[Math.round(i*i*.36)+1]/255)+'%');
				requestAnimationFrame(paint);
			};
			paint();
		}catch{/* Native playback remains available on browsers without Web Audio. */}
	}
	try{await sound.play();}
	catch(err){if(activeSound===job){stopSound();notify('Запись недоступна. Попробуйте ещё раз.');}}
}
window.addEventListener('pagehide',stopSound);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound();});
document.addEventListener('click',ev=>{
	const b=ev.target.closest('[data-sound]');if(b)toggleSound(b);
	const c=ev.target.closest('.vehicle [data-swatch]');
	if(c){
		const box=c.closest('.vehicle'),pic=one('.vehicle-pic img',box);
		els('.vehicle-pic,.vehicle-foot h3 a',link=>{
			const url=new URL(link.href);
			url.searchParams.set('color',c.dataset.swatch);link.href=url.pathname+url.search+url.hash;
		},box);
		pic.src=c.dataset.image;pic.alt=asText(one('h3',box))+', '+c.dataset.color;
		els('.swatch',a=>a.setAttribute('aria-pressed',String(a===c)),box);
	}
});

/* Search uses only the local index. */
(()=>{
	const panel=ids('search-panel'),field=ids('global-query'),results=ids('search-results');
	let records;
	function draw(){
		const query=field.value.trim(),data=records||[];
		let entries=!query?data.filter(r=>['/voge/vehicle/model/cu-625/','/voge/catalog/','/voge/dealers/','/voge/parts/','/voge/page/test-drajv/','/voge/compare/'].includes(r[0])):data.filter(([url,name,cat,img,tags])=>multiMatch([name,cat,tags].join(' '),query)).sort((a,b)=>Number(normalize(b[1]).includes(normalize(query)))-Number(normalize(a[1]).includes(normalize(query))));
		const html=entries.slice(0,30).map(([url,name,cat,img])=>`<a href="${escapeHTML(url)}">${img?`<img loading="lazy" src="${escapeHTML(img)}" alt="">`:''}<span>${escapeHTML(name)}<small>${escapeHTML(cat)}</small></span>${glyph('arrow')}</a>`);
		if(query)html.unshift(`<a class="to-parts" href="/voge/parts/?part_search=${encodeURIComponent(query)}">${glyph('find')}<span>Поиск в запчастях<small>${escapeHTML(query)}</small></span>${glyph('arrow')}</a>`);
		if(query&&!entries.length)html.push('<p class="muted">В моделях, статьях и адресах совпадений нет.</p>');
		results.innerHTML=html.join('');
	}
	async function open(){
		showPanel(panel);field.focus();field.select();
		if(!records){
			results.textContent='Загружаем каталог…';
			try{records=await loadJSON('search');}
			catch{results.textContent='Каталог недоступен. Проверьте соединение и откройте поиск ещё раз.';return;}
		}
		draw();
	}
	one('[data-global-search]').addEventListener('click',open);
	field.addEventListener('input',()=>{if(records)draw();});
	field.addEventListener('keydown',ev=>{
		if(ev.key==='Enter'&&field.value.trim())(one('a:not(.to-parts)',results)||one('a',results))?.click();
	});
	document.addEventListener('keydown',ev=>{
		if(ev.key==='/'&&!ev.metaKey&&!ev.ctrlKey&&!one('dialog[open]:not(.cover-stage)')&&!ev.target.closest('input,textarea,select,[contenteditable]')){
			ev.preventDefault();open();
		}
	});
})();
/* Photo galleries. The same viewer also serves diagrams and part images. */
(()=>{
	const d=ids('zoom'),stage=one('.zoom-stage',d),image=one('#zoom-image',d),label=one('.zoom-bar p',d);
	let images=[],index=0;
	function show(step){
		index=(index+step+images.length)%images.length;
		const el=images[index];
		stage.classList.remove('enlarged');
		stage.classList.toggle('white',el.dataset.white==='true');
		image.src=el.dataset.zoom||el.href||one('img',el).src;
		image.alt=el.dataset.caption||one('img',el)?.alt||'';
		label.textContent=(images.length>1?`${index+1} / ${images.length}${image.alt?' · ':''}`:'')+image.alt;
		els('[data-image-step]',b=>b.hidden=images.length<2,d);
	}
	document.addEventListener('click',ev=>{
		const b=ev.target.closest('[data-zoom]');if(!b)return;
		ev.preventDefault();
		const set=b.closest('[data-photos]');
		images=set?all('[data-zoom]',set).filter(i=>!i.closest('[hidden]')):[b];index=Math.max(0,images.indexOf(b));
		show(0);showPanel(d);
	});
	els('[data-image-step]',b=>b.onclick=()=>show(Number(b.dataset.imageStep)));
	d.addEventListener('keydown',ev=>{
		if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){ev.preventDefault();show(ev.key==='ArrowLeft'?-1:1);}
	});
	swipe(stage,delta=>show(delta));
	image.onclick=ev=>{
		const x=ev.offsetX/image.clientWidth,y=ev.offsetY/image.clientHeight;
		stage.classList.toggle('enlarged');
		if(stage.classList.contains('enlarged')){
			stage.scrollLeft=x*image.clientWidth-stage.clientWidth*.5;
			stage.scrollTop=y*image.clientHeight-stage.clientHeight*.5;
		}
	};
	d.onclose=()=>{image.removeAttribute('src');images=[];};
})();
els('[data-reel]',container=>{
	const track=one('.reel-track',container),images=all('.frame',track);
	function refresh(){
		const at=images.findIndex(x=>x.offsetLeft+0.5*x.offsetWidth>=track.scrollLeft+track.offsetLeft);
		const prev=one('[data-step="-1"]',container),next=one('[data-step="1"]',container);
		if(!prev||!next)return;
		prev.disabled=track.scrollLeft<5;
		next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-8;
		one('.reel-controls',container).hidden=track.clientWidth>=track.scrollWidth-3;
	}
	els('[data-step]',b=>b.onclick=()=>{
		const dist=images[1]?images[1].offsetLeft-images[0].offsetLeft:track.clientWidth;
		track.scrollBy({left:dist*Number(b.dataset.step),behavior:reduced.matches?'auto':'smooth'});
	},container);
	track.addEventListener('scroll',refresh,{passive:true});new ResizeObserver(refresh).observe(track);refresh();
});
els('[data-video]',b=>b.onclick=()=>{
	const iframe=document.createElement('iframe');
	iframe.src=b.dataset.video;iframe.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
	iframe.title=b.dataset.label||'Видео о технике';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';
	b.replaceWith(iframe);iframe.focus();
});

/* Only a selection of public SKUs and quantities is stored by this site. */
const basket=(()=>{
	const key='voge-parts-selection:v1';
	let transient=null;
	function read(){
		if(transient)return transient;
		try{
			const value=JSON.parse(localStorage.getItem(key)||'[]');
			return Array.isArray(value)?value.filter(r=>r&&typeof r.code==='string'&&typeof r.name==='string'&&Number.isInteger(r.qty)&&r.qty>=1&&r.qty<=999&&/^\/voge\/parts\/[a-zA-Z0-9._/%?=&-]+$/.test(r.url)):[];
		}catch{return [];}
	}
	function badge(){
		const cart=read(),qty=cart.reduce((sum,r)=>sum+r.qty,0);
		els('[data-count]',b=>{b.textContent=String(qty);b.hidden=qty===0;});
		els('[data-add-part]',b=>{
			const code=b.closest('[data-sku]').dataset.sku;
			const line=cart.find(x=>x.code===code);
			b.classList.toggle('chosen',!!line);
			b.innerHTML=line?glyph('check')+'<span>'+line.qty+' шт.</span>':glyph('plus')+'<span>В корзину</span>';
			b.title=line?'Добавить ещё одну деталь':'Добавить в корзину';
		});
	}
	function save(value){
		try{localStorage.setItem(key,JSON.stringify(value));transient=null;}
		catch{transient=value;notify('Браузер заблокировал сохранение. Скопируйте список перед выходом.');}
		badge();
		document.dispatchEvent(new CustomEvent('selectionchange:voge'));
	}
	function change(code,qty){
		const items=read();
		const item=items.find(r=>r.code===code);
		if(item){item.qty=Math.min(999,Math.max(0,Math.trunc(qty)));save(items.filter(row=>row.qty));}
	}
	function add(entry){
		const items=read(),line=items.find(r=>r.code===entry.code);
		if(line)line.qty=Math.min(999,line.qty+1);
		else items.push({...entry,qty:1});
		save(items);
	}
	window.addEventListener('storage',e=>{if(e.key===key||!e.key){badge();document.dispatchEvent(new CustomEvent('selectionchange:voge'));}});
	window.addEventListener('pageshow',badge);
	badge();return {read,save,change,add,badge};
})();
async function copyText(content,done='Скопировано'){
	try{
		await navigator.clipboard.writeText(content);
		notify(done);
	}catch{
		const t=document.createElement('textarea');t.value=content;
		t.style.cssText='position:fixed;left:2px;bottom:2px;width:1px;height:1px;';
		document.body.append(t);t.focus();t.select();
		let ok=false;try{ok=document.execCommand('copy');}catch{}
		t.remove();
		if(ok)notify(done);
		else window.prompt('Выделите и скопируйте текст',content);
	}
}
