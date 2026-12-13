/* Part finder. The full occurrence index is downloaded only on the first query. */
'use strict';
(()=>{
	const form=one('.part-query');if(!form)return;
	const box=one('.lookup-results'),field=ids('part-search'),directory=one('[data-directory]');
	const counter=ids('query-count'),list=ids('hits'),more=one('[data-next-hits]');
	const scope=form.dataset.scope;
	const slugs=scope.startsWith('/')?new Set(all('.part-bike h3 a').map(a=>a.pathname.split('/')[4])):null;
	const active=one('.part-tabs [aria-current]');
	if(active)active.parentElement.scrollLeft=Math.max(0,active.offsetLeft-active.parentElement.offsetLeft-16);
	let job,catalog,results=[],timer,count=0,revision=0;
	const h=escapeHTML;
	async function index(){
		if(catalog)return catalog;
		if(!job)job=loadJSON('parts');
		let parsed;
		try{parsed=await job;}catch(e){job=null;throw e;}
		if(catalog)return catalog;
		const schemes=parsed.schemes.map(([url,label,model,slug,group])=>({
			url,model,label,group,slug,tag:normalize(model+' '+slug),name:normalize(label),
			valid:!scope||(slugs?slugs.has(slug):scope===slug)
		}));
		const lines=parsed.entries.filter(r=>schemes[r[0]].valid).map(([id,code,name,pos,price])=>({
			parent:schemes[id],code,name,pos,price,sku:normalize(code),key:normalize(name)
		}));
		catalog={schemes:schemes.filter(s=>s.valid),lines};
		return catalog;
	}
	function renderMore(){
		let html='';
		for(const entry of results.slice(count,count+24)){
			const {parent,code,pos,name,price}=entry;
			const url=parent.url+(code?(parent.url.includes('?')?'&':'?')+'highlight='+encodeURIComponent(code):'');
			html+=`<a href="${h(url)}" class="lookup-link"><div><small>${h(parent.model)}${code?' · '+h(parent.label):parent.group?' · '+h(parent.group):''}</small>
				<strong>${h(name||parent.label)}</strong>${code?`<span>${h(code)}${pos?' · поз. '+h(pos):''}</span>`:''}</div>
				<span>${code?h(cash(price)):parent.root?'Все узлы':'Схема'}</span>${glyph('arrow')}</a>`;
		}
		list.insertAdjacentHTML('beforeend',html);count+=24;more.hidden=count>=results.length;
	}
	function reset(){
		revision++;clearTimeout(timer);field.value='';box.hidden=true;directory.hidden=false;
		updateQuery({part_search:''});list.replaceChildren();field.focus({preventScroll:true});
	}
	async function search(){
		clearTimeout(timer);
		const query=field.value.trim(),collapsed=normalize(query),version=++revision;
		box.hidden=!collapsed;directory.hidden=!!collapsed;updateQuery({part_search:collapsed?query:''});
		more.hidden=true;
		if(!collapsed)return;
		counter.textContent='Ищем в каталоге…';list.replaceChildren();
		let data;
		try{data=await index();}
		catch{if(version===revision)counter.textContent='Не удалось загрузить каталог. Нажмите «Найти» ещё раз.';return;}
		if(version!==revision)return;
		const words=query.split(/\s+/).map(normalize).filter(Boolean);
		const direct=[],similar=[],matches=[],sections=[],top=[],unique=new Set();
		for(const s of data.schemes){
			if(s.slug&&scope!==s.slug&&!unique.has(s.slug)&&s.tag.includes(collapsed)){
				top.push({parent:{label:s.model,model:'Запчасти',url:'/voge/parts/model/'+s.slug+'/diagrams/',root:true}});unique.add(s.slug);
			}
			if(s.name.includes(collapsed)||words.every(w=>s.tag.includes(w)||s.name.includes(w))&&words.some(w=>s.name.includes(w)))sections.push({parent:s});
		}
		for(const r of data.lines){
			if(r.sku===collapsed)direct.push(r);
			else if(r.sku.includes(collapsed))similar.push(r);
			else if(r.key.includes(collapsed)||words.every(w=>r.key.includes(w)||r.sku.includes(w)||r.parent.tag.includes(w)||r.parent.name.includes(w))&&words.some(w=>r.key.includes(w)||r.sku.includes(w)))matches.push(r);
		}
		results=[...direct,...top,...sections,...similar,...matches];count=0;
		counter.textContent=results.length?ruCount(results.length,'результат','результата','результатов'):'По вашему запросу ничего не найдено';
		if(!results.length){
			list.innerHTML=`<p class="muted">Проверьте артикул или введите часть названия.</p>${scope?`<a class="text-link" href="/voge/parts/?part_search=${encodeURIComponent(query)}">Поиск по всем моделям${glyph('arrow')}</a>`:''}`;
		}else renderMore();
	}
	field.addEventListener('input',()=>{
		clearTimeout(timer);revision++;timer=setTimeout(search,field.value.trim().length<2?300:155);
	});
	form.onsubmit=ev=>{ev.preventDefault();search();field.blur();};
	more.onclick=()=>{const last=list.lastElementChild;renderMore();last?.nextElementSibling?.focus({preventScroll:true});};
	one('[data-remove-filter]').onclick=reset;
	if(urlParams().has('part_search')){field.value=urlParams().get('part_search');search();}
})();

(()=>{
	const table=ids('part-table');if(!table)return;
	const scheme=ids('jump'),field=ids('local-part'),lines=all('.part-line',table);
	const count=ids('listed'),empty=one('[data-empty]',table),target=urlParams().get('highlight');
	if(scheme)scheme.onchange=()=>{location.assign(scheme.value);};
	function filter(){
		const query=field.value.trim();
		let n=0;
		for(const line of lines){
			const {pos,sku,name}=line.dataset;
			const ok=!query||pos===query||multiMatch(sku+' '+name,query);
			line.hidden=!ok;if(ok)n++;
		}
		count.textContent=ruCount(n,'позиция','позиции','позиций');
		empty.hidden=n>0||!query;
	}
	field.oninput=filter;
	one('[data-reset]',table).onclick=()=>{field.value='';filter();field.focus();};
	if(target){
		const found=lines.filter(el=>el.dataset.sku===target);
		found.forEach(el=>el.classList.add('part-marked'));
		if(found.length)requestAnimationFrame(()=>found[0].scrollIntoView({block:'center',behavior:'instant'}));
	}
	table.addEventListener('click',ev=>{
		const button=ev.target.closest('button');
		const line=button?.closest('.part-line');if(!line)return;
		const {sku:code,name,price}=line.dataset;
		if(button.hasAttribute('data-copy-sku'))return copyText(code,'Артикул скопирован');
		if(!button.hasAttribute('data-add-part'))return;
		if(basket.read().some(x=>x.code===code&&x.qty>=999)){notify('Максимум 999 штук одного артикула');return;}
		basket.add({code,name,price:price?Number(price):null,url:table.dataset.section,model:table.dataset.parent,photo:one('.part-photo',line)?.getAttribute('href')||''});
		notify('Добавлено в корзину','/voge/order/','Перейти');
	});
})();

(()=>{
	const order=ids('order');if(!order)return;
	const h=escapeHTML,holder=one('.cart-items'),undo=ids('undo-part');
	let removed,contents='';
	function draw(){
		const cart=basket.read();order.hidden=!cart.length;ids('cart-empty').hidden=!!cart.length;
		holder.innerHTML=cart.map(r=>{
			const price=Number.isFinite(r.price)&&r.price>0?r.price:null;
			const link=r.url+(r.url.includes('?')?'&':'?')+'highlight='+encodeURIComponent(r.code);
			const photo=/^\/voge\/assets\/media\/[0-9a-f]{2}\/[a-z0-9]+\.(?:webp|jpg|png)$/.test(r.photo)?`<img src="${h(r.photo)}" alt="">`:glyph('list');
			return `<article class="cart-row" data-sku="${h(r.code)}">
				<a href="${h(link)}" class="cart-photo" aria-label="Открыть в каталоге">${photo}</a>
				<div class="cart-label"><span>${h(r.model)}</span><h3><a href="${h(link)}">${h(r.name)}</a></h3>
					<small>${h(r.code)}${price?' · '+cash(price)+' за шт.':''}</small></div>
				<div class="cart-qty"><button data-adjust="-1" aria-label="Уменьшить количество" ${r.qty===1?'disabled':''}>${glyph('minus')}</button>
				<input type="number" min="1" max="999" step="1" inputmode="numeric" value="${r.qty}" aria-label="Количество ${h(r.code)}">
				<button data-adjust="1" aria-label="Увеличить количество" ${r.qty>=999?'disabled':''}>${glyph('plus')}</button></div>
				<strong class="cart-subtotal">${cash(price?r.qty*price:0)}</strong>
				<button type="button" class="cart-delete" data-remove aria-label="Удалить ${h(r.code)}">${glyph('trash')}</button>
			</article>`;
		}).join('');
		const units=cart.reduce((s,r)=>s+r.qty,0);
		const priced=cart.filter(r=>Number.isFinite(r.price)&&r.price>0);
		const total=priced.reduce((s,r)=>s+r.qty*Math.round(r.price*100),0)/100;
		ids('cart-amount').textContent=ruCount(units,'деталь','детали','деталей');
		ids('cart-total').textContent=(priced.length!==cart.length&&total?'от ':'')+cash(total);
		ids('cart-note').textContent=priced.length===cart.length?'Предварительная сумма без доставки. Цены могут измениться.':'Стоимость позиций по запросу и доставки уточнит отдел запчастей.';
		contents='Здравствуйте! Подскажите, пожалуйста, наличие и текущую стоимость деталей.\n\n'+cart.map(r=>`${r.code}   × ${r.qty} шт.   ${r.name} (${r.model})`).join('\n');
		const mail=ids('cart-mail'),subject='mailto:parts@pik-td.ru?subject='+encodeURIComponent('Запчасти VOGE и Loncin');
		const body=encodeURIComponent(contents);
		mail.href=subject+(body.length<1750?'&body='+body:'');
		ids('export-hint').textContent=body.length<1750?'Откроется черновик письма со списком артикулов для отдела запчастей.':'Скачайте большой список и приложите его к письму для отдела запчастей.';
	}
	holder.addEventListener('click',ev=>{
		const button=ev.target.closest('button'),line=button?.closest('[data-sku]');
		if(!line)return;
		const {sku}=line.dataset,cart=basket.read(),index=cart.findIndex(r=>r.code===sku);
		if(index<0)return;
		if(button.hasAttribute('data-remove')){
			removed={item:cart[index],index};undo.hidden=false;
			basket.change(sku,0);
		}else{
			const step=Number(button.dataset.adjust);
			basket.change(sku,cart[index].qty+step);
			one('[data-adjust="'+step+'"]',holder.children[index])?.focus({preventScroll:true});
		}
	});
	holder.addEventListener('change',ev=>{
		if(ev.target.tagName!=='INPUT')return;
		const {sku}=ev.target.closest('[data-sku]').dataset;
		basket.change(sku,Math.min(999,Math.max(1,Math.trunc(ev.target.valueAsNumber)||1)));
	});
	holder.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.tagName==='INPUT')ev.target.blur();});
	one('[data-undo]').onclick=()=>{
		if(!removed)return;
		const rows=basket.read(),item=rows.find(r=>r.code===removed.item.code);
		if(!item)rows.splice(removed.index,0,removed.item);else item.qty=Math.min(999,item.qty+removed.item.qty);
		removed=null;undo.hidden=true;basket.save(rows);
	};
	els('[data-export]',b=>b.onclick=()=>{
		if(b.dataset.export==='copy')return copyText(contents,'Список скопирован');
		const url=URL.createObjectURL(new Blob(['\ufeff',contents],{type:'text/plain;charset=utf-8'}));
		downloadURL(url,'VOGE-parts.txt');setTimeout(()=>URL.revokeObjectURL(url),5000);
	});
	document.addEventListener('selectionchange:voge',draw);
	window.addEventListener('pageshow',draw);draw();
})();
