import {Cloud,Server,Database,Workflow,Code2,Network,Layers3,Terminal,GitBranch,Check,Box,Monitor,FileCode,ArrowDown,ArrowRight} from 'lucide-react';
const config = {
  automation:{icon:Workflow,labels:['Control node','web-server-1','web-server-2'],nodes:[Terminal,Server,Server]},
  network:{icon:Network,labels:['Routeur','VLAN 10','VLAN 20 / 30'],nodes:[Network,Monitor,Monitor]},
  app:{icon:Code2,labels:['Interface React','API REST','Base SQL'],nodes:[Monitor,Code2,Database]},
  database:{icon:Database,labels:['Client','API REST','PostgreSQL'],nodes:[Monitor,Code2,Database]},
  cloud:{icon:Cloud,labels:['Git / CI','Conteneur','Supervision'],nodes:[GitBranch,Box,Layers3]}
};
export function ProjectVisual({type='automation',large=false}){
  const c=config[type]||config.automation;const I=c.icon;
  return <div className={'project-visual '+type+(large?' large':'')} aria-label={'Schéma illustratif : '+c.labels.join(', ')}>
    <div className="visual-top"><span><i/> Architecture</span><I size={18}/></div>
    <div className="mini-flow">{c.nodes.map((Node,i)=><div key={i} className="flow-item"><span className="diagram-node"><Node size={24}/></span><small>{c.labels[i]}</small>{i!==2&&<span className="connector"><ArrowRight size={14}/></span>}</div>)}</div>
  </div>
}
export function HeroVisual(){
  return <div className="hero-visual">
    <div className="visual-window"><div className="window-caption"><div className="window-dots"><i/><i/><i/></div><span>architecture.lab</span><Terminal size={15}/></div>
    <div className="visual-body"><div className="visual-heading"><span>Du commit au service</span><span className="visual-label"><i/> LAB</span></div>
      <div className="main-node"><div className="node-icon"><GitBranch size={21}/></div><div><strong>Repository</strong><small>Git · Code source</small></div><span className="node-tag">main</span></div>
      <div className="vertical-line"><ArrowDown size={14}/></div>
      <div className="main-node accent-node"><div className="node-icon"><Workflow size={21}/></div><div><strong>CI/CD & Ansible</strong><small>Tests · Automation · IaC</small></div><Check size={18}/></div>
      <div className="split-lines"><span/><span/></div>
      <div className="server-row"><div className="server-node"><Server size={23}/><b>web-server-1</b><small>Linux · Apache</small></div><div className="server-node"><Server size={23}/><b>web-server-2</b><small>Linux · Apache</small></div></div>
      <div className="terminal-box"><div><span className="term-prompt">$</span> ansible webservers -m ping</div><div className="success-text">web-server-1 <span>→ pong</span></div><div className="success-text">web-server-2 <span>→ pong</span></div><div><span className="term-prompt">$</span> <span className="cursor"/></div></div>
    </div></div>
    <div className="visual-note"><Cloud size={21}/><span>Infrastructure & code<br/><b>une même démarche</b></span></div>
  </div>
}
