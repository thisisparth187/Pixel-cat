// Cat drawing and state, shared with the web prototype and desktop app.
const cv=$('c'),g=cv.getContext('2d'),W=40,H=34,S=6;cv.width=W*S;cv.height=H*S;
const st={color:'#e8943b',pattern:'tabby',name:''};
const now=()=>performance.now(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const until={},on=n=>(until[n]||0)>now(),setM=(n,ms)=>until[n]=now()+ms;
let look={x:0,y:0},mouse={x:0,y:0,t:0,v:0},keys=[],thinking=false,paper=0,petAmt=0,lastHeart=0,hearts=[],steam=[],hop=0,drag=null,rot=0,vrot=0,sy=1,vsy=0,sf=1,vx=0,stretchF=1;
const hex=c=>[1,3,5].map(i=>parseInt(c.substr(i,2),16));
const mix=(a,b,t)=>{const A=hex(a),B=hex(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x)*S,Math.round(y)*S,w*S,h*S)};
function mood(){if(drag)return'drag';if(on('hot'))return'hot';if(thinking)return'think';if(on('happy'))return'happy';if(on('purr'))return'purr';if(on('hunt'))return'hunt';if(on('knead')||on('scroll'))return'knead';return'idle'}

function draw(t){
 const m=mood();g.clearRect(0,0,cv.width,cv.height);g.save();
 hop=m==='happy'?-Math.abs(Math.sin(t/160))*4:0;g.translate(0,Math.round(hop)*S);
 const cx=20,dy=m==='hunt'?3:0,hx=m==='purr'?Math.round(Math.sin(t/110)):0;
 // idle life: slow breathing, an ear twitch every few seconds, occasional yawn / paw-lick
 const br=m==='idle'?Math.round(Math.sin(t/650)*.6):0, tw=(t%4200)<170?1:0;
 const yawn=m==='idle'&&(t%11000)>9200, lick=m==='idle'&&(t%9000)>6300&&(t%9000)<7800;
 let base=st.color;if(m==='hot')base=mix(base,'#e5322d',.55);
 const shade=mix(base,'#000000',.25),light=mix(base,'#ffffff',.38),pink='#f29aa8',dk='#1c1a2e';
 const Hd=(x,y,w,h,c)=>R(x+hx,y+br,w,h,c);
 // paper roll and trail
 if(paper>.5){R(cx+8,26,6,6,'#f6efdc');R(cx+10,28,2,2,'#c9b98f');for(let i=0;i<paper;i+=3)R(cx+5-i,31+((i/3)%2),3,2,'#f6efdc')}
 // tail
 const ts=m==='hunt'?70:m==='purr'?200:350;
 for(let i=0;i<6;i++)R(cx+8+(i?1:0)+Math.round(Math.sin(i*.6+t/ts)*i*.5),28+dy-i*2,2,2,i>4?shade:(i%2?shade:base));
 // body (dark outline first, then fur, then a lighter chest)
 R(cx-8,18+dy+br,16,13-dy-br,dk);
 R(cx-7,19+dy+br,14,11-dy-br,base);
 R(cx-3,23+dy,6,7-dy,light);
 if(st.pattern==='tuxedo')R(cx-3,21+dy,6,9-dy,'#fff');
 if(st.pattern==='tabby'){for(const x of[-6,-3,2,5])R(cx+x,22+dy,2,1,shade),R(cx+x,25+dy,2,1,shade)}
 if(st.pattern==='calico'){R(cx-7,21+dy,5,4,'#2b2433');R(cx+3,25+dy,4,3,'#fff')}
 // head (outline, ears with pink inners, lighter muzzle)
 for(const s of[-1,1]){const x=(s<0?cx-10:cx+5)+(s<0?tw:0);Hd(x,5+dy,5,6,dk);Hd(x+1,6+dy,3,4,base);Hd(x+2,7+dy,1,3,pink)}
 Hd(cx-10,9+dy,20,12,dk);
 Hd(cx-9,10+dy,18,10,base);Hd(cx-8,9+dy,16,1,base);Hd(cx-8,20+dy,16,1,base);
 Hd(cx-4,15+dy,8,5,light);
 if(st.pattern==='tabby'){Hd(cx-1,10+dy,2,3,shade);Hd(cx-5,10+dy,1,2,shade);Hd(cx+4,10+dy,1,2,shade)}
 if(st.pattern==='tuxedo')Hd(cx-4,15+dy,8,5,'#fff');
 if(st.pattern==='calico'){Hd(cx-9,10+dy,6,5,'#2b2433');Hd(cx+3,11+dy,5,4,'#ffb35c')}
 // eyes
 const ex=Math.round(look.x),ey=Math.round(look.y),blink=(t%3600)<130;
 for(const s of[-1,1]){const x0=cx+(s<0?-6:2);
  if(m==='purr'||m==='happy'){Hd(x0,14+dy,1,1,dk);Hd(x0+1,13+dy,2,1,dk);Hd(x0+3,14+dy,1,1,dk)}
  else if(blink)Hd(x0,14+dy,4,1,dk);
  else if(m==='hunt'){Hd(x0,12+dy,4,4,dk);Hd(x0+1,12+dy,1,1,'#fff')}
  else{Hd(x0,12+dy,4,4,m==='hot'?'#ffd0cc':'#fff');
   const px=m==='think'?x0+2:x0+1+ex,py=m==='think'?12+dy:13+dy+ey;Hd(px,py,2,2,dk);
   if(m==='hot')Hd(x0,11+dy,4,1,dk)}}
 Hd(cx-1,16+dy,2,1,pink);
 if(yawn){Hd(cx-2,17+dy,4,3,dk);Hd(cx-1,18+dy,2,2,pink)}
 else{Hd(cx-2,17+dy,1,1,dk);Hd(cx+1,17+dy,1,1,dk);Hd(cx-1,18+dy,2,1,dk)}
 Hd(cx-14,15+dy,4,1,dk);Hd(cx+10,15+dy,4,1,dk);Hd(cx-13,17+dy,3,1,dk);Hd(cx+10,17+dy,3,1,dk);
 // front paws
 const kn=m==='knead',ph=Math.floor(t/110)%2,py=27+(m==='hunt'?1:0);
 R(cx-5,kn?(ph?25:27):py,3,3,light);R(cx+2,kn?(ph?27:25):py,3,3,light);
 R(cx-4,py+2,1,1,dk);R(cx+3,py+2,1,1,dk); // toe lines
 if(lick){R(cx+3,17+br,3,5,light);R(cx+4,16+br,1,2,pink)} // raised paw + tongue
 // thinking dots
 if(m==='think')for(let i=0;i<=Math.floor(t/400)%4&&i<3;i++)R(cx-4+i*3,3,2,2,dk);
 // steam & hearts
 if(m==='hot'&&Math.random()<.3)steam.push({x:cx-3+Math.random()*6,y:7});
 for(const p of steam){p.y-=.18;R(p.x,p.y,2,2,'#fff')}steam=steam.filter(p=>p.y>0);
 if(m==='purr'&&t-lastHeart>450){lastHeart=t;hearts.push({x:cx-8+Math.random()*14,y:6})}
 for(const h of hearts){h.y-=.1;const c='#ff5c8a';R(h.x+1,h.y,1,1,c);R(h.x+3,h.y,1,1,c);R(h.x,h.y+1,5,1,c);R(h.x+1,h.y+2,3,1,c);R(h.x+2,h.y+3,1,1,c)}
 hearts=hearts.filter(h=>h.y>-4);
 g.restore();
}

