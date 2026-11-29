import {parse} from "npm:csv-parse@5.6.0/sync";
import {XMLParser,XMLValidator} from "npm:fast-xml-parser@4.5.3";
import ICAL from "npm:ical.js@2.1.0";
export function read(format:string,body:string):unknown[]{
if(new TextEncoder().encode(body).length>2000000)throw Error("Payload too large");
let rows:unknown[];
switch(format){
case "csv": rows=parse(body,{columns:true,bom:true,skip_empty_lines:true,max_record_size:100000});break;
case "json":{const j=JSON.parse(body);rows=Array.isArray(j)?j:j.data||j.results;if(!Array.isArray(rows))throw Error("Expected array");break;}
case "rss":{if(/<!DOCTYPE|<!ENTITY/i.test(body)||XMLValidator.validate(body)!==true)throw Error("Invalid or unsafe XML");const j=new XMLParser({ignoreAttributes:false,processEntities:false,parseTagValue:false}).parse(body);const items=j.rss?.channel?.item;if(!items)throw Error("No RSS items");rows=Array.isArray(items)?items:[items];break;}
case "ics":{const c=new ICAL.Component(ICAL.parse(body));rows=c.getAllSubcomponents("vevent").map((v:any)=>{const e=new ICAL.Event(v);if(e.isRecurring()||e.isRecurrenceException())return {uid:e.uid,unsupported:"recurrence"};return {uid:e.uid,title:e.summary,description:e.description,location:e.location,start:e.startDate?.toString(),end:e.endDate?.toString(),date_only:e.startDate?.isDate,timezone:e.startDate?.zone?.tzid,status:v.getFirstPropertyValue("status")}});break;}
default:throw Error("Unknown format");}
if(rows.length>10000)throw Error("Too many records");return rows;
}
Deno.serve(async req=>{const secret=Deno.env.get("AUTO_SYNC_SECRET");if(req.method!=="POST"||!secret||req.headers.get("x-sync-secret")!==secret)return new Response("Forbidden",{status:403});try{const fixtures=[
["csv",'title,city\r\n"Marché, local",Nantes\r\n"Atelier\ncréatif",Paris'],
["json",'{"data":[{"title":"Atelier"}]}'],
["rss",'<?xml version="1.0"?><rss version="2.0"><channel><title>Test</title><item><title>Concert</title><guid>1</guid></item></channel></rss>'],
["ics","BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:test-1\r\nDTSTART;VALUE=DATE:20270101\r\nDTEND;VALUE=DATE:20270102\r\nSUMMARY:Marché\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n"]];
const results=fixtures.map(([format,body])=>({format,rows:read(format,body)}));if((results[0].rows[0] as any).title!=="Marché, local"||(results[0].rows[1] as any).title!=="Atelier\ncréatif"||(results[1].rows[0] as any).title!=="Atelier"||(results[2].rows[0] as any).title!=="Concert"||(results[3].rows[0] as any).date_only!==true)throw Error("Fixture mismatch");let blocked=false;try{read("rss",'<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/passwd">]><rss/>')}catch{blocked=true}if(!blocked)throw Error("Unsafe XML accepted");return Response.json({passed:true,results,unsafe_xml_blocked:blocked});}catch(e){return Response.json({error:String(e)},{status:500})}});