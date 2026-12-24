"use client";
import React,{useState} from "react";
import type {Poll} from "@/lib/types";
export function PollEmbed({poll:initial,votedOptionId}:{poll:Poll;votedOptionId?:string}){
 const[poll,setPoll]=useState(initial);const[voted,setVoted]=useState(votedOptionId);const[busy,setBusy]=useState<string|null>(null);const[error,setError]=useState("");
 const total=poll.options.reduce((s,o)=>s+o.votes,0);
 async function vote(id:string){if(voted||busy)return;setBusy(id);setError("");
  try{const r=await fetch(`/api/polls/${poll.id}/vote`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({optionId:id})});const j=await r.json().catch(()=>({}));
   if(!r.ok||!j.poll){setError(j.error||"Não foi possível computar o voto. Tente novamente.");return;}
   setPoll(j.poll);setVoted(id);
  }catch{setError("Não foi possível computar o voto. Tente novamente.");}finally{setBusy(null);}}
 return <section className="mt-10 rounded-2xl border-2 border-pulso/30 bg-white p-6">
  <p className="text-xs font-bold uppercase tracking-wider text-pulso">Enquete da Semana · Voz da Semana</p>
  <h2 className="font-editorial mt-2 text-2xl font-bold">{poll.question}</h2>
  <p className="mt-2 text-sm text-zinc-600">A confusão no Centro, a cobrança na Câmara e o debate sobre multas levantam a pergunta: como fiscalizar com preparo e respeito?</p>
  <div className="mt-5 space-y-2.5">{poll.options.map(o=>{const pct=total?Math.round(o.votes/total*100):0;const sel=voted===o.id;
   return voted?<div key={o.id} className={`relative overflow-hidden rounded-lg border p-3 ${sel?"border-pulso":"border-zinc-200"} bg-zinc-50`}><div className="absolute inset-y-0 left-0" style={{width:`${pct}%`,backgroundColor:sel?"rgba(200,67,46,.16)":"rgba(24,24,27,.08)"}}/><div className="relative flex justify-between"><span>{sel?"✓ ":""}{o.label}</span><strong>{pct}%</strong></div></div>
   :<button key={o.id} disabled={busy===o.id} onClick={()=>vote(o.id)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-left font-medium hover:border-pulso hover:text-pulso">{o.label}</button>})}</div>
  {error?<p className="mt-3 text-sm font-semibold text-red-700">{error}</p>:null}
  <div className="mt-4 flex justify-between text-sm"><span><strong>{total}</strong> pessoas já participaram</span><a href="/enquete" className="font-semibold text-pulso">Abrir página da enquete →</a></div>
 </section>;
}
