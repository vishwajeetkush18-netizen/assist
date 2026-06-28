import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io, Socket } from "socket.io-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  ChevronDown,
  Mic,
  MicOff,
  X,
  Copy,
  Send,
  Loader,
} from "lucide-react";
import { toast } from "sonner";

interface TranscriptChunk {
  text: string;
  timestamp: Date;
  duration: number;
}

export function Meeting() {
  const navigate = useNavigate();
  const [meetingId, setMeetingId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptChunk[]>([]);
  const [fullTranscript, setFullTranscript] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [autoScroll, setAutoScroll] = useState(true);
  const [activeTab, setActiveTab] = useState<"transcript" | "ai">("transcript");
  const [summary, setSummary] = useState<any | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [question, setQuestion] = useState("");
  const [qaResponse, setQaResponse] = useState<string | null>(null);
  const [loadingQA, setLoadingQA] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  // Initialize Socket.IO
  useEffect(() => {
    const socket = io("/", {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      if (meetingId) {
        socket.emit("join-meeting", meetingId);
      }
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    socket.on("transcript-update", (data: TranscriptChunk) => {
      setTranscript((prev) => [...prev, data]);
      setFullTranscript((prev) => (prev ? prev + " " + data.text : data.text));
    });

    socket.on("error", (error: any) => {
      console.error("Socket error:", error);
      toast.error("Connection error");
    });

    return () => {
      socket.disconnect();
    };
  }, [meetingId]);

  // Auto-scroll
  useEffect(() => {
    if (autoScroll && activeTab === "transcript") {
      transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [transcript, autoScroll, activeTab]);

  const handleStartListening = async () => {
    try {
      const response = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Mobile Meeting",
          userId: "user-" + Math.random().toString(36).substr(2, 9),
        }),
      });

      const meeting = await response.json();
      setMeetingId(meeting._id);

      if (socketRef.current) {
        socketRef.current.emit("join-meeting", meeting._id);
      }

      setIsListening(true);
      setTranscript([]);
      setFullTranscript("");
      setSummary(null);
      setQaResponse(null);
      toast.success("Listening started");

      // Notify backend to start listening
      await fetch("/api/listen/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingId: meeting._id }),
      });

      // Demo: Simulate transcript data for testing
      const demoTranscripts = [
        "Let's start with the Q3 results overview.",
        "We saw a 15% increase in user engagement compared to Q2.",
        "The mobile platform now represents 40% of our total traffic.",
        "Key metrics show improvement across all major KPIs.",
        "We need to discuss the marketing budget allocation.",
        "I propose we increase the paid advertising spend by 20%.",
        "That should help us reach new customer segments.",
        "Let's schedule a follow-up meeting with the marketing team.",
        "Action item: Prepare detailed market analysis by Friday.",
        "Next, let's review the engineering roadmap.",
      ];

      demoTranscripts.forEach((text, idx) => {
        setTimeout(() => {
          if (socketRef.current) {
            socketRef.current.emit("transcript-chunk", {
              meetingId: meeting._id,
              text,
              duration: Math.random() * 3 + 2,
            });
          }
        }, idx * 1500);
      });
    } catch (error) {
      console.error("Failed to start listening:", error);
      toast.error("Failed to start listening");
    }
  };

  const handleStopListening = async () => {
    try {
      if (meetingId) {
        await fetch("/api/listen/stop", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ meetingId }),
        });
        
        await fetch(`/api/meetings/${meetingId}/end`, {
          method: "POST",
        });
      }
      setIsListening(false);
      toast.success("Listening stopped");
    } catch (error) {
      console.error("Failed to stop listening:", error);
      toast.error("Failed to stop listening");
    }
  };

  const handleGenerateSummary = async () => {
    if (!fullTranscript.trim()) {
      toast.error("No transcript yet");
      return;
    }
    setLoadingSummary(true);
    try {
      const response = await fetch("/api/ai/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: fullTranscript }),
      });
      const data = await response.json();
      setSummary(data);
      setActiveTab("ai");
      toast.success("Summary generated");
    } catch (error) {
      console.error("Failed to generate summary:", error);
      toast.error("Failed to generate summary");
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleAskQuestion = async () => {
    if (!question.trim()) {
      toast.error("Enter a question");
      return;
    }
    if (!fullTranscript.trim()) {
      toast.error("No transcript available");
      return;
    }
    setLoadingQA(true);
    try {
      const response = await fetch("/api/ai/question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, transcript: fullTranscript }),
      });
      const data = await response.json();
      setQaResponse(data.answer);
      setQuestion("");
    } catch (error) {
      console.error("Failed to answer question:", error);
      toast.error("Failed to answer question");
    } finally {
      setLoadingQA(false);
    }
  };

  const filteredTranscript = searchTerm
    ? transcript.filter((chunk) =>
        chunk.text.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : transcript;

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900 text-white flex flex-col">
      {/* Header */}
      <div className="bg-slate-800 px-4 py-3 flex items-center justify-between border-b border-slate-700">
        <div>
          <h1 className="font-semibold text-lg">Meeting</h1>
          <p className="text-xs text-slate-400">
            {isConnected ? "🟢 Connected" : "🔴 Disconnected"}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/")}
          className="text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        {!isListening ? (
          // Pre-meeting view
          <div className="flex flex-col items-center justify-center h-full px-6 gap-6 pb-20">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold">Ready to listen?</h2>
              <p className="text-slate-400">
                Tap below to start capturing your meeting
              </p>
            </div>
            <Button
              onClick={handleStartListening}
              size="lg"
              className="bg-green-600 hover:bg-green-700 w-full max-w-sm h-14 text-lg"
            >
              <Mic className="w-5 h-5 mr-2" />
              Start Listening
            </Button>
            <p className="text-xs text-slate-500 text-center max-w-sm">
              Make sure your laptop is capturing system audio from your meeting
            </p>
          </div>
        ) : (
          // Active meeting view - Tabs
          <>
            {/* Tab selector */}
            <div className="flex border-b border-slate-700 bg-slate-800 sticky top-0 z-10">
              <button
                onClick={() => setActiveTab("transcript")}
                className={`flex-1 px-4 py-3 text-sm font-medium transition ${
                  activeTab === "transcript"
                    ? "border-b-2 border-blue-500 text-white"
                    : "text-slate-400"
                }`}
              >
                Transcript ({transcript.length})
              </button>
              <button
                onClick={() => setActiveTab("ai")}
                className={`flex-1 px-4 py-3 text-sm font-medium transition ${
                  activeTab === "ai"
                    ? "border-b-2 border-blue-500 text-white"
                    : "text-slate-400"
                }`}
              >
                AI Panel
              </button>
            </div>

            {/* Transcript Tab */}
            {activeTab === "transcript" && (
              <div className="px-4 py-4 pb-24">
                {/* Search */}
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <Input
                      type="text"
                      placeholder="Search..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-slate-700 border-slate-600 text-sm"
                    />
                  </div>
                </div>

                {/* Transcript content */}
                <div className="space-y-3">
                  {filteredTranscript.length === 0 ? (
                    <div className="text-center py-12 text-slate-400">
                      <p className="text-sm">Waiting for transcript...</p>
                    </div>
                  ) : (
                    <>
                      {filteredTranscript.map((chunk, idx) => (
                        <div key={idx} className="bg-slate-800 rounded-lg p-3">
                          <div className="flex justify-between mb-2 text-xs text-slate-500">
                            <span>{formatTime(chunk.timestamp)}</span>
                            <span>{chunk.duration.toFixed(1)}s</span>
                          </div>
                          <p className="text-sm text-slate-200 leading-relaxed">
                            {chunk.text}
                          </p>
                        </div>
                      ))}
                      <div ref={transcriptEndRef} />
                    </>
                  )}
                </div>

                {/* Auto-scroll toggle */}
                <div className="mt-4 flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    id="autoscroll"
                    checked={autoScroll}
                    onChange={(e) => setAutoScroll(e.target.checked)}
                    className="rounded"
                  />
                  <label htmlFor="autoscroll" className="text-slate-400">
                    Auto-scroll
                  </label>
                </div>
              </div>
            )}

            {/* AI Panel Tab */}
            {activeTab === "ai" && (
              <div className="px-4 py-4 pb-24 space-y-4">
                {/* Summary Section */}
                <div>
                  <Button
                    onClick={handleGenerateSummary}
                    disabled={!fullTranscript || loadingSummary}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-sm"
                  >
                    {loadingSummary ? (
                      <>
                        <Loader className="w-4 h-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      "📝 Generate Summary"
                    )}
                  </Button>

                  {summary && (
                    <div className="mt-4 bg-slate-800 rounded-lg p-4 space-y-3">
                      <h3 className="font-semibold text-sm">Summary</h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {summary.summary}
                      </p>

                      {summary.keyPoints && summary.keyPoints.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-slate-300 mb-2">
                            Key Points
                          </h4>
                          <ul className="text-xs text-slate-400 space-y-1">
                            {summary.keyPoints.map((point, idx) => (
                              <li key={idx}>• {point}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {summary.actionItems && summary.actionItems.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-slate-300 mb-2">
                            Action Items
                          </h4>
                          <ul className="text-xs text-slate-400 space-y-1">
                            {summary.actionItems.map((item, idx) => (
                              <li key={idx}>✓ {item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Q&A Section */}
                <div className="bg-slate-800 rounded-lg p-4 space-y-3">
                  <h3 className="font-semibold text-sm">Ask a Question</h3>
                  <div className="space-y-2">
                    <Input
                      type="text"
                      placeholder="Ask about the meeting..."
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleAskQuestion()}
                      className="bg-slate-700 border-slate-600 text-xs"
                      disabled={!fullTranscript}
                    />
                    <Button
                      onClick={handleAskQuestion}
                      disabled={!question.trim() || loadingQA || !fullTranscript}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-xs"
                    >
                      {loadingQA ? (
                        <>
                          <Loader className="w-3 h-3 mr-2 animate-spin" />
                          Thinking...
                        </>
                      ) : (
                        <>
                          <Send className="w-3 h-3 mr-2" />
                          Send
                        </>
                      )}
                    </Button>
                  </div>

                  {qaResponse && (
                    <div className="bg-slate-700 rounded p-3 space-y-2">
                      <p className="text-xs text-slate-300">{qaResponse}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigator.clipboard.writeText(qaResponse)}
                        className="text-xs h-7"
                      >
                        <Copy className="w-3 h-3 mr-1" />
                        Copy
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer - Controls */}
      {isListening && (
        <div className="fixed bottom-0 left-0 right-0 bg-slate-800 border-t border-slate-700 px-4 py-3">
          <div className="flex gap-2">
            <Button
              onClick={handleStopListening}
              className="flex-1 bg-red-600 hover:bg-red-700 text-sm"
            >
              <MicOff className="w-4 h-4 mr-2" />
              Stop
            </Button>
            <Button
              onClick={() =>
                navigator.clipboard.writeText(fullTranscript)
              }
              variant="outline"
              className="flex-1 text-sm"
              disabled={!fullTranscript}
            >
              <Copy className="w-4 h-4 mr-2" />
              Copy
            </Button>
          </div>
          <p className="text-xs text-slate-400 text-center mt-2">
            {transcript.length} lines • {fullTranscript.length} chars
          </p>
        </div>
      )}
    </div>
  );
}
