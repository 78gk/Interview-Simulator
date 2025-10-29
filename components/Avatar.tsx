
import React, { useState, useEffect } from 'react';

interface AvatarProps {
  isSpeaking: boolean;
}

const INTERVIEWER_IMAGE_URL = 'https://picsum.photos/seed/interviewer/200/200';

export const Avatar: React.FC<AvatarProps> = ({ isSpeaking }) => {
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    // Just to ensure a fresh image on mount, though seed should keep it consistent per session
    setImageUrl(`${INTERVIEWER_IMAGE_URL}?t=${new Date().getTime()}`);
  }, []);

  return (
    <div className="relative flex items-center justify-center">
      <div
        className={`absolute inset-0 rounded-full bg-purple-500 transition-all duration-500 ${
          isSpeaking ? 'scale-110 opacity-70 blur-xl' : 'scale-100 opacity-0 blur-none'
        }`}
      />
      <img
        src={imageUrl}
        alt="AI Interviewer"
        className={`relative w-40 h-40 rounded-full object-cover border-4 border-slate-700 shadow-2xl transition-transform duration-300 ${isSpeaking ? 'scale-105' : 'scale-100'}`}
      />
    </div>
  );
};
