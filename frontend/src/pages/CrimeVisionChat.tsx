import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, Sparkles, Database, Trash2, ArrowRight, User, Cpu, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import api from "../services/api";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
  suggestedFollowUps?: string[];
  referencedEntity?: {
    type: string;
    id: number;
    identifier: string;
  } | null;
}

const LOCALIZATION = {
  en: {
    title: "CrimeVision AI Chat",
    subtitle: "NATURAL LANGUAGE QUERY INTERPRETER // RAG-GROUNDED DATABASE RETRIEVAL CONSOLE",
    initialMessage: "### CrimeVision AI Assistant Online\n\nWelcome to the AI tactical query console. I am connected to the live database catalog containing active FIR case logs, suspect files, vehicle registries, and the Neo4j criminal network graph. Ask me anything to start drilling down.",
    initialFollowUps: [
      "Show details of FIR-2026-0001",
      "Show list of active suspects",
      "Show Neo4j graph database status"
    ],
    inputPlaceholder: "Ask CrimeVision about FIR numbers, suspects, or vehicle logs...",
    clearCache: "Clear Cache",
    suggestedInquiries: "Suggested Inquiries",
    ragModelLabel: "RAG MODEL: HEURISTICS SEARCH EMBEDDINGS",
    engineOnlineLabel: "CONVERSATION ENGINE ONLINE",
    speechUnsupported: "Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.",
    mute: "Mute Read-Aloud",
    unmute: "Enable Read-Aloud"
  },
  kn: {
    title: "ಕ್ರೈಮ್‌ವಿಷನ್ ಎಐ ಚಾಟ್",
    subtitle: "ನೈಸರ್ಗಿಕ ಭಾಷೆಯ ಪ್ರಶ್ನೆ ಇಂಟರ್ಪ್ರಿಟರ್ // ಆರ್ಎಜಿ-ಆಧಾರಿತ ಡೇಟಾಬೇಸ್ ಮರುಪಡೆಯುವಿಕೆ ನಿಯಂತ್ರಣ",
    initialMessage: "### ಕ್ರೈಮ್‌ವಿಷನ್ ಎಐ ಸಹಾಯಕ ಆನ್‌ಲೈನ್\n\nಯುದ್ಧತಂತ್ರದ ವಿಚಾರಣಾ ನಿಯಂತ್ರಣಕ್ಕೆ ಸುಸ್ವಾಗತ. ನಾನು ಸಕ್ರಿಯ ಎಫ್‌ಐಆರ್ ಪ್ರಕರಣದ ದಾಖಲೆಗಳು, ಶಂಕಿತರ ವಿವರಗಳು, ವಾಹನ ನೋಂದಣಿಗಳು ಮತ್ತು Neo4j ಅಪರಾಧ ಜಾಲದ ನಕ್ಷೆಯನ್ನು ಒಳಗೊಂಡಿರುವ ಲೈವ್ ಡೇಟಾಬೇಸ್‌ಗೆ ಸಂಪರ್ಕ ಹೊಂದಿದ್ದೇನೆ. ವಿಚಾರಣೆಯನ್ನು ಪ್ರಾರಂಭಿಸಲು ಯಾವುದೇ ಪ್ರಶ್ನೆ ಕೇಳಿ.",
    initialFollowUps: [
      "ಎಫ್ಐಆರ್-2026-0001 ರ ವಿವರಗಳನ್ನು ತೋರಿಸಿ",
      "ಸಕ್ರಿಯ ಶಂಕಿತರ ಪಟ್ಟಿಯನ್ನು ತೋರಿಸಿ",
      "Neo4j ಗ್ರಾಫ್ ಡೇಟಾಬೇಸ್ ಸ್ಥಿತಿಯನ್ನು ತೋರಿಸಿ"
    ],
    inputPlaceholder: "ಎಫ್‌ಐಆರ್ ಸಂಖ್ಯೆಗಳು, ಶಂಕಿತರು ಅಥವಾ ವಾಹನ ದಾಖಲೆಗಳ ಬಗ್ಗೆ ಕ್ರೈಮ್‌ವಿಷನ್ ಬಳಿ ಕೇಳಿ...",
    clearCache: "ಕ್ಯಾಶ್ ತೆರವುಗೊಳಿಸಿ",
    suggestedInquiries: "ಸೂಚಿಸಲಾದ ಅನುಸರಣಾ ಪ್ರಶ್ನೆಗಳು",
    ragModelLabel: "ಆರ್ಎಜಿ ಮಾದರಿ: ಹ್ಯೂರಿಸ್ಟಿಕ್ಸ್ ಹುಡುಕಾಟ ಎಂಬೆಡಿಂಗ್ಸ್",
    engineOnlineLabel: "ಸಂಭಾಷಣಾ ಎಂಜಿನ್ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿದೆ",
    speechUnsupported: "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಕ್ರೋಮ್ ಅಥವಾ ಎಡ್ಜ್ ಬಳಸಿ.",
    mute: "ಧ್ವನಿ ನಿಲ್ಲಿಸಿ",
    unmute: "ಧ್ವನಿ ಆನ್ ಮಾಡಿ"
  }
};

const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

export const CrimeVisionChat: React.FC = () => {
  const [language, setLanguage] = useState<string>("auto");
  const activeLang = language === "kn" ? "kn" : "en";
  const localized = LOCALIZATION[activeLang];

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  
  // Create a persistent unique session ID for conversation memory
  const [sessionId] = useState(() => `session-${Math.random().toString(36).substring(2, 11)}`);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Initialize and update initial message when language toggles (if no other messages exist)
  useEffect(() => {
    if (messages.length === 0 || (messages.length === 1 && messages[0].id === "initial")) {
      setMessages([
        {
          id: "initial",
          role: "assistant",
          content: localized.initialMessage,
          suggestedFollowUps: localized.initialFollowUps
        }
      ]);
    }
  }, [language]);

  // Initialize Speech Recognition
  useEffect(() => {
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      
      rec.onstart = () => {
        setIsListening(true);
      };
      
      rec.onend = () => {
        setIsListening(false);
      };
      
      rec.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
      };
      
      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      
      recognitionRef.current = rec;
    }

    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Auto-scroll messages container
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert(localized.speechUnsupported);
      return;
    }
    
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      const speechLang = activeLang === "kn" ? "kn-IN" : "en-US";
      recognitionRef.current.lang = speechLang;
      recognitionRef.current.start();
    }
  };

  const cleanMarkdownForSpeech = (content: string): string => {
    return content
      .replace(/###\s+/g, "")
      .replace(/##\s+/g, "")
      .replace(/#\s+/g, "")
      .replace(/\*\*/g, "")
      .replace(/`/g, "")
      .replace(/-\s+/g, " ")
      .replace(/\n+/g, " ");
  };

  const speakText = (text: string, messageId: string) => {
    if (!window.speechSynthesis) return;
    
    // Stop any ongoing speech
    window.speechSynthesis.cancel();
    
    if (speakingMessageId === messageId) {
      setSpeakingMessageId(null);
      return;
    }
    
    const cleanedText = cleanMarkdownForSpeech(text);
    const utterance = new SpeechSynthesisUtterance(cleanedText);
    
    utterance.lang = activeLang === "kn" ? "kn-IN" : "en-US";
    
    utterance.onend = () => {
      setSpeakingMessageId(null);
    };
    utterance.onerror = () => {
      setSpeakingMessageId(null);
    };
    
    setSpeakingMessageId(messageId);
    window.speechSynthesis.speak(utterance);
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isSending) return;
    
    setInputText("");
    setIsSending(true);
    
    // Stop speaking when user sends a new message
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
    }
    
    // Add user message
    const userMsgId = `user-${Date.now()}`;
    const userMessage: Message = {
      id: userMsgId,
      role: "user",
      content: text
    };
    
    // Add temporary empty assistant streaming message
    const assistantMsgId = `assistant-${Date.now()}`;
    const assistantMessage: Message = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      isStreaming: true
    };
    
    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    
    try {
      const token = localStorage.getItem("token");
      const baseUrl = api.defaults.baseURL || "";
      // Handle slash prefix formatting
      const cleanBase = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
      
      const response = await fetch(`${cleanBase}/chat/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          message: text,
          session_id: sessionId,
          language: language === "auto" ? null : language
        })
      });

      if (!response.ok) {
        throw new Error("Failed connection to chatbot service");
      }

      if (!response.body) {
        throw new Error("No response streaming body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let fullContent = "";
      let suggestedFollowUps: string[] = [];
      let referencedEntity: any = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        
        // Keep last incomplete line in buffer
        buffer = lines.pop() || "";
        
        for (const line of lines) {
          const cleanLine = line.trim();
          if (!cleanLine.startsWith("data: ")) continue;
          
          try {
            const dataStr = cleanLine.substring(6);
            const payload = JSON.parse(dataStr);
            
            if (payload.type === "token") {
              fullContent += payload.content;
              // Dynamically update the streaming message content
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantMsgId
                    ? { ...msg, content: fullContent }
                    : msg
                )
              );
            } else if (payload.type === "done") {
              suggestedFollowUps = payload.suggested_follow_ups || [];
              referencedEntity = payload.referenced_entity || null;
            }
          } catch (e) {
            // Ignore incomplete JSON chunks in buffers
          }
        }
      }

      // Finish streaming and apply suggested followups/referenced entities
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId
            ? {
                ...msg,
                content: fullContent,
                isStreaming: false,
                suggestedFollowUps,
                referencedEntity
              }
            : msg
        )
      );

      // Read aloud automatically if unmuted
      if (!isMuted) {
        speakText(fullContent, assistantMsgId);
      }

    } catch (error) {
      console.error(error);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId
            ? {
                ...msg,
                content: activeLang === "kn" 
                  ? "### ದೋಷ\n\nಸಂಪರ್ಕ ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಸರ್ವರ್ ಚಾಲನೆಯಲ್ಲಿದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ."
                  : "### Server Connection Error\n\nCould not fetch response stream. Please ensure the local backend server is running.",
                isStreaming: false
              }
            : msg
        )
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleClearHistory = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
    }
    setMessages([
      {
        id: "initial",
        role: "assistant",
        content: localized.initialMessage,
        suggestedFollowUps: localized.initialFollowUps
      }
    ]);
  };

  // Convert custom markdown formatting to JSX elements
  const renderMessageContent = (content: string) => {
    const lines = content.split("\n");
    return lines.map((line, idx) => {
      // Headers
      if (line.startsWith("### ")) {
        return <h3 key={idx} className="text-sm font-bold text-cyan-400 mt-2 mb-1 font-display tracking-wide uppercase">{line.substring(4)}</h3>;
      }
      if (line.startsWith("## ")) {
        return <h2 key={idx} className="text-base font-bold text-cyan-400 mt-3 mb-1 font-display tracking-wide uppercase">{line.substring(3)}</h2>;
      }
      
      // Bold items
      let renderedLine: React.ReactNode = line;
      if (line.includes("**")) {
        const parts = line.split("**");
        renderedLine = parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="text-cyan-300 font-bold">{part}</strong> : part);
      }
      
      // Inline status code styling
      if (line.includes("`")) {
        const parts = line.split("`");
        renderedLine = parts.map((part, i) => i % 2 === 1 ? <code key={i} className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-emerald-400 font-mono font-bold">{part}</code> : part);
      }

      // Bullet lists
      if (line.startsWith("- ")) {
        return (
          <li key={idx} className="list-disc list-inside ml-2 py-0.5 text-slate-350 leading-relaxed text-[11.5px] font-mono">
            {renderedLine}
          </li>
        );
      }
      
      return (
        <p key={idx} className="text-slate-300 leading-relaxed mb-1.5 text-[11.5px] font-mono whitespace-pre-wrap">
          {renderedLine}
        </p>
      );
    });
  };

  return (
    <div className="flex-1 flex flex-col space-y-4 min-h-0 h-full">
      {/* Top Header Deck */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center flex-shrink-0 gap-3 md:gap-0">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-cyan-400 animate-pulse" />
            {localized.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            {localized.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* TTS Global Toggle Button */}
          <button
            onClick={() => {
              const newMuted = !isMuted;
              setIsMuted(newMuted);
              if (newMuted && window.speechSynthesis) {
                window.speechSynthesis.cancel();
                setSpeakingMessageId(null);
              }
            }}
            title={isMuted ? localized.unmute : localized.mute}
            className={`p-2 rounded-lg border transition cursor-pointer flex items-center justify-center ${
              isMuted
                ? "border-slate-300 dark:border-slate-800 text-slate-500 hover:text-cyan-400 bg-transparent"
                : "border-cyan-500/40 text-cyan-400 bg-cyan-500/10"
            }`}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          {/* Language Selector Toggle */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg p-0.5 font-mono text-[9px] font-bold">
            <button
              onClick={() => setLanguage("auto")}
              className={`px-2 py-1 rounded transition cursor-pointer ${
                language === "auto"
                  ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                  : "text-slate-550 hover:text-slate-300 border border-transparent bg-transparent"
              }`}
            >
              AUTO-DETECT
            </button>
            <button
              onClick={() => setLanguage("en")}
              className={`px-2.5 py-1 rounded transition cursor-pointer ${
                language === "en"
                  ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                  : "text-slate-550 hover:text-slate-300 border border-transparent bg-transparent"
              }`}
            >
              EN
            </button>
            <button
              onClick={() => setLanguage("kn")}
              className={`px-2.5 py-1 rounded transition cursor-pointer ${
                language === "kn"
                  ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                  : "text-slate-550 hover:text-slate-300 border border-transparent bg-transparent"
              }`}
            >
              ಕನ್ನಡ (KN)
            </button>
          </div>

          <button
            onClick={handleClearHistory}
            title={localized.clearCache}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-800 hover:border-rose-500/40 text-[10px] font-bold text-slate-700 dark:text-slate-400 hover:text-rose-400 uppercase transition bg-slate-100 dark:bg-slate-900/40 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{localized.clearCache}</span>
          </button>
        </div>
      </div>

      {/* Main Terminal Window Frame */}
      <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-850 bg-[#070c14] overflow-hidden flex flex-col justify-between shadow-2xl relative">
        {/* Glowing top line */}
        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
        
        {/* Chat Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            const isSpeaking = speakingMessageId === msg.id;
            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] ${
                  isUser ? "ml-auto flex-row-reverse" : "mr-auto"
                }`}
              >
                {/* Avatar icon */}
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border ${
                  isUser 
                    ? "bg-slate-900/50 border-slate-800 text-slate-400" 
                    : "bg-cyan-955/20 border-cyan-550/20 text-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.1)]"
                }`}>
                  {isUser ? <User className="w-4 h-4" /> : <Cpu className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div className="space-y-2">
                  <div className={`p-4 rounded-xl border shadow-sm leading-relaxed relative group ${
                    isUser
                      ? "bg-slate-900/40 border-slate-800/80 text-white"
                      : "bg-[#0b1320]/80 border-cyan-500/10 text-slate-200"
                  }`}>
                    {/* TTS Individual Play Button */}
                    {!isUser && !msg.isStreaming && (
                      <button
                        onClick={() => speakText(msg.content, msg.id)}
                        title="Read Aloud"
                        className={`absolute right-3.5 top-3.5 p-1.5 rounded bg-slate-950/80 border transition flex items-center justify-center cursor-pointer ${
                          isSpeaking 
                            ? "border-cyan-500 text-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.2)]" 
                            : "border-slate-800 text-slate-500 hover:text-cyan-400 opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        {isSpeaking ? <Volume2 className="w-3 h-3 animate-bounce" /> : <Volume2 className="w-3 h-3" />}
                      </button>
                    )}

                    {renderMessageContent(msg.content)}
                    
                    {msg.isStreaming && (
                      <span className="inline-block w-1.5 h-3 bg-cyan-400 animate-pulse ml-0.5" />
                    )}
                  </div>

                  {/* Referenced database entity tags */}
                  {!isUser && msg.referencedEntity && (
                    <div className="flex items-center gap-1.5 font-mono text-[9px] text-cyan-400 bg-cyan-500/5 border border-cyan-400/25 px-2.5 py-1 rounded-md w-fit">
                      <Database className="w-3 h-3" />
                      <span className="font-bold uppercase">RAG REF:</span>
                      <span className="text-slate-300">
                        {msg.referencedEntity.type.toUpperCase()}({msg.referencedEntity.identifier})
                      </span>
                    </div>
                  )}

                  {/* Context Aware Suggested Prompts pills */}
                  {!isUser && msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[8px] text-slate-550 font-bold uppercase tracking-wider block font-mono">{localized.suggestedInquiries}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.suggestedFollowUps.map((prompt, pIdx) => (
                          <button
                            key={pIdx}
                            onClick={() => handleSendMessage(prompt)}
                            disabled={isSending}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-850 hover:border-cyan-500/40 bg-slate-950/50 hover:bg-slate-950 text-[10px] text-slate-400 hover:text-cyan-400 font-mono font-semibold transition text-left cursor-pointer disabled:opacity-50"
                          >
                            <span>{prompt}</span>
                            <ArrowRight className="w-2.5 h-2.5 flex-shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Panel Frame */}
        <div className="p-4 border-t border-slate-850/80 bg-slate-950/20 backdrop-blur-md flex-shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputText);
            }}
            className="flex items-center gap-2 bg-[#020617] border border-slate-800 rounded-xl p-1 focus-within:ring-1 focus-within:ring-cyan-500/50 focus-within:border-cyan-500/50 transition-all"
          >
            {/* STT Dictation Microphone Button */}
            <button
              type="button"
              onClick={toggleListening}
              title={isListening ? "Listening..." : "Voice Input"}
              className={`p-2.5 rounded-lg transition flex items-center justify-center cursor-pointer ${
                isListening
                  ? "bg-rose-500/20 border border-rose-500/40 text-rose-500 animate-pulse"
                  : "bg-transparent border border-transparent text-slate-500 hover:text-cyan-400"
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={localized.inputPlaceholder}
              disabled={isSending}
              className="flex-1 bg-transparent border-none focus:ring-0 focus:outline-none text-xs text-white placeholder-slate-500 font-mono px-1 py-2.5"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isSending}
              className="p-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold transition disabled:opacity-40 disabled:hover:bg-cyan-600 flex items-center justify-center cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          
          <div className="flex items-center justify-between text-[8px] text-slate-600 font-mono mt-2.5 px-1.5 select-none">
            <span>{localized.ragModelLabel}</span>
            <span className="flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 text-cyan-500/70" />
              {localized.engineOnlineLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
