import {test} from 'node:test';
import assert from 'node:assert/strict';
import {radarGuide,heightWords,skyChoices,radarChoices,cameraBasis,cameraAttitude,compassOffset,aimAt,targetLook,projectedPosition,signedAngle,skyMarker,skySpotting,spottingLimitMiles} from '../lib/sky-guide.ts';
const close=(a,b,t=.001)=>assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`);
test('rear camera faces north upright, points higher when tilted, and honors landscape roll',()=>{
 const north=cameraBasis(0,90,0);close(north.forward[1],1);close(north.forward[2],0);
 assert.equal(aimAt([1,0,0],north).instruction,'Turn right');assert.equal(aimAt([-1,0,0],north).instruction,'Turn left');
 assert.equal(aimAt([0,Math.cos(Math.PI/6),.5],north).instruction,'Tilt up');
 assert.equal(aimAt([0,1,0],north,false).aligned,false);
 const tilted=cameraBasis(0,120,0);assert.equal(aimAt(tilted.forward,tilted).aligned,true);
});
test('the same sky direction gives matching cues in portrait and both landscape rotations',()=>{
 // Facing north, top edge pointing west (+90 CCW) or east (270, legacy -90).
 for(const basis of [cameraBasis(0,90,0),cameraBasis(90,0,-90,90),cameraBasis(270,0,90,270),cameraBasis(270,0,90,-90)]){
  close(basis.forward[1],1);close(basis.right[0],1);close(basis.up[2],1);
  const east=aimAt([.5,.86,.1],basis),higher=aimAt([0,.5,.866],basis);
  assert.equal(east.instruction,'Turn right');assert.ok(skyMarker(east).left>50);
  assert.equal(higher.instruction,'Tilt up');assert.ok(skyMarker(higher).top<50);
 }
});
test('lift after flat compass calibration and keep tipping toward a high plane, even past a 90 degree gap',()=>{
 const target=[0,.5,Math.sqrt(.75)];
 for(const pitch of [0,30,59,60,61,90,125]){
  const aim=aimAt(target,cameraBasis(0,pitch,0));
  assert.equal(aim.instruction,'Tilt up');
  assert.equal(aim.aligned,false);
  close(skyMarker(aim).rotation,0);
 }
 assert.ok(aimAt(target,cameraBasis(0,150,0)).aligned);
 // With the camera pointing at the floor, lift before choosing a turn.
 assert.equal(aimAt([0,-1,.1],cameraBasis(0,0,0)).instruction,'Tilt up');
 assert.equal(aimAt([0,-1,.1],cameraBasis(0,90,0)).instruction,'Turn right');
});
test('iOS relative yaw is calibrated from a flat compass sample, never arbitrary alpha',()=>{
 const offset=compassOffset(20,0,0,90,10);assert.equal(offset,110);
 const east=cameraBasis(20-offset,90,0);close(east.forward[0],1);
 assert.equal(compassOffset(20,90,0,90,10),null);assert.equal(compassOffset(20,0,0,90,-1),null);
 close(signedAngle(359-1),-2);
});
const eye={lat:30,lon:-97,altitude:300,accuracy:10,timestamp:100000};
const plane={lat:30.01,lon:-97,altitude:5000,positionAt:100,seen:0,speed:null,heading:null};
test('sky bearing uses observer altitude and curvature; stale positions cannot claim alignment',()=>{
 const look=targetLook(eye,plane,100,110);close(signedAngle(look.bearing),0);assert.ok(look.elevation>40);assert.equal(look.fresh,true);
 assert.equal(targetLook(eye,plane,100,131).fresh,false);
 assert.equal(targetLook(eye,{...plane,altitude:null},100,110).elevation,null);
});
test('moving plane estimate is bounded to twenty seconds and wraps the date line',()=>{
 const p={...plane,lon:179.999,speed:200,heading:90};
 const short=projectedPosition(p,100,120),long=projectedPosition(p,100,600);
 close(short.lon,long.lon);assert.ok(short.lon<0);assert.equal(short.estimated,true);
});
test('search marker stays in view only when the target is in front; edge cues point toward it',()=>{
 const face=cameraBasis(0,90,0),center=skyMarker(aimAt([0,1,0],face));
 assert.equal(center.inView,true);close(center.left,50);close(center.top,50);
 const right=skyMarker(aimAt([1,0,0],face)),left=skyMarker(aimAt([-1,0,0],face));
 assert.equal(right.inView,false);close(right.left,86);close(right.rotation,90);
 assert.equal(left.inView,false);close(left.left,14);close(left.rotation,-90);
 const up=skyMarker(aimAt([0,0,1],face));assert.equal(up.inView,false);close(up.top,16);close(up.rotation,0);
 const back=skyMarker(aimAt([0,-1,0],face));assert.equal(back.inView,false);
 assert.ok(Number.isFinite(back.left)&&Number.isFinite(back.top)&&Number.isFinite(back.rotation));
});

test('sky distance includes height: a jet 1.1 miles across can be over six miles from the viewer',()=>{
 const observer={...eye,altitude:0},p={...plane,lat:30.016,altitude:35000};
 const look=targetLook(observer,p,100,100);
 assert.ok(look.groundKm*.621371>1&&look.groundKm*.621371<1.2);
 assert.ok(look.rangeKm*.621371>6);
 const state=skySpotting(look,true,false,spottingLimitMiles('Passenger jet'));
 assert.equal(state.code,'far');assert.equal(state.guide,false);
});
test('a nearby elevated plane permits guidance, while distant and horizon targets pause it',()=>{
 const look=targetLook(eye,plane,100,110);
 assert.equal(skySpotting(look,true,false,spottingLimitMiles('Prop plane')).guide,true);
 assert.equal(skySpotting({...look,rangeKm:4},true,false,spottingLimitMiles('Prop plane')).code,'far');
 assert.equal(skySpotting({...look,elevation:2},true,false,5).code,'low');
 assert.equal(skySpotting({...look,elevation:-6},true,false,5).guide,false);
});
test('old or missing targets, missing height, bad range and stale GPS never provide directional cues',()=>{
 const look=targetLook(eye,plane,100,110);
 for(const [sample,gps,lost,code] of [[{...look,fresh:false},true,false,'stale'],[look,true,true,'lost'],[look,false,false,'location'],[null,false,false,'location'],[{...look,elevation:null},true,false,'height'],[{...look,rangeKm:NaN},true,false,'invalid']]){
  const state=skySpotting(sample,gps,lost,3);assert.equal(state.code,code);assert.equal(state.guide,false);
 }
 assert.equal(skySpotting(look,true,false,3).guide,true);
 assert.equal(skySpotting(targetLook(eye,plane,100,131),true,false,3).guide,false);
});
test('stale aircraft stop moving in the guide rather than extrapolating an old direction',()=>{
 const p={...plane,speed:500,heading:90};
 const stale=targetLook(eye,p,100,131),fixed=targetLook(eye,{...p,speed:null,heading:null},100,131);
 assert.equal(stale.estimated,false);close(stale.bearing,fixed.bearing);close(stale.rangeKm,fixed.rangeKm);
});

test('the sky list leads with a visible aircraft and includes height in the distance',()=>{
 const observer={lat:30,lon:-97,altitude:100};
 const plane={hex:'abc000',lat:30.015,lon:-97,altitude:3000,positionAt:1000};
 const cruise={...plane,hex:'abc001',lat:30.001,altitude:36000};
 const stale={...plane,hex:'abc002',lat:30.002,positionAt:950};
 const list=skyChoices([cruise,stale,plane],observer,1000,1000,()=>'Passenger jet');
 assert.equal(list[0].plane.hex,plane.hex);
 assert.deepEqual(list.map(row=>row.ready),[true,false,false]);
 assert.ok(list[2].plane.distance>10);
});

test('only a fresh high overhead target unlocks the high sky guide when nothing is close',()=>{
 const o={lat:30,lon:-97,altitude:100};
 const jet={lat:30.008,lon:-97,altitude:35000,positionAt:1000};
 const look=targetLook(o,jet,1000,1000);
 assert.equal(skySpotting(look,true,false,5).guide,false);
 assert.equal(skySpotting(look,true,false,5,true).guide,true);
 for(const bad of [{fresh:false},{elevation:8},{elevation:null},{rangeKm:34},{heightKm:1}])
  assert.equal(skySpotting({...look,...bad},true,false,5,true).guide,false);
 assert.equal(skySpotting(look,false,false,5,true).guide,false);
 assert.equal(skySpotting(look,true,true,5,true).guide,false);
 const list=skyChoices([jet,{...jet,altitude:4200}],o,1000,1000,()=>'Passenger jet');
 assert.equal(list[0].ready,true);assert.equal(list[1].high,true);
 assert.match(heightWords(35000,100),/above you/);
 assert.match(heightWords(35000,null),/sea level/);
});

test('radar shows distant traffic without offering false camera guidance',()=>{
 const o={lat:30,lon:-97,altitude:160};
 const far={hex:'000001',lat:30.18,lon:-97,altitude:6000,positionAt:1000};
 const high={...far,hex:'000002',lat:30.01,altitude:35000};
 const close={...far,hex:'000003',lat:30.012,altitude:2400};
 const scan=planes=>radarChoices(skyChoices(planes,o,1000,1000,()=>'Passenger jet'));
 const onlyFar=scan([far,{...far,altitude:null},{...far,altitude:100},{...far,positionAt:957}]);
 assert.equal(onlyFar.dots.length,1);
 assert.equal(onlyFar.feature.ready||onlyFar.feature.high,false);
 assert.equal(scan([far,high]).feature.plane.hex,high.hex);
 const full=scan([far,close,high]);
 assert.equal(full.dots.length,3);
 assert.equal(full.feature.plane.hex,close.hex);
 assert.equal(scan([]).feature,null);
});

test('radar keeps the selected aircraft on refresh, even in a busy sky, and drops stale picks',()=>{
 const o={lat:30,lon:-97,altitude:160};
 const busy=Array.from({length:43},(_,i)=>({hex:String(100000+i),lat:30.02+i/250,lon:-97,altitude:5000,positionAt:1000}));
 const scan=()=>radarChoices(skyChoices(busy,o,1000,1000,()=>'Passenger jet'),'100042');
 assert.equal(scan().dots.length,43);
 assert.equal(scan().feature.plane.hex,'100042');
 busy[42].positionAt=955;
 assert.equal(scan().dots.length,42);
 assert.equal(scan().feature.plane.hex,'100000');
});

test('distant and low radar picks get directions without a false lock',()=>{
 const far=targetLook({lat:30,lon:-97,altitude:160},{lat:30.18,lon:-97,altitude:6000,positionAt:1000},1000,1000);
 for(const look of [far,{...far,elevation:1}]){
  const guide=radarGuide(look,true,false,5);
  assert.ok(guide.guide&&guide.approximate);
 }
 for(const bad of [{fresh:false},{elevation:0},{elevation:-1},{elevation:null}]){
  assert.equal(radarGuide({...far,...bad},true,false,5).guide,false);
 }
 assert.equal(radarGuide(far,false,false,5).guide,false);
 assert.equal(radarGuide(far,true,true,5).guide,false);
 assert.equal(radarGuide({...far,rangeKm:4},true,false,5).approximate,false);
});

test('a missing plane stays lost across cached replies until its own later fix arrives',async()=>{
 const {advanceSkyTarget}=await import('../lib/sky-guide.ts');
 const contact={...plane,hex:'abcdef',type:'C172',registration:'N222',positionAt:99};
 const original={contact,observedAt:100,missing:false};
 const lost=advanceSkyTarget(original,{contact:null,observedAt:105},106);
 assert.ok(lost.missing);
 for(const reply of [
  {contact,observedAt:100},
  {contact:{...contact,positionAt:103},observedAt:108},
  {contact:{...contact,hex:'abc000',positionAt:107},observedAt:108},
  {contact:{...contact,positionAt:1000},observedAt:108}
 ])assert.equal(advanceSkyTarget(lost,reply,109).missing,true);
 const back=advanceSkyTarget(lost,{contact:{...contact,positionAt:109,type:'',registration:''},observedAt:110},111);
 assert.equal(back.missing,false);
 assert.equal(back.contact.type,'C172');
 assert.equal(back.contact.registration,'N222');
 assert.equal(back.contact.positionAt,109);
 assert.equal(advanceSkyTarget(back,{contact:null,observedAt:108},112),back);
 assert.equal(advanceSkyTarget(back,{contact,observedAt:112},113),back);
});

test('a normal hand position anchors iPhone yaw before the phone rises, without a flat step',()=>{
 const read=cameraAttitude();
 const ios={type:'deviceorientation',alpha:20,beta:58,gamma:12,absolute:false,webkitCompassHeading:73,webkitCompassAccuracy:7};
 read(ios,0,1000);
 const up={...ios,beta:103,gamma:0,alpha:15,webkitCompassHeading:258};
 const shot=read(up,0,1250);
 close(shot.direction.bearing,78);close(shot.direction.tilt,13);close(shot.direction.compassError,7);
 close(read(up,90,1260).direction.bearing,78);
 assert.equal(read(up,0,4000).direction.bearing,undefined);
 assert.equal(cameraAttitude()(up).direction.bearing,undefined);
});
test('invalid compass and relative-only yaw never supply a direction',()=>{
 const read=cameraAttitude();
 const ios={type:'deviceorientation',alpha:20,beta:50,gamma:0,absolute:false,webkitCompassHeading:43,webkitCompassAccuracy:4};
 read(ios);
 for(const bad of [{webkitCompassAccuracy:-1},{webkitCompassHeading:-1},{webkitCompassAccuracy:45},{alpha:null}]){
  assert.equal(read({...ios,...bad}).direction.bearing,undefined);
  assert.equal(read({...ios,beta:90}).basis,null);
 }
 assert.equal(read({...ios,beta:NaN}),undefined);
 const relative={type:'deviceorientation',alpha:20,beta:98,gamma:0,absolute:false};
 close(read(relative,0,2000).direction.tilt,8);
 assert.equal(read(relative,0,2010).direction.bearing,undefined);
 close(read({...relative,type:'deviceorientationabsolute'},0,2020).direction.bearing,340);
 assert.equal(read(relative,0,2030),undefined);
 assert.equal(read(relative,0,2330).direction.bearing,undefined);
});
