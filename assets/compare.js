'use strict';
(async()=>{
	const picks=all('.compare-pic select'),cells=all('.compare-pic'),diff=ids('only-changes'),table=ids('compare-rows');
	const params=urlParams();
	const alias=name=>normalize(name).replace('максмощность','максимальнаямощность').replace('высота по сиденью','высота по седлу').replace('высотапосиденью','высотапоседлу');
	let data;
	try{data=await loadJSON('models');}
	catch{table.innerHTML='<p class="empty">Не удалось загрузить характеристики. Обновите страницу.</p>';return;}
	const get=slug=>data.find(x=>x.slug===slug);
	const key=(i)=>i?'b':'a';
	picks.forEach((s,i)=>{if(get(params.get(key(i))))s.value=params.get(key(i));});
	if(picks[0].value===picks[1].value)picks[1].value=data.find(x=>x.slug!==picks[0].value&&x.category===get(picks[0].value).category)?.slug||data.find(x=>x.slug!==picks[0].value).slug;
	diff.checked=params.get('diff')==='1';
	const safe=escapeHTML;
	function render(){
		const pair=picks.map(el=>get(el.value));
		pair.forEach((m,i)=>{
			const cell=cells[i];
			const pic=one('img',cell);
			pic.alt=m.name;pic.src=m.photo;
			one('a',cell).href=m.path;
            one('[data-studio]',cell).hidden=m.slug!=='cu-625';
			one('.compare-cost',cell).textContent='от '+cash(m.price);
			for(const a of picks[i].options)a.disabled=a.value===pair[1-i].slug;
		});
		const sections=new Map();
		function add(section,label,i,value){
			if(!sections.has(section))sections.set(section,new Map());
			const map=sections.get(section),code=alias(label);
			const r=map.get(code)||{label,values:['—','—']};
			r.values[i]=value;map.set(code,r);
		}
		pair.forEach((m,i)=>{
			add('Основное','Цена от',i,cash(m.price));add('Основное','Класс',i,m.kind);
			m.stats.forEach(([label,value,unit])=>add('Основное',label,i,value+' '+unit));
			for(const group of m.props){
				const title=({'Масса и габариты':'Габариты и масса','Рама и ходовая часть':'Ходовая часть'})[group.title]||group.title;
				group.rows.forEach(([label,value])=>add(title,label,i,value));
			}
		});
		let out='';
		for(const [section,map] of sections){
			const rows=Array.from(map.values()).filter(r=>!diff.checked||r.values[0].trim().toLowerCase()!==r.values[1].trim().toLowerCase());
			if(!rows.length)continue;
			out+=`<section><h2>${safe(section)}</h2><dl>${rows.map(r=>`<div><dt>${safe(r.label)}</dt>${r.values.map((v,i)=>`<dd><span class="sr">${safe(pair[i].name)} </span>${safe(v)}</dd>`).join('')}</div>`).join('')}</dl></section>`;
		}
		table.innerHTML=out;
		one('.cmp-foot').innerHTML=pair.map(m=>`<a class="btn ink" href="${safe(m.path)}">${safe(m.name)}${glyph('arrow')}</a>`).join('');
		updateQuery({a:picks[0].value,b:picks[1].value,diff:diff.checked?'1':''});
	}
	[...picks,diff].forEach(el=>el.addEventListener('change',render));
	render();
})();
