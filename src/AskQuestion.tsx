import {useState} from 'react';
import {ArrowRight,MessageCircle} from 'lucide-react';
import {db} from './library';

export function AskQuestion(){
 const [question,setQuestion]=useState('');
 const [state,setState]=useState<'idle'|'sending'|'success'|'error'|'invalid'>('idle');
 return <details className="border-y border-[#b5a587] bg-[#eee5d4] px-4 py-2">
  <summary className="font-bold"><MessageCircle className="mr-2 inline" size={18} aria-hidden="true"/>Ask a question</summary>
  <form className="form !mt-2 pb-4" aria-busy={state==='sending'} onSubmit={async e=>{
   e.preventDefault();if(state==='sending')return;
   const text=question.trim();
   if(text.length<10){setState('invalid');return;}
   setState('sending');
   try{
    const {error}=await db.rpc('why_submit_question',{question_text:text});
    if(error){setState('error');return;}
    setQuestion('');setState('success');
   }catch{setState('error');}
  }}>
   <p id="ask-guidance">Suggest a question about Islam for the editors to consider. Your submission won’t appear publicly. Please don’t include names, contact details, or other personal information.</p>
   <label>Your question<textarea value={question} onChange={e=>{setQuestion(e.target.value);setState('idle');}} aria-describedby="ask-guidance ask-feedback" aria-invalid={state==='invalid'} required minLength={10} maxLength={1200} rows={4} disabled={state==='sending'}/></label>
   <button className="btn" disabled={state==='sending'}>{state==='sending'?'Submitting…':'Submit question'} <ArrowRight size={17}/></button>
   <p id="ask-feedback" role="status">{state==='success'?'Thank you. Your question was sent for editorial review.':state==='invalid'?'Please enter at least 10 characters.':state==='error'?'We couldn’t submit your question. Your text is still here; please try again later.':''}</p>
  </form>
 </details>;
}
