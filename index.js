// Windlify en una sola lectura: qué conviene hacer hoy y los próximos 14 días en México. Sin dependencias; el token es opcional.
// Windlify in one read: what is worth doing in Mexico today and over the next 14 days. No dependencies; the token is optional.
//
//   import {load} from 'windlify';
//   const w=await load({token:process.env.WINDLIFY_TOKEN});   // o load(), sin token / or load(), without one
//   w.at('la-paz','pesca','2026-12-26','morning')            // {verdict:'g',share:90,odds:80,why:null}
//   w.good({activity:'senderismo',days:3,lat:25.67,lng:-100.31,km:100})   // lo bueno cerca, por fecha y distancia
//   w.map('surf','2026-12-26','morning')                     // {lugar: letra}, para pintar un mapa / to colour a map
//
// verdict: g bueno, p se ve bien pero aún no se afirma, s decide un especialista, m dudoso, b malo, w aviso oficial grave, ? falta un dato, . nada que decir.
export const URL_VERDICTS='https://windlify.com/api/v1/verdicts';
const D=864e5,G=Math.PI/180;
export function distanceKm(a,b,c,d){const x=Math.sin((c-a)*G/2)**2+Math.cos(a*G)*Math.cos(c*G)*Math.sin((d-b)*G/2)**2;return 12742*Math.asin(Math.sqrt(Math.min(1,x)))}
/** La tabla ya leída, con cuatro preguntas listas / the table, with four questions ready to ask. */
export function parse(table){
  const places=new Map(table.places.map(p=>[p.id,p])),parts=a=>table.legend.activities[a]?.parts||[],why=table.legend.why;
  const ten=(s,i)=>s&&s[i]>='0'&&s[i]<='9'?s[i]*10:null,date=n=>new Date(Date.parse(table.from)+n*D).toISOString().slice(0,10);
  const cell=(v,i)=>({verdict:v.verdict[i],share:ten(v.share,i),odds:ten(v.odds,i),why:why[v.why[i]]?.criterion||null});
  function at(place,activity,day,part){
    const v=places.get(place)?.verdicts[activity],P=parts(activity),i=Math.round((Date.parse(day)-Date.parse(table.from))/D)*P.length+Math.max(0,P.indexOf(part||P[0]));
    return v&&i>=0&&i<v.verdict.length?cell(v,i):null;
  }
  const map=(activity,day,part)=>Object.fromEntries([...places.values()].filter(p=>p.verdicts[activity]).map(p=>[p.id,at(p.id,activity,day,part).verdict]));
  /** Lo que lleva alguna de esas letras; por omisión, solo lo bueno / whatever has one of those letters; good ones by default. */
  function good({activity,place,days=14,lat,lng,km=100,verdicts='g'}={}){
    const near=typeof lat==='number'&&typeof lng==='number',out=[];
    for(const p of places.values()){
      if(place&&p.id!==place)continue;
      const d=near?distanceKm(lat,lng,p.lat,p.lng):null;if(near&&d>km)continue;
      for(const [a,v] of Object.entries(p.verdicts)){
        if(activity&&a!==activity)continue;
        const P=parts(a);let first=null; // el primer día con algo que decir es hoy en ese lugar
        for(let i=0;i<v.verdict.length;i++){
          if(v.verdict[i]!=='.')first??=Math.floor(i/P.length);
          if(verdicts.includes(v.verdict[i])&&Math.floor(i/P.length)-first<=days)out.push({place:p.id,name:p.name,lat:p.lat,lng:p.lng,...(near?{km:Math.round(d*10)/10}:{}),activity:a,date:date(Math.floor(i/P.length)),part:P[i%P.length],...cell(v,i)});
        }
      }
    }
    return out.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.km||0)-(b.km||0)||(b.odds??b.share)-(a.odds??a.share));
  }
  return {table,places:[...places.values()],place:id=>places.get(id)||null,at,map,good};
}
/** Una consulta, unos 65 KB. Una cadena es la dirección, como antes / one request, about 65 KB. A string is the address, as before. */
export async function load(options={}){
  const {url=URL_VERDICTS,token}=typeof options==='string'?{url:options}:options,r=await fetch(url,token?{headers:{Authorization:'Bearer '+token}}:{});
  if(r.ok)return parse(await r.json());
  const e=await r.json().catch(()=>null);throw Error('Windlify: '+(e?.message?.en||r.status));
}
