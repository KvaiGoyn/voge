'use strict';
(()=>{
	const grid=one('[data-articles]'),cards=all('.post-card',grid),batch=8;
	const more=one('[data-load-more]'),status=one('[data-news-status]');
	const last=Math.ceil(cards.length/batch);
	let page=Math.max(1,Math.min(last,parseInt(urlParams().get('page'),10)||1));
	const start=(page-1)*batch;
	// Every article has a designed 1920 × 820 banner and a separate 4:3 thumbnail.
	// The URL may select a lead article that was not first in the HTML.
	if(start>0&&cards[start]){
		const lead=one('img',cards[start]);lead.src=lead.dataset.image;
	}
	function display(){
		const stop=Math.min(cards.length,page*batch);
		cards.forEach((card,i)=>{card.hidden=i<start||i>=stop;card.classList.toggle('post-lead',i===start);});
		more.hidden=stop>=cards.length;
		status.textContent=start?'Материалы '+(start+1)+'–'+stop+' из '+cards.length:'Показано '+stop+' из '+cards.length;
		els('.feed-pagination a',a=>{
			if(Number(a.dataset.page)===page)a.setAttribute('aria-current','page');
			else a.removeAttribute('aria-current');
		});
	}
	more.onclick=()=>{
		const n=page*batch;page++;display();
		one('h3 a',cards[n])?.focus({preventScroll:true});
		cards[n].scrollIntoView({block:'start',behavior:reduced.matches?'auto':'smooth'});
	};
	display();
})();
