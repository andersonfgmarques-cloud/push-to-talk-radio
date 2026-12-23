import { describe, expect, it } from 'vitest';
import { canTransmit, normalizeOperator, recordingMime } from '@/lib/radio';
describe('Regras do rádio',()=>{
 it('usa o indicativo sem espaços desnecessários',()=>{expect(normalizeOperator('  QRA   Alfa  ')).toBe('QRA Alfa');});
 it('só permite falar conectado e com áudio ativado',()=>{expect(canTransmit(true,true,false,false)).toBe(true);expect(canTransmit(false,true,false,false)).toBe(false);expect(canTransmit(true,false,false,false)).toBe(false);});
 it('não permite falar durante recepção ou envio',()=>{expect(canTransmit(true,true,true,false)).toBe(false);expect(canTransmit(true,true,false,true)).toBe(false);});
 it('prefere Opus e usa MP4 quando necessário',()=>{expect(recordingMime(()=>true)).toBe('audio/webm;codecs=opus');expect(recordingMime(m=>m==='audio/mp4')).toBe('audio/mp4');expect(recordingMime(()=>false)).toBe('');});
});
