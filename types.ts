
export enum InterviewState {
  IDLE = 'IDLE',
  CONNECTING = 'CONNECTING',
  IN_PROGRESS = 'IN_PROGRESS',
  ANALYZING = 'ANALYZING',
  FINISHED = 'FINISHED',
  ERROR = 'ERROR',
}

export interface TranscriptEntry {
  speaker: 'USER' | 'AI';
  text: string;
}
