
import React from 'react';

// A simple markdown-to-jsx renderer to handle headers and lists
const SimpleMarkdown: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  return (
    <>
      {lines.map((line, i) => {
        if (line.startsWith('## ')) {
          return <h2 key={i} className="text-2xl font-bold text-purple-400 mt-6 mb-3 border-b border-purple-400/30 pb-2">{line.substring(3)}</h2>;
        }
        if (line.startsWith('* ')) {
          return <li key={i} className="ml-6 list-disc text-slate-300 mb-1">{line.substring(2)}</li>;
        }
        return <p key={i} className="text-slate-300 mb-2">{line}</p>;
      })}
    </>
  );
};


interface FeedbackProps {
  content: string;
}

export const Feedback: React.FC<FeedbackProps> = ({ content }) => {
  return (
    <div className="w-full max-w-3xl h-full bg-gray-900/50 backdrop-blur-sm rounded-lg p-8 overflow-y-auto border border-white/10">
      <h1 className="text-3xl font-bold text-white mb-6">Interview Feedback</h1>
      <div className="prose prose-invert max-w-none">
        <SimpleMarkdown content={content} />
      </div>
    </div>
  );
};
