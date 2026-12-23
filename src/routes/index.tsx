import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { Radio, Signal, Volume2, VolumeX, Plus, LockKeyhole, Mic, Users, Monitor, Headphones, ArrowRight, Info, LogIn, ShieldCheck, Wifi, RadioTower } from 'lucide-react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { useRadio } from '@/hooks/use-radio';
import type { RadioChannel } from '@/lib/radio';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'Nextel PTT — Sua equipe na mesma frequência' },
    { name: 'description', content: 'Rádio comunicador Push-to-Talk. Conecte sua equipe, escolha um canal e segure para falar.' },
    { property: 'og:title', content: 'Nextel PTT — Sua equipe na mesma frequência' },
    { property: 'og:description', content: 'Comunicação por voz simples e direta. Seu rádio, em qualquer lugar.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: RadioApp,
});

function RadioApp() {
  const radio=useRadio();
  const [indicativo,setIndicativo]=useState('');
  const [dialog,setDialog]=useState<'create'|'join'|'info'|null>(null);
  const [privateName,setPrivateName]=useState('');
  const [password,setPassword]=useState('');
  const [pending,setPending]=useState<RadioChannel|null>(null);
  const [saving,setSaving]=useState(false);
  const [help,setHelp]=useState(false);
  const speaking=radio.transmitting||!!radio.receiving;
  const number=String(radio.active.number||'P').padStart(2,'0');
  const selectChannel=(id:string)=>{const ch=radio.channels.find(c=>c.id===id);if(!ch)return;if(ch.is_private){setPending(ch);setPassword('');setDialog('join');}else void radio.switchChannel(ch);};
  const submitPrivate=async()=>{setSaving(true);const ok=dialog==='create'?await radio.createChannel(privateName,password):pending?await radio.switchChannel(pending,password):false;setSaving(false);if(ok){setDialog(null);setPassword('');}};
  return <div className="app-shell">
    <header className="app-header">
      <a href={import.meta.env.BASE_URL} className="brand" aria-label="Nextel PTT início"><span className="brand-mark"><Radio size={25}/></span><span>nextel<span className="brand-ptt">PTT</span><small>COMUNICAÇÃO SEM DISTÂNCIA</small></span></a>
      <div className="header-right"><span className="system-badge"><i/> SISTEMA OPERACIONAL</span><button className="icon-button help-button" aria-label="Como usar o rádio" onClick={()=>setDialog('info')}><Info size={20}/></button></div>
    </header>
    <main className="workspace">
      <div className="workspace-heading"><div><div className="eyebrow"><span/> COMUNICAÇÃO EM TEMPO REAL</div><h1>Sua equipe. <span>Na mesma frequência.</span></h1></div><span className="version">WEB RADIO / V.1.0</span></div>
      <div className="radio-layout">
        <section className="radio-console" aria-label="Rádio comunicador">
          <div className="channel-toolbar"><div className="channel-select"><RadioTower size={19}/><Select value={radio.active.id} onValueChange={selectChannel} disabled={radio.transmitting||radio.sending}><SelectTrigger aria-label="Selecionar canal"><SelectValue/></SelectTrigger><SelectContent>{radio.channels.map(ch=><SelectItem value={ch.id} key={ch.id}>{ch.is_private?'🔒 Privado':`Canal ${String(ch.number).padStart(2,'0')}`} — {ch.name}</SelectItem>)}</SelectContent></Select></div><button className="icon-button add-channel" aria-label="Criar canal privado" onClick={()=>{setDialog('create');setPassword('');}}><Plus size={20}/></button><div className="toolbar-divider"/><button className={`audio-button ${radio.audioEnabled?'enabled':''}`} onClick={()=>void radio.toggleAudio()}>{radio.audioEnabled?<Volume2 size={18}/>:<VolumeX size={18}/>}<span>{radio.audioEnabled?'Áudio ativado':'Ativar áudio'}</span></button></div>
          <div className={`lcd ${radio.transmitting?'lcd-transmit':radio.receiving?'lcd-receive':''}`}>
            <div className="lcd-top"><span><span className="lcd-dot"/> {radio.connected?'CONECTADO':'EM ESPERA'}</span><div><Signal size={19}/><span>PTT</span></div></div>
            <div className="lcd-channel"><span className="channel-number">{number}</span><div><span className="lcd-label">CANAL {radio.active.is_private?'PRIVADO':'ABERTO'}</span><h2>{radio.active.name.toUpperCase()}</h2></div><RadioTower className="lcd-tower" size={43} strokeWidth={1}/></div>
            <div className={`lcd-status ${radio.transmitting?'transmit':radio.receiving?'receive':''}`} role="status"><i/>{radio.transmitting?'TRANSMITINDO...':radio.receiving?`RECEBENDO DE ${radio.receiving.toUpperCase()}...`:radio.sending?'ENVIANDO ÁUDIO...':'AGUARDANDO TRANSMISSÃO'}<span>{radio.transmitting?`00:${String(radio.elapsed).padStart(2,'0')}`:'STANDBY'}</span></div>
            <div className={`waveform ${speaking?'active':''}`} aria-label={speaking?'Ondas sonoras ativas':'Sem transmissão'}>{Array.from({length:65},(_,i)=><span key={i} style={{'--bar-height':`${8+((i*17+i*i)%43)}px`,'--delay':`${(i%9)*-.13}s`} as React.CSSProperties}/>)}</div>
            <div className="lcd-bottom"><span>VOZ DIGITAL</span><span>● {radio.active.is_private?'CANAL PROTEGIDO':'FREQUÊNCIA LIVRE'}</span></div>
          </div>
          <div className="ptt-area"><div className="ptt-topline"><span className="line"/><span>{radio.transmitting?'VOCÊ ESTÁ NO AR':'PRONTO QUANDO VOCÊ ESTIVER'}</span><span className="line"/></div><div className={`ptt-ring ${radio.transmitting?'is-transmitting':''}`}><div className="ring-tick tick-top"/><div className="ring-tick tick-bottom"/><button className="ptt-button" aria-label="Segure para falar" aria-pressed={radio.transmitting} disabled={!radio.connected||!radio.audioEnabled||!!radio.receiving||radio.sending} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);void radio.start();}} onPointerUp={radio.stop} onPointerCancel={radio.stop} onLostPointerCapture={radio.stop} onContextMenu={e=>e.preventDefault()} onKeyDown={e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();void radio.start();}}} onKeyUp={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();radio.stop();}}}><Mic size={48} strokeWidth={1.6}/><strong>{radio.transmitting?'TRANSMITINDO':'SEGURE PARA'}<br/>{radio.transmitting?'SOLTE PARA ENVIAR':'FALAR'}</strong><span>PUSH-TO-TALK</span></button></div><p className="ptt-instruction">Pressione e segure para falar. Solte para ouvir.</p><div className="ptt-hint"><ShieldCheck size={13}/><span>Um operador por vez. Toda a equipe conectada.</span></div></div>
          <div className="console-footer"><span><i className={radio.connected?'online':''}/> {radio.connected?'Conexão estabelecida':'Aguardando identificação'}</span><span><Wifi size={13}/> VIA INTERNET</span></div>
        </section>
        <aside className="side-panel">
          <section className="operator-card"><div className="card-heading"><span><Users size={18}/> Operadores no canal</span><span className="count">{radio.operators.length.toString().padStart(2,'0')}</span></div><div className="operator-list">{radio.operators.length?radio.operators.map(op=><div className="operator-row" key={op.id}><div className={`avatar ${op.speaking?'speaking':''}`}>{op.name.slice(0,2).toUpperCase()}<i/></div><div><strong>{op.name} {op.name===radio.name&&<span>(você)</span>}</strong><small>{op.speaking?'Transmitindo…':'Disponível no canal'}</small></div>{op.speaking?<Volume2 size={16} className="text-primary"/>:<Signal size={16} className="operator-signal"/>}</div>):<div className="empty-operators"><Users size={25} strokeWidth={1.3}/><p>{radio.name?'Conectando ao canal…':'O canal está à sua espera'}</p><small>Identifique-se para entrar na frequência.</small></div>}</div><div className="operators-note"><i/> Somente operadores deste canal</div></section>
          <section className="identity-card">{!radio.name?<><div className="card-heading"><span><LogIn size={18}/> Entre na frequência</span></div><p>Como a equipe deve chamar você?</p><form onSubmit={e=>{e.preventDefault();void radio.enter(indicativo);}}><label htmlFor="indicativo">NOME DE OPERADOR / QRA</label><input id="indicativo" placeholder="Seu indicativo" value={indicativo} maxLength={24} onChange={e=>setIndicativo(e.target.value)} autoComplete="off" required minLength={2}/><button className="primary-button" type="submit" disabled={radio.connecting}>{radio.connecting?'Conectando…':'Entrar no canal'}<ArrowRight size={17}/></button></form><small>Sem cadastro. Apenas você e sua equipe.</small></>:<><div className="card-heading"><span><ShieldCheck size={18}/> Seu indicativo</span><span className="live-dot"/></div><div className="identity-active"><div className="avatar">{radio.name.slice(0,2).toUpperCase()}</div><div><strong>{radio.name}</strong><small>Operador conectado</small></div><Signal size={19}/></div></>}</section>
          <section className="settings-card"><div className="card-heading"><span><Headphones size={18}/> Preferências do rádio</span></div><div className="setting-row"><Monitor size={19}/><div><label htmlFor="wake-lock">Manter tela ligada</label><small>Seu rádio sempre pronto</small></div><Switch id="wake-lock" checked={radio.wake} onCheckedChange={radio.setWake}/></div><div className="setting-row"><Volume2 size={19}/><div><label htmlFor="sound-switch">Áudio do rádio</label><small>Bips e transmissões</small></div><Switch id="sound-switch" checked={radio.audioEnabled} onCheckedChange={()=>void radio.toggleAudio()}/></div></section>
          <div className="tip-card"><span className="tip-icon"><Info size={17}/></span><div><strong>Comunicação direta. Sem complicação.</strong><p>Ative o áudio e permita o microfone para começar a falar com sua equipe.</p></div></div>
          <button className="mobile-settings" onClick={()=>setHelp(!help)}><Monitor size={16}/> Preferências <span>{help?'−':'+'}</span></button>
          {help&&<div className="mobile-options"><label>Manter tela ligada<Switch checked={radio.wake} onCheckedChange={radio.setWake}/></label></div>}
        </aside>
      </div>
      {radio.error&&<div className="error-toast" role="alert"><Info size={17}/><span>{radio.error}</span><button aria-label="Fechar aviso" onClick={()=>radio.setError('')}>×</button></div>}
    </main>
    <footer className="page-footer"><span><Radio size={14}/> NEXTEL PTT <span className="footer-separator">/</span> SUA VOZ CONECTA.</span><span>Feito para equipes em movimento.<i/></span></footer>
    <Dialog open={!!dialog} onOpenChange={open=>{if(!open)setDialog(null);}}><DialogContent className="radio-dialog"><DialogTitle>{dialog==='info'?'Seu rádio, em qualquer lugar.':dialog==='create'?'Criar canal privado':'Entrar no canal privado'}</DialogTitle><DialogDescription>{dialog==='info'?'Tudo o que você precisa para entrar na frequência.':'Apenas operadores com a senha poderão entrar e ouvir.'}</DialogDescription>{dialog==='info'?<div className="help-content"><p><b>01.</b> Digite seu indicativo e entre no canal.</p><p><b>02.</b> Ative o áudio e permita o microfone.</p><p><b>03.</b> Segure o botão para gravar, solte para enviar.</p><p>O áudio é enviado ao soltar o botão, não durante a fala. Use o mesmo canal em dois aparelhos para conversar.</p><p>Para instalar: no Android, use “Instalar app” no navegador. No iPhone, abra no Safari e escolha Compartilhar → Adicionar à Tela de Início. A comunicação precisa de internet.</p></div>:<form onSubmit={e=>{e.preventDefault();void submitPrivate();}}>{dialog==='create'&&<><label htmlFor="private-name">NOME DO CANAL</label><input id="private-name" placeholder="Ex.: Equipe Alfa" value={privateName} onChange={e=>setPrivateName(e.target.value)} minLength={2} maxLength={40} required/></>}<label htmlFor="channel-password">SENHA DO CANAL</label><input id="channel-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Pelo menos 4 caracteres" minLength={4} required/>{radio.error&&<p className="dialog-error">{radio.error}</p>}<button className="primary-button" disabled={saving} type="submit"><LockKeyhole size={16}/>{saving?'Aguarde…':dialog==='create'?'Criar e entrar':'Entrar no canal'}</button></form>}</DialogContent></Dialog>
  </div>;
}
