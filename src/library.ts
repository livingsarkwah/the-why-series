import {createClient} from '@supabase/supabase-js';
import {useEffect,useState} from 'react';
import {projectId,publicAnonKey} from '../utils/supabase/info';
export const db=createClient(`https://${projectId}.supabase.co`,publicAnonKey);
export const types=['Introduction','Standard text','Section heading','Quranic verse','Hadith','Scholarly quote','Explanatory note','Pull quote','Image','Timeline','Key takeaways','FAQ','Conclusion','Bibliography'];
export type Block={type:string;title:string;text:string;arabic?:string;source?:string;url?:string};
export type Reference={title:string;author:string;type:string;details:string;url:string;notes:string};
export type Entry={id:string;kind:'category'|'question'|'publication';title:string;slug:string;description?:string;category?:string;published:boolean;featured?:boolean;subtitle?:string;cover?:string;author?:string;date?:string;minutes?:number;blocks?:Block[];references?:Reference[];related?:string[];ordering?:number;sample?:boolean;created_at?:string;updated_at?:string};
export const slugify=(s:string)=>s.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const categories=['Worship','Faith','Aqeedah','Identity','Social Interactions','Lifestyle','Values','Contemporary Questions','Islamic History'];
const subjects=[
 ['The rhythm of prayer','Worship','An editorial preview exploring how a daily practice can shape the rhythm of ordinary life.','Why do Muslims pray five times a day?','What does it mean to pause, refocus, and return to what matters throughout the day?'],
 ['What does it mean to believe?','Faith','An editorial preview for a guided reading on belief, doubt, and asking honest questions.','What does faith mean in Islam?','A starting point for exploring belief and the questions that accompany it.'],
 ['Belonging without losing yourself','Identity','An editorial preview about identity, community, and the questions that come with belonging.','How do Muslims think about identity?','An invitation to consider identity across different communities and experiences.'],
];
export const samples:Entry[]=[
 ...categories.map((title,ordering):Entry=>({id:`category-${ordering}`,slug:slugify(title),kind:'category',title,ordering,published:true,sample:true})),
 ...subjects.flatMap(([title,category,description,question,excerpt],i):Entry[]=>[
  {id:`sample-p-${i}`,kind:'publication',slug:slugify(title),title,category,description,published:true,featured:true,sample:true,minutes:5+i,date:`2025-02-0${3-i}`,blocks:[{type:'Introduction',title:'The question behind the question',text:excerpt},{type:'Explanatory note',title:'Editorial placeholder',text:'This space is reserved for a sourced explanation. No religious answer or quotation is presented in this sample.'},{type:'Conclusion',title:'Where to go next',text:'Explore the question index to find other topics you would like to read about.'}]},
  {id:`sample-q-${i}`,kind:'question',slug:slugify(question),title:question,category,description:excerpt,published:true,featured:i===0,sample:true,related:[`sample-p-${i}`]},
 ]),
];
export function useLibrary(){
 const [rows,setRows]=useState(samples);
 useEffect(()=>{let active=true;db.from('why_entries').select('*').eq('published',true).order('ordering').then(({data,error})=>{if(active&&!error&&data){const entries=data as Entry[];setRows(entries.some(entry=>entry.kind!=='category')?entries:samples);}});return()=>{active=false;};},[]);
 return {rows};
}
