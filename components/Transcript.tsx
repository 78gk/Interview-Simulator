
import React, { useEffect, useRef } from 'react';
import { TranscriptEntry } from '../types';

interface TranscriptProps {
  entries: TranscriptEntry[];
}

export const Transcript: React.FC<TranscriptProps> = ({ entries }) => {
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries]);

  return (
    <div className="w-full max-w-3xl h-full bg-gray-900/50 backdrop-blur-sm rounded-lg p-6 space-y-4 overflow-y-auto border border-white/10">
      {entries.map((entry, index) => (
        <div
          key={index}
          className={`flex flex-col ${
            entry.speaker === 'USER' ? 'items-end' : 'items-start'
          }`}
        >
          <div
            className={`max-w-prose rounded-lg px-4 py-2 ${
              entry.speaker === 'USER'
                ? 'bg-purple-600 text-white'
                : 'bg-slate-700 text-slate-200'
            }`}
          >
            <p className="text-sm font-medium mb-1">
              {entry.speaker === 'USER' ? 'You' : 'Interviewer'}
            </p>
            <p className="text-base">{entry.text}</p>
          </div>
        </div>
      ))}
      <div ref={endOfMessagesRef} />
    </div>
  );
};
