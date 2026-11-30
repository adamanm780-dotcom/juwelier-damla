/** Price tables of the wedding ring configurator (EUR incl. VAT, one ring, list price before the house discount). */
import {REFERENCE,CURRENT} from './metal-rates.js';
// Metal base price per mm width x mm height x mm length of 585 yellow gold, per profile.
// w/f: factor per width, c: height curve 1 + c0/h + c1*h/w + c2/(w*h); poly: closed form a + b/w + c/h + d/(w*h) + e*h/w.
const PROFILE={PB01:{w:[2.0,2.5,3.0,3.5,4.0,4.5,5.0,5.5,6.0,6.5,7.0,7.5,8.0,8.5,9.0,9.5,10.0],f:[3.7789,3.7148,3.6486,3.648,3.4766,3.4392,3.3903,3.3714,3.3706,3.379,3.3906,3.3913,3.3559,3.3482,3.2877,3.2885,3.2875],c:[0.0192,-0.1073,-0.2633]},PB03:{w:[2.0,2.5,3.0,3.5,4.0,4.5,5.0,5.5,6.0,6.5,7.0,7.5,8.0,8.5,9.0,9.5],f:[4.145,3.741,3.5728,3.4256,3.3262,3.2692,3.2146,3.1682,3.1416,3.1192,3.077,3.0609,3.054,3.0399,3.0021,3.0246],c:[-0.0226,-0.123,-0.5699]},PB02:{w:[2.0,2.5,3.0,3.5,4.0,4.5,5.0,5.5,6.0,6.5,7.0,7.5,8.0,8.5,9.0,9.5,10.0],f:[3.6153,3.4295,3.3291,3.2645,3.2219,3.196,3.1544,3.1367,3.1264,3.1066,3.0056,3.1528,3.1002,3.0934,3.0781,3.0965,3.0742],c:[0.0191,-0.018,-0.4154]},PB05:{w:[2.0,2.5,3.0,3.5,4.0,4.5,5.0,5.5,6.0,6.5,7.0,8.0,8.5,9.0,9.5,10.0],f:[3.3833,3.2544,3.1771,3.1132,3.0735,2.8756,3.0455,3.0294,2.9839,3.0018,2.9611,2.9354,2.9222,2.9638,2.9734,2.9777],c:[0.0072,-0.0204,-0.3723]},PB04:{w:[2.0,2.5,3.0,3.5,4.0,4.5,5.0,5.5,6.0,6.5,7.0,7.5,8.0,10.0],f:[3.6292,3.5273,3.4548,3.4132,3.3891,3.3674,3.3474,3.2937,3.2783,3.2827,3.2589,3.2665,3.2637,3.2439],c:[-0.0429,-0.0555,-0.2088]},PB06:{w:[2.0,2.5,3.0,3.5,4.0,4.5,5.0,5.5,6.0,6.5,7.0,7.5,8.0,8.5,9.0,9.5,10.0],f:[3.6654,3.2633,3.2871,3.1694,3.1151,3.0669,3.0325,3.0034,2.9852,3.0051,2.981,2.9694,2.9605,2.9536,2.9475,2.9366,2.9286],c:[-0.0313,-0.0311,-0.4708]},PB08:{w:[2.0,2.5,3.0,3.5,4.0,4.5],f:[2.8242,2.8221,2.8222,2.8222,2.8224,2.8222],c:[0,0,0]},PB09:{w:[4.0,4.5,5.0,5.5,6.0,6.5,7.0,7.5,8.0,8.5,9.0,9.5,10.0],f:[2.8268,2.8438,2.8574,2.8661,2.8787,2.8854,2.8956,2.9049,2.9086,2.9122,2.9185,2.9233,2.9252],c:[-0.0173,-0.1203,0.3083]},PB07:{w:[3.0,3.5,4.0,4.5,5.0,5.5,6.0,6.5,7.0,7.5,8.0,8.5,9.0,9.5,10.0],f:[2.8765,2.8097,2.7277,2.6947,2.6767,2.656,2.6132,2.6376,2.6105,2.5886,2.5917,2.5842,2.5945,2.586,2.5835],c:[0.0279,0.0297,-0.5278]},PB10:{w:[4.0,4.5,5.0,5.5,6.0,6.5,7.0,7.5,8.0,8.5,9.0,9.5,10.0],f:[3.4732,3.5283,3.5625,3.5794,3.586,3.5823,3.5741,3.562,3.5432,3.5222,3.4971,3.4693,3.44],c:[-0.464,0.0163,1.3779]},PB11:{w:[2.0,2.5,3.0,3.5,4.0,4.5,5.0,5.5,6.0,6.5,7.0,7.5,8.0,8.5,9.0,9.5,10.0],f:[1.0635,1.0974,1.0831,1.1082,1.12,1.1175,1.1521,1.2262,1.2383,1.2777,1.2715,1.2873,1.3003,1.3272,1.3374,1.3456,1.3684],c:[1.3023,1.6835,-0.5551]},PB12:{poly:[3.58359,0.00805,0.0189,-0.32802,0.00998]},PB13:{w:[2.0,2.5,3.0,3.5,4.0,4.5,5.0,5.5,6.0,6.5,7.0,7.5,8.0,8.5,9.0,9.5,10.0],f:[5.983,5.0112,4.5667,4.283,4.1,3.962,3.8718,3.7949,3.7104,3.6777,3.6214,3.5828,3.5298,3.5157,3.4995,3.4852,3.4725],c:[0.0347,-0.4411,-0.5803]}};
// Alloy factors relative to 585 yellow gold: single-colour rings and segments of multi-colour rings.
const SINGLE={yellow:{333:0.5528,375:0.6142,585:1,750:1.298,900:1.6287,916:1.7746},white:{333:0.7001,375:0.7573,585:0.9952,750:1.3177},red:{333:0.5979,375:0.6614,585:0.99,750:1.3116},gray:{585:1.1607,750:1.479},champagne:{585:1.092,750:1.4018},honey:{585:1.0269,750:1.3543},palladium:{500:0.4348,950:0.6006},platinum:{600:0.7204,950:1.2902},silver:{925:0.0908}};
const MULTI={yellow:{333:0.7224,375:0.784,585:1.2241,750:1.546,900:1.87,916:2.02},white:{333:0.8374,375:0.906,585:1.1422,750:1.4849},red:{333:0.7351,375:0.8133,585:1.1601,750:1.5048},gray:{585:1.3191,750:1.6543},champagne:{585:1.2767,750:1.6053},honey:{585:1.1787,750:1.526},palladium:{500:0.5814,950:0.757},platinum:{600:0.8771,950:1.5213},silver:{925:0.4509}};
// Stone prices including setting, [carat, EUR]. Coloured diamonds, ruby and sapphire cost the same as TW / VSI.
const STONES={
 vsi:[[0.005,36.8],[0.01,57.5],[0.015,65],[0.02,73.6],[0.03,103.5],[0.04,124.2],[0.05,142.6],[0.06,170.2],[0.07,193.2],[0.08,264.5],[0.09,287.5],[0.1,322],[0.12,395.6],[0.15,483],[0.2,644],[0.25,874],[0.3,1242],[0.4,1840],[0.5,3082],[0.75,5060],[1,8625],[1.5,15180]],
 if:[[0.005,43.8],[0.01,69],[0.015,78.2],[0.02,87.4],[0.03,124.2],[0.04,149.6],[0.05,170.2],[0.06,204.8],[0.07,232.4],[0.08,317.4],[0.09,345],[0.1,386.4],[0.12,473.8],[0.15,580],[0.2,773],[0.25,1049],[0.3,1491],[0.4,2208],[0.5,3699],[0.75,6072],[1,10350],[1.5,18216]],
 lab:[[0.005,20.8],[0.01,25.4],[0.015,30],[0.02,34.6],[0.03,43.8],[0.04,57.6],[0.05,66.8],[0.06,76],[0.07,87.4],[0.08,96.6],[0.09,105.8],[0.1,115],[0.12,124.2],[0.15,145],[0.2,191],[0.25,207],[0.3,230],[0.4,276],[0.5,299],[0.75,437],[1,670],[1.5,920],[2,1164],[2.5,1380]],
 // Princess, cushion, oval and radiant from 0.5 ct.
 fancy:[[0.5,1840],[0.75,4370],[1,6440],[1.5,12650]]
};
const GROOVE=34.5,RHODIUM=69,ENGRAVING={none:0,laser:39.1,diamond:9.2,individual:89.7};
// Extra casting cost of rings with three different alloys, by fineness.
const THREE={333:.15,375:.155,585:.169,750:.192};
const line=(table,x)=>{let i=1;while(i<table.length-1&&table[i][0]<x)i++;const [a,p]=table[i-1],[b,q]=table[i];return x<=table[0][0]?table[0][1]:p+(q-p)*(x-a)/(b-a);};
export function metalBase(k){
 const t=PROFILE[k.profile]||PROFILE.PB04,w=k.width,h=k.height;
 let rate;
 if(t.poly)rate=t.poly[0]+t.poly[1]/w+t.poly[2]/h+t.poly[3]/(w*h)+t.poly[4]*h/w;
 else{const x=Math.max(t.w[0],Math.min(t.w.at(-1),w));rate=line(t.w.map((v,i)=>[v,t.f[i]]),x)*(1+t.c[0]/h+t.c[1]*h/w+t.c[2]/(w*h));}
 return rate*w*h*(k.size+Math.PI*h);
}
const factor=(table,m)=>table[m.color]?.[m.grade]??table[m.color]?.[585]??1;
// Grams of fine metal per cm3 of alloy; gold colours share one row.
const FINE={gold:{333:3.66,375:4.2,585:7.66,750:11.55,900:15.75,916:16.3},palladium:{500:5.6,950:11.2},platinum:{600:8.9,950:19.1},silver:{925:9.6}};
// List price per EUR of fine metal value, relative to 585 yellow gold (fitted on the list prices of 14 gold alloys).
const METAL_SHARE=.000807;
/** Change of the list price since the tables were taken, caused by the metal market. */
export function metalShift(k,rates,reference=REFERENCE,current=CURRENT){
 const total=rates.reduce((a,b)=>a+b,0);
 return metalBase(k)*METAL_SHARE*rates.reduce((sum,r,i)=>{const {color,grade}=k.metals[i],m=FINE[color]?color:'gold';return sum+r/total*(FINE[m][grade]??FINE[m][585]??0)*(current[m]-reference[m]);},0);
}
/** Metal of all segments including multi-colour surcharge and rhodium plating. */
export function metalPrice(k,rates){
 const total=rates.reduce((a,b)=>a+b,0),metals=rates.map((_,i)=>k.metals[i]),colours=new Set(metals.map(m=>m.color));
 const share=rates.reduce((sum,r,i)=>sum+r/total*factor(colours.size>1?MULTI:SINGLE,metals[i]),0);
 const three=colours.size>2?THREE[metals.find(m=>THREE[m.grade])?.grade]||.17:0;
 return metalBase(k)*(share+three)+metalShift(k,rates)+(colours.has('white')||colours.has('silver')?RHODIUM:0);
}
/** Grooves, parting lines, steps and curved or slanted transitions. */
export function machiningPrice(k,division){
 const parting=['horizontal','memoire'].includes(division.type)||division.id==='memoire'?0:division.rates.slice(1).filter((_,i)=>k.separations?.[i]).length;
 const steps={none:0,left:1,right:1,both:2}[k.edge.type]||0;
 return GROOVE*(parting+(k.groove.quantity||0)+steps+(['wave','diagonal'].includes(division.type)?division.rates.length-1:0));
}
export function stonePrice(size,quality,cut='brilliant'){
 const table=quality==='lab-grown/F/VS'?STONES.lab:cut!=='brilliant'&&size.carat>=.5?STONES.fancy:quality==='tw/if'?STONES.if:STONES.vsi;
 const price=line(table,size.carat);
 return table===STONES.fancy&&quality==='tw/if'?price*1.2:price;
}
export function engravingPrice(e){
 const used=e.type==='individual'||e.text?.trim()||e.motifs?.length;
 return used?ENGRAVING[e.type]||0:0;
}
/** House price: 10 % below list up to 1,000 EUR, above that 15 % rising evenly to 20 % at 2,000 EUR. Whole euros. */
export function discount(list){return list<=1000?.10:.15+.05*Math.min(1,(list-1000)/1000);}
export function housePrice(list){const whole=Math.round(list);return Math.round(whole*(1-discount(whole)));}
