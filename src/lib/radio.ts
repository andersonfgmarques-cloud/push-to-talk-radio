export type RadioChannel = { id: string; name: string; number: number; is_private: boolean };
export type Operator = { id: string; name: string; speaking: boolean };
export const defaultChannels: RadioChannel[] = [
  { id: '00000000-0000-0000-0000-000000000001', name: 'Geral', number: 1, is_private: false },
  { id: '00000000-0000-0000-0000-000000000002', name: 'Operacional', number: 2, is_private: false },
  { id: '00000000-0000-0000-0000-000000000003', name: 'Equipe', number: 3, is_private: false },
];
export function normalizeOperator(name: string) { return name.trim().replace(/\s+/g, ' ').slice(0, 24); }
export function canTransmit(connected: boolean, audio: boolean, receiving: boolean, busy: boolean) { return connected && audio && !receiving && !busy; }
export function recordingMime(supported: (mime: string) => boolean) { return ['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(supported) ?? ''; }
