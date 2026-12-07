import {useId,useState} from 'react';
import {Download,Printer,Share2} from 'lucide-react';
import type {Entry} from './library';
import './reader.css';

export const coverUrl=(item:Entry)=>item.cover||(item.slug==='the-rhythm-of-prayer'?'/prayer-cover.png':undefined);
export function Cover({item}:{item:Entry}){
 const [failed,setFailed]=useState('');
 const src=coverUrl(item);
 const tone=Array.from(item.slug).reduce((sum,c)=>sum+c.charCodeAt(0),0)%3;
 return <div className={`folio folio-${tone}`}>
 {src&&src!==failed?<img src={src} alt={item.cover?'': 'Folded prayer rug in a beam of sunlight'} onError={()=>setFailed(src)}/>:<svg aria-hidden="true" viewBox="0 0 300 200">{Array.from({length:8},(_,i)=><ellipse key={i} cx="150" cy="100" rx={25+i*6} ry="85" transform={`rotate(${i*(tone+1)*9} 150 100)`}/>)}</svg>}
 <span>{item.category||'Editorial'} / THE WHY SERIES</span></div>;
}
export function ReaderActions({item,compact=false}:{item:Entry;compact?:boolean}){
 const [open,setOpen]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const id=useId(),url=new URL(`/publications/${encodeURIComponent(item.slug)}`,window.location.origin).href;
 async function copy(){
  try{await navigator.clipboard.writeText(url);setMessage('Link copied.');}
  catch{setOpen(true);setMessage('Could not copy automatically. Select and copy the link below.');}
 }
 async function share(){
  setMessage('');
  const payload={title:item.title,text:item.subtitle||item.description||'',url};
  if(!navigator.share||(navigator.canShare&&!navigator.canShare(payload))){setOpen(v=>!v);return;}
  try{await navigator.share(payload);setMessage('Publication shared.');}
  catch(e){if(!(e instanceof DOMException&&e.name==='AbortError')){setOpen(true);setMessage('Native sharing was unavailable. Use a sharing option below.');}}
 }
 return <div className="reader-actions no-print"><div className="actions"><button type="button" className="btn" aria-controls={id} aria-expanded={open} onClick={()=>void share()}><Share2 size={16}/> Share</button>
 <button type="button" className="btn outline" onClick={()=>{setOpen(v=>!v);setMessage('');}} aria-controls={id} aria-expanded={open}>Sharing options</button>
 {!compact&&<><button type="button" className="btn outline" disabled={busy} onClick={async()=>{setBusy(true);setMessage('Preparing PDF…');try{const {downloadPublication}=await import('./publication-pdf');const skipped=await downloadPublication(item,coverUrl(item));setMessage(skipped?'PDF prepared. Some images could not be included.':'PDF download started.');}catch{setMessage('Could not prepare the PDF. Try again or use Print.');}finally{setBusy(false);}}}><Download size={16}/> {busy?'Preparing PDF…':'Download PDF'}</button><button type="button" className="btn outline" onClick={()=>window.print()}><Printer size={16}/> Print</button></>}</div>
 <p role="status">{message}</p><div id={id} hidden={!open} className="share-panel"><label>Publication link<input readOnly value={url} onFocus={e=>e.currentTarget.select()}/></label><div className="actions"><button type="button" className="btn outline" onClick={()=>void copy()}>Copy link</button><a className="btn outline" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${item.title}\n${url}`)}`}>WhatsApp</a><a className="btn outline" target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}>Facebook</a></div></div></div>;
}
export function ReaderContent({item}:{item:Entry}){
 return <>{item.sample&&<p className="notice">Editorial sample · No verified religious text has been supplied for this publication.</p>}{item.blocks?.map((b,i)=>{
 const quote=['Quranic verse','Hadith','Scholarly quote','Pull quote'].includes(b.type);
 const body=<>{b.arabic&&<p className="arabic" dir="rtl" lang="ar">{b.arabic}</p>}{b.text&&<p>{b.text}</p>}</>;
 return <section key={i} id={`section-${i}`} className={`reading-block block-${b.type.toLowerCase().replace(/ /g,'-')}`}><div className="meta">{String(i+1).padStart(2,'0')} / {b.type}</div>{b.title&&<h2>{b.title}</h2>}
 {b.type==='Image'?<figure>{b.url&&<img src={b.url} alt={b.title||'Editorial illustration'} onError={e=>{e.currentTarget.alt='Image unavailable';}}/>}{b.text&&<figcaption>{b.text}</figcaption>}</figure>:b.type==='FAQ'?<details><summary>Read response</summary>{body}</details>:['Timeline','Key takeaways'].includes(b.type)?<ul>{b.text.split('\n').filter(Boolean).map((line,j)=><li key={j}>{line}</li>)}</ul>:quote?<blockquote>{body}</blockquote>:body}
 {b.source&&<cite>{b.source}</cite>}</section>;
 })}{!!item.references?.length&&<details id="references" className="reader-references"><summary>References & bibliography ({item.references.length})</summary><ol>{item.references.map((r,i)=><li key={i} className="reference"><strong>{r.title}</strong><p>{[r.author,r.type,r.details,r.notes].filter(Boolean).join(' · ')}</p>{/^https?:\/\//i.test(r.url)&&<a href={r.url}>Open source ↗</a>}</li>)}</ol></details>}</>;
}
