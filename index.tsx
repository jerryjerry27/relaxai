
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
  Ghost,
  AlertTriangle
} from 'lucide-react';

// --- Types ---
interface Message {
  role: 'user' | 'model';
  text: string;
  id: string;
  timestamp: number;
}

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
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 检测 API 密钥是否存在
    if (!process.env.API_KEY || process.env.API_KEY === "") {
      setApiKeyMissing(true);
    }

    const saved = localStorage.getItem('hacker_chat_logs');
    if (saved) setMessages(JSON.parse(saved));
    
    const interval = setInterval(() => {
      setCpuUsage(prev => Math.min(99, Math.max(5, prev + Math.floor(Math.random() * 5) - 2)));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    localStorage.setItem('hacker_chat_logs', JSON.stringify(messages));
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleClear = () => {
    if (confirm('TERMINAL COMMAND: PURGE ALL LOGS?')) {
      setMessages([]);
      localStorage.removeItem('hacker_chat_logs');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    if (apiKeyMissing) {
      alert("ERROR: API_KEY is missing in Environment Variables.");
      return;
    }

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
        model: 'gemini-3-flash-preview',
        contents: [
          ...messages.map(m => ({
            role: m.role,
            parts: [{ text: m.text }]
          })),
          { role: 'user', parts: [{ text: input }] }
        ],
        config: {
          systemInstruction: "You are the Gemini Mainframe AI. Respond like a cool, advanced hacker terminal. Be concise, slightly cryptic but helpful.",
        }
      });

      let fullText = "";
      const assistantId = (Date.now() + 1).toString();
      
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
    } catch (error: any) {
      console.error('Terminal Error:', error);
      setMessages(prev => [...prev, {
        role: 'model',
        text: `>> CRITICAL ERROR: ${error.message || 'CONNECTION FAILED'}. 
Please check your Vercel Environment Variables and API status.`,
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

      {/* Header */}
      <div className="flex justify-between items-center border-b border-[#003b11] pb-4 mb-4 terminal-glow z-10">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5" />
          <h1 className="text-xl font-bold tracking-widest uppercase">Gemini_Core_Terminal</h1>
        </div>
        <div className="hidden md:flex items-center gap-6 text-[10px]">
          <div className="flex items-center gap-1">
            <Activity className="w-3 h-3 text-green-500" />
            <span>STATUS: {apiKeyMissing ? 'OFFLINE' : 'ENCRYPTED'}</span>
          </div>
          <div className="flex items-center gap-1">
            <Cpu className="w-3 h-3 text-cyan-400" />
            <span>CORE_LOAD: {cpuUsage}%</span>
          </div>
        </div>
        <button onClick={handleClear} className="hover:text-red-500 transition-colors p-1">
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      {/* API Key Warning */}
      {apiKeyMissing && (
        <div className="z-20 bg-red-900/20 border border-red-500 p-4 mb-4 flex items-center gap-4 animate-pulse">
          <AlertTriangle className="text-red-500 w-8 h-8" />
          <div>
            <p className="font-bold text-red-500">CRITICAL WARNING: API_KEY MISSING</p>
            <p className="text-xs">Go to Vercel -> Settings -> Environment Variables and add 'API_KEY'.</p>
          </div>
        </div>
      )}

      {/* Message Area */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 z-10 pr-2 custom-scroll">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center opacity-40 italic">
             <Ghost className="w-12 h-12 mb-4" />
             <p className="text-sm">INITIALIZING CONNECTION... AWAITING UPLINK.</p>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <span className="text-[9px] opacity-40 mb-1 uppercase tracking-tighter">
              {msg.role === 'user' ? 'ADMIN_UPLINK' : 'SYSTEM_REPLY'} // {new Date(msg.timestamp).toLocaleTimeString()}
            </span>
            <div className={`max-w-[85%] p-3 rounded border ${
              msg.role === 'user' 
                ? 'bg-[#00ff41]/5 border-[#00ff41]/20' 
                : 'bg-white/5 border-white/10 terminal-glow'
            }`}>
              <pre className="whitespace-pre-wrap font-['Fira_Code'] text-sm leading-relaxed">
                {msg.role === 'model' && '> '}{msg.text}
                {msg.role === 'model' && isTyping && msg.id === messages[messages.length - 1].id && (
                  <span className="inline-block w-2 h-4 bg-[#00ff41] ml-1 blink" />
                )}
              </pre>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="relative z-10 flex items-center border border-[#003b11] rounded bg-black/80 focus-within:border-[#00ff41] transition-all">
        <span className="pl-4 text-[#00ff41] font-bold">#</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={apiKeyMissing ? "SYSTEM OFFLINE..." : "Execute command..."}
          disabled={isTyping || apiKeyMissing}
          className="bg-transparent border-none outline-none flex-1 p-4 text-[#00ff41] font-['Fira_Code']"
          autoFocus
        />
        <button type="submit" className="p-4 hover:text-white transition-colors disabled:opacity-20">
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
