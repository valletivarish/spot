"use client";

import { useRef, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { ArrowLeft, Send, Radio, Share2 } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { useApp } from "@/components/app/AppContext";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ShareSheet } from "@/components/ShareSheet";
import type { VibeDTO, UserDTO } from "@/lib/dto";

interface MessageDTO {
  id: string;
  vibeId: string;
  authorId: string;
  author?: UserDTO;
  text: string;
  createdAt: string;
}

interface VibeResponse {
  vibe: VibeDTO;
  participants: UserDTO[];
  messages: MessageDTO[];
}

export default function VibeRoomPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useApp();
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [share, setShare] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, mutate } = useSWR<VibeResponse>(
    `/api/vibes/${id}`,
    fetcher,
    { refreshInterval: 4000 }
  );

  const vibe = data?.vibe;
  const messages = data?.messages ?? [];
  const participants = data?.participants ?? [];

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    setIsSending(true);
    try {
      const newMessage = await apiPost<MessageDTO>(`/api/vibes/${id}/messages`, {
        text: inputText,
      });

      // Update local state immediately
      setInputText("");

      // Refresh data
      mutate();
    } catch (error) {
      console.error("Failed to send message:", error);
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-screen">
        <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
          <Skeleton className="w-8 h-8 rounded-full" />
          <Skeleton className="flex-1 h-6" />
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!vibe) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <h2 className="font-semibold text-ink">Vibe not found</h2>
        <Link href="/vibes">
          <Button>Back to Vibes</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      <ShareSheet
        open={share}
        onClose={() => setShare(false)}
        title={vibe.title}
        message={`Join the "${vibe.title}" vibe on Spot — ${vibe.participantCount} people are in right now`}
        url={`${typeof window !== "undefined" ? window.location.origin : ""}/vibes/${id}`}
      />
      {/* Header */}
      <div className="sticky top-0 z-20 border-b border-line bg-paper px-4 py-3">
        <div className="flex items-center gap-3 mb-3">
          <Link href="/vibes" className="text-ink-soft hover:text-ink">
            <ArrowLeft size={20} />
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Radio size={22} className="text-coral" />
              <h1 className="font-semibold text-ink line-clamp-1">{vibe.title}</h1>
            </div>
            <p className="text-xs text-ink-soft">{vibe.participantCount} vibing</p>
          </div>
          <button onClick={() => setShare(true)} aria-label="Share vibe" className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-soft">
            <Share2 size={18} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-center">
            <p className="text-ink-soft">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.authorId === user?.id;
            return (
              <div
                key={msg.id}
                className={`flex gap-2 ${isOwn ? "justify-end" : "justify-start"}`}
              >
                {!isOwn && msg.author && (
                  <Avatar
                    name={msg.author.name}
                    seed={msg.author.avatarSeed}
                    size={32}
                  />
                )}
                <div className={`max-w-xs ${isOwn ? "flex flex-col items-end" : ""}`}>
                  {!isOwn && msg.author && (
                    <p className="text-xs text-ink-soft mb-1">{msg.author.name}</p>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-2 ${
                      isOwn
                        ? "bg-coral text-white"
                        : "bg-surface-2 text-ink"
                    }`}
                  >
                    <p className="text-sm break-words">{msg.text}</p>
                  </div>
                  <p className="text-xs text-ink-faint mt-1">
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Composer */}
      <div className="sticky bottom-0 border-t border-line bg-paper px-4 py-3" style={{ bottom: "76px" }}>
        <div className="flex gap-2 max-w-[480px] mx-auto">
          <input
            type="text"
            placeholder="Say something..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            disabled={isSending}
            className="flex-1 px-4 py-2.5 bg-surface border border-line rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-coral/40 disabled:opacity-50"
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputText.trim() || isSending}
            className="flex items-center justify-center w-11 h-11 bg-coral text-white rounded-full hover:brightness-110 active:brightness-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
