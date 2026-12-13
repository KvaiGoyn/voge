'use strict';
const legacyPage=location.hash.match(/^#bike\/([a-z0-9-]+)$/);
if(one('.exhibition')){
	if(legacyPage)location.replace('/voge/vehicle/model/'+legacyPage[1]+'/');
	if(location.hash==='#catalog')location.replace('/voge/vehicle/category/motocikly/');
	if(location.hash==='#compare')location.replace('/voge/compare/');
}
(()=>{
	const list=one('[data-list]');if(!list)return;
	const bikes=all('.vehicle',list);
	const field=ids('bike-query'),order=ids('bike-sort'),budget=ids('budget'),more=ids('filters-extra'),heading=one('.filter-toggle');
	const count=one('.filter-count'),test=ids('has-ride'),local=ids('has-stock');
	function apply(){
		const by=b=>Number(b.dataset.price),mode=order.value;
		const sorted=[...bikes].sort((a,b)=>mode==='up'?by(a)-by(b):mode==='down'?by(b)-by(a):mode==='name'?asText(one('h3',a)).localeCompare(asText(one('h3',b)),'ru',{numeric:true}):0);
		let n=0;
		sorted.forEach(item=>{
			item.hidden=!multiMatch(item.dataset.query,field.value)||(budget.value&&by(item)>Number(budget.value))||(local.checked&&!item.hasAttribute('data-in-stock'))||(test.checked&&!item.hasAttribute('data-test'));
			list.append(item);
			if(!item.hidden)n++;
		});
		count.textContent=ruCount(n,'модель','модели','моделей');
		one('[data-empty]').hidden=!!n;
		const active=[budget.value,local.checked,test.checked].filter(Boolean).length;
		one('span',heading).textContent=active?'Фильтры · '+active:'Фильтры';
		updateQuery({q:field.value,price:budget.value,sort:mode==='main'?'':mode,ride:test.checked?'1':'',available:local.checked?'1':''});
	}
	const params=urlParams();
	field.value=params.get('q')||'';
	budget.value=params.get('price')||'';if(!budget.value)budget.selectedIndex=0;
	order.value=params.get('sort')||'main';if(!order.value)order.selectedIndex=0;
	test.checked=params.get('ride')==='1';local.checked=params.get('available')==='1';
	heading.onclick=()=>{more.hidden=!more.hidden;heading.setAttribute('aria-expanded',String(!more.hidden));};
	if(budget.value||test.checked||local.checked)heading.click();
	els('[data-reset]',b=>b.onclick=()=>{
		field.value='';order.selectedIndex=budget.selectedIndex=0;
		test.checked=local.checked=false;apply();
	});
	field.addEventListener('input',apply);
	[order,budget,test,local].forEach(c=>c.addEventListener('change',apply));apply();
})();

(()=>{
	const panel=one('[data-model]');if(!panel)return;
	const palette=all('.paint-panel .swatch',panel),views=all('[data-view]',panel),thumb=one('.thumbnails',panel);
	const photo=ids('bike-photo'),full=one('.view-full',panel),desc=ids('paint-description');
	function display(src,alt){
		if(!photo){
			const link=one('.paint-photo',panel);
			if(link){link.dataset.zoom=src;link.dataset.caption=alt;}
			return;
		}
		photo.src=src;photo.alt=alt;
		full.dataset.zoom=src;full.dataset.caption=alt;
		if(!reduced.matches)photo.animate([{opacity:.55,transform:'translateX(-1%)'},{opacity:1,transform:'translateX(0)'}],{duration:320,easing:'ease-out'});
	}
	function setColor(c){
        updateQuery({color:c.dataset.swatch==='0'?'':c.dataset.swatch});
		palette.forEach(button=>button.setAttribute('aria-pressed',String(button===c)));
		ids('chosen-paint').textContent=c.dataset.color;
		if(desc)desc.textContent=c.dataset.descr;
		display(c.dataset.image,asText(one('.bike-name',panel))+', '+c.dataset.color);
		if(thumb){
            thumb.hidden=c!==palette[0];
			views.forEach((v,i)=>v.setAttribute('aria-pressed',String(i===0)));
		}
	}
	palette.forEach(c=>c.onclick=()=>setColor(c));
	views.forEach(v=>v.onclick=()=>{
		display(v.dataset.view,asText(one('.bike-name',panel))+' · '+v.getAttribute('aria-label'));
		views.forEach(b=>b.setAttribute('aria-pressed',String(b===v)));
	});
	swipe(one('.base-bike',panel),dir=>{
		if(thumb&&!thumb.hidden){
			const at=views.findIndex(v=>v.getAttribute('aria-pressed')==='true');
			views[(at+dir+views.length)%views.length].click();
		}else if(palette.length>1){
			const at=palette.findIndex(v=>v.getAttribute('aria-pressed')==='true');
			palette[(at+dir+palette.length)%palette.length].click();
		}
	});
	const variant=urlParams().get('color');
	if(variant&&palette[Number(variant)])setColor(palette[Number(variant)]);
})();
