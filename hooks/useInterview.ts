
import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob } from '@google/genai';
import { InterviewState, TranscriptEntry } from '../types';

// Helper functions for audio encoding/decoding, must be defined at the top level.
function encode(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function decode(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}


export const useInterview = () => {
  const [status, setStatus] = useState<InterviewState>(InterviewState.IDLE);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [feedback, setFeedback] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isAISpeaking, setIsAISpeaking] = useState(false);

  const sessionRef = useRef<LiveSession | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const currentInputTranscription = useRef('');
  const currentOutputTranscription = useRef('');
  
  const resetState = useCallback(() => {
    setStatus(InterviewState.IDLE);
    setTranscript([]);
    setFeedback('');
    setError('');
    setIsAISpeaking(false);
    currentInputTranscription.current = '';
    currentOutputTranscription.current = '';
  }, []);

  const stopAudioProcessing = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if(mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current = null;
    }
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
      inputAudioContextRef.current.close();
    }
    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
      outputAudioContextRef.current.close();
    }
  }, []);

  const endInterview = useCallback(async () => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    stopAudioProcessing();
    
    if (transcript.length > 0) {
      setStatus(InterviewState.ANALYZING);
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
        const fullTranscript = transcript.map(t => `${t.speaker}: ${t.text}`).join('\n');
        const prompt = `Based on the following job interview transcript, provide constructive feedback for the candidate (USER). Analyze their responses for clarity, structure (like the STAR method), and relevance. Format the feedback in Markdown with two main sections: '## Strengths' and '## Areas for Improvement'.\n\nTranscript:\n${fullTranscript}`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
        });

        setFeedback(response.text);
        setStatus(InterviewState.FINISHED);
      } catch (e) {
        console.error("Error getting feedback:", e);
        setError('Failed to generate feedback. Please try again.');
        setStatus(InterviewState.ERROR);
      }
    } else {
      setStatus(InterviewState.IDLE);
    }
  }, [transcript, stopAudioProcessing]);


  const startInterview = useCallback(async () => {
    resetState();
    setStatus(InterviewState.CONNECTING);
    setError('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      
      let nextStartTime = 0;
      const audioSources = new Set<AudioBufferSourceNode>();

      // FIX: Cast window to `any` to access vendor-prefixed `webkitAudioContext` for Safari compatibility.
      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      // FIX: Cast window to `any` to access vendor-prefixed `webkitAudioContext` for Safari compatibility.
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setStatus(InterviewState.IN_PROGRESS);
            if (!inputAudioContextRef.current || !mediaStreamRef.current) return;
            mediaStreamSourceRef.current = inputAudioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
            scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
            
            scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              
              // Convert Float32Array to Int16Array, then to base64 string.
              // A `for` loop is more robust than `.map` for TypedArrays.
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                // Clamp the sample to the [-1, 1] range and convert to 16-bit integer.
                const s = Math.max(-1, Math.min(1, inputData[i]));
                int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
              }

              const pcmBlob: Blob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };

              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
            scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData.data;
            if (base64Audio) {
              setIsAISpeaking(true);
              if(!outputAudioContextRef.current) return;
              nextStartTime = Math.max(nextStartTime, outputAudioContextRef.current.currentTime);
              
              const audioBuffer = await decodeAudioData(
                decode(base64Audio),
                outputAudioContextRef.current,
                24000,
                1,
              );
              
              const source = outputAudioContextRef.current.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputAudioContextRef.current.destination);
              source.start(nextStartTime);
              nextStartTime += audioBuffer.duration;
              audioSources.add(source);
              source.onended = () => {
                audioSources.delete(source);
                if (audioSources.size === 0) {
                    setIsAISpeaking(false);
                }
              };
            }

            if (message.serverContent?.interrupted) {
                audioSources.forEach(source => source.stop());
                audioSources.clear();
                nextStartTime = 0;
                setIsAISpeaking(false);
            }

            if(message.serverContent?.inputTranscription) {
                currentInputTranscription.current += message.serverContent.inputTranscription.text;
            }
            if(message.serverContent?.outputTranscription) {
                currentOutputTranscription.current += message.serverContent.outputTranscription.text;
            }
            if(message.serverContent?.turnComplete) {
                const userTranscript = currentInputTranscription.current.trim();
                const aiTranscript = currentOutputTranscription.current.trim();

                setTranscript(prev => {
                    const newTranscript = [...prev];
                    if (userTranscript) newTranscript.push({ speaker: 'USER', text: userTranscript });
                    if (aiTranscript) newTranscript.push({ speaker: 'AI', text: aiTranscript });
                    return newTranscript;
                });

                currentInputTranscription.current = '';
                currentOutputTranscription.current = '';
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error('Session error:', e);
            setError('An error occurred during the interview. Please try again.');
            setStatus(InterviewState.ERROR);
            stopAudioProcessing();
          },
          onclose: (e: CloseEvent) => {
            // This is called when the session is closed, e.g. by endInterview
            // Don't change status here, as endInterview handles it.
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
          systemInstruction: 'You are a friendly but professional hiring manager for a senior software engineer role at a leading tech company. Start by introducing yourself and then ask the first question. Keep your questions concise. Wait for the user to finish speaking before you respond.',
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      });

      sessionRef.current = await sessionPromise;

    } catch (e) {
      console.error('Failed to start interview:', e);
      setError('Could not access microphone. Please check your browser permissions.');
      setStatus(InterviewState.ERROR);
      stopAudioProcessing();
    }
  }, [resetState, stopAudioProcessing]);
  
  // Cleanup effect
  useEffect(() => {
    return () => {
      if (sessionRef.current) {
        sessionRef.current.close();
      }
      stopAudioProcessing();
    };
  }, [stopAudioProcessing]);

  return { status, transcript, feedback, error, isAISpeaking, startInterview, endInterview, resetState };
};
