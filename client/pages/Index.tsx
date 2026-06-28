import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Headphones, Zap, Search, MessageSquare } from "lucide-react";

export default function Index() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-600 to-blue-800 text-white flex flex-col">
      {/* Header */}
      <div className="px-6 pt-8 pb-4">
        <h1 className="text-3xl font-bold">Meeting Assistant</h1>
        <p className="text-blue-100 text-sm mt-1">Real-time transcription & AI insights</p>
      </div>

      {/* Main Content */}
      <div className="flex-1 px-6 py-8 flex flex-col justify-center gap-6">
        {/* Feature Cards */}
        <div className="space-y-4">
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
            <div className="flex items-start gap-3">
              <Headphones className="w-6 h-6 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold">Live Transcription</h3>
                <p className="text-blue-100 text-sm">Real-time meeting capture</p>
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
            <div className="flex items-start gap-3">
              <Zap className="w-6 h-6 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold">AI Summaries</h3>
                <p className="text-blue-100 text-sm">Key points & action items</p>
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
            <div className="flex items-start gap-3">
              <Search className="w-6 h-6 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold">Searchable History</h3>
                <p className="text-blue-100 text-sm">Find any discussion instantly</p>
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
            <div className="flex items-start gap-3">
              <MessageSquare className="w-6 h-6 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold">Ask Questions</h3>
                <p className="text-blue-100 text-sm">AI answers about the meeting</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Button */}
      <div className="px-6 pb-8">
        <Button
          onClick={() => navigate("/meeting")}
          className="w-full bg-white text-blue-600 hover:bg-blue-50 font-semibold text-lg h-12"
        >
          Start Meeting
        </Button>
        <p className="text-center text-blue-100 text-xs mt-4">
          Laptop service captures audio in background
        </p>
      </div>
    </div>
  );
}
