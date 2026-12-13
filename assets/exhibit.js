/* The same virtual camera feeds the landing, the close-up sequence and the detailed viewer. */
'use strict';
const motorGallery=(()=>{
	const scene=one('.exhibition');
	if(!scene)return null;
	const items=all('[data-item]',scene),hero=items[0],root=scene.parentElement;
	const product=scene.dataset.exhibit==='model',pad=one('.spin-pad',hero);
	const cast=ids('cast-image'),trigger=one('[data-angle]',scene),lamp=one('[data-light]',hero);
	const swivel=one('[data-spin-label]',hero),dial=one('[data-slide-index]',scene);
	const data=ids('chapter-data');
	let rider=null;
	const hardware=!!window.WebGL2RenderingContext;
	const connection=navigator.connection||navigator.mozConnection;
	const conserve=!!connection?.saveData||/2g|3g/.test(connection?.effectiveType||'')||navigator.deviceMemory<3;
	const slow=()=>reduced.matches||matchMedia('(max-height:500px) and (orientation:landscape)').matches;
	const stock=[['black',30,6],['side',0,4],['rear',-36,7],['back',-90,12],['front',90,7],['face',53,5],['high',35,32]];
	const reducedAngles=[...stock.slice(0,6),['opposite',155,8],['other',205,6],['backlit',-126,7]];
	let at=0,paint='black',light=true,pose={yaw:30,pitch:6};
	let active=true,live=false,engaged=false,within=true,unavailable=!hardware;
	let send=()=>{},warm=()=>{},cameraIndex=0,still='',waiting=0;
	const params=urlParams();
	const preview=(name)=>{
		if(!cast||still===name)return;
		const url='/voge/assets/scene/stills/'+name+'.webp';still=name;
		const img=new Image();
		img.onload=()=>{if(still===name)cast.src=url;};img.src=url;
	};
	const angle=(n)=>((n%360)+360)%360;
	const current=()=>rider?.shot||pose;
	const closestStill=()=>{
		const shot=current();
		const delta=a=>Math.min(angle(shot.yaw-a),angle(a-shot.yaw));
		let file=shot.still&&!shot.manual?shot.still:shot.pitch>27?'high':reducedAngles.reduce((v,s)=>delta(s[1])<delta(v[1])?s:v)[0];
		if(!light&&file==='black')file='off';
		if(!light&&file==='lights')file='lights-off';
		return paint==='red'?(file==='black'?'red':'red-'+file):file;
	};
	const snapshot=()=>({view:current(),light,paint});
	const mayLoad=()=>active&&!at&&!unavailable&&within;
	function start(explicit=false){
		if(mayLoad()&&(explicit||!conserve))warm();
	}
	function draw(animated=false,dragging=false){
		if(!active)return;
		if(!live||at!==0){
			preview(closestStill());
			const loading=one('#studio iframe:not(.ready)');
			if(loading)loading.dataset.view=JSON.stringify(current());
		}
		if(live)send('pose',{view:{...current(),dragging},animated});
		const n=Math.round(angle(current().yaw))%360;
		if(pad){
			pad.setAttribute('aria-valuenow',String(n));
			pad.setAttribute('aria-valuetext',n+'°');
		}
	}
	function choose(item,b){
		if(!b||!item)return;
		els('[data-swatch]',sw=>sw.setAttribute('aria-pressed',String(sw===b)),item);
		const label=one('[data-current-color]',item);
		if(label)label.textContent=b.dataset.color;
		const first=item===hero&&!!pad;
		const learn=one('[data-learn]',item);
		if(learn){
			const u=new URL(learn.href);
			u.searchParams.set('color',b.dataset.swatch);learn.href=u.pathname+u.search+u.hash;
		}
		if(first){
			paint=b.dataset.swatch==='1'?'red':'black';
			els('[data-match]',x=>x.setAttribute('aria-pressed',String(x.dataset.match===b.dataset.swatch)),root);
			if(active){
				if(!live){
					preview(closestStill());
				}else send('paint',{color:paint});
			}
			const swatch=one('.paint-panel [data-swatch="'+b.dataset.swatch+'"]');
			if(swatch&&swatch.getAttribute('aria-pressed')!=='true')swatch.click();
		}else{
			const bike=one('.still-photo img',item);
			if(bike){bike.src=b.dataset.image;bike.dataset.src=b.dataset.image;bike.alt=asText(one('.inscription',item))+', '+b.dataset.color;}
		}
	}
	function fromViewer(color){
		if(!pad)return;
		choose(hero,one('[data-swatch="'+(color==='red'?1:0)+'"]',hero));
	}
	function play(n){
		if(items.length<2)return;
		stopSound();at=(n+items.length)%items.length;
		scene.classList.toggle('first',!at);
		scene.style.setProperty('--fraction',(at+1)/items.length);
		dial.textContent=String(at+1).padStart(2,'0');
		const item=items[at],img=one('img[data-src]',item);
		if(img&&img.getAttribute('src')!==img.dataset.src)img.src=img.dataset.src;
		items.forEach((v,i)=>{v.hidden=i!==at;});
		if(!at&&active)draw();
		updateQuery({bike:at?item.dataset.slug:''});
	}
	els('[data-slide-step]',b=>b.onclick=()=>play(at+Number(b.dataset.slideStep)),scene);
	scene.addEventListener('keydown',e=>{
		if(!active||e.target===pad||items.length<2)return;
		if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();play(at+(e.key==='ArrowRight'?1:-1));}
	});
	if(items.length>1)swipe(scene,dir=>{if(active)play(at+dir);});
	els('[data-pick]',b=>b.onclick=()=>{
		els('[data-pick]',a=>a.setAttribute('aria-pressed',String(a===b)));
		els('[data-line]',a=>a.hidden=a.dataset.line!==b.dataset.pick);
	});
	items.forEach(item=>els('[data-swatch]',b=>{
		let touch;
		b.onclick=()=>{choose(item,b);if(!at)start(true);};
		// Chrome may suppress a tap's click just after a fast horizontal drag.
		// Only complete a short, uncancelled tap on the same unselected colour.
		b.addEventListener('pointerdown',e=>{
			touch=e.pointerType==='touch'&&e.isPrimary?e:null;
		});
		b.addEventListener('pointercancel',()=>{touch=null;});
		b.addEventListener('pointerup',e=>{
			const down=touch;touch=null;
			if(!down||down.pointerId!==e.pointerId||e.timeStamp-down.timeStamp>450)return;
			if(Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>9||!b.contains(document.elementFromPoint(e.clientX,e.clientY)))return;
			requestAnimationFrame(()=>{
				if(!item.hidden&&active&&b.getAttribute('aria-pressed')!=='true')b.click();
			});
		});
	},item));
	const initial=items.findIndex(i=>i.dataset.slug===params.get('bike'));
	if(initial>0)play(initial);else scene.classList.add('first');
	if(pad&&params.get('color')==='1')fromViewer('red');
	function setLight(value){
		light=value;lamp.setAttribute('aria-pressed',String(!!light));
		if(live)send('light',{on:light});
		else preview(closestStill());
	}
	if(pad&&product&&data){
		rider=rideAlong({scene,root,route:JSON.parse(data.textContent),gesture:()=>pose,move:(shot,dragging)=>draw(false,dragging),
			prime:start,changeColor:value=>one('[data-swatch="'+value+'"]',hero).click(),changeLight:setLight});
	}
	function adjust(view,animate=false,drag=false){
		if(!rider||rider.stop==='top')pose={yaw:view.yaw,pitch:view.pitch};
		if(rider)rider.rotate(view,animate,drag);
		else draw(animate,drag);
	}
	if(pad){
		let hold=null,fade;
		const spun=()=>{
			engaged=true;
			clearTimeout(fade);
			swivel.textContent=live?'360°':unavailable?'Ракурс':'Загрузка 3D…';
			fade=setTimeout(()=>swivel.textContent='360°',1900);
		};
		pad.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse')start();});
		pad.addEventListener('focus',()=>start());
		pad.addEventListener('pointerdown',ev=>{
			if(!active||ev.button!==0||hold)return;
			start(true);
			hold={id:ev.pointerId,x:ev.clientX,y:ev.clientY,yaw:current().yaw,pitch:current().pitch,moved:false};
			pad.setPointerCapture(ev.pointerId);
		});
		const track=ev=>{
			if(!hold||hold.id!==ev.pointerId)return;
			const dx=ev.clientX-hold.x,dy=ev.clientY-hold.y;
			if(Math.abs(dx)+Math.abs(dy)<5&&!hold.moved)return;
			hold.moved=true;
			const sense=Math.pow(current().scale||1,.48);
			const view={yaw:hold.yaw-dx*287/(pad.clientWidth*sense),pitch:Math.max(1.7,Math.min(68,hold.pitch+dy*90/(pad.clientHeight*sense)))};
			spun();adjust(view,false,true);
		};
		pad.addEventListener('pointermove',track);
		const release=ev=>{
			if(!hold||ev.pointerId!==hold.id)return;
			// A coalesced final move can arrive with pointerup on a touch screen.
			if(ev.type==='pointerup')track(ev);
			const moved=hold.moved;hold=null;
			if(!moved&&ev.type==='pointerup'){trigger.click();return;}
			draw();
		};
		for(const key of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(key,release);
		pad.onkeydown=e=>{
			if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','Enter',' '].includes(e.key)){
				e.preventDefault();e.stopPropagation();
				if(e.key==='Enter'||e.key===' '){trigger.click();return;}
				start(true);spun();
				let {yaw,pitch}=current();
				if(e.key==='Home'){if(rider&&rider.stop!=='top'){rider.jump(rider.stop);return;}yaw=30;pitch=6;}
				else if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?18:-18;
				else pitch=Math.min(68,Math.max(2,pitch+(e.key==='ArrowUp'?6:-6)));
				adjust({yaw,pitch},true);
			}
		};
		trigger.onclick=()=>{
			start(true);spun();
			if(rider&&rider.stop!=='top'){rider.jump(rider.stop);return;}
			cameraIndex=(cameraIndex+1)%stock.length;
			const [,yaw,pitch]=stock[cameraIndex];adjust({yaw,pitch},true);
		};
		lamp.onclick=()=>{
			start(true);
			if(!live&&!unavailable)spun();
			if(rider)rider.toggleLight(!light);else setLight(!light);
		};
	}
	const ambient=e=>{
		if(!active||!within||e.pointerType!=='mouse'||e.buttons||slow())return;
		scene.style.setProperty('--breathe',((.5-e.clientX/innerWidth)*1.6)+'%');
	};
	scene.addEventListener('pointermove',ambient,{passive:true});
	function connect(messenger,open){
		send=messenger;warm=open;
		rider?.start();
		if(!pad)return;
		if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
			within=entry.isIntersecting;
			if(!within){if(live)send('suspend');return;}
			if(product&&!conserve&&engaged)start();
		}).observe(scene);
		// Defer the full mesh until the still is painted or the visitor interacts.
		if(!conserve&&hardware&&!slow()&&!params.has('mode')){
			waiting=setTimeout(()=>{if(!document.hidden&&mayLoad())start();},product?1750:3300);
		}
	}
	function detail(expand){
		active=false;scene.classList.remove('has-canvas');clearTimeout(waiting);
		rider?.freeze(expand);
	}
	function restore(){
		active=true;
		if(rider)rider.resume();else draw(false);
		if(live)scene.classList.add('has-canvas');
	}
	function ready(){
		live=true;unavailable=false;
		if(!active||!pad)return;
		scene.classList.add('has-canvas');
		if(engaged)swivel.textContent='360°';
	}
	function failed(){
		live=false;unavailable=true;scene.classList.remove('has-canvas');
		if(engaged)swivel.textContent='Ракурс';
		if(!active)return;
		draw();
	}
	return {connect,snapshot,detail,restore,ready,failed,fromViewer,get isProduct(){return product;},get canShow(){return !!pad;},get live(){return live;}};
})();
