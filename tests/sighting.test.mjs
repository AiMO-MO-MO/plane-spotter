import test from 'node:test';
import assert from 'node:assert/strict';
import {cardRecord,flightPoint} from '../lib/card-record.ts';
import {targetLook} from '../lib/sky-guide.ts';
import {shutterPosition,aircraftFix,photoTraffic,sightingTrack,snapshotTrack} from '../lib/sighting.ts';

const jet={hex:'abc123',lat:30,lon:-97,altitude:4000,heading:90,speed:300,positionAt:1020};
const snapshot=(...contacts)=>({contacts,observedAt:1020});
test('ranks at the shutter time and keeps original coordinates for the card',()=>{
 const passed={...jet,lon:-96.968};
 const second={...jet,hex:'abc234',speed:0,lat:30.01};
 const matches=photoTraffic([snapshot(second,passed)],30,-97,1000);
 assert.equal(matches[0].hex,passed.hex);
 assert.equal(matches[0].lon,passed.lon);
 assert.ok(matches[0].distance<.1);
});
test('two reports can bracket an older photo, stale or far reports cannot match alone',()=>{
 const before={...jet,positionAt:930,lat:29.9};
 const after={...jet,positionAt:1070,lat:30.1};
 const far={...jet,lat:31};
 assert.equal(photoTraffic([snapshot(before,far)],30,-97,1000).length,0);
 const matches=photoTraffic([snapshot(before),snapshot(after)],30,-97,1000);
 assert.equal(matches.length,1);
 assert.ok(matches[0].distance<.01);
});
test('only a moving flight segment close to the actual sighting is replayable',()=>{
 const a={time:1000,lat:30,lon:-97},b={...a,time:1020,lat:30.02};
 assert.deepEqual(sightingTrack([b,a,a,{...b,time:1350}],1010),[a,b]);
 assert.deepEqual(sightingTrack([a,b],1600),[]);
 assert.deepEqual(sightingTrack([a,{...a,time:1050}],1020),[]);
 assert.deepEqual(sightingTrack([a,{...b,time:1210}],1100),[]);
});

test('a live and cached copy of the same report at the shutter match once',()=>{
 const matches=photoTraffic([snapshot(jet),snapshot(jet)],30,-97,1020);
 assert.equal(matches.length,1);
 assert.equal(matches[0].distance,0);
});
test('rebuild a path only from reports of this same plane at this sighting',()=>{
 const earlier={...jet,lat:29.99,positionAt:990};
 const other={...jet,hex:'abcd12',positionAt:1005};
 const reports=[snapshot(jet),snapshot(other,earlier),snapshot(earlier)];
 assert.deepEqual(snapshotTrack(reports,jet.hex,1000).map(p=>p.time),[990,1020]);
 assert.deepEqual(snapshotTrack(reports,other.hex,1000),[]);
 assert.deepEqual(snapshotTrack(reports,jet.hex,2000),[]);
});

test('bracketing reports supply a separate shutter position without changing recorded fixes',()=>{
 const a={...jet,lat:30.05,positionAt:990,altitude:1500};
 const b={...jet,lat:30.09,positionAt:1010,altitude:2500};
 const shots=[snapshot(a),snapshot(b)];
 const [p]=photoTraffic(shots,30,-97,1000);
 assert.ok(Math.abs(p.interpolated.lat-30.07)<1e-6);
 assert.equal(p.interpolated.altitude,2000);
 assert.equal(p.lat,a.lat);
 assert.deepEqual(snapshotTrack(shots,a.hex,1000).map(p=>p.time),[990,1010]);
 assert.equal(photoTraffic([snapshot(a)],30,-97,1000)[0].interpolated,undefined);
});

test('a 145-knot climbing approach corrects a six-degree tilt error without changing the record',()=>{
 const eye={lat:30,lon:-97,altitude:0};
 const p={...jet,lat:30.0235,speed:145,heading:180,altitude:2000,verticalRate:1800};
 const predicted=shutterPosition(p,1040);
 const tilt=x=>targetLook(eye,x,1040,1040).elevation;
 const truth=tilt({...p,lat:30.0100831,positionAt:1040,altitude:2600});
 const level=shutterPosition({...p,verticalRate:undefined},1040);
 assert.ok(truth-tilt(level)>6);
 assert.ok(Math.abs(tilt(predicted)-truth)<.001);
 assert.equal(p.altitude,2000);
 assert.equal(cardRecord(p).altitude,2000);
 for(const saved of [cardRecord(p),flightPoint(p),aircraftFix(p,1020)]){
  assert.ok(!('verticalRate' in saved));
 }
 assert.equal(shutterPosition({...p,verticalRate:-1800},1000).altitude,2600);
 assert.equal(shutterPosition({...p,verticalRate:-1800},1040).altitude,1400);
});
test('brackets win over rates, while missing, extreme and stale motion cannot invent a height',()=>{
 const p={...jet,verticalRate:1200};
 const point={time:1000,lat:30.12,lon:-97.12,altitude:3050};
 const exact=shutterPosition({...p,interpolated:point},1000);
 assert.equal(exact.altitude,3050);
 assert.equal(exact.lon,point.lon);
 for(const change of [{verticalRate:Infinity},{verticalRate:7000},{verticalRate:undefined},{positionAt:900},{positionAt:undefined}])
  assert.equal(shutterPosition({...p,...change},1000).altitude,jet.altitude);
 assert.equal(shutterPosition({...p,altitude:null},1000).altitude,null);
 assert.equal(shutterPosition(p,1051).lon,jet.lon);
 assert.ok(shutterPosition({...p,lon:179.999},1030).lon<0);
 assert.ok(shutterPosition(p,1000).lon<jet.lon);
});
test('photo ranking uses estimated range but keeps reported altitude',()=>{
 const rising={...jet,speed:0,verticalRate:1800};
 const level={...jet,speed:0,altitude:3700,hex:'abc234'};
 const [choice]=photoTraffic([snapshot(rising,level)],30,-97,1000);
 assert.equal(choice.hex,rising.hex);
 assert.equal(choice.altitude,4000);
});

test('the possible flight is a small snapshot, separate from a track or airframe',()=>{
 const possible={speed:203.2,altitude:2500,heading:91.3,callsign:'SWA2903',hex:'abcdef',lat:30};
 const a={name:'Jet',type:'B737',suggested:true,matchNote:{basis:'motion',flight:possible,phone:{},score:95}};
 const safe=cardRecord(a);
 assert.deepEqual(safe.matchNote,{basis:'motion',flight:{speed:203,altitude:2500,heading:91,callsign:'SWA2903'}});
 assert.deepEqual(cardRecord(safe),safe);
 for(const change of [{hex:'abcdef'},{timeUnknown:true},{radarPick:true},{registration:'N1234'},{suggested:false}])
  assert.equal(cardRecord({...a,...change}).matchNote,undefined);
 for(const flight of [{...possible,speed:NaN},{...possible,heading:-1},{...possible,altitude:'hello'}])
  assert.deepEqual(cardRecord({...a,matchNote:{basis:'motion',flight}}).matchNote,{basis:'motion'});
 assert.deepEqual(cardRecord({...a,matchNote:{basis:'shared',flight:possible}}).matchNote,{basis:'shared'});
});
test('replays never draw a teleport and respect date line crossings',()=>{
 const a={lat:30,lon:179.995,time:1000},b={lat:30,lon:-179.995,time:1005};
 const jump={...a,time:1006,lat:39};
 assert.deepEqual(sightingTrack([a,b,jump],1004),[a,b]);
 assert.deepEqual(sightingTrack([b,jump],1005),[]);
});
