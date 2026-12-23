import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { canTransmit, defaultChannels, normalizeOperator, recordingMime, type Operator, type RadioChannel } from '@/lib/radio';

export function useRadio() {
  const [name, setName] = useState('');
  const [channels, setChannels] = useState(defaultChannels);
  const [active, setActive] = useState<RadioChannel>(defaultChannels[0]!);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [transmitting, setTransmitting] = useState(false);
  const [receiving, setReceiving] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [wake, setWake] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const room = useRef<RealtimeChannel | null>(null);
  const userId = useRef('');
  const context = useRef<AudioContext | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const held = useRef(false);
  const starting = useRef(false);
  const enabled = useRef(false);
  const playback = useRef<HTMLAudioElement | null>(null);
  const queue = useRef<{ path: string; operator: string }[]>([]);
  const wakeLock = useRef<WakeLockSentinel | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seen = useRef(new Set<string>());
  const alive = useRef(true);

  const beep = useCallback((roger = false) => {
    const ctx = context.current;
    if (!ctx || !enabled.current) return;
    for (let i=0;i<(roger?2:1);i++) {
      const osc=ctx.createOscillator(), gain=ctx.createGain(), t=ctx.currentTime+i*.15;
      osc.type='sine'; osc.frequency.value=roger?1500:1900;
      gain.gain.setValueAtTime(0,t); gain.gain.linearRampToValueAtTime(.12,t+.005); gain.gain.exponentialRampToValueAtTime(.001,t+.09);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(t); osc.stop(t+.1);
    }
  }, []);

  const playQueue = useCallback(async function playNext() {
    if (playback.current || !enabled.current) return;
    const next=queue.current.shift(); if (!next) return;
    const {data,error:err}=await supabase.storage.from('ptt-audio').download(next.path);
    if (err || !data) {setError('Não foi possível receber o áudio.'); void playNext(); return;}
    const url=URL.createObjectURL(data); const audio=new Audio(url); playback.current=audio;
    setReceiving(next.operator);
    const finish=()=>{URL.revokeObjectURL(url); playback.current=null; setReceiving(''); beep(true); void playNext();};
    audio.onended=finish; audio.onerror=()=>{setError('Formato de áudio não suportado neste navegador.'); finish();};
    try {await audio.play();} catch { URL.revokeObjectURL(url); playback.current=null; setReceiving(''); queue.current.unshift(next); setError('Toque em Ativar áudio para ouvir as transmissões.'); enabled.current=false; setAudioEnabled(false); }
  },[beep]);

  const toggleAudio = async () => {
    if (enabled.current) {enabled.current=false; setAudioEnabled(false); playback.current?.pause(); return;}
    try {
      context.current ??= new AudioContext(); await context.current.resume();
      enabled.current=true; setAudioEnabled(true); setError(''); beep();
      if (playback.current) await playback.current.play(); else void playQueue();
    } catch {setError('Não foi possível ativar o áudio neste navegador.');}
  };

  useEffect(()=>{
    if (!name) return;
    let cancelled=false;
    setConnected(false);
    setOperators([]);
    const ch=supabase.channel(`radio:${active.id}`,{config:{private:true,presence:{key:userId.current}}}); room.current=ch;
    ch.on('presence',{event:'sync'},()=>{
      const entries=Object.values(ch.presenceState<Operator>()).flat();
      setOperators(Array.from(new Map(entries.map(op=>[op.id,op])).values()));
    }).on('postgres_changes',{event:'INSERT',schema:'public',table:'radio_transmissions',filter:`channel_id=eq.${active.id}`},payload=>{
      const row=payload.new;
      if(row['user_id']===userId.current || typeof row['id']!=='string' || seen.current.has(row['id'])) return;
      seen.current.add(row['id']);
      if(typeof row['audio_path']==='string' && typeof row['operator']==='string') {queue.current.push({path:row['audio_path'],operator:row['operator']}); void playQueue();}
    }).subscribe(status=>{
      if(cancelled) return;
      setConnected(status==='SUBSCRIBED');
      if(status==='SUBSCRIBED') {void ch.track({id:userId.current,name,speaking:false}); setConnecting(false);}
      if(status==='CHANNEL_ERROR'||status==='TIMED_OUT') {setConnecting(false);setError('Conexão interrompida. Verifique sua internet.');}
    });
    return ()=>{cancelled=true; room.current=null; void supabase.removeChannel(ch); queue.current=[]; playback.current?.pause(); playback.current=null; setReceiving('');};
  },[name,active.id,playQueue]);

  const enter = async (indicativo: string) => {
    const clean=normalizeOperator(indicativo); if(clean.length<2) {setError('Digite um indicativo com pelo menos 2 caracteres.');return;}
    setConnecting(true);setError('');
    try {
      const {data:{session}}=await supabase.auth.getSession();
      const user=session?.user ?? (await supabase.auth.signInAnonymously()).data.user;
      if(!user) throw new Error('Não foi possível identificar o operador.');
      userId.current=user.id;
      const {error:joinError}=await supabase.rpc('radio_join',{p_channel:active.id}); if(joinError) throw joinError;
      const {data}=await supabase.from('radio_channels').select('id,name,number,is_private').order('created_at'); if(data) setChannels(data);
      setName(clean);
    } catch {setConnecting(false);setError('Não foi possível entrar. Verifique a conexão e tente novamente.');}
  };
  const switchChannel = async (channel:RadioChannel,password='') => {
    if(transmitting||sending||starting.current) return false;
    if(!name) {setActive(channel);return true;}
    setError('');
    const {error:err}=await supabase.rpc('radio_join',{p_channel:channel.id,p_password:password});
    if(err) {setError('Não foi possível entrar: confira a senha e sua conexão.');return false;}
    setActive(channel);return true;
  };
  const createChannel = async (channelName:string,password:string) => {
    if(!name) {setError('Entre com seu indicativo antes de criar um canal.');return false;}
    const {data,error:err}=await supabase.rpc('radio_create',{p_name:channelName,p_password:password});
    if(err||!data) {setError('Use um nome de 2 a 40 caracteres e uma senha de pelo menos 4 caracteres.');return false;}
    const ch={id:data,name:channelName.trim(),number:0,is_private:true};setChannels(prev=>[...prev,ch]);setActive(ch);return true;
  };
  const stop = useCallback(()=>{
    held.current=false;
    if(stopTimer.current) clearTimeout(stopTimer.current);
    if(recorder.current?.state==='recording') {recorder.current.stop();navigator.vibrate?.(20);beep(true);setTransmitting(false);}
  },[beep]);
  const start = async () => {
    if(starting.current||transmitting||!canTransmit(connected,audioEnabled,!!receiving,sending)) return;
    held.current=true;starting.current=true;setError('');
    const channelId=active.id;
    let claimed=false;
    try {
      if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder) throw new Error('Seu navegador não oferece gravação de áudio.');
      stream.current ??= await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
      if(!held.current) return;
      const {data,error:claimError}=await supabase.rpc('radio_claim',{p_channel:channelId});
      if(claimError||!data) throw new Error('Canal ocupado. Aguarde o outro operador terminar.');
      claimed=true;
      if(!held.current) {await supabase.rpc('radio_release',{p_channel:channelId});return;}
      const mime=recordingMime(m=>MediaRecorder.isTypeSupported(m));
      const rec=new MediaRecorder(stream.current,mime?{mimeType:mime}:{});recorder.current=rec;
      const chunks:BlobPart[]=[];
      rec.ondataavailable=e=>{if(e.data.size) chunks.push(e.data);};
      rec.onstop=async()=>{
        setSending(true);void room.current?.track({id:userId.current,name,speaking:false});
        try {
          const blob=new Blob(chunks,{type:rec.mimeType});
          if(blob.size) {
            const path=`${channelId}/${userId.current}/${crypto.randomUUID()}.${rec.mimeType.includes('mp4')?'m4a':'webm'}`;
            const {error:uploadError}=await supabase.storage.from('ptt-audio').upload(path,blob,{contentType:rec.mimeType});if(uploadError) throw uploadError;
            const {error:sendError}=await supabase.from('radio_transmissions').insert({channel_id:channelId,operator:name,audio_path:path}); if(sendError) throw sendError;
          }
        } catch {if(alive.current) setError('Não foi possível enviar a transmissão. Tente novamente.');}
        finally {await supabase.rpc('radio_release',{p_channel:channelId});if(alive.current)setSending(false);}
      };
      rec.start();setElapsed(0);setTransmitting(true);beep();navigator.vibrate?.(30);void room.current?.track({id:userId.current,name,speaking:true});
      stopTimer.current=setTimeout(stop,60000);
    } catch(e) {held.current=false;setError(e instanceof Error?e.message:'Permita o acesso ao microfone para falar.');if(claimed)await supabase.rpc('radio_release',{p_channel:channelId});}
    finally {starting.current=false;}
  };
  useEffect(()=>{if(!transmitting)return;const timer=setInterval(()=>setElapsed(n=>n+1),1000);return ()=>clearInterval(timer);},[transmitting]);
  useEffect(()=>{const blur=()=>stop();const visibility=()=>{if(document.hidden)stop();};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);return ()=>{window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);};},[stop]);
  useEffect(()=>{
    if(!wake)return;
    let cancelled=false;
    const acquire=async()=>{try{if(document.visibilityState==='visible'){const lock=await navigator.wakeLock.request('screen');if(cancelled)await lock.release();else wakeLock.current=lock;}}catch {setWake(false);setError('Não foi possível manter a tela ligada neste dispositivo.');}};
    if(!navigator.wakeLock){setWake(false);setError('Seu navegador não oferece a opção de manter a tela ligada.');return;}
    void acquire();document.addEventListener('visibilitychange',acquire);
    return ()=>{cancelled=true;document.removeEventListener('visibilitychange',acquire);void wakeLock.current?.release();wakeLock.current=null;};
  },[wake]);
  useEffect(()=>{alive.current=true;return ()=>{alive.current=false;held.current=false;if(stopTimer.current)clearTimeout(stopTimer.current);if(recorder.current?.state==='recording')recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop());playback.current?.pause();void context.current?.close();};},[]);
  return {name,channels,active,connected,connecting,audioEnabled,operators,transmitting,receiving,sending,error,wake,elapsed,setWake,setError,enter,toggleAudio,switchChannel,createChannel,start,stop};
}
