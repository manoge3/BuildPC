import {feed} from '../../../lib/validation'
import {fail} from '../../../lib/server'
export async function GET(){
 try{
 const key=process.env.SUPABASE_PUBLISHABLE_KEY!
 const res=await fetch(process.env.SUPABASE_URL+'/rest/v1/catalog?select=item&order=id.asc&limit=1000',{headers:{apikey:key},signal:AbortSignal.timeout(4500),next:{revalidate:300}})
 if(!res.ok)return fail(503)
 const items=feed.parse((await res.json()).map((row:{item:unknown})=>row.item))
 return Response.json(items,{headers:{'Cache-Control':'public,s-maxage=120,stale-while-revalidate=300'}})
 }catch{return fail(503)}
}
