import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router';
import {motion,useReducedMotion} from 'motion/react';
import {ArrowUpRight,Mail} from 'lucide-react';
import {db} from './library';
import './story.css';

const chapters=[
 {name:'The question',title:'Curiosity is where understanding begins.',description:'Perhaps it’s a practice you’ve always wondered about, or a belief you’ve heard described in different ways. Start with the question you actually want to ask.',cta:'Explore questions',to:'/explore'},
 {name:'The sources',title:'Look beyond the quick answer.',description:'Read at your own pace. We make room to distinguish primary sources, scholarly explanations, and editorial commentary so you can see where an explanation comes from.',cta:'Enter the reading room',to:'/publications'},
 {name:'The perspective',title:'Make room for a deeper understanding.',description:'You don’t need to arrive with the same background or beliefs as another reader. There’s room here to pause, revisit a question, and keep learning.',cta:'Meet The Why Series',to:'/about'},
];
function Diagram({index}:{index:number}){
 return <svg viewBox="0 0 420 420" className="story-diagram" aria-hidden="true">
 <circle cx="210" cy="210" r="180" strokeDasharray="1 8"/><path d="M210 22v376M22 210h376" opacity=".35"/>
 {index===0?<><path d="M126 338V188q0-82 84-125 84 43 84 125v150z"/><path d="M153 338V196q0-62 57-98 57 36 57 98v142z" opacity=".55"/><text x="210" y="269">?</text></>:index===1?<>{[0,1,2,3,4].map(i=><path key={i} d={`M210 ${114+i*14}l${-105+i*12} -30v150l${105-i*12} 30 ${105-i*12} -30v-150z`} opacity={1-i*.14}/>)}<path d="M210 114v150"/></>:<>{[0,1,2,3,4].map(i=><ellipse key={i} cx="210" cy="210" rx="67" ry="140" transform={`rotate(${i*36} 210 210)`}/>)}<circle cx="210" cy="210" r="13" fill="currentColor"/></>}
 </svg>;
}
export function Story(){
 const reduced=useReducedMotion(), container=useRef<HTMLDivElement>(null),[active,setActive]=useState(0);
 useEffect(()=>{
  const root=container.current;if(!root)return;
  const nodes=Array.from(root.querySelectorAll<HTMLElement>('[data-chapter]'));
  let frame=0;
  const measure=()=>{frame=0;const line=window.innerHeight*.49;let next=0;nodes.forEach((node,i)=>{if(node.getBoundingClientRect().top<=line)next=i;});setActive(next);};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
  measure();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  return()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);cancelAnimationFrame(frame);};
 },[]);
 return <section id="editorial-story" className="story-section" aria-label="The editorial journey"><div className="wrap story-grid" ref={container}>
 <div className={`story-panel tone-${active}`}><div className="story-panel-head"><span>THE EDITORIAL JOURNEY</span><span>0{active+1} / 03</span></div>
 <motion.div key={active} initial={reduced?false:{opacity:.4,scale:.96}} animate={{opacity:1,scale:1}} transition={{duration:reduced?0:.35}}><Diagram index={active}/></motion.div>
 <nav aria-label="Story chapters">{chapters.map((chapter,i)=><a key={chapter.name} href={`#story-chapter-${i+1}`} aria-current={i===active?'step':undefined} aria-label={`Chapter ${i+1}: ${chapter.name}`}>0{i+1}</a>)}</nav></div>
 <div>{chapters.map((chapter,i)=><article key={chapter.name} id={`story-chapter-${i+1}`} data-chapter className="story-step"><div className="story-inline"><Diagram index={i}/></div><p className="story-kicker">0{i+1} / {chapter.name}</p><h2>{chapter.title}</h2><p>{chapter.description}</p><Link className="textlink" to={chapter.to}>{chapter.cta}<ArrowUpRight size={17}/></Link></article>)}</div>
 </div></section>;
}
export function Newsletter(){
 const [email,setEmail]=useState(''),[status,setStatus]=useState<'idle'|'pending'|'done'|'error'>('idle');
 return <section className="newsletter"><div className="wrap newsletter-grid"><div><p className="story-kicker"><Mail size={18}/> LETTERS FROM THE EDITORS</p><h2>More good questions.<br/>Straight to your inbox.</h2><p>Sign up for updates from The Why Series, including new publications and questions worth exploring.</p></div>
 <form aria-busy={status==='pending'} onSubmit={async e=>{e.preventDefault();if(status==='pending')return;setStatus('pending');try{const {error}=await db.rpc('why_subscribe_newsletter',{subscriber_email:email.trim()});if(error){setStatus('error');return;}setStatus('done');setEmail('');}catch{setStatus('error');}}}><label htmlFor="newsletter-email">Email address</label><div className="newsletter-fields"><input id="newsletter-email" autoComplete="email" name="email" type="email" required maxLength={254} placeholder="you@example.com" value={email} disabled={status==='pending'} onChange={e=>{setEmail(e.target.value);setStatus('idle');}}/><button className="btn" disabled={status==='pending'}>{status==='pending'?'Saving…':'Subscribe'} <ArrowUpRight size={16}/></button></div>
 {status==='done'?<p role="status">Thanks. Your email has been added to the newsletter list.</p>:status==='error'?<p role="alert">We couldn’t save your subscription. Please try again later.</p>:<p>By subscribing, you agree to receive editorial updates by email.</p>}</form></div></section>;
}
