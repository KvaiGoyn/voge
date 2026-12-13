'use strict';
function dealerMap(el,onSelect){
	const canvas=one('.map-layer',el),image=one('.map-terrain',el),pins=one('.map-pins',el);
	const popup=one('.spot-card',el),zoomIn=one('[data-inc]',el),zoomOut=one('[data-dec]',el);
	let rows=[],k=1,tx=0,ty=0,w=0,h=0,base=1,active=null;
	const point=r=>[(Number(r.dataset.lon)-15)*12,(72-Number(r.dataset.lat))*20];
	const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
	const loc=r=>{const [x,y]=point(r);return [tx+k*x,ty+k*y];};
	function frame(data=rows){
		w=el.clientWidth;h=el.clientHeight;if(!w||!h)return;
		base=Math.min(w/1200,h/760);
		const pts=data.length?data.map(point):[[0,0],[1200,760]];
		const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);
		const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),end=Math.max(...ys);
		k=clamp(Math.min((w-97)/(right-left||1),(h-148)/(end-top||1)),base,base*10);
		tx=w*.5-k*(left+right)*.5;ty=h*.5-k*(top+end)*.5;
		update();
	}
	function zoom(factor,x=w*.5,y=h*.5){
		const next=clamp(k*factor,base,base*20);
		tx=x-(x-tx)*next/k;ty=y-(y-ty)*next/k;k=next;
		update();
	}
	function update(){
		if(!w||!h)return;
		const inside=(offset,window,extent)=>extent>window?clamp(offset,window-extent,0):(window-extent)/2;
		tx=inside(tx,w,k*1200);ty=inside(ty,h,k*760);
		image.style.transform=`translate(${tx}px,${ty}px) scale(${k})`;
		zoomOut.disabled=k<=base*1.001;zoomIn.disabled=k>=base*19.99;
		const bunches=[];
		for(const r of rows){
			const [x,y]=loc(r);if(x<-24||y<-24||x>w+24||y>h+24)continue;
			const group=bunches.find(g=>Math.hypot(g.x-x,g.y-y)<44);
			if(group)group.stores.push(r);
			else bunches.push({x,y,stores:[r]});
		}
		pins.replaceChildren();
		const names=[];
		bunches.forEach(({x,y,stores})=>{
			const cities=[...new Set(stores.map(r=>r.dataset.city))];
			const first=stores[0];
			const b=document.createElement('button');b.type='button';
			b.className='map-point'+(stores.length>1?' multiple':'')+(stores.includes(active)?' active':'');
			b.style.left=x+'px';b.style.top=y+'px';
			b.title=stores.length>1?cities.join(', ')+' · '+stores.length:asText(one('h3',first));
			b.setAttribute('aria-label',b.title);
			b.innerHTML=stores.length>1?String(stores.length):glyph('pin');
			b.addEventListener('click',()=>{
				if(cities.length>1&&k<base*18){frame(stores);if(k<base*2)zoom(2,x,y);return;}
				const index=stores.findIndex(r=>r===active);
				const next=stores[(index+1)%stores.length];
				onSelect(next);focus(next,false);
			});
			pins.append(b);
			if(x>55&&x<w-65&&y<h-54&&names.every(a=>Math.abs(a.x-x)>102||Math.abs(a.y-y)>31)&&!bunches.some(q=>q.stores!==stores&&Math.abs(q.x-x)<56&&q.y>y&&q.y-y<53)){
				const text=document.createElement('span');text.className='point-label';
				text.style.left=x+'px';text.style.top=y+'px';text.textContent=first.dataset.city;
				names.push({x,y});pins.append(text);
			}
		});
	}
	function focus(r,move=true){
		active=r;
		if(move){
			const [x,y]=point(r);
			k=Math.max(k,base*5);tx=w*.63-k*x;ty=h*.58-k*y;
		}
		update();
		const temp=one('.store-body',r).cloneNode(true);
		one('.show-point',temp)?.remove();
		temp.classList.add('store');
		one('[data-spot]',popup).replaceChildren(temp);popup.hidden=false;
	}
	function close(){active=null;popup.hidden=true;update();}
	one('.dismiss',el).onclick=close;
	zoomIn.onclick=()=>zoom(1.55);zoomOut.onclick=()=>zoom(1/1.55);
	one('[data-fit]',el).onclick=()=>{close();frame();};
	canvas.addEventListener('wheel',e=>{
		if(!e.ctrlKey&&!e.metaKey)return;
		e.preventDefault();const rect=canvas.getBoundingClientRect();
		zoom(e.deltaY<0?1.18:.85,e.clientX-rect.x,e.clientY-rect.y);
	},{passive:false});
	let drag=null;
	canvas.addEventListener('pointerdown',e=>{
		if(e.target.closest('button'))return;
		drag=[e.clientX-tx,e.clientY-ty];canvas.setPointerCapture(e.pointerId);canvas.classList.add('drag');
	});
	canvas.addEventListener('pointermove',e=>{
		if(!drag)return;
		tx=e.clientX-drag[0];ty=e.clientY-drag[1];update();
	});
	canvas.addEventListener('lostpointercapture',()=>{drag=null;canvas.classList.remove('drag');});
	new ResizeObserver(()=>frame()).observe(el);
	return {focus,frame,set(rowsIn){rows=rowsIn;close();frame();}};
}
(()=>{
	const layout=one('.locations'),cards=all('.addresses .store',layout);
	const field=ids('city-search'),filter=ids('brand'),model=ids('select-model');
	const canvas=one('.map-canvas'),panel=one('.addresses'),showMap=one('.view-map');
	const test=layout.dataset.mode==='test';
	const near=one('.near'),note=one('.avail-note');
	const params=urlParams();
	const map=canvas&&dealerMap(canvas,selectStore);
	let coords=null;
	function reveal(open){
		if(!canvas)return;
		canvas.classList.toggle('revealed',open);
		showMap.innerHTML=open?glyph('list')+'Список':glyph('pin')+'Карта';
		showMap.setAttribute('aria-expanded',String(open));
		if(open)map.frame();
	}
	function selectStore(r){
		cards.forEach(i=>i.classList.toggle('selected',r===i));
		panel.scrollTop=r.offsetTop-panel.offsetTop;
		updateQuery({id:r.dataset.store});
	}
	function focus(r){
		selectStore(r);reveal(true);
		if(canvas){
			map.focus(r);
			if(innerWidth<=760)canvas.scrollIntoView({block:'start',behavior:reduced.matches?'auto':'smooth'});
		}
	}
	function distance(r){
		if(!coords)return 0;
		const rad=a=>a*Math.PI/180;
		const p=rad(coords.latitude),q=rad(+r.dataset.lat);
		const y=Math.sin((p-q)/2),x=Math.sin(rad(coords.longitude-r.dataset.lon)/2);
		return 12742*Math.asin(Math.sqrt(y*y+Math.cos(p)*Math.cos(q)*x*x));
	}
	function refresh(){
		const choice=model.selectedOptions[0],m=model.value,brand=filter.value;
		const modelBrand=choice?.dataset.brand,missing=m&&!test&&choice?.dataset.stock==='0';
		note.hidden=!m;
		if(m){
			const line=missing?'Салоны пока не указали наличие. Показываем дилеров марки.':test?'Здесь можно уточнить время тест-драйва.':'Наличие по данным дилеров. Уточните цвет и комплектацию перед визитом.';
			note.innerHTML=`<a href="/voge/vehicle/model/${encodeURIComponent(m)}/">${escapeHTML(choice.textContent)}</a> · ${line} ${test?'':'<button type="button" data-clear-model>Все модели</button>'}`;
			const clear=one('[data-clear-model]',note);if(clear)clear.onclick=()=>{model.selectedIndex=0;refresh();};
		}
		const sorted=coords?[...cards].sort((a,b)=>distance(a)-distance(b)):cards;
		const visible=[];
		sorted.forEach(row=>{
			const d=row.dataset;
			const keyword=multiMatch([d.city,asText(one('h3',row)),asText(one('address',row))].join(' '),field.value);
			const good=!brand||d.brand===brand||d.brand==='all';
			const check=m?(missing?d.brand==='all'||d.brand===modelBrand:d.models.split(' ').includes(m)):true;
			row.hidden=!(keyword&&good&&check);
			row.classList.remove('selected');
			if(!row.hidden)visible.push(row);
			if(coords)one('.distance',row).textContent=Math.round(distance(row)*10)/10+' км';
			else one('.distance',row).textContent='';
			panel.append(row);
			if(test)els('.ride-bike',v=>{v.classList.toggle('highlight',v.dataset.slug===m);},row);
			const offer=one('.ask-offer',row);
			if(offer){
				const name=asText(one('h3',row));
				const details=m?choice.textContent:'технику';
				const subject='Предложение на '+details;
				offer.href='mailto:voge@pik-td.ru?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent('Здравствуйте!\nПодскажите, пожалуйста, цену, комплектацию и срок поставки на '+details+'.\nИнтересует салон '+name+', '+asText(one('address',row))+'.\n\nСпасибо!');
			}
		});
		if(map)map.set(visible);
		panel.scrollTop=0;
		one('.match',layout).textContent=ruCount(visible.length,'салон','салона','салонов');
		one('[data-empty]',layout).hidden=visible.length>0;
		near.setAttribute('aria-pressed',String(!!coords));
		updateQuery({city:field.value,model:m,brand,id:''});
	}
	function reset(){
		field.value='';filter.selectedIndex=model.selectedIndex=0;coords=null;refresh();
	}
	field.value=params.get('city')||params.get('q')||'';
	filter.value=params.get('brand')||'';if(!filter.value)filter.selectedIndex=0;
	model.value=params.get('model')||'';if(!model.value)model.selectedIndex=0;
	field.addEventListener('input',refresh);
	filter.onchange=()=>{
		if(filter.value&&model.value&&model.selectedOptions[0].dataset.brand!==filter.value)model.selectedIndex=0;
		refresh();
	};
	model.onchange=()=>{
		if(model.value)filter.selectedIndex=0;
		refresh();
	};
	if(showMap)showMap.onclick=()=>reveal(!canvas.classList.contains('revealed'));
	els('.addresses .show-point',b=>b.onclick=()=>focus(b.closest('[data-store]')));
	els('[data-reset]',b=>b.onclick=reset,layout);
	near.onclick=()=>{
		if(coords){coords=null;refresh();return;}
		if(!navigator.geolocation||!window.isSecureContext){
			notify('Для геопозиции нужен HTTPS. Введите город в поиске.');field.focus();return;
		}
		near.disabled=true;
		navigator.geolocation.getCurrentPosition(pos=>{
			near.disabled=false;coords=pos.coords;field.value='';refresh();
		},()=>{near.disabled=false;notify('Геопозиция недоступна. Укажите город в поиске.');field.focus();},{timeout:8000,maximumAge:300000});
	};
	refresh();
	const id=params.get('id');const first=cards.find(r=>id===r.dataset.store&&!r.hidden);
	if(first)requestAnimationFrame(()=>focus(first));
})();
