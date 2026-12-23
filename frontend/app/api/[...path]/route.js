import {apiBase} from '../../../lib/server';
import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const cookieName='ak_session';
function allowed(path,method){
  if(method==='GET' && /^(portfolio|health|resources\/[a-f0-9-]+\/download)$/.test(path))return true;
  if(method==='POST' && path==='contact')return true;
  if(/^admin\/(login|logout|session|projects|messages|resources)(\/[a-zA-Z0-9_-]+)?$/.test(path))return true;
  return false;
}
async function handle(request,{params}){
 const {path:segments}=await params;const path=segments.join('/');const method=request.method;
 if(!allowed(path,method))return NextResponse.json({error:'Route introuvable.'},{status:404});
 if(!['GET','HEAD'].includes(method)){
   const origin=request.headers.get('origin');
   const expected=process.env.PUBLIC_ORIGIN||new URL(request.url).origin;
   if(!origin||origin!==expected)return NextResponse.json({error:'Origine non autorisée.'},{status:403});
 }
 const jar=await cookies();const token=jar.get(cookieName)?.value;
 const headers=new Headers();const ct=request.headers.get('content-type');if(ct)headers.set('content-type',ct);
 if(token&&path.startsWith('admin/'))headers.set('authorization','Bearer '+token);
 try{
    let body;
    if(!['GET','HEAD'].includes(method)){
      const length=Number(request.headers.get('content-length')||0);if(length>21*1024*1024)return NextResponse.json({error:'Fichier trop volumineux.'},{status:413});
      body=await request.arrayBuffer();if(body.byteLength>21*1024*1024)return NextResponse.json({error:'Fichier trop volumineux.'},{status:413});
    }
    const upstream=await fetch(apiBase()+'/api/'+path,{method,headers,body,cache:'no-store',signal:AbortSignal.timeout(30000)});
    if(path==='admin/login'&&upstream.ok){const result=await upstream.json();const reply=NextResponse.json({ok:true});reply.cookies.set(cookieName,result.token,{httpOnly:true,sameSite:'strict',secure:process.env.COOKIE_SECURE==='true'||(process.env.COOKIE_SECURE!=='false'&&new URL(request.url).protocol==='https:'),path:'/',maxAge:28800});return reply;}
    if(path==='admin/logout'){const reply=NextResponse.json({ok:upstream.ok},{status:upstream.ok?200:upstream.status});reply.cookies.delete(cookieName);return reply;}
    const out=new Headers({'Cache-Control':'no-store'});for(const h of ['content-type','content-disposition','content-length','retry-after']){const v=upstream.headers.get(h);if(v)out.set(h,v);}
    return new Response(upstream.body,{status:upstream.status,headers:out});
 }catch{return NextResponse.json({error:'Le backend est momentanément indisponible.'},{status:503});}
}
export const GET=handle;
export const POST=handle;
export const PUT=handle;
export const PATCH=handle;
export const DELETE=handle;
