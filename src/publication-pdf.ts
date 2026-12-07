import {jsPDF} from 'jspdf';
import {slugify,type Entry} from './library';

function base64(bytes:ArrayBuffer){
 const buffer=new Uint8Array(bytes);
 let binary='';
 for(let i=0;i<buffer.length;i+=8192)binary+=String.fromCharCode(...buffer.subarray(i,i+8192));
 return btoa(binary);
}
export async function downloadPublication(item:Entry,cover?:string){
 const pdf=new jsPDF({unit:'mm',format:'a4',compress:true});
 const font=await fetch('/fonts/Amiri-Regular.ttf',{signal:AbortSignal.timeout(12000)});
 if(!font.ok)throw new Error('Editorial font unavailable');
 pdf.addFileToVFS('Amiri.ttf',base64(await font.arrayBuffer()));
 pdf.addFont('Amiri.ttf','Amiri','normal');
 pdf.setProperties({title:item.title,author:item.author||'THE WHY SERIES',subject:item.subtitle||item.description||''});
 const margin=22,width=166;
 let y=24,skipped=0;
 const page=()=>{pdf.addPage();y=24;};
 const ensure=(h:number)=>{if(y+h>272)page();};
 function text(value:string|undefined,size=12,{heading=false,indent=0}:{heading?:boolean;indent?:number}={}){
  if(!value)return;
  const step=size*.49, max=width-indent;
  pdf.setFont('Amiri');pdf.setFontSize(size);pdf.setTextColor(heading?'#183F32':'#272925');
  for(const paragraph of value.split('\n')){
   const rtl=/^\s*[\u0600-\u06ff\u0750-\u08ff]/.test(paragraph);
   const lines:string[]=[];
   if(rtl){
    let line='';
    for(const word of paragraph.trim().split(/\s+/)){
     const next=line?`${line} ${word}`:word;
     if(line&&pdf.getTextWidth(pdf.processArabic(next))>max){lines.push(line);line=word;}else line=next;
    }
    lines.push(line);
   }else lines.push(...pdf.splitTextToSize(paragraph,max));
   pdf.setR2L(rtl);
   for(const line of lines){ensure(step);pdf.text(line,rtl?margin+width:margin+indent,y,{align:rtl?'right':'left'});y+=step;}
   pdf.setR2L(false);
  }
  y+=1.5;
 }
 async function image(url:string|undefined,maxHeight:number){
  if(!url)return;
  try{
   const target=new URL(url,window.location.origin);
   if(!['http:','https:'].includes(target.protocol))throw new Error('Unsupported image URL');
   const response=await fetch(target,{signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw new Error('Image unavailable');
   const bitmap=await createImageBitmap(await response.blob());
   try{
    const scale=Math.min(1,1500/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const context=canvas.getContext('2d');if(!context)throw new Error('Image decoder unavailable');
    context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const ratio=Math.min(width/bitmap.width,maxHeight/bitmap.height);
    const w=bitmap.width*ratio,h=bitmap.height*ratio;ensure(h+5);
    pdf.addImage(canvas.toDataURL('image/jpeg',.86),'JPEG',margin+(width-w)/2,y,w,h);y+=h+6;
   }finally{bitmap.close();}
  }catch{skipped++;text('[Image unavailable in this export]',10);}
 }
 text('THE WHY SERIES',14,{heading:true});
 text([item.category,item.date,item.author].filter(Boolean).join('  ·  '),11);
 text(item.title,32,{heading:true});text(item.subtitle||item.description,15);
 await image(cover,100);
 if(item.sample)text('Editorial sample · No verified religious text has been supplied for this publication.',11);
 for(const block of item.blocks||[]){
  ensure(28);y+=4;text(block.type.toUpperCase(),10,{heading:true});text(block.title,20,{heading:true});
  if(block.type==='Image')await image(block.url,105);
  text(block.arabic,19);text(block.text,block.type==='Image'?11:13);
  text(block.source,11,{indent:3});
 }
 if(item.references?.length){
  ensure(24);y+=5;text('References & bibliography',21,{heading:true});
  item.references.forEach((r,i)=>{ensure(19);text(`${i+1}. ${r.title}`,14,{heading:true});text([r.author,r.type,r.details,r.notes].filter(Boolean).join(' · '));text(r.url,10);});
 }
 const count=pdf.getNumberOfPages();
 for(let i=1;i<=count;i++){pdf.setPage(i);pdf.setFont('Amiri');pdf.setFontSize(10);pdf.setTextColor('#183F32');pdf.text('THE WHY SERIES',margin,284);pdf.text(`${i} / ${count}`,188,284,{align:'right'});}
 pdf.save(`${(slugify(item.title)||item.slug||'publication').slice(0,100)}.pdf`);
 return skipped;
}
