// Rounded reference dimensions in feet, not measurements of an individual sighting.
// FAA aircraft characteristics database, columns P/Q and R.
// https://www.faa.gov/airports/engineering/aircraft_char_database/aircraft_data
const dimensions:Record<string,number[]>={
 // Piper J-3 Cub, Smithsonian National Air and Space Museum https://access.si.edu/object/nasm_A19771128000
 J3:[35,22],
 A359:[212,219],B744:[196,232],B748:[224,250],C130:[133,98],C150:[33,24],C17:[170,174],
 C206:[36,28],C210:[37,28],C310:[37,32],C414:[44,36],C510:[43,41],C560:[54,49],C680:[63,64],
 C700:[69,73],C750:[64,72],DA40:[39,26],DHC2:[48,30],DHC6:[65,52],E190:[94,119],E50P:[40,42],
 F16:[33,49],FA50:[62,61],FA7X:[86,76],HDJT:[40,41],NAVI:[33,28],P51:[37,32],PA18:[35,23],
 PC24:[56,55],T38:[25,46],T6:[42,29],
 // CAF museum reference aircraft (catalog IDs in heritage.mjs).
 P39:[34,30],BE18:[48,34],C47:[96,64],BT13:[42,29],SB2C:[50,37],A26:[70,50],
 B29:[141,99],B24:[110,68],PT19:[37,29],ST75:[32],
 // Representative variants. See docs/central-texas.md.
 DA20:[36,24],DA62:[48,30],C5:[223,247],P40:[37],B17:[104],SR71:[56],F18:[40,56],
 U2:[105,63],A388:[262,239],
 R22:[25],R66:[33],B505:[37],B429:[38],B212:[48],A109:[36],A139:[45],S76:[44],EC35:[33],EC45:[35]
};
export function referenceSize(code?:string){
 return code&&Object.hasOwn(dimensions,code)?dimensions[code]:undefined;
}
