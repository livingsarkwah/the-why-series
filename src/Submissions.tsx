import {useEffect,useState} from 'react';
import {db} from './library';

type Submission={id:string;question:string;submitted_at:string};
const pageSize=25;
export function Submissions(){
 const [items,setItems]=useState<Submission[]>([]);
 const [page,setPage]=useState(0),[reload,setReload]=useState(0);
 const [next,setNext]=useState(false),[state,setState]=useState<'loading'|'ready'|'error'>('loading');
 useEffect(()=>{
  const abort=new AbortController();
  setState('loading');
  void (async()=>{
   try{
    const {data,error}=await db.from('why_question_submissions').select('id,question,submitted_at').order('submitted_at',{ascending:false}).order('id',{ascending:false}).range(page*pageSize,(page+1)*pageSize).abortSignal(abort.signal);
    if(abort.signal.aborted)return;
    if(error||!data){setState('error');return;}
    setItems(data.slice(0,pageSize));setNext(data.length>pageSize);setState('ready');
   }catch{if(!abort.signal.aborted)setState('error');}
  })();
  return ()=>abort.abort();
 },[page,reload]);
 return <><div className="section-head"><h1>Question submissions</h1><button className="btn outline" onClick={()=>setReload(n=>n+1)} disabled={state==='loading'}>Refresh inbox</button></div>
 <p className="intro">Private questions sent from Explore. Submissions are not published automatically.</p>
 {state==='loading'?<p className="mt-5" role="status">Loading submissions…</p>:state==='error'?<p className="notice mt-5" role="alert">Couldn’t load the inbox. Check that the submissions access migration has been applied, then try refreshing.</p>:<>
 <p className="mt-6" role="status">{items.length?`Showing ${page*pageSize+1}–${page*pageSize+items.length}`:'No submissions on this page.'}</p>
 <ul>{items.map(item=><li key={item.id} className="admin-row"><div><time className="meta" dateTime={item.submitted_at}>{new Date(item.submitted_at).toLocaleString()}</time><p className="mt-1 whitespace-pre-wrap">{item.question}</p></div></li>)}</ul>
 {(page>0||next)&&<div className="actions"><button className="btn outline" disabled={!page} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="btn outline" disabled={!next} onClick={()=>setPage(p=>p+1)}>Next</button></div>}
 </>}</>;
}
