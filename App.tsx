
import React from 'react';
import { InterviewState } from './types';
import { useInterview } from './hooks/useInterview';
import { Avatar } from './components/Avatar';
import { Transcript } from './components/Transcript';
import { Feedback } from './components/Feedback';
import { MicrophoneIcon, SpinnerIcon, StopIcon } from './components/Icons';

const App: React.FC = () => {
  const { status, transcript, feedback, error, isAISpeaking, startInterview, endInterview, resetState } = useInterview();

  const renderContent = () => {
    switch (status) {
      case InterviewState.CONNECTING:
      case InterviewState.ANALYZING:
        return (
          <div className="flex flex-col items-center justify-center text-center text-white h-full">
            <SpinnerIcon className="w-16 h-16 animate-spin text-purple-400 mb-4" />
            <h2 className="text-2xl font-semibold">
              {status === InterviewState.CONNECTING ? 'Connecting...' : 'Analyzing your performance...'}
            </h2>
            <p className="text-slate-400 mt-2">Please wait a moment.</p>
          </div>
        );
      
      case InterviewState.IN_PROGRESS:
        return (
            <div className="flex flex-col items-center justify-between h-full w-full p-4 md:p-8">
                <div className="flex-shrink-0 mb-6">
                    <Avatar isSpeaking={isAISpeaking} />
                </div>
                <div className="flex-grow w-full h-full min-h-0">
                   <Transcript entries={transcript} />
                </div>
            </div>
        );

      case InterviewState.FINISHED:
          return (
            <div className="flex flex-col items-center justify-between h-full w-full p-4 md:p-8">
                 <div className="flex-grow w-full h-full min-h-0">
                    <Feedback content={feedback} />
                 </div>
            </div>
          );
      
      case InterviewState.ERROR:
        return (
            <div className="flex flex-col items-center justify-center text-center text-white h-full bg-red-900/30 rounded-lg p-8">
                <h2 className="text-2xl font-semibold text-red-400">An Error Occurred</h2>
                <p className="text-slate-300 mt-2">{error}</p>
            </div>
        )

      case InterviewState.IDLE:
      default:
        return (
          <div className="flex flex-col items-center justify-center text-center text-white h-full">
            <h1 className="text-4xl md:text-5xl font-bold">AI Interview Simulator</h1>
            <p className="text-slate-300 mt-4 max-w-xl">
              Practice your job interview skills with a realistic AI hiring manager. Get instant, detailed feedback to help you improve.
            </p>
          </div>
        );
    }
  };

  const renderControls = () => {
    switch(status) {
        case InterviewState.IDLE:
        case InterviewState.ERROR:
            return (
                <button
                    onClick={startInterview}
                    className="flex items-center justify-center gap-3 px-8 py-4 bg-purple-600 text-white font-semibold rounded-full shadow-lg hover:bg-purple-700 transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-purple-400/50"
                >
                    <MicrophoneIcon className="w-6 h-6" />
                    Start Interview
                </button>
            )
        case InterviewState.IN_PROGRESS:
            return (
                <button
                    onClick={endInterview}
                    className="flex items-center justify-center gap-3 px-8 py-4 bg-red-600 text-white font-semibold rounded-full shadow-lg hover:bg-red-700 transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-red-400/50"
                >
                    <StopIcon className="w-6 h-6" />
                    End Interview & Get Feedback
                </button>
            )
        case InterviewState.FINISHED:
             return (
                <button
                    onClick={resetState}
                    className="flex items-center justify-center gap-3 px-8 py-4 bg-purple-600 text-white font-semibold rounded-full shadow-lg hover:bg-purple-700 transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-purple-400/50"
                >
                    Start New Interview
                </button>
             )
        default:
            return null; // No controls for connecting/analyzing
    }
  }


  return (
    <main className="bg-gray-900 bg-gradient-to-br from-gray-900 via-slate-800 to-gray-900 text-white w-screen h-screen overflow-hidden flex flex-col items-center justify-center p-4">
        <div className="w-full h-full flex-grow flex flex-col items-center justify-center relative">
            {renderContent()}
        </div>
        <div className="flex-shrink-0 py-6">
            {renderControls()}
        </div>
    </main>
  );
};

export default App;
