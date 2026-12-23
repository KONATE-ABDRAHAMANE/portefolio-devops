import {getPortfolio} from '../lib/server';
import Portfolio from '../components/Portfolio';
export const dynamic = 'force-dynamic';
export default async function Home(){
  return <Portfolio data={await getPortfolio()}/>;
}
