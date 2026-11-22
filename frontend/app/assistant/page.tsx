"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bot,
  Send,
  Sparkles,
  RefreshCw,
  Plus,
  Trash2,
  FileText,
  ShieldCheck,
  ExternalLink,
  Copy,
  Check,
  AlertTriangle,
} from "lucide-react";
import { Header } from "@/components/Header";
import { api } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: any[];
  provider?: string;
}

export default function AssistantPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col min-h-screen">
          <Header title="AI Assistant" />
          <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin text-teal-500 mr-2" />
            Loading Assistant Session...
          </div>
        </div>
      }
    >
      <AssistantContent />
    </Suspense>
  );
}

function AssistantContent() {
  const searchParams = useSearchParams();
  const initialScanId = searchParams.get("scan_id");

  const [sessions, setSessions] = useState<any[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hello! I am MediCheck AI, your intelligent medicine verification and safety assistant.\n\nI can explain active ingredients, review packaging OCR results, explain storage rules, and summarize verified reference monographs from the Indian Pharmacopoeia and CDSCO.\n\nHow can I assist you with your medications today?",
    },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [scanContext, setScanContext] = useState<any | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // If scan_id in query params, fetch scan context
    if (initialScanId) {
      api.scans
        .getById(initialScanId)
        .then((data) => {
          setScanContext(data);
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              content: `Attached context for **Scan #${data.id}: ${data.medicine_name}** (${data.generic_name || "Packaging analysis"}).\n\n- **Expiry Status:** ${data.expiry_status.toUpperCase()}\n- **Screening Verdict:** ${data.screening?.overall_verdict || "Completed"}\n- **Batch Number:** ${data.ocr_result?.batch_number || "Not detected"}\n\nAsk me anything regarding this scanned formulation.`,
            },
          ]);
        })
        .catch(console.error);
    }

    // Fetch existing chat sessions
    api.assistant
      .getSessions()
      .then((data) => setSessions(data))
      .catch(console.error);
  }, [initialScanId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputMessage;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: Message = { role: "user", content: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const resp = await api.assistant.chat({
        content: textToSend,
        scan_id: scanContext?.id,
        session_id: currentSessionId || undefined,
      });

      if (!currentSessionId) {
        setCurrentSessionId(resp.session_id);
      }

      const asstMsg: Message = {
        role: "assistant",
        content: resp.content,
        sources: resp.sources,
        provider: resp.provider,
      };
      setMessages((prev) => [...prev, asstMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `⚠️ Failed to generate AI response: ${err.message || "Please check your network and try again."}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const startNewChat = () => {
    setCurrentSessionId(null);
    setScanContext(null);
    setMessages([
      {
        role: "assistant",
        content: "New conversation initiated. Ask me about any medicine, dosage form, or packaging verification check.",
      },
    ]);
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="RAG AI Medicine Assistant"
        subtitle="Conversational clinical guidance grounded in official Indian Pharmacopoeia reference monographs."
        breadcrumbs={[{ label: "AI Assistant" }]}
      />

      <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left: Chat Sessions Sidebar (1 col) */}
        <div className="med-card p-4 space-y-4 lg:col-span-1">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Conversations</h3>
            <button
              onClick={startNewChat}
              className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 font-semibold text-xs flex items-center gap-1 transition-colors"
              title="Start New Chat"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>

          {/* Attached Scan Context Indicator */}
          {scanContext && (
            <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 space-y-1">
              <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wider">Attached Scan Context</span>
              <p className="font-bold text-slate-900 truncate">#{scanContext.id}: {scanContext.medicine_name}</p>
              <p className="text-[11px] text-slate-500">{scanContext.expiry_status.toUpperCase()} • Conf: {Math.round(scanContext.confidence * 100)}%</p>
            </div>
          )}

          {/* Suggested Prompts */}
          <div className="space-y-1.5 pt-2">
            <span className="text-[11px] font-semibold text-slate-400 block mb-1">Suggested Inquiries</span>
            {[
              "What is Dolo 650 commonly used for?",
              "Explain storage rules for Augmentin 625.",
              "What does Schedule H1 drug warning mean?",
              "Can I take Paracetamol with alcohol?",
            ].map((p, i) => (
              <button
                key={i}
                onClick={() => handleSendMessage(p)}
                className="w-full text-left p-2.5 rounded-xl text-xs text-slate-600 hover:text-teal-700 hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-200"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Active Chat Area (3 cols) */}
        <div className="med-card lg:col-span-3 flex flex-col h-[75vh] overflow-hidden">
          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";

              return (
                <div key={idx} className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
                  {!isUser && (
                    <div className="w-8 h-8 rounded-xl bg-teal-500/10 border border-teal-500/20 text-[#20B8A6] flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div className={`max-w-2xl space-y-2 ${isUser ? "items-end" : "items-start"}`}>
                    <div
                      className={`p-4 rounded-2xl text-xs leading-relaxed ${
                        isUser
                          ? "bg-[#123047] text-white rounded-tr-none shadow-sm"
                          : "bg-slate-50 text-slate-800 border border-slate-200/80 rounded-tl-none whitespace-pre-wrap"
                      }`}
                    >
                      {msg.content}
                    </div>

                    {/* Sources and Copy Button for Assistant */}
                    {!isUser && (
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400 px-1">
                        {msg.provider && (
                          <span className="font-semibold text-slate-500">Engine: {msg.provider}</span>
                        )}
                        <button
                          onClick={() => handleCopy(msg.content, idx)}
                          className="flex items-center gap-1 text-slate-400 hover:text-slate-700 transition-colors"
                        >
                          {copiedIdx === idx ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedIdx === idx ? "Copied" : "Copy"}</span>
                        </button>
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="w-full pt-1.5 flex flex-wrap gap-1.5">
                            <span className="font-semibold text-slate-600">Citations:</span>
                            {msg.sources.map((s, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 text-[10px]"
                              >
                                {s.title} ({s.source})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="w-8 h-8 rounded-xl bg-[#123047] text-white flex items-center justify-center shrink-0 text-xs font-bold mt-0.5">
                      U
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex gap-3 items-center text-xs text-slate-400">
                <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                </div>
                <span>Retrieving pharmacopeial monograph & synthesizing answer...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Safety Disclaimer */}
          <div className="px-6 py-2 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
            <span>MediCheck AI provides informational decision support based on reference data. Never replace physician or pharmacist advice.</span>
          </div>

          {/* Input Bar */}
          <div className="p-4 bg-white border-t border-slate-100 flex items-center gap-2">
            <input
              type="text"
              placeholder="Ask anything about medicines, packaging integrity, or clinical uses..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 focus:outline-none placeholder:text-slate-400 transition-all"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={isLoading || !inputMessage.trim()}
              className="px-4 py-2.5 rounded-xl bg-[#20B8A6] hover:bg-[#189b8c] disabled:opacity-50 text-white font-semibold text-xs shadow transition-all flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
