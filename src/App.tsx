import { createBrowserRouter, RouterProvider, Link, NavLink, Outlet, ScrollRestoration, useParams, useSearchParams, useNavigate } from 'react-router';
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Menu, Search, X, Clock, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useLibrary, type Entry } from './library';
import './editorial.css';
import { Newsletter, Story } from './Story';
import { Cover, ReaderActions, ReaderContent } from './reader';
import './browse.css';
import { AskQuestion } from './AskQuestion';

const nav = [['Home','/'],['Explore','/explore'],['Publications','/publications'],['About','/about'],['Contact','/contact']];
const Mark = () => <Link to="/" className="brand"><span className="mark"><Sparkles size={20}/></span><span>THE WHY SERIES<small>AN ISLAMIC EDITORIAL</small></span></Link>;
function Layout(){
  const [open,setOpen]=useState(false);
  return <div className="public-site"><header className="site-head"><div className="wrap nav"><Mark/><button className="mobile icon" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button><nav className={open?'links open':'links'} aria-label="Main navigation">{nav.map(([label,path])=><NavLink key={path} end to={path} onClick={()=>setOpen(false)}>{label}</NavLink>)}</nav><Link className="btn top-action" to="/explore">Explore Questions <ArrowUpRight size={16}/></Link></div></header><Outlet/><footer><div className="wrap flex flex-wrap justify-between gap-8"><div><Mark/><p>Understanding Islam, One Question at a Time.</p></div><div className="flex flex-wrap gap-5">{nav.slice(1).map(([label,path])=><Link key={path} to={path}>{label}</Link>)}</div></div><div className="wrap copyright">© {new Date().getFullYear()} The Why Series</div></footer><ScrollRestoration/></div>;
}
const Eyebrow=({children}:{children:React.ReactNode})=><div className="eyebrow"><span/>{children}</div>;
function Art({item}:{item?:Entry}){
  const [failed,setFailed]=useState(false);
  return <div className="art">{!failed&&<img src={item?.cover||'/threshold.png'} alt={item?.cover?'Publication cover':'A shaded stone arch opening onto sunlit desert dunes'} onError={()=>setFailed(true)}/>}<span className="art-index">THE WHY SERIES <i/> EDITORIAL COLLECTION</span></div>;
}
const minutes=(p:Entry)=>`${p.minutes||5} min read`;
function Cards({items}:{items:Entry[]}){
  return <div className="cards">{items.map(p=><Link className="card" key={p.id} to={`/publications/${p.slug}`}><Cover item={p}/><div className="card-copy"><div className="meta">{p.category} <span>·</span> {minutes(p)}{p.date&&` · ${p.date}`}</div><h3>{p.title}</h3><p>{p.description}</p><span className="textlink">Read publication <ArrowUpRight size={16}/></span></div></Link>)}</div>;
}
function Home(){
 const {rows}=useLibrary();
 const p=rows.filter(x=>x.kind==='publication');
 const q=rows.find(x=>x.kind==='question'&&x.featured)||rows.find(x=>x.kind==='question');
 const reduced=useReducedMotion();
 return <main><section className="hero-band edition-hero"><div className="wrap hero"><motion.div initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} className="hero-copy"><Eyebrow>AN INDEPENDENT ISLAMIC PUBLICATION</Eyebrow><h1>Every question deserves <em>an answer.</em></h1><p>Explore the questions people ask about Islam. Discover thoughtful explanations, grounded in authentic sources and presented with clarity.</p><div className="actions"><Link className="btn" to="/explore">Explore Questions <ArrowRight size={18}/></Link><Link className="btn outline" to="/publications"><BookOpen size={17}/> Read Publications</Link></div></motion.div><figure className="hero-plate"><Art/><figcaption><span>PLATE 01</span><span>A threshold into understanding</span></figcaption></figure></div></section>
 <section className="wrap feature-wrap edition-feature"><Link className="feature" to={q?`/explore?q=${encodeURIComponent(q.title)}`:'/explore'}><div className="feature-label"><div className="question-icon">?</div><div><b>{q?'FEATURED QUESTION':'THE QUESTION INDEX'}</b><small>THE WHY SERIES</small></div></div><div><div className="meta">{q?.category||'START HERE'}</div><h2>{q?.title||'What have you always wanted to ask?'}</h2><p>{q?.description||'Find a starting point in the question index.'}</p></div><span className="feature-button" aria-hidden="true"><ArrowUpRight/></span></Link></section>
 <section className="wrap section topic-index"><div><Eyebrow>FIND YOUR STARTING POINT</Eyebrow><h2>Explore by category</h2></div><div className="category-grid">{rows.filter(x=>x.kind==='category').map((c,i)=><Link key={c.id} to={`/explore?category=${encodeURIComponent(c.title)}`}><span>{String(i+1).padStart(2,'0')}</span>{c.title}<ArrowUpRight size={17}/></Link>)}</div></section>
 <section className="wrap section reading-room"><div className="section-head"><div><Eyebrow>THE READING ROOM</Eyebrow><h2>Featured publications</h2></div><Link className="textlink" to="/publications">View the archive <ArrowUpRight size={17}/></Link></div>{p.length?<Cards items={(p.some(x=>x.featured)?p.filter(x=>x.featured):p).slice(0,3)}/>:<p className="reading-empty">The reading room is awaiting its first publication.</p>}</section>
 <a className="story-entry" href="#editorial-story"><ArrowDown size={18}/> Follow the editorial journey <span>01 — 03</span></a><Story/>
 <Newsletter/></main>;
}
function BrowseHero({publication}:{publication:boolean}){
 return <header className={`browse-hero ${publication?'browse-library':'browse-explore'}`}>
 <svg className="browse-lines" viewBox="0 0 680 390" fill="none" aria-hidden="true">{Array.from({length:8},(_,i)=><path key={i} d={`M -40 ${260+i*15} C 135 ${360+i*12}, 191 ${72+i*10}, 355 ${98+i*12} S 511 ${315+i*11}, 716 ${122+i*14}`} />)}</svg>
 <div className="wrap browse-hero-inner"><div><Eyebrow>{publication?'THE READING ROOM':'THE QUESTION INDEX'}</Eyebrow><h1>{publication?<>The <em>publication</em> archive.</>:<>Explore <em>questions.</em></>}</h1><p>{publication?'Long-form readings for when a question deserves more than a quick answer.':'Start with what you’re curious about. Search the index or browse by topic.'}</p></div><span className="browse-plate">PLATE {publication?'02 / THE LIBRARY':'01 / THE THRESHOLD'}</span></div></header>;
}
function Browse({publication=false}:{publication?:boolean}){
 const {rows}=useLibrary(); const [params,set]=useSearchParams(); const query=params.get('q')||'', cat=params.get('category')||'', sort=params.get('sort')||'newest';
 const update=(k:string,v:string)=>{const next=new URLSearchParams(params);if(v)next.set(k,v);else next.delete(k);set(next,{replace:true});};
 const available=rows.filter(x=>x.kind===(publication?'publication':'question'));
 const featured=available.find(x=>x.featured);
 const list=available.filter(x=>(!cat||x.category===cat)&&`${x.title} ${x.description||''}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>sort==='featured'?Number(!!b.featured)-Number(!!a.featured):(b.date||b.updated_at||'').localeCompare(a.date||a.updated_at||''));
 return <main className="browse-page"><BrowseHero publication={publication}/><div className="wrap browse-content">
 {!publication&&<AskQuestion/>}
 {publication&&featured&&!query&&!cat&&<Link to={`/publications/${featured.slug}`} className="archive-feature"><Cover item={featured}/><div><Eyebrow>FEATURED PUBLICATION</Eyebrow><h2>{featured.title}</h2><p>{featured.description}</p><span className="textlink">Read publication <ArrowRight size={16}/></span></div></Link>}
 <div className="filters"><label className="search"><Search size={18}/><input aria-label={publication?'Search publications':'Search questions'} placeholder={publication?'Search publications…':'Search questions…'} value={query} onChange={e=>update('q',e.target.value)}/></label><select aria-label="Category" value={cat} onChange={e=>update('category',e.target.value)}><option value="">All categories</option>{rows.filter(x=>x.kind==='category').map(x=><option key={x.id}>{x.title}</option>)}</select>{publication&&<select aria-label="Sort publications" value={sort} onChange={e=>update('sort',e.target.value)}><option value="newest">Newest first</option><option value="featured">Featured first</option></select>}</div>
 <p className="results" role="status">{list.length} {publication?'publications':'questions'}</p>{!list.length?<div className="browse-empty"><BookOpen size={25} aria-hidden="true"/><h2>{available.length?'No matches found.':publication?'The archive is being prepared.':'The question index is being prepared.'}</h2><p>{available.length?'Try another search or choose a different category.':'New entries will appear here once they’re published.'}</p></div>:publication?<Cards items={list}/>:<div className="question-list">{list.map((q,i)=><article key={q.id}><span className="browse-number" aria-hidden="true">{String(i+1).padStart(2,'0')}</span><div><div className="meta">{q.category}{q.featured?' · Featured':''}</div><h2>{q.title}</h2><p>{q.description}</p>{rows.filter(x=>x.kind==='publication'&&(q.related||[]).includes(x.id)).map(p=><Link className="textlink" key={p.id} to={`/publications/${p.slug}`}>{p.title} <ArrowUpRight size={16}/></Link>)}</div></article>)}</div>}</div></main>;
}
export function Publication({item,rows}:{item:Entry;rows:Entry[]}){
 const [progress,setProgress]=useState(0);
 useEffect(()=>{const update=()=>{const el=document.getElementById('reading-body');if(el){const r=el.getBoundingClientRect();setProgress(Math.max(0,Math.min(100,(window.innerHeight*.35-r.top)/Math.max(1,r.height)*100)));}};update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update);};},[item.id]);
 return <main className="wrap page publication"><div className="progress no-print" role="progressbar" aria-label="Reading progress" aria-valuenow={Math.round(progress)}><div style={{width:`${progress}%`}}/></div><Link className="textlink no-print" to="/publications">← Publication archive</Link><header className="edition-head"><div className="reader-head"><Eyebrow>THE WHY SERIES · {item.category||'PUBLICATION'}</Eyebrow><h1>{item.title}</h1><p className="intro">{item.subtitle||item.description}</p><div className="meta flex flex-wrap gap-3"><Clock size={16}/>{minutes(item)}{item.date&&` · ${item.date}`}{item.author&&` · ${item.author}`}</div><ReaderActions item={item}/></div><Cover item={item}/></header><div className="reader-grid"><aside className="no-print"><strong>In this publication</strong>{item.blocks?.map((b,i)=><a key={i} href={`#section-${i}`}>{b.title||b.type}</a>)}{!!item.references?.length&&<a href="#references">References</a>}</aside><article id="reading-body"><ReaderContent item={item}/><ReaderActions item={item} compact/><button className="btn outline no-print" onClick={()=>window.scrollTo({top:0,behavior:'instant'})}>Back to top <ArrowDown size={16} className="rotate-180"/></button></article></div><section className="section no-print"><h2>Continue exploring</h2>{rows.filter(x=>x.kind==='question'&&x.related?.includes(item.id)).map(q=><Link className="textlink" key={q.id} to={`/explore?q=${encodeURIComponent(q.title)}`}>{q.title} <ArrowUpRight size={16}/></Link>)}<Cards items={rows.filter(x=>x.kind==='publication'&&x.id!==item.id).sort((a,b)=>Number(b.category===item.category)-Number(a.category===item.category)).slice(0,3)}/></section></main>;
}
function Read(){const {slug}=useParams(),{rows}=useLibrary();const p=rows.find(x=>x.kind==='publication'&&x.slug===slug);return p?<Publication item={p} rows={rows}/>:<main className="wrap page"><h1>Publication unavailable</h1><Link className="textlink" to="/publications">Return to the archive</Link></main>;}
function About(){return <main className="wrap page"><Eyebrow>ABOUT THE INITIATIVE</Eyebrow><h1>Understanding begins when we are willing to ask.</h1><div className="prose"><p>The Why Series is an independent educational initiative for Muslims and non-Muslims who want to explore sincere questions about Islam.</p><h2>Room for honest questions</h2><p>We approach questions about belief, worship, identity, history, and everyday life with care. Our aim is to make difficult subjects approachable without flattening their complexity.</p><h2>Clarity and careful sourcing</h2><p>Our editorial approach distinguishes primary sources, scholarly explanations, and editorial commentary. Sample layouts are labeled until verified material is available.</p><Link className="btn" to="/explore">Find a question <ArrowRight size={16}/></Link></div></main>;}
function Contact(){
 const [sent,setSent]=useState(false);
 return <main className="wrap page grid items-start gap-10 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
 <div><Eyebrow>GET IN TOUCH</Eyebrow><h1>Start a conversation.</h1><p className="intro">Suggest a question, share feedback, or ask about the initiative. This preview validates your message but does not send or store it.</p><form className="form" onSubmit={e=>{e.preventDefault();setSent(true);}} onChange={()=>setSent(false)}>{['Name','Email','Subject','Message'].map(label=><label key={label}>{label}{label==='Message'?<textarea required rows={6} maxLength={3000}/>:<input required type={label==='Email'?'email':'text'} maxLength={200}/>}</label>)}<button className="btn">Check message <ArrowRight size={16}/></button>{sent&&<p className="notice" role="status">Your message passed validation. Nothing was sent or saved.</p>}</form></div>
 <figure className="border border-[#b5a587] bg-[#eee5d4] p-2 md:mt-2"><div className="grid aspect-[5/4] place-items-center overflow-hidden bg-[#183f32] md:aspect-[4/5]">
 <svg viewBox="0 0 440 440" className="block w-full max-w-[440px] text-[#c6a45b]" fill="none" stroke="currentColor" aria-hidden="true">
 <circle cx="220" cy="220" r="147" strokeDasharray="1 7"/>
 {Array.from({length:9},(_,i)=><path key={i} d={`M -20 ${145+i*16} C 84 ${67+i*14}, 143 ${320+i*10}, 242 ${240+i*13} S 350 ${94+i*16}, 465 ${165+i*15}`} opacity={.48+i*.05}/>)}
 <path d="M220 58v26m0 272v26M58 220h26m272 0h26M220 104l5 11 11 5-11 5-5 11-5-11-11-5 11-5z"/>
 </svg></div><figcaption className="meta px-2 py-2">PLATE 03 / CORRESPONDENCE</figcaption></figure>
 </main>;
}
function Missing(){const go=useNavigate();return <main className="wrap page"><h1>Page not found</h1><button className="btn" onClick={()=>go('/')}>Return home</button></main>;}
const router=createBrowserRouter([{path:'/',Component:Layout,children:[{index:true,Component:Home},{path:'explore',element:<Browse key="questions"/>},{path:'publications',element:<Browse key="publications" publication/>},{path:'publications/:slug',Component:Read},{path:'about',Component:About},{path:'contact',Component:Contact},{path:'*',Component:Missing}]},{path:'/admin/*',lazy:async()=>({Component:(await import('./admin')).Admin})}]);
export default function App(){return <RouterProvider router={router}/>;}
