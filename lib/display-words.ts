// Only display reviewed words and short, recognizable identifiers.
// Matching still uses the full report, including unfamiliar call signs.
const airlines=new Set('AAL DAL UAL SWA ASA FFT JBU NKS SKW RPA ENY EDV PDT JIA GJS AAY UPS FDX GTI ATN ABX BAW DLH KLM ACA AMX VOI VIV QFA ANZ UAE AFR VIR WJA'.split(' '));
export function flightLabel(value?:string){
 const code=value?.trim().toUpperCase()||'';
 return /^[A-Z]{3}[0-9]{1,4}[A-Z]?$/.test(code)&&airlines.has(code.slice(0,3))?code:'';
}
export function tailLabel(value?:string){
 const code=value?.trim().toUpperCase()||'';
 return /^N[1-9][0-9]{0,4}[A-HJ-NP-Z]{0,2}$/.test(code)&&code.length<=6?code:'';
}

// Known names work for old cards too. Never print a provider's free-text field.
const cities:Record<string,string>={
 AUS:'Austin',DFW:'Dallas–Fort Worth',DAL:'Dallas',IAH:'Houston',HOU:'Houston',SAT:'San Antonio',ACT:'Waco',GRK:'Killeen',
 DEN:'Denver',MCO:'Orlando',JFK:'New York',LGA:'New York',EWR:'Newark',BOS:'Boston',ORD:'Chicago',MDW:'Chicago',
 MIA:'Miami',FLL:'Fort Lauderdale',ATL:'Atlanta',CLT:'Charlotte',PHX:'Phoenix',LAS:'Las Vegas',SFO:'San Francisco',SJC:'San Jose',
 LAX:'Los Angeles',SAN:'San Diego',SEA:'Seattle',PDX:'Portland',BNA:'Nashville',MSY:'New Orleans',STL:'St. Louis',
 MSP:'Minneapolis',DTW:'Detroit',BWI:'Baltimore',DCA:'Washington',IAD:'Washington',PHL:'Philadelphia',TPA:'Tampa',
 LHR:'London',AMS:'Amsterdam',FRA:'Frankfurt',MEX:'Mexico City',CUN:'Cancún',YYZ:'Toronto',CDG:'Paris',YVR:'Vancouver',GDL:'Guadalajara',SLC:'Salt Lake City',MEM:'Memphis',IND:'Indianapolis',MCI:'Kansas City',OKC:'Oklahoma City',TUL:'Tulsa',OMA:'Omaha',RDU:'Raleigh',HNL:'Honolulu',ABQ:'Albuquerque',ELP:'El Paso',LBB:'Lubbock',AMA:'Amarillo',GTU:'Georgetown',HYI:'San Marcos',TPL:'Temple',EDC:'Austin',BMQ:'Burnet',ILE:'Killeen'
};
const knownPlaces=['Georgetown','Salado','Taylor','Killeen','Temple','Burnet','San Marcos','McGregor','Lago Vista','New Braunfels','Fort Worth','Houston','Round Rock','Cedar Park','Mabel Davis Park',...Object.values(cities)];
const places=new Map(knownPlaces.map(name=>[name.toLowerCase(),name]));
export function placeLabel(value?:string){
 const key=value?.trim().toLowerCase().replace(/, (tx|texas)$/,'');
 return key?places.get(key):undefined;
}
export function airportLabel(value?:string){
 if(!value)return;
 if(Object.hasOwn(cities,value))return cities[value];
 const key=value.toLowerCase().replace(/[–—-]/g,' ').replace(/ (international |regional |executive )?airport$/,'').trim();
 if(key==='austin bergstrom')return 'Austin';
 if(key==='dallas fort worth'||key==='dallas/fort worth')return cities.DFW;
 if(key==='dallas love field')return 'Dallas';
 if(key==='george bush intercontinental')return 'Houston';
 if(key==='john f kennedy')return cities.JFK;
 return places.get(key);
}
export function tripLabel(route?:{from:string;to:string}){
 const from=airportLabel(route?.from),to=airportLabel(route?.to);
 return from&&to&&from!==to?{from,to}:undefined;
}
