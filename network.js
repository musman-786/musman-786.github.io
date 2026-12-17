/* Cinematic multi-user MIMO traffic visualization.
   Real-time rendered animation; not an actual traffic or radio-network feed. */
(() => {
  'use strict';
  const canvas=document.getElementById('network-canvas');
  const play=document.getElementById('play-toggle');
  const theme=document.getElementById('theme-toggle');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let dark=false;
  try {dark=localStorage.getItem('wp-theme')==='dark';}catch(_){}
  function applyTheme(){
    document.body.dataset.theme=dark?'dark':'light';
    if(!theme)return;
    theme.textContent=dark?'☀':'◐';
    theme.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');
  }
  applyTheme();
  theme?.addEventListener('click',()=>{dark=!dark;applyTheme();try{localStorage.setItem('wp-theme',dark?'dark':'light');}catch(_){}});
  if(!canvas?.getContext)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const W=1500,H=500,sourceScale=1500/2172;
  const colors={leo:'#8ee2ff',left:'#ffdf8d',right:'#85f0db',v2v:'#b2edff'};
  const towers=[{x:472,y:70},{x:1150,y:112}];
  const users=[{x:172,y:379},{x:533,y:382},{x:1006,y:378},{x:1317,y:373}];
  const lanes=[{y:382,w:125,d:1,speed:47,number:4,offset:60},{y:416,w:143,d:-1,speed:55,number:4,offset:235}];
  const styles=['none','saturate(0.25) brightness(1.18)','hue-rotate(155deg) saturate(.7) brightness(.85)','saturate(.3) brightness(.63)'];
  let paused=reduced.matches,t=0,last=null,frameId=0,visible=true;
  const car=new Image(),sat=new Image(),city=new Image();
  car.onload=()=>draw();sat.onload=()=>draw();city.onload=()=>draw();
  function updatePlay(){
    play.textContent=paused?'▶':'Ⅱ';
    play.setAttribute('aria-pressed',String(paused));
    play.setAttribute('aria-label',paused?'Play animation':'Pause animation');
    play.title=paused?'Play animation':'Pause animation';
  }
  function schedule(){if(!paused&&!frameId&&visible&&!document.hidden)frameId=requestAnimationFrame(tick);}
  function stop(){if(frameId)cancelAnimationFrame(frameId);frameId=0;last=null;}
  function tick(now){frameId=0;if(last!==null)t+=Math.min(now-last,80)/1000;last=now;draw();schedule();}
  play.addEventListener('click',()=>{paused=!paused;updatePlay();if(paused)stop();else schedule();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else schedule();});
  reduced.addEventListener?.('change',e=>{if(e.matches){paused=true;stop();updatePlay();}});
  if(typeof IntersectionObserver!=='undefined')new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)schedule();else stop();}).observe(canvas);
  function resize(){
    const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
    if(r.width&&r.height){canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);}
    draw();
  }
  function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
  function path(x1,y1,x2,y2,color,width,dash=[]){
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;
    ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
  }
  function pulse(x1,y1,x2,y2,color,phase){
    for(let i=0;i<2;i++){const p=((phase+i*.5)%1+1)%1;ctx.shadowColor=color;ctx.shadowBlur=12;circle(x1+(x2-x1)*p,y1+(y2-y1)*p,3.7,color);}
    ctx.shadowBlur=0;
  }
  function link(x1,y1,x2,y2,color,phase){
    ctx.save();path(x1,y1,x2,y2,'#14334695',4,[8,8]);path(x1,y1,x2,y2,color,2,[8,8]);pulse(x1,y1,x2,y2,color,phase);ctx.restore();
  }
  function beam(ax,ay,bx,by,color,phase,stream){
    // A conceptual narrow beam from an antenna array to an individual user.
    const len=Math.hypot(bx-ax,by-ay)||1,px=-(by-ay)/len,py=(bx-ax)/len;
    const spread=12+3*Math.sin(t*1.5+stream);
    ctx.save();
    const g=ctx.createLinearGradient(ax,ay,bx,by);
    g.addColorStop(0,color+'55');g.addColorStop(.6,color+'38');g.addColorStop(1,color+'08');
    ctx.beginPath();ctx.moveTo(ax+px*4,ay+py*4);ctx.lineTo(bx+px*spread,by+py*spread);ctx.lineTo(bx-px*spread,by-py*spread);ctx.lineTo(ax-px*4,ay-py*4);ctx.closePath();ctx.fillStyle=g;ctx.fill();
    path(ax+px*3,ay+py*3,bx+px*5,by+py*5,color+'a0',1.25);
    path(ax-px*3,ay-py*3,bx-px*5,by-py*5,color+'a0',1.25);
    path(ax,ay,bx,by,'#18374d74',3,[7,7]);path(ax,ay,bx,by,color,1.5,[7,7]);
    pulse(ax,ay,bx,by,color,phase);ctx.restore();
  }
  function wave(x,y,color,phase){
    ctx.save();for(let j=0;j<2;j++){const p=(phase+j*.5)%1;ctx.globalAlpha=.75*(1-p);ctx.beginPath();ctx.arc(x,y,5+19*p,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.stroke();}ctx.restore();
  }
  function sprite(img,x,y,width,flip=false,filter='none'){
    if(!img.complete||!img.naturalWidth)return;
    const h=width*img.naturalHeight/img.naturalWidth;
    ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.filter=filter;
    ctx.drawImage(img,-width/2,-h/2,width,h);ctx.restore();
  }
  function vehicle(v){
    if(!car.complete||!car.naturalWidth)return;
    const h=v.w*car.naturalHeight/car.naturalWidth;
    ctx.save();ctx.fillStyle='rgba(6,18,31,.31)';ctx.beginPath();ctx.ellipse(v.x,v.y+h*.38,v.w*.45,h*.14,0,0,Math.PI*2);ctx.fill();ctx.restore();
    sprite(car,v.x,v.y,v.w,v.d<0,styles[v.i%styles.length]);
  }
  // The background pedestrians remain in front of moving vehicles.
  const silhouettes=[
    [[218,497],[249,498],[254,513],[247,532],[260,546],[258,557],[245,561],[244,597],[251,631],[273,673],[270,684],[247,687],[226,655],[219,634],[207,659],[212,676],[201,686],[184,686],[182,676],[194,627],[198,599],[182,592],[181,552],[188,535],[200,530],[208,510]],
    [[753,508],[766,514],[770,535],[779,550],[775,560],[764,563],[772,592],[776,640],[787,664],[798,675],[794,682],[775,684],[760,665],[746,641],[737,665],[719,685],[704,682],[699,673],[717,648],[723,605],[713,597],[714,566],[723,548],[733,527],[739,512]],
    [[1432,492],[1451,496],[1459,510],[1452,529],[1468,543],[1469,553],[1457,561],[1450,588],[1459,625],[1479,672],[1476,682],[1457,686],[1441,659],[1431,636],[1419,661],[1427,676],[1420,684],[1398,684],[1390,676],[1403,647],[1407,597],[1383,592],[1383,544],[1396,530],[1413,513],[1421,496]],
    [[1876,505],[1894,500],[1904,513],[1909,537],[1914,543],[1912,554],[1905,560],[1906,593],[1903,641],[1904,671],[1909,681],[1896,687],[1887,682],[1880,652],[1872,682],[1855,683],[1856,667],[1855,623],[1851,602],[1842,599],[1842,565],[1852,546],[1860,528]]
  ];
  function foreground(){
    if(!city.complete||!city.naturalWidth)return;
    for(const poly of silhouettes){ctx.save();ctx.beginPath();poly.forEach(([x,y],i)=>i?ctx.lineTo(x*sourceScale,y*sourceScale):ctx.moveTo(x*sourceScale,y*sourceScale));ctx.closePath();ctx.clip();ctx.drawImage(city,0,0,W,H);ctx.restore();}
  }
  function traffic(){
    const span=W+280;
    return lanes.flatMap((lane,j)=>Array.from({length:lane.number},(_,i)=>{
      const a=((lane.offset+i*span/lane.number+t*lane.speed)%span+span)%span-140;
      return{x:lane.d>0?a:W-a,y:lane.y,w:lane.w,d:lane.d,i:i+j*2};
    }));
  }
  function draw(){
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.clearRect(0,0,W,H);
    const sx=790+185*Math.sin(t*.18-.3),sy=66+14*(1-Math.cos(t*.18-.3));
    const cars=traffic(),onRoad=cars.filter(v=>v.x>12&&v.x<W-12);
    towers.forEach((bs,i)=>link(sx,sy+23,bs.x,bs.y,colors.leo,t*.37+i*.3));
    users.forEach((u,i)=>{const bs=towers[i<2?0:1],col=i<2?colors.left:colors.right;beam(bs.x+(i%2?8:-8),bs.y+5,u.x,u.y,col,t*.48+i*.19,i);});
    // One moving terminal per cell, with dynamic nearest-base-station selection.
    towers.forEach((bs,j)=>{
      const candidates=onRoad.filter(v=>j===0?v.x<750:v.x>=750);
      const v=candidates.sort((a,b)=>Math.abs(a.x-bs.x)-Math.abs(b.x-bs.x))[0];
      if(v)beam(bs.x,bs.y+8,v.x,v.y-13,j?colors.right:colors.left,t*.58+j*.25,4+j);
    });
    // Adjacent vehicle links on each traffic lane.
    lanes.forEach(lane=>{
      const vs=onRoad.filter(v=>v.d===lane.d).sort((a,b)=>Math.abs(a.x-W/2)-Math.abs(b.x-W/2));
      if(vs.length>1){const a=vs[0],b=vs[1];if(Math.abs(a.x-b.x)<550)link(a.x,a.y-14,b.x,b.y-14,colors.v2v,t*.75);}
    });
    cars.forEach(vehicle);foreground();
    users.forEach((u,i)=>wave(u.x,u.y,i<2?colors.left:colors.right,t*.72+i*.23));
    towers.forEach((bs,i)=>wave(bs.x,bs.y,i?colors.right:colors.left,t*.64+i*.2));
    sprite(sat,sx,sy,140);
  }
  car.src='vehicle.webp';sat.src='leo-satellite.webp';city.src='connected-city.webp';
  updatePlay();
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize',resize);
  resize();schedule();
})();
