
import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { 
  Terminal, 
  Cpu, 
  ShieldAlert, 
  Settings, 
  Trash2, 
  Send, 
  Activity,
  History,
  Ghost
} from 'lucide-react';

// --- Types ---
interface Message {
  role: 'user' | 'model';
  text: string;
  id: string;
  timestamp: number;
}

// --- Hacker Themed Styles ---
const styles = `
@import url('https://fonts.googleapis.com/css2?family=Fira+Code:wght@300;400;500&display=swap');

body {
  background-color: #050505;
  color: #00ff41;
  font-family: 'Fira Code', monospace;
  margin: 0;
  overflow: hidden;
}

.terminal-glow {
  text-shadow: 0 0 5px rgba(0, 255, 65, 0.5);
}

.crt-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: linear-gradient(
    rgba(18, 16, 16, 0) 50%,
    rgba(0, 0, 0, 0.1) 50%
  ),
  linear-gradient(
    90deg,
    rgba(255, 0, 0, 0.03),
    rgba(0, 255, 0, 0.01),
    rgba(0, 0, 255, 0.03)
  );
  background-size: 100% 4px, 3px 100%;
  pointer-events: none;
  z-index: 100;
  opacity: 0.15;
}

.scanline {
  width: 100%;
  height: 100px;
  z-index: 101;
  background: linear-gradient(
    0deg,
    rgba(0, 0, 0, 0) 0%,
    rgba(0, 255, 65, 0.05) 50%,
    rgba(0, 0, 0, 0) 100%
  );
  opacity: 0.1;
  position: absolute;
  bottom: 100%;
  animation: scanline 10s linear infinite;
}

@keyframes scanline {
  0% { bottom: 100%; }
  100% { bottom: -100px; }
}

.blink {
  animation: blink 1s step-end infinite;
}

@keyframes blink {
  from, to { opacity: 1; }
  50% { opacity: 0; }
}

.message-appear {
  animation: typewriter 0.3s ease-out;
}

@keyframes typewriter {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-track {
  background: #0a0a0a;
}
::-webkit-scrollbar-thumb {
  background: #003b11;
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background: #00ff41;
}
`;

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [cpuUsage, setCpuUsage] = useState(12);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem('hacker_chat_logs');
    if (saved) setMessages(JSON.parse(saved));
    
    // Faux hardware metrics simulation
    const interval = setInterval(() => {
      setCpuUsage(prev => Math.min(99, Math.max(5, prev + Math.floor(Math.random() * 5) - 2)));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem('hacker_chat_logs', JSON.stringify(messages));
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleClear = () => {
    if (confirm('TERMINAL COMMAND: PURGE ALL LOGS?')) {
      setMessages([]);
      localStorage.removeItem('hacker_chat_logs');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMessage: Message = {
      role: 'user',
      text: input,
      id: Date.now().toString(),
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const streamResponse = await ai.models.generateContentStream({
        model: 'gemini-3-pro-preview',
        contents: [
          ...messages.map(m => ({
            role: m.role,
            parts: [{ text: m.text }]
          })),
          { role: 'user', parts: [{ text: input }] }
        ],
        config: {
          systemInstruction: "You are the Gemini Mainframe AI. Your personality is that of a highly advanced, slightly cryptic, yet helpful hacker terminal. Use technical metaphors where appropriate. Respond concisely and efficiently. Keep the hacker aesthetic in mind.",
        }
      });

      let fullText = "";
      const assistantId = (Date.now() + 1).toString();
      
      // Initial empty response for streaming
      setMessages(prev => [...prev, {
        role: 'model',
        text: '',
        id: assistantId,
        timestamp: Date.now()
      }]);

      for await (const chunk of streamResponse) {
        const textChunk = chunk.text;
        if (textChunk) {
          fullText += textChunk;
          setMessages(prev => prev.map(msg => 
            msg.id === assistantId ? { ...msg, text: fullText } : msg
          ));
        }
      }
    } catch (error) {
      console.error('Terminal Error:', error);
      setMessages(prev => [...prev, {
        role: 'model',
        text: '>> CRITICAL ERROR: CONNECTION TO NEURAL NET LOST. CHECK API KEY PERMISSIONS.',
        id: Date.now().toString(),
        timestamp: Date.now()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen p-4 md:p-8 relative bg-black select-none">
      <style>{styles}</style>
      <div className="crt-overlay" />
      <div className="scanline" />

      {/* Header / System Info */}
      <div className="flex justify-between items-center border-b border-[#003b11] pb-4 mb-4 terminal-glow z-10">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5" />
          <h1 className="text-xl font-bold tracking-widest">GEMINI_MAINFRAME_V3.0</h1>
        </div>
        <div className="hidden md:flex items-center gap-6 text-[10px] opacity-70">
          <div className="flex items-center gap-1">
            <Activity className="w-3 h-3" />
            <span>LATENCY: 24ms</span>
          </div>
          <div className="flex items-center gap-1">
            <Cpu className="w-3 h-3 text-cyan-400" />
            <span>LOAD: {cpuUsage}%</span>
          </div>
          <div className="flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-red-500" />
            <span>SECURITY: HIGH</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
           <button 
            onClick={handleClear}
            className="hover:text-red-500 transition-colors p-1"
            title="Clear Logs"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Terminal Area */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 z-10 pr-2">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center opacity-40 italic space-y-4">
             <Ghost className="w-12 h-12" />
             <p className="animate-pulse">AWAITING INPUT COMMANDS...</p>
             <p className="text-xs text-center max-w-xs">System operational. Local history empty. Security protocols active.</p>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={`message-appear flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`flex items-center gap-2 text-[10px] uppercase opacity-50 mb-1 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              {msg.role === 'user' ? (
                <>
                  <span>ADMINISTRATOR</span>
                  <History className="w-3 h-3" />
                </>
              ) : (
                <>
                  <Settings className="w-3 h-3" />
                  <span>SYSTEM_CORE</span>
                </>
              )}
              <span>[{new Date(msg.timestamp).toLocaleTimeString()}]</span>
            </div>
            <div className={`max-w-[85%] md:max-w-[70%] p-3 rounded border ${
              msg.role === 'user' 
                ? 'bg-[#003b11]/20 border-[#00ff41]/30 text-[#00ff41]' 
                : 'bg-black/50 border-[#003b11] text-[#00ff41] terminal-glow'
            }`}>
              <pre className="whitespace-pre-wrap font-['Fira_Code'] text-sm">
                {msg.role === 'model' && '>> '}{msg.text}
                {msg.role === 'model' && isTyping && msg.id === messages[messages.length - 1].id && (
                  <span className="inline-block w-2 h-4 bg-[#00ff41] ml-1 blink align-middle" />
                )}
              </pre>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Footer Input Area */}
      <form 
        onSubmit={handleSubmit}
        className="relative border border-[#003b11] rounded bg-black/50 overflow-hidden z-10 flex items-center p-2 group focus-within:border-[#00ff41] transition-all"
      >
        <span className="text-[#00ff41] font-bold px-2">root@gemini:~#</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isTyping ? "ENCRYPTING DATA..." : "Enter command..."}
          disabled={isTyping}
          className="bg-transparent border-none outline-none flex-1 text-[#00ff41] font-['Fira_Code'] placeholder:text-[#003b11] placeholder:italic"
          autoFocus
        />
        <button 
          type="submit" 
          disabled={isTyping || !input.trim()}
          className="p-2 text-[#003b11] hover:text-[#00ff41] disabled:opacity-30 disabled:hover:text-[#003b11] transition-colors"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>

      {/* Faux Footer Info */}
      <div className="mt-4 flex justify-between text-[10px] opacity-30 z-10">
        <span>ENCRYPTION: AES-256-GCM</span>
        <span>PROTOCOL: WEB-SLL-X9</span>
        <span>STATUS: STEALTH_MODE</span>
      </div>
    </div>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
