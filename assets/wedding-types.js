/** Ring types beyond the classic wedding band: engagement ring and memoire, with their starting designs. */
export const MAX_RINGS=4;
export const TYPES={profile:'Trauring',engagement:'Verlobungsring',memoire:'Memoire-Ring'};
export const TYPE_TEXT={profile:'Ein weiterer Trauring, frei gestaltbar.',engagement:'14 Entwürfe mit Aufsatzfassung, mit und ohne Steinreihe auf der Schiene.',memoire:'Schmaler Ring mit Steinen ringsum, in vier Fassarten.'};
// Memoire bands come in three widths, each with a fixed height and the stones that fit it.
// `space` is the metal between two neighbouring stones in mm.
export const MEMOIRE={
 heights:{2:1.6,2.5:1.8,3:2},
 presets:{bezel:'Eingerieben',section:'Verschnitt',channel:'Kanal',bar:'Steg'},
 space:{bezel:.4,section:.26,channel:.22,bar:1.5},
 sizes:{
  2:{bezel:['brilliant-50-0'],section:['brilliant-50-0'],channel:['brilliant-50-0'],bar:['brilliant-150-0']},
  2.5:{bezel:['brilliant-100-0','brilliant-150-0'],section:['brilliant-100-0','brilliant-150-0'],channel:['brilliant-100-0','brilliant-150-0'],bar:['brilliant-200-0','brilliant-300-0']},
  3:{bezel:['brilliant-200-0'],section:['brilliant-200-0'],channel:['brilliant-200-0'],bar:['brilliant-400-0']}
 }
};
export const memoireWidths=Object.keys(MEMOIRE.heights).map(Number).sort((a,b)=>a-b);
// Which configuration steps a ring type has (indices into STEPS).
export const stepsFor=k=>k.type==='memoire'?[1,2,3,5]:[0,1,2,3,4,5];

const solitaire=(id,label,stone={})=>({id,type:'engagement',label,ring:{profile:'PB04',width:2,height:1.5,size:54,stone:{preset:'top',cut:'brilliant',quality:'lab-grown/F/VS',size:'brilliant-5000-0',mounting:'round4',mountingMetal:'585-yellow',...stone}}});
const pave=(id,label,stone={})=>solitaire(id,label,{preset:'combined',setting:'top',secondarySetting:'section',secondaryQuality:'lab-grown/F/VS',secondarySize:'brilliant-150-0',secondaryQuantity:'ringDependent33',...stone});
const memoire=(preset,label)=>({id:'memoire-'+preset,type:'memoire',label,ring:{width:2,size:54,stone:{preset,quantity:'ringDependent100'}}});
export const TEMPLATES=[
 solitaire('solitaer-4','Solitär, vier Krappen'),
 solitaire('solitaer-6','Solitär, sechs Krappen',{mounting:'round6'}),
 solitaire('solitaer-princess','Solitär Princess',{cut:'princess',size:'princess-5000-0'}),
 solitaire('solitaer-cushion','Solitär Cushion',{cut:'cushion',size:'cushion-5000-0'}),
 solitaire('solitaer-radiant','Solitär Radiant',{cut:'radiant',size:'radiant-5000-0'}),
 solitaire('solitaer-oval','Solitär Oval',{cut:'oval',size:'oval-5000-0'}),
 solitaire('gross-4','Einkaräter, vier Krappen',{size:'brilliant-10000-0'}),
 solitaire('gross-6','Einkaräter, sechs Krappen',{size:'brilliant-10000-0',mounting:'round6'}),
 solitaire('solitaer-gruen','Solitär, grüner Stein',{quality:'green'}),
 pave('pave-4','Steinreihe, vier Krappen'),
 pave('pave-6','Steinreihe, sechs Krappen',{mounting:'round6'}),
 pave('pave-princess','Steinreihe Princess',{cut:'princess',size:'princess-5000-0'}),
 pave('pave-radiant','Steinreihe Radiant',{cut:'radiant',size:'radiant-5000-0'}),
 pave('pave-gruen','Steinreihe, grüne Steine',{size:'brilliant-7500-0',mounting:'round6',secondaryQuality:'green'}),
 memoire('bezel','Eingerieben'),memoire('section','Verschnitt'),memoire('channel','Kanal'),memoire('bar','Steg')
];
export function ringLabel(rings,i){
 const k=rings[i];if(k.name)return k.name;
 const same=rings.filter(r=>r.type===k.type),n=same.indexOf(k)+1;
 return k.type==='profile'?'Ring '+n:(k.type==='memoire'?'Memoire':'Verlobungsring')+(same.length>1?' '+n:'');
}
// The wedding pair is the first two wedding bands; other rings are always edited on their own.
export const pairIndices=rings=>rings.map((r,i)=>r.type==='profile'?i:-1).filter(i=>i>=0).slice(0,2);
