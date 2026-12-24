"use client";
import React, { useState } from "react";
import type { Issue, Poll } from "@/lib/types";

export function PollPageClient({ poll: initialPoll, votedOptionId, related }: { poll: Poll | null; votedOptionId?: string; related: Issue[] }) {
  const [poll, setPoll] = useState(initialPoll);
  const [voted, setVoted] = useState(votedOptionId);
  const [busy, setBusy] = useState<string | null>(null);
  if (!poll) return <main className="mx-auto max-w-3xl px-4 py-16 text-center"><h1 className="font-editorial text-3xl font-bold">Nenhuma enquete no ar</h1><a className="text-pulso font-semibold" href="/">Voltar para a capa</a></main>;
  const total = poll.options.reduce((s,o)=>s+o.votes,0);
  async function vote(optionId:string){
    if(voted||busy)return; setBusy(optionId);
    try{
      const res=await fetch(`/api/polls/${poll!.id}/vote`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({optionId})});
      const json=await res.json().catch(()=>({}));
      if(json.poll)setPoll(json.poll);
      setVoted(optionId);
    }finally{setBusy(null);}
  }
  async function share(){
    const url=window.location.href;
    const text=`${poll!.question} Vote na Enquete da Semana do Pulso Regional:`;
    if(navigator.share){await navigator.share({title:"Enquete da Semana — Pulso Regional",text,url});}
    else{window.open(`https://wa.me/?text=${encodeURIComponent(text+" "+url)}`,"_blank");}
  }
  return <main className="mx-auto max-w-3xl px-4 py-8">
    <a href="/" className="text-sm font-semibold text-pulso">← Voltar para a capa</a>
    <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-10 shadow-sm">
      <p className="uppercase tracking-wider text-xs font-bold text-pulso">Enquete da Semana · Voz da Semana · {poll.week_label}</p>
      <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-tight mt-3">{poll.question}</h1>
      <p className="mt-4 text-zinc-600">Vote, veja o resultado e compartilhe. Sua opinião ajuda a pautar João Neiva, Ibiraçu e Aracruz.</p>
      <div className="mt-8 space-y-3">
        {poll.options.map(opt=>{
          const pct=total?Math.round(opt.votes/total*100):0;
          const selected=voted===opt.id;
          return voted ? <div key={opt.id} className={`relative overflow-hidden rounded-xl border p-4 ${selected?"border-pulso":"border-zinc-200"} bg-zinc-50`}>
            <div className="absolute inset-y-0 left-0" style={{width:`${pct}%`,backgroundColor:selected?"rgba(200,67,46,.16)":"rgba(24,24,27,.08)"}}/>
            <div className="relative flex justify-between gap-4"><span className={selected?"font-semibold":""}>{selected?"✓ ":""}{opt.label}</span><strong>{pct}%</strong></div>
          </div> : <button key={opt.id} disabled={busy===opt.id} onClick={()=>vote(opt.id)} className="w-full text-left rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-4 font-medium hover:border-pulso hover:text-pulso transition">{opt.label}</button>;
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-5">
        <span className="text-sm text-zinc-600"><strong className="text-zinc-900">{total}</strong> pessoas já participaram</span>
        <button onClick={share} className="rounded-lg bg-pulso px-5 py-2.5 text-sm font-bold text-white">Compartilhar enquete</button>
      </div>
    </section>
    {related.length ? <section className="mt-10"><h2 className="font-editorial text-2xl font-bold">Leia também</h2><div className="mt-4 space-y-3">{related.map(i=><a key={i.id} href={`/pauta/${i.id}`} className="block rounded-xl border border-zinc-200 bg-white p-4 hover:border-pulso"><span className="text-xs font-bold uppercase text-pulso">{i.city} · {i.category}</span><span className="block mt-1 font-semibold">{i.title}</span></a>)}</div></section>:null}
  </main>;
}
