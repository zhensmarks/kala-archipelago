(function(){
'use strict';var G=window.KalaGame;
if(!G.ctx)return;
var{L,ctx,state,player,critters,fill,pen,beginPath,rgba,GOLD,ellipse}=G;
var FONT_DISPLAY='Georgia, "Iowan Old Style", "Times New Roman", serif';
var FONT_UI='system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
Object.assign(G,{FONT_DISPLAY,FONT_UI});
function font(weight,size,family){return weight+' '+size+'px '+(family||FONT_UI)}
G.labelQueue=[];
function queueLabel(x,y,text,colour,prio,small){
G.labelQueue.push({x:x,y:y,text:text,colour:colour,prio:prio,small:!!small})}
function drawLabelPill(x,y,text,colour,small){
ctx.font=font(600,small?12.5:13.5);
var w=ctx.measureText(text).width+20,h=small?22:25;
x=L.clamp(x,w/2+6,G.W-w/2-6);y=L.clamp(y,h/2+6,G.H-h/2-6);
fill('rgba(8,32,48,0.88)');
roundRect(x-w/2,y-h/2,w,h,h/2);ctx.fill();
pen('rgba(255,217,130,0.60)',1.3);
roundRect(x-w/2,y-h/2,w,h,h/2);ctx.stroke();
fill(colour);ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillText(text,x,y+0.5);ctx.textBaseline='alphabetic';
return{x:x-w/2,y:y-h/2,w:w,h:h}}
function labelPill(x,y,text,colour){drawLabelPill(x,y,text,colour,false)}
function flushLabels(){var items=G.labelQueue;G.labelQueue=[];
items.sort(function(a,b){return b.prio-a.prio});
var kept=[{x:8,y:8,w:400,h:216},
{x:G.W/2-168,y:8,w:336,h:52},
{x:G.W-266,y:8,w:258,h:216}];
if(state.chapterT>0)kept.push({x:420,y:70,w:600,h:140});
items.forEach(function(it){
ctx.font=font(600,it.small?12.5:13.5);
var w=ctx.measureText(it.text).width+20,h=it.small?22:25;
var cx=L.clamp(it.x,w/2+6,G.W-w/2-6);
var cy=L.clamp(it.y,h/2+6,G.H-h/2-6);
var rect={x:cx-w/2-3,y:cy-h/2-3,w:w+6,h:h+6};
var clash=kept.some(function(k){
return rect.x<k.x+k.w&&rect.x+rect.w>k.x&&
rect.y<k.y+k.h&&rect.y+rect.h>k.y});
if(clash)return;kept.push(rect);
drawLabelPill(it.x,it.y,it.text,it.colour,it.small)})}
function roundRect(x,y,w,h,r){beginPath();ctx.moveTo(x+r,y);
ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function glowAt(x,y,r,colour){
var g=ctx.createRadialGradient(x,y,0,x,y,r);
g.addColorStop(0,colour);g.addColorStop(1,'rgba(255,205,90,0)');
fill(g);beginPath();ctx.arc(x,y,r,0,6.2832);ctx.fill()}
function drawRoute(){if(state.stage>=8)return;
var pts=L.routeWaypoints(player.x,player.y,state.stage,!!player.inBoat,true);
var offset=(state.time*46)%38;
for(var i=0;i<pts.length-1;i++){
var a=pts[i],b=pts[i+1];var len=L.dist(a.x,a.y,b.x,b.y);
if(len<1)continue;
var ux=(b.x-a.x)/len,uy=(b.y-a.y)/len;
for(var d=offset;d<len;d+=38){
var x=a.x+ux*d,y=a.y+uy*d;
if(!G.onScreen(x,y,30))continue;
var s=G.toScreen(x,y);
var fade=0.55+0.45*Math.sin(state.time*3-d*0.02);
fill(rgba(120,70,10,0.45*fade));
beginPath();ctx.arc(s.x,s.y+2,7.6,0,6.2832);ctx.fill();
fill(rgba(255,205,80,0.95*fade));
beginPath();ctx.arc(s.x,s.y,6.4,0,6.2832);ctx.fill();
fill(rgba(255,248,220,fade));
beginPath();ctx.arc(s.x-1.5,s.y-1.5,2.2,0,6.2832);ctx.fill()}}
var obj=L.objectiveFor(state.stage);var os=G.toScreen(obj.x,obj.y);
if(os.x>-60&&os.x<G.W+60&&os.y>-60&&os.y<G.H+60){
var bobY=Math.sin(state.time*2.6)*5;
ctx.save();ctx.translate(os.x,os.y-118+bobY);
fill('rgba(255,205,80,0.30)');beginPath();
ctx.arc(0,0,26+Math.sin(state.time*3)*4,0,6.2832);ctx.fill();
drawStar(0,0,15,6.5,GOLD,'#a86e10');ctx.restore();
}else if(state.mode==='play'){
var ang=Math.atan2(os.y-G.H/2,os.x-G.W/2);
var ex=G.W/2+Math.cos(ang)*(Math.min(G.W,G.H)/2-70);
var ey=G.H/2+Math.sin(ang)*(Math.min(G.W,G.H)/2-70);
ex=L.clamp(ex,110,G.W-110);ey=L.clamp(ey,210,G.H-150);
ctx.save();ctx.translate(ex,ey);ctx.rotate(ang);
fill('rgba(8,32,48,0.85)');beginPath();
ctx.arc(0,0,21,0,6.2832);ctx.fill();pen(GOLD,2);ctx.stroke();
fill(GOLD);beginPath();
ctx.moveTo(11,0);ctx.lineTo(-6,-8);ctx.lineTo(-2.5,0);ctx.lineTo(-6,8);
ctx.closePath();ctx.fill();ctx.restore();
var metres=Math.round(L.dist(player.x,player.y,obj.x,obj.y)/10);
queueLabel(ex,ey+46,obj.label+' · '+metres+'m','#ffe9a8',60)}}
function drawStar(x,y,rOut,rIn,fillColour,strokeColour){beginPath();
for(var i=0;i<10;i++){
var r=i%2?rIn:rOut,a=i/10*6.2832-Math.PI/2;
var px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}
ctx.closePath();fill(fillColour);ctx.fill();
pen(strokeColour,1.8);ctx.stroke()}
function drawCurrents(){
L.CURRENTS.forEach(function(cur){
var dx=cur.x2-cur.x1,dy=cur.y2-cur.y1;
var len=Math.sqrt(dx*dx+dy*dy),ux=dx/len,uy=dy/len;
var px=-uy,py=ux;var flow=(state.time*55)%64;
for(var d=flow-64;d<len;d+=64){
[-0.45,0,0.45].forEach(function(lane){
var wx=cur.x1+ux*d+px*cur.width*lane;
var wy=cur.y1+uy*d+py*cur.width*lane;
if(L.nearestIsland(wx,wy).dist<1.04||!G.onScreen(wx,wy,40))return;
var s=G.toScreen(wx,wy);var fade=lane===0?0.85:0.45;
ctx.save();ctx.translate(s.x,s.y);ctx.rotate(Math.atan2(uy,ux));
ctx.lineCap='round';ctx.lineJoin='round';
pen(rgba(120,230,225,fade),lane===0?5:3.4);
beginPath();ctx.moveTo(-16,-14);ctx.lineTo(6,0);ctx.lineTo(-16,14);
ctx.stroke();
if(lane===0){pen(rgba(240,255,252,0.9),2.4);
beginPath();ctx.moveTo(-6,-9);ctx.lineTo(10,0);ctx.lineTo(-6,9);
ctx.stroke()}
ctx.restore()})}})}
function drawWindRibbons(){
var wnd=L.windAt(state.time);
var strength=player.inBoat?0.52:0.2;
var r=L.mulberry32(4242);ctx.lineCap='round';
for(var i=0;i<26;i++){
var bx=r()*(G.W+240)-120,by=r()*(G.H+160)-80;
var drift=(state.time*130+i*173)%420;
var sx=bx+wnd.x*drift,sy=by+wnd.y*drift;
var fade=Math.sin(drift/420*Math.PI);
if(fade<0.15)continue;
pen(rgba(205,245,235,strength*fade),3.4);
beginPath();ctx.moveTo(sx,sy);
ctx.quadraticCurveTo(sx+wnd.x*45-wnd.y*12,sy+wnd.y*45+wnd.x*12,
sx+wnd.x*92,sy+wnd.y*92);ctx.stroke()}}
function drawWaterGlitter(){
var sun=L.sunElevation(state.dayT),warm=Math.abs(sun)<0.45;
var col=warm?'255,190,90':(sun<0?'210,228,255':'255,246,216');
var bandX=G.W*(state.dayT<0.5?0.7:0.34);
var r=L.mulberry32(777);
for(var i=0;i<90;i++){
var gx=bandX+(r()-0.5)*300,gy=r()*G.H;
var wp=G.screenToWorld(gx,gy);
if(L.nearestIsland(wp.x,wp.y).dist<1.08)continue;
var tw=Math.sin(state.time*3+i*1.7);
if(tw<0.1)continue;
pen('rgba('+col+','+(0.16+tw*0.3)+')',2.2);ctx.lineCap='round';
var gl=7+r()*15;
beginPath();ctx.moveTo(gx-gl,gy);ctx.lineTo(gx+gl,gy);ctx.stroke()}}
function drawCargoCrates(){
L.ISLANDS.forEach(function(isl){
var cp=L.cargoPoint(isl);
if(!G.onScreen(cp.x,cp.y,90))return;
var s=G.toScreen(cp.x,cp.y);
var isDest=state.cargo&&state.cargo.to===isl.id;
var offer=state.cargo?null:L.cargoOffer(isl.id,state.deliveries);
if(isDest)glowAt(s.x,s.y-12,62,'rgba(255,205,90,0.4)');
fill('rgba(40,30,20,0.28)');beginPath();
ctx.ellipse(s.x+3,s.y+14,30,9,0,0,6.2832);ctx.fill();
[[-17,-8,26],[4,-8,26],[-7,-30,24]].forEach(function(bx,bi){
fill(bi===2?'#c49a63':'#b08552');
ctx.fillRect(s.x+bx[0],s.y+bx[1],bx[2],bx[2]-4);
pen('#7d5a36',2);
ctx.strokeRect(s.x+bx[0],s.y+bx[1],bx[2],bx[2]-4);beginPath();
ctx.moveTo(s.x+bx[0],s.y+bx[1]);
ctx.lineTo(s.x+bx[0]+bx[2],s.y+bx[1]+bx[2]-4);
ctx.moveTo(s.x+bx[0]+bx[2],s.y+bx[1]);
ctx.lineTo(s.x+bx[0],s.y+bx[1]+bx[2]-4);ctx.stroke()});
if(isDest){
queueLabel(s.x,s.y-58,'Deliver: '+state.cargo.goods,'#ffe9a8',44);
}else if(offer&&L.dist(player.x,player.y,cp.x,cp.y)<260){
queueLabel(s.x,s.y-58,
offer.goods+' → '+L.islandById(offer.to).name.split(' · ')[0],'#fff3d6',26,true)}})}
function drawWindmill(){
var s=G.toScreen(1800,2105);if(!G.onScreen(1800,2105,220))return;
ctx.save();ctx.translate(s.x,s.y);
fill('rgba(40,35,25,0.28)');beginPath();
ctx.ellipse(8,14,46,14,0,0,6.2832);ctx.fill();
fill('#f6ead0');beginPath();
ctx.moveTo(-26,12);ctx.lineTo(-16,-86);ctx.lineTo(16,-86);ctx.lineTo(26,12);
ctx.closePath();ctx.fill();
fill('rgba(0,0,0,0.10)');beginPath();
ctx.moveTo(0,-86);ctx.lineTo(16,-86);ctx.lineTo(26,12);ctx.lineTo(0,12);
ctx.closePath();ctx.fill();
fill('#b5533c');beginPath();
ctx.moveTo(-22,-86);ctx.lineTo(0,-112);ctx.lineTo(22,-86);ctx.closePath();ctx.fill();
fill('#6d4a2f');ctx.fillRect(-7,-16,14,28);
ellipse(ctx,0,-58,7,8,'#ffe9a8');
ctx.save();ctx.translate(0,-92);ctx.rotate(state.time*0.5);
for(var i=0;i<4;i++){ctx.save();ctx.rotate(i*Math.PI/2);
fill('rgba(255,250,235,0.95)');beginPath();
ctx.moveTo(0,0);ctx.lineTo(10,-14);ctx.lineTo(13,-62);ctx.lineTo(2,-66);
ctx.closePath();ctx.fill();pen('#8a623d',2.4);
beginPath();ctx.moveTo(0,0);ctx.lineTo(4,-68);ctx.stroke();ctx.restore()}
ellipse(ctx,0,0,7,7,'#8a623d');ctx.restore();ctx.restore();
if(L.dist(player.x,player.y,1800,2105)<320)
queueLabel(s.x,s.y-178,'Mistral Windmill','#fff3d6',20)}
function drawLookouts(){
L.LOOKOUTS.forEach(function(lo){
if(!G.onScreen(lo.x,lo.y,120))return;
var s=G.toScreen(lo.x,lo.y),done=!!state.lookouts[lo.island];
ctx.save();ctx.translate(s.x,s.y);
ellipse(ctx,3,8,30,9,'rgba(30,35,45,0.22)');
pen('#6d4a2f',5);ctx.lineCap='round';
[[-16,6,-11,-34],[16,6,11,-34],[0,8,0,-34]].forEach(function(g){
beginPath();ctx.moveTo(g[0],g[1]);ctx.lineTo(g[2],g[3]);ctx.stroke()});
fill('#8a623d');ctx.fillRect(-24,-42,48,9);
fill('#a87c4f');ctx.fillRect(-24,-42,48,3);
pen('#4a3a2a',3);
beginPath();ctx.moveTo(20,-42);ctx.lineTo(20,-84);ctx.stroke();
var wnd=L.windAt(state.time);
fill(done?GOLD:'#e8e3d5');beginPath();ctx.moveTo(20,-84);
ctx.lineTo(20+wnd.x*26,-78+wnd.y*10+Math.sin(state.time*6+lo.x)*3);
ctx.lineTo(20,-70);ctx.closePath();ctx.fill();
ctx.save();ctx.translate(-6,-50);ctx.rotate(-0.5);
fill('#33526e');ctx.fillRect(-4,-4,30,8);
fill('#e8c95a');ctx.fillRect(22,-5,6,10);ctx.restore();ctx.restore();
if(L.dist(player.x,player.y,lo.x,lo.y)<300)
queueLabel(s.x,s.y-104,done?'Lookout \u2726':'Lookout','#fff3d6',34,true)})}
function drawRestores(){L.RESTORES.forEach(function(rs){
if(!G.onScreen(rs.x,rs.y,160))return;
var s=G.toScreen(rs.x,rs.y),done=!!state.restored[rs.island];
var cols=['#ff8fab',GOLD,'#7fd8e8'];
ctx.save();ctx.translate(s.x,s.y);
ellipse(ctx,0,10,46,12,'rgba(30,35,45,0.20)');
if(done)glowAt(0,-56,125,'rgba(255,205,110,0.36)');
pen(done?'#6d4a2f':'#7a7468',6);ctx.lineCap='round';
beginPath();ctx.moveTo(0,8);ctx.lineTo(done?0:7,-84);ctx.stroke();
ctx.lineWidth=5;beginPath();ctx.moveTo(-44,-80);ctx.lineTo(44,-80);ctx.stroke();
[-32,0,32].forEach(function(lx,i){
var ly=-62+Math.sin(state.time*1.6+rs.x+i)*2;
pen('rgba(90,60,35,0.85)',1.6);
beginPath();ctx.moveTo(lx,-80);ctx.lineTo(lx,ly-10);ctx.stroke();
if(done)glowAt(lx,ly,36,'rgba(255,214,130,0.5)');
ellipse(ctx,lx,ly,10,12,done?cols[i]:'#9a9484');
ellipse(ctx,lx,ly,5,6.5,done?'#fff3c4':'#7d7768')});
if(done)for(var fi=0;fi<8;fi++){var fa=fi/8*6.2832+rs.x;
ellipse(ctx,Math.cos(fa)*42,8+Math.sin(fa)*10,4,3,cols[fi%3])}
ctx.restore();if(L.dist(player.x,player.y,rs.x,rs.y)<330)
queueLabel(s.x,s.y-116,done?'✦ '+rs.name
:'Old lanterns — restore ('+L.RESTORE_COST+' shells)','#fff3d6',36,true)})}
function drawCritters(){
critters.forEach(function(c){
if(!G.onScreen(c.x,c.y,80))return;
var s=G.toScreen(c.x,c.y),hop=Math.abs(Math.sin(state.time*3+c.ph));
ctx.save();
ctx.translate(s.x,s.y-(c.id==='frog'?hop*9:c.id==='moth'?26+hop*8:0));
if(c.id==='crab'){
ellipse(ctx,0,4,17,5,'rgba(30,35,45,0.2)');
ellipse(ctx,0,0,15,9,'#e8542e');ellipse(ctx,0,-3,10,6,'#f06a2e');
[-1,1].forEach(function(g){
ellipse(ctx,g*19,-6-hop*3,7,6,'#e8542e');pen('#c73e1d',2.6);
for(var i=0;i<3;i++){beginPath();ctx.moveTo(g*12,3+i*3);
ctx.lineTo(g*(22+i*3),9+i*3);ctx.stroke()}
ellipse(ctx,g*5,-11,2.6,2.6,'#fff6e0');
ellipse(ctx,g*5,-11,1.3,1.3,'#24384c')});
}else if(c.id==='kid'){
ellipse(ctx,0,12,18,5,'rgba(30,35,45,0.22)');
ellipse(ctx,0,0,17,11,'#f3e2c2');ellipse(ctx,15,-9,8,7,'#f6ead0');
pen('#8a623d',2.6);
beginPath();ctx.arc(11,-16,6,3.4,5.6);ctx.stroke();
ellipse(ctx,18,-10,1.6,1.6,'#24384c');pen('#d9c9a8',4);
[-11,11].forEach(function(lx){
beginPath();ctx.moveTo(lx,8);ctx.lineTo(lx,19);ctx.stroke()});
ellipse(ctx,-18,-4+hop*3,5,4,'#f6ead0');
}else if(c.id==='frog'){
ellipse(ctx,0,8,15,4.5,'rgba(30,35,45,0.2)');
ellipse(ctx,0,0,14,9,'#35a862');ellipse(ctx,0,3,9,5.5,'#cfe3a8');
[-7,7].forEach(function(ox){
ellipse(ctx,ox,-9,4.4,4.4,'#35a862');
ellipse(ctx,ox,-10,2.2,2.2,'#fff6e0');
ellipse(ctx,ox,-10,1.1,1.1,'#24384c')});
}else{
var flap=Math.abs(Math.sin(state.time*16+c.ph))*0.8+0.2;
glowAt(0,0,26,'rgba(255,220,130,0.4)');fill('#c9b8ff');
[-1,1].forEach(function(g){beginPath();
ctx.ellipse(g*7*flap,-2,8*flap+1,5.5,g*0.5,0,6.2832);ctx.fill()});
ellipse(ctx,0,0,2.4,6,'#4a3a7d')}
ctx.restore()});
L.WILDLIFE.forEach(function(w){
if(state.seen[w.id])return;
var spot=G.creatureSpot(w.id);
if(!spot||!G.onScreen(spot.x,spot.y,90))return;
if(L.dist(player.x,player.y,spot.x,spot.y)>460)return;
var s=G.toScreen(spot.x,spot.y),rr=26+Math.sin(state.time*3)*4;
pen('rgba(255,233,168,0.85)',2.4);
ctx.setLineDash([6,6]);ctx.lineDashOffset=-state.time*18;
beginPath();ctx.ellipse(s.x,s.y-6,rr,rr*0.55,0,0,6.2832);
ctx.stroke();ctx.setLineDash([]);
fill('#ffe9a8');ctx.font=font(700,20,FONT_DISPLAY);ctx.textAlign='center';
ctx.fillText('?',s.x,s.y-44+Math.sin(state.time*3)*3)})}
function drawPhotoSpots(){L.PHOTOS.forEach(function(ph){
if(!G.onScreen(ph.x,ph.y,110))return;
var s=G.toScreen(ph.x,ph.y),done=!!state.photos[ph.island];
var pulse=1+Math.sin(state.time*3+ph.x)*0.08;
pen(done?'rgba(168,227,200,0.9)':'rgba(255,209,102,0.95)',3);
ctx.setLineDash([9,7]);ctx.lineDashOffset=-state.time*20;
beginPath();ctx.ellipse(s.x,s.y+8,44*pulse,17*pulse,0,0,6.2832);ctx.stroke();ctx.setLineDash([]);
if(!done)glowAt(s.x,s.y-30,58,'rgba(255,220,130,0.35)');
ctx.save();ctx.translate(s.x,s.y);
ellipse(ctx,2,10,26,7,'rgba(30,35,45,0.25)');
pen('#6d4a2f',4.5);ctx.lineCap='round';
[[-15,10,-4,-22],[15,10,4,-22],[0,12,0,-22]].forEach(function(g){
beginPath();ctx.moveTo(g[0],g[1]);ctx.lineTo(g[2],g[3]);ctx.stroke()});
fill('#33526e');roundRect(-21,-46,42,27,6);ctx.fill();
pen(GOLD,2.2);roundRect(-21,-46,42,27,6);ctx.stroke();
fill('#e8c95a');ctx.fillRect(-14,-53,15,8);
ellipse(ctx,4,-32,10.5,10.5,'#bfeaf2');ellipse(ctx,4,-32,6,6,'#14707d');
ellipse(ctx,1,-35,2.4,2.4,'#ffffff');
ellipse(ctx,-14,-38,3.2,3.2,done?'#7cc46a':'#ff7b54');
if(done){pen('#a8e3c8',3.4);beginPath();ctx.moveTo(12,-52);ctx.lineTo(18,-45);ctx.lineTo(28,-60);ctx.stroke()}
ctx.restore();
if(L.dist(player.x,player.y,ph.x,ph.y)<340)
queueLabel(s.x,s.y-82,(done?'✓ ':'📷 ')+ph.name,'#ffe9a8',38,true)})}
function drawWhale(){var w=G.whale;
if(!G.onScreen(w.x,w.y,520))return;
var sh=G.toScreen(w.x,w.y+44),s=G.toScreen(w.x,w.y);
var sc=Math.max(0.58,Math.min(1.05,G.camera.zoom))*1.18;
var bob=Math.sin(state.time*1.1)*9*sc;
fill('rgba(6,32,52,0.34)');beginPath();
ctx.ellipse(sh.x,sh.y,205*sc,44*sc,w.a,0,6.2832);ctx.fill();
fill('rgba(6,32,52,0.20)');beginPath();
ctx.ellipse(sh.x,sh.y,150*sc,30*sc,w.a,0,6.2832);ctx.fill();
var by=s.y-118*sc+bob;
ctx.save();ctx.translate(s.x,by);ctx.rotate(w.a);
if(Math.cos(w.a)<0)ctx.scale(1,-1);
ctx.scale(sc,sc);
var tail=Math.sin(state.time*2.2)*0.16;
ctx.save();ctx.translate(-168,0);ctx.rotate(tail);
fill('#2e6d8c');beginPath();ctx.moveTo(6,0);
ctx.quadraticCurveTo(-52,-44,-96,-52);ctx.quadraticCurveTo(-66,-8,-58,0);
ctx.quadraticCurveTo(-66,10,-92,44);ctx.quadraticCurveTo(-48,38,8,8);
ctx.closePath();ctx.fill();
fill('rgba(255,255,255,0.20)');beginPath();ctx.moveTo(-8,-4);
ctx.quadraticCurveTo(-48,-34,-82,-44);ctx.quadraticCurveTo(-56,-12,-50,-2);
ctx.closePath();ctx.fill();ctx.restore();
var bodyGrad=ctx.createLinearGradient(0,-62,0,62);
bodyGrad.addColorStop(0,'#4a9db8');bodyGrad.addColorStop(0.55,'#2e7d9c');
bodyGrad.addColorStop(1,'#1f5d7d');
fill(bodyGrad);beginPath();ctx.moveTo(196,6);
ctx.quadraticCurveTo(168,-44,84,-56);ctx.quadraticCurveTo(-40,-68,-142,-30);
ctx.quadraticCurveTo(-182,-12,-176,4);ctx.quadraticCurveTo(-120,38,-20,50);
ctx.quadraticCurveTo(96,60,164,34);ctx.quadraticCurveTo(196,22,196,6);
ctx.closePath();ctx.fill();
fill('#dceef2');beginPath();ctx.moveTo(188,14);
ctx.quadraticCurveTo(120,52,6,54);ctx.quadraticCurveTo(-96,50,-158,16);
ctx.quadraticCurveTo(-70,34,40,32);ctx.quadraticCurveTo(140,30,188,14);
ctx.closePath();ctx.fill();
pen('rgba(31,93,125,0.35)',2);
for(var gi=0;gi<5;gi++){beginPath();
ctx.moveTo(60+gi*24,44-gi*2);ctx.quadraticCurveTo(74+gi*24,30,66+gi*24,16);ctx.stroke()}
var fin=Math.sin(state.time*2.2+1)*0.22;
ctx.save();ctx.translate(38,38);ctx.rotate(0.5+fin);
fill('#2e6d8c');beginPath();ctx.moveTo(0,0);
ctx.quadraticCurveTo(-16,52,-52,72);ctx.quadraticCurveTo(-6,66,26,22);
ctx.closePath();ctx.fill();ctx.restore();
ctx.save();ctx.translate(-28,-40);ctx.rotate(-0.4-fin*0.5);
fill('#357d9c');beginPath();ctx.moveTo(0,0);
ctx.quadraticCurveTo(6,-44,-26,-66);ctx.quadraticCurveTo(24,-52,34,-8);
ctx.closePath();ctx.fill();ctx.restore();
[[-96,-34],[-52,-46],[2,-52],[58,-48]].forEach(function(p,i){
ellipse(ctx,p[0],p[1],7-i,5-i*0.6,'rgba(255,233,168,0.85)')});
pen('rgba(90,70,50,0.8)',2);beginPath();
ctx.moveTo(-118,-40);ctx.quadraticCurveTo(-10,-72,104,-50);ctx.stroke();
for(var li=0;li<7;li++){var lx=-104+li*34,ly=-50-Math.sin(li/6*Math.PI)*13;
ellipse(ctx,lx,ly,5.5,7,['#ff8fab',GOLD,'#7fd8e8'][li%3]);
ellipse(ctx,lx,ly,2.6,3.6,'#fff6d8')}
ellipse(ctx,142,-8,7,7,'#12303f');ellipse(ctx,144.5,-10.5,2.6,2.6,'#ffffff');
pen('rgba(18,48,63,0.75)',3);ctx.lineCap='round';beginPath();
ctx.arc(158,8,26,0.25,1.5);ctx.stroke();
ellipse(ctx,122,12,11,7,'rgba(255,143,171,0.55)');
if(player.onWhale){fill('#b5533c');roundRect(-34,-64,72,17,8);ctx.fill();
pen(GOLD,2.4);roundRect(-34,-64,72,17,8);ctx.stroke();
fill('#7d3a2e');ctx.fillRect(-34,-50,72,6)}
ctx.restore();
if(player.onWhale)G.drawPersonAt(s.x,by-58*sc,
{c:'#14707d',hat:'#e8c95a',scarf:'#d94f4f',lantern:true},
Math.cos(w.a)>=0?1:-1,0,false,false);
if(L.dist(player.x,player.y,w.x,w.y)<920&&!player.onWhale)
queueLabel(s.x,by-96*sc,'✦ The Sky-Whale','#ffe9a8',40,true)}
Object.assign(G,{font,queueLabel,drawLabelPill,labelPill,flushLabels,roundRect,
glowAt,drawRoute,drawStar,drawCurrents,drawWindRibbons,drawWaterGlitter,
drawCargoCrates,drawWindmill,drawLookouts,drawRestores,drawCritters,
drawPhotoSpots,drawWhale});
})();
