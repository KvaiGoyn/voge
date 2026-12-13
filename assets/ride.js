/* One camera path, measured from the real article. The browser owns scrolling.
   A section expands naturally with large text or an opened specifications table. */
'use strict';
function rideAlong({scene,root,route,gesture,move,prime,changeColor,changeLight}){
	const {path,nodes}=route;
	const nav=one('.ride-nav',scene),rail=one('.ride-rail',nav),foot=one('.ride-foot',scene);
	const next=one('[data-next]',foot),prev=one('[data-prev]',foot);
	const links=all('[data-way]',rail),meter=one('.ride-meter i',nav),pivot=[.73,.59,0];
	const pad=one('.spin-pad',scene),cast=one('.cast',scene),veil=one('.ride-veil',scene);
	const switcher=one('.ride-index',nav),menu=matchMedia('(max-width:1120px)');
	function menuState(expanded){
		nav.classList.toggle('index-open',expanded);
		switcher.setAttribute('aria-expanded',String(expanded));
		rail.inert=menu.matches&&!expanded;
	}
	const bits=all('.feature-0 > :not(.spin-pad,.cast),.ex-skip,.story-enter',scene);
	const parts=Object.fromEntries(nodes.map(n=>[n.id,n]));
	const switches={
		instruments:{yaw:-70,pitch:33,scale:3.25,xyz:[1.176,1.005,0],still:'instruments'},
		fork:{...parts.fork,still:'fork'},
		engine:{...parts.engine,still:'engine'},
		transmission:{yaw:197,pitch:11,scale:1.75,xyz:[.535,.428,-.149],still:'other'},
		dimensions:{yaw:180,pitch:4,scale:.98,still:'other'}
	};
	const stops=path.map((it,i)=>{
		const section=ids(it.id),copy=one('.rider-copy',section);
		return {...it,section,copy,link:links[i],angle:null,home:{...(parts[it.node]||{}),still:it.node,...it.camera}};
	});
	const cover={id:'top',side:'center'};
	const allStops=[cover,...stops];
	const phoneQuery=matchMedia('(max-width:760px),(max-aspect-ratio:9/11) and (max-width:1050px)');
	const bound=t=>Math.max(0,Math.min(1,t));
	const ease=t=>t*t*(3-2*t);
	const mix=(a,b,t)=>a+(b-a)*t;
	const shortest=d=>((d+540)%360+360)%360-180;
	let active, index=0, w,h, mobile, begin, end, frame=0, resize=0, clickMotion,manual,paused=false;
	let last,currentY=0,ignoreAuto=false,initialized=false,detailsHere=false;
	function aim(v){
		if(v===cover)return {...gesture(),frame:cover.frame};
		const shot=v.angle||v.home;
		const whole=shot.scale<=1.05;
		const purchase=v.id==='availability';
		const x=mobile?.5:purchase?.285:(v.side==='right'?(whole?.688:.72):(whole?.309:.28));
		const y=mobile?.255:.503;
		const size=mobile?
			Math.min(whole?.945:1.14,(whole?.505:.548)*h/w):
			Math.min(purchase?.51:whole?.577:.675,(whole?1.14:1.235)*h/w);
		return {...shot,frame:{x,y,w:size},id:v.id};
	}
	function blend(a,b,t){
		if(t<=0)return a;
		if(t>=1)return b;
		const mix2=(x,y)=>mix(x,y,t);
		const focusA=a.focus??(a.xyz?1:0),focusB=b.focus??(b.xyz?1:0);
		const xyz=a.xyz&&b.xyz?a.xyz.map((x,i)=>mix2(x,b.xyz[i])):(a.xyz||b.xyz||pivot);
		// Pull back while crossing from one side of the motorcycle to the other.
		const swing=Math.abs(a.frame.x-b.frame.x);
		const pullback=swing>.25?Math.sin(t*Math.PI)*.34:0;
		return {
			yaw:a.yaw+shortest(b.yaw-a.yaw)*t,pitch:mix2(a.pitch,b.pitch),
			scale:mix2(a.scale||1,b.scale||1)*(1-pullback),
			xyz,focus:mix2(focusA,focusB)*(1-pullback),
			frame:{x:mix2(a.frame.x,b.frame.x),y:mix2(a.frame.y,b.frame.y),w:mix2(a.frame.w,b.frame.w)},
			still:t<.5?a.still:b.still,id:t<.5?a.id:b.id
		};
	}
	function measure(){
		w=scene.clientWidth;h=scene.clientHeight;
		mobile=phoneQuery.matches;
		begin=root.getBoundingClientRect().top+scrollY;
		const tablet=!mobile&&w<922;
		cover.frame={x:.5,y:mobile?.395:tablet?.5:.534,w:mobile?Math.min(1.05,.62*h/w):tablet?.72:Math.min(.72,1.01*h/w)};
		cover.start=cover.end=0;
		const reach=mobile?.674:.502,room=(mobile?.461:.743)*h;
		let cursor=0;
		const stride=mobile?Math.max(h*.58,410):Math.max(625,Math.min(990,h*.89));
		for(const v of stops){
			const height=v.copy.getBoundingClientRect().height;
			v.height=height;
			v.top=h*reach-Math.min(height,room)/2;
			v.start=cursor+stride;
			v.end=v.start+Math.max(0,height-room);
			cursor=v.end;
		}
		end=cursor+Math.min(175,h*.168);
		root.style.setProperty('--distance',Math.ceil(end)+'px');
	}
	function precedingStop(y){
		let lo=0;
		while(lo<stops.length&&allStops[lo+1].start<=y)lo++;
		return lo;
	}
	function routeAt(y){
		const lo=precedingStop(y);
		const low=allStops[lo],hi=allStops[lo+1]||low;
		const phase=bound((y-low.end)/Math.max(1,hi.start-low.end));
		const id=phase<.5?lo:Math.min(stops.length,lo+1);
		const t=reduced.matches?+(phase>=.5):ease(bound((phase-.067)/.866));
		return {id,t,view:blend(aim(low),aim(hi),t),strength:lo?1:bound(phase*1.88)};
	}
	function select(id){
		if(active===allStops[id])return;
		index=id;active=allStops[id];
		root.dataset.stop=active.id;
		if(id&&!initialized){initialized=true;prime();}
		manual=null;
		for(const stop of stops){
			stop.section.inert=stop!==active;
			stop.copy.classList.toggle('is-near',stop===active);
			if(stop===active)stop.link.setAttribute('aria-current','location');
			else stop.link.removeAttribute('aria-current');
		}
		if(active.link){
			one('span',switcher).textContent=active.link.textContent;
			if(!menu.matches){
				const a=active.link.getBoundingClientRect(),r=rail.getBoundingClientRect();
				if(a.left<r.left+10||a.right>r.right-10)rail.scrollTo({left:rail.scrollLeft+a.left-r.left+(a.width-r.width)/2,behavior:reduced.matches?'instant':'smooth'});
			}
		}
		one('[data-number]',foot).textContent=String(id).padStart(2,'0');
		prev.href='#'+(allStops[id-1]?.id||'top');
		next.href='#'+(allStops[id+1]?.id||'related');
		next.setAttribute('aria-label',allStops[id+1]?.label||'Другие модели');
		prev.setAttribute('aria-label',allStops[id-1]?.label||'Весь мотоцикл');
	}
	function publish(shot,dragging=false){
		last=shot;
		const f=shot.frame;
		const centered='translate3d('+Math.round(w*f.x)+'px,'+Math.round(h*f.y)+'px,0) translate(-50%,-50%)';
		pad.style.transform=centered;
		if(!scene.classList.contains('has-canvas')){
			cast.style.transform=centered;
			cast.style.width=Math.round(f.w*w)+'px';
		}
		if(index===0)pad.style.width=Math.round(cover.frame.w*w)+'px';
		else if(pad.style.width)pad.style.removeProperty('width');
		veil.classList.toggle('left-bike',active?.side==='left');
		move(shot,dragging);
	}
	function show(y,direction){
		const state=routeAt(y);
		const newId=state.id;
		select(newId);
		const strength=state.strength;
		const into=!!newId;
		if(into!==scene.classList.contains('beyond')){
			scene.classList.toggle('beyond',into);nav.inert=foot.inert=!into;
			for(const el of bits)el.inert=into;
		}
		scene.style.setProperty('--away',strength);
		meter.style.transform='scaleX('+bound(y/Math.max(1,end))+')';
		// Copy and camera are in the same sticky viewport. A wheel notch cannot
		// move the text ahead of the camera in the compositor.
		if(active.copy){
			const v=active;
			const extra=v.end-v.start;
			const inner=Math.max(0,Math.min(extra,y-v.start));
			const margin=Math.min(1,Math.max(0,((mobile?.46:.73)*h-v.height)/92));
			const lift=inner+(reduced.matches?0:(y-v.start-inner)*margin*.104);
			v.copy.style.transform='translate3d(0,'+Math.round((v.top-lift)*4)/4+'px,0)';
		}
		const stamp=performance.now();
		let view=state.view,progress=false;
		if(manual&&index===manual.id){
			const u=1-ease(bound((Math.abs(y-manual.y)-32)/Math.max(145,h*.37)));
			if(u>0){
				view={...view,yaw:view.yaw+manual.yaw*u,pitch:view.pitch+manual.pitch*u,manual:true};
			}else manual=null;
		}
		if(clickMotion){
			const t=bound((stamp-clickMotion.start)/clickMotion.duration);
			if(t===1||Math.abs(y-clickMotion.target)>6)clickMotion=null;
			else{
				view=blend(clickMotion.from,view,ease(t));
				progress=true;
				queue();
			}
		}
		publish(view,progress||!!direction);
	}
	// Exact critically damped spring, in CSS pixels and seconds. We observe the
	// native scroll position without cancelling wheel, touch or keyboard events.
	// Keep velocity across notches. Reset it on a direct link or a large seek.
	let speed=0,stamp=0,following=false;
	function atRest(){
		speed=stamp=0;following=false;
		currentY=Math.min(end,Math.max(0,scrollY-begin));
	}
	function update(now=performance.now()){
		frame=0;if(paused||resize)return;
		const target=Math.min(end,Math.max(0,scrollY-begin));
		const distance=currentY-target,delta=Math.abs(distance);
		const changed=delta>.005;
		const wasFollowing=following;
		following=false;
		if(reduced.matches||clickMotion||!last||delta>Math.max(h*3,2450)||document.hidden)atRest();
		else if(delta>.14||Math.abs(speed)>2.5){
			const dt=stamp?Math.min(.045,Math.max(.001,(now-stamp)*.001)):1/60;
			const omega=mobile?25:16.5;
			const slope=speed+omega*distance,decay=Math.exp(-omega*dt);
			currentY=Math.max(0,Math.min(end,target+(distance+slope*dt)*decay));
			speed=(speed-omega*slope*dt)*decay;
			stamp=now;following=true;queue();
		}else atRest();
		if(changed||following||wasFollowing||clickMotion||!last)show(currentY,following);
	}
	function queue(){if(!frame)frame=requestAnimationFrame(update);}
	// A phone rotation changes both the distances between poses and the length
	// of long chapters. Keep the same point in the text or camera transition.
	function bookmark(y){
		const i=precedingStop(y),here=allStops[i],next=allStops[i+1];
		// scrollY is rounded to a device pixel at chapter links.
		if(y-here.start<1)return ()=>here.start;
		if(next&&next.start-y<1)return ()=>next.start;
		if(y<here.end){
			const read=bound((y-here.start)/(here.end-here.start));
			return ()=>mix(here.start,here.end,read);
		}
		const progress=bound((y-here.end)/Math.max(1,(next?.start??end)-here.end));
		return ()=>mix(here.end,next?.start??end,progress);
	}
	function size(){
		resize=0;
		if(paused)return;
		const changed=w!==scene.clientWidth||h!==scene.clientHeight||mobile!==phoneQuery.matches;
		// Chromium may shift scrollY on rotation before delivering resize.
		// Use the last rendered position, except while following wheel input.
		const raw=scrollY-begin;
		const y=following?raw:currentY;
		const restore=changed&&raw>0&&raw<=end?bookmark(y):null;
		measure();
		if(restore){
			const target=restore();
			if(manual)manual.y+=target-y;
			if(clickMotion)clickMotion.target=target;
			if(Math.abs(scrollY-begin-target)>.5)window.scrollTo({top:begin+target,behavior:'instant'});
		}
		atRest();show(currentY,false);
	}
	function schedule(){if(!resize)resize=requestAnimationFrame(size);}
	function glide(from,y){
		if(reduced.matches||!from)return;
		clickMotion={start:performance.now(),from,target:y,duration:670};queue();
	}
	function jump(name,{record=false,initial=false,keyboard=false}={}){
		const dest=allStops.find(s=>s.id===name);
		if(!dest)return false;
		if(paused){
			const d=ids('studio');
			if(!d.classList.contains('inline-stage'))return false;
			d.close();paused=false;root.classList.remove('in-detail');
		}
		measure();
		const old=last,y=dest.start;
		manual=null;clickMotion=null;
		if(record)history.pushState(null,'',location.pathname+location.search+(name==='top'?'':'#'+name));
		window.scrollTo({top:begin+y,behavior:'instant'});
		atRest();
		if(!initial)glide(old,currentY);
		show(currentY,false);
		if(keyboard)(dest.copy?one('h2',dest.copy):one('.spin-pad',scene)).focus({preventScroll:true});
		return true;
	}
	function lens(v,key){
		const old=last;
		v.angle=switches[key]||null;
		if(active===v){
			glide(old,currentY);manual=null;show(currentY,false);
		}
	}
	function rotate(view,animated=false,dragging=false){
		if(paused||!last)return;
		const base=routeAt(currentY).view;
		clickMotion=null;
		if(index){
			manual={id:index,y:currentY,yaw:shortest(view.yaw-base.yaw),pitch:view.pitch-base.pitch};
			if(animated)glide(last,currentY);
		}else{manual=null;if(animated)glide(last,currentY);}
		if(dragging)publish({...base,...view,manual:true},true);
		else show(currentY,false);
	}
	function toggleLight(value){
		changeLight(value);
		els('[data-illumination]',b=>b.setAttribute('aria-pressed',String(b.dataset.illumination===(value==='high'?'high':value?'low':'off'))));
	}
	function start(){
		root.classList.add('is-driving');measure();update();
		menuState(false);
		switcher.onclick=()=>menuState(switcher.getAttribute('aria-expanded')!=='true');
		nav.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('index-open')){menuState(false);switcher.focus({preventScroll:true});}});
		menu.addEventListener('change',()=>menuState(false));
		document.addEventListener('pointerdown',e=>{if(!nav.contains(e.target))menuState(false);},{passive:true});
		document.addEventListener('focusin',e=>{if(!nav.contains(e.target))menuState(false);});
		const observer=new ResizeObserver(schedule);
		for(const el of [scene,...stops.map(v=>v.copy)])observer.observe(el);
		window.addEventListener('resize',schedule,{passive:true});
		window.addEventListener('scroll',()=>{
			if(paused){
				const d=ids('studio');
				if(detailsHere&&d.classList.contains('inline-stage')&&d.open&&scrollY>begin+Math.max(140,h*.22)&&!ignoreAuto)d.close();
			}else{
				if(nav.classList.contains('index-open'))menuState(false);
				queue();
			}
		},{passive:true});
		reduced.addEventListener('change',schedule);
		root.addEventListener('click',e=>{
			const a=e.target.closest('a[href^="#"]');
			if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;
			if(jump(a.hash.slice(1),{record:true,keyboard:e.detail===0})){
				e.preventDefault();menuState(false);
			}
		});
		function anchor(){
			const id=location.hash.slice(1);
			if(!id||id==='3d'||paused)return;
			if(id==='color')return jump('configuration',{initial:true});
			if(jump(id,{initial:true}))return;
			const target=ids(id),d=target?.closest('.ride-article');
			if(d){
				jump(d.id.slice(5),{initial:true});
				if(!d.open)showPanel(d);
				target.scrollIntoView({block:'start',behavior:'instant'});
			}else if(target?.closest('.passage'))jump(target.closest('.passage').id,{initial:true});
		}
		window.addEventListener('hashchange',anchor);
		// A browser may apply its own fragment position after deferred scripts.
		if(location.hash&&location.hash!=='#3d'&&!urlParams().has('mode')){
			anchor();window.addEventListener('load',()=>requestAnimationFrame(anchor),{once:true});
		}
		root.addEventListener('focusin',e=>{
			const v=e.target.closest('.passage');
			if(v&&!paused&&e.target.matches(':focus-visible')&&v.dataset.stop!==active.id)jump(v.dataset.stop,{initial:true});
		});
		els('[data-lens]',b=>b.addEventListener('click',()=>{
			prime(true);
			const v=stops.find(s=>s.section.contains(b));
			els('[data-lens]',x=>x.setAttribute('aria-pressed',String(x===b)),v.section);
			lens(v,b.dataset.lens);
			const node=b.dataset.lens==='fork'?parts.fork:parts[v.node];
			const details=one('[data-node]',v.section),plan=one('.ride-scheme',v.section);
			if(details)details.dataset.node=b.dataset.lens==='instruments'?'':node.id;
			if(plan)plan.href='/voge/parts/model/cu625v/diagram/'+node.scheme+'/';
		}));
		const specification=ids('property');
		els('[data-group]',g=>g.addEventListener('toggle',()=>{
			if(!g.open&&one('[data-group][open]',specification))return;
			const v=stops.find(s=>s.id==='property');
			if(g.open)els('[data-group][open]',other=>{if(g!==other)other.open=false;},specification);
			size();
			if(v===active){
				if(g.open){
					const top=one('summary',g).getBoundingClientRect().top;
					const intended=mobile?h*.45:Math.max(94,h*.168);
					const y=+g.dataset.group===0?0:bound((currentY+top-intended-v.start)/Math.max(1,v.end-v.start));
					window.scrollTo({top:begin+mix(v.start,v.end,y),behavior:'instant'});
					atRest();
				}
				lens(v,g.open?['engine','transmission','dimensions','fork'][+g.dataset.group]:'');
			}
		}),specification);
		els('[data-match]',b=>b.onclick=()=>{prime(true);changeColor(+b.dataset.match);});
		els('[data-illumination]',b=>b.onclick=()=>{prime(true);toggleLight(b.dataset.illumination==='off'?false:b.dataset.illumination==='high'?'high':true);});
		els('[data-read]',b=>b.onclick=()=>{
			stopSound();
			const d=ids('read-'+b.dataset.read);
			showPanel(d);d.scrollTop=0;
		});
		els('dialog.ride-article',d=>d.addEventListener('close',()=>{if(d.contains(activeSound?.button||null))stopSound();}));
		els('[data-watch]',b=>b.onclick=()=>{
			stopSound();const d=ids('watch-'+b.dataset.watch),player=one('.ride-player',d);
			showPanel(d);
			const iframe=document.createElement('iframe');
			iframe.title=b.getAttribute('aria-label');iframe.allowFullscreen=true;
			iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
			iframe.src=one('a',d).href;player.replaceChildren(iframe);
			d.onclose=()=>player.replaceChildren();
		});
	}
	function freeze(expand){
		paused=true;detailsHere=expand;clickMotion=null;
		if(expand){
			ignoreAuto=true;root.classList.add('in-detail');
			window.scrollTo({top:0,behavior:'instant'});requestAnimationFrame(()=>ignoreAuto=false);
		}
	}
	function resume(){root.classList.remove('in-detail');paused=false;detailsHere=false;size();}
	return {start,rotate,toggleLight,freeze,resume,jump,get shot(){return last;},get stop(){return active?.id||'top';}};
}
