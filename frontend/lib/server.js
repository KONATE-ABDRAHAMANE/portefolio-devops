import 'server-only';
import seed from './portfolio.json';
export const apiBase = () => (process.env.BACKEND_URL || 'http://localhost:8000').replace(/\/$/,'');
export async function getPortfolio(){
  try {
    const res = await fetch(apiBase() + '/api/portfolio', {cache:'no-store',signal:AbortSignal.timeout(3500)});
    if (!res.ok) throw Error('API indisponible');
    return {...await res.json(),offline:false};
  } catch {
    return {...seed,resources:[],offline:true};
  }
}
