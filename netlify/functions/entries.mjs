import {getDatabase} from '@netlify/database';
import {createHash,timingSafeEqual} from 'node:crypto';
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const hash=x=>createHash('sha256').update(x).digest();
export default async function(req){try{
const db=getDatabase();
if(req.method==='GET'){
const auth=req.headers.get('authorization');if(auth){const secret=process.env.ADMIN_PASSWORD;if(!secret||secret.length<16||!timingSafeEqual(hash(auth),hash('Bearer '+secret)))return json({error:'Unauthorized'},401);return json(await db.sql`SELECT student,grade,kind,message,created_at FROM yamal_entries ORDER BY id DESC`);}
const [stats]=await db.sql`SELECT count(*)::int AS count, count(*) FILTER (WHERE kind LIKE '%فخر%' OR kind LIKE '%شكر%')::int AS messages, count(*) FILTER (WHERE kind LIKE '%دعاء%')::int AS prayers FROM yamal_entries`;return json(stats);}
if(req.method!=='POST')return json({error:'Method'},405);
const raw=await req.text();if(raw.length>12000)return json({error:'Size'},413);let x;try{x=JSON.parse(raw)}catch{return json({error:'Invalid'},400)};
if(!x||!['student','grade','kind','message'].every(k=>typeof x[k]==='string'))return json({error:'Invalid'},400);
const {student,grade,kind,message}=x;if(!student.trim()||student.length>100||grade.length>100||!message.trim()||message.length>2000||!['رسالة فخر واعتزاز','دعاء لأبطال الوطن','رسالة شكر وتقدير','مشاركة أخرى'].includes(kind))return json({error:'Invalid'},400);
await db.sql`INSERT INTO yamal_entries (student,grade,kind,message) VALUES (${student},${grade},${kind},${message})`;return json({ok:true},201);
}catch(e){console.error('Database request failed');return json({error:'Unavailable'},503)}}
