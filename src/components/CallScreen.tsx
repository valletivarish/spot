"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Mic, MicOff, Phone, PhoneOff, ShieldCheck, Video, VideoOff } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { useDialog } from "./useDialog";
import type { Signal } from "@/lib/calls";

export type CallSignal = { type: Signal; data: unknown; video: boolean; from: string };
export type CallStart = { dir: "out" | "in"; video: boolean };

const ICE: RTCConfiguration = { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }] };
const RING_FOR_MS = 35000;
const CONNECT_MS = 20000; // how long "connecting" may take before the call is given up
const DROP_AFTER_MS = 8000; // how long a "disconnected" call may try to recover
const RE_RING_MS = 5000; // keep ringing, so someone who opens the chat a moment later still sees it

type Phase = "ringing" | "incoming" | "connecting" | "live" | "ended";

/**
 * A one-to-one call inside a Spot chat. Audio and video go straight between the two
 * phones (WebRTC); the server only relays the handshake. Nothing starts until the other
 * person taps Accept, and neither side's phone number is ever shared.
 */
export function CallScreen({
  convoId,
  name,
  photo,
  start,
  signals,
  onClose,
}: {
  convoId: string;
  name: string;
  photo: string;
  start: CallStart;
  signals: EventTarget; // dispatches "signal" CustomEvents carrying a CallSignal
  onClose: () => void;
}) {
  const [phase, setPhaseState] = useState<Phase>(start.dir === "out" ? "ringing" : "incoming");
  const [note, setNote] = useState("");
  const [video, setVideo] = useState(start.video);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(start.video);
  const [secs, setSecs] = useState(0);
  const pc = useRef<RTCPeerConnection | null>(null);
  const local = useRef<MediaStream | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const liveAt = useRef(0);
  const gone = useRef(false); // the screen has unmounted
  const phaseRef = useRef<Phase>(phase);
  // the ref is read inside async handlers, so it changes together with the state
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  // Escape must never hang up a call: focus is held inside, but only the End button ends it
  const box = useDialog(() => {});
  const localEl = useRef<HTMLVideoElement>(null);
  const remoteEl = useRef<HTMLVideoElement>(null);

  const send = (type: Signal, data?: unknown, extra: Record<string, unknown> = {}) =>
    fetch(`/api/chat/${convoId}/call`, { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ type, data, video, ...extra }) }).catch(() => null);

  function cleanup() {
    local.current?.getTracks().forEach((t) => t.stop());
    local.current = null;
    pc.current?.close();
    pc.current = null;
  }

  function finish(msg: string, notify = true) {
    if (phaseRef.current === "ended") return;
    // the server times the call from accept to end, so "end" carries no length
    if (notify) send("end");
    cleanup();
    setPhase("ended");
    setNote(msg);
    haptic("tick");
    setTimeout(onClose, 1400);
  }

  async function media(withVideo: boolean): Promise<MediaStream | null> {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true, video: withVideo ? { facingMode: "user", width: { ideal: 720 } } : false });
      // the call ended (or the screen closed) while the permission prompt was open: let go of the camera
      if (phaseRef.current === "ended" || gone.current) {
        s.getTracks().forEach((t) => t.stop());
        return null;
      }
      local.current = s;
      if (localEl.current) localEl.current.srcObject = s;
      return s;
    } catch {
      finish("Spot needs your camera and mic for calls. Allow them in your browser and try again.");
      return null;
    }
  }

  function peer(stream: MediaStream) {
    const p = new RTCPeerConnection(ICE);
    stream.getTracks().forEach((t) => p.addTrack(t, stream));
    p.onicecandidate = (e) => e.candidate && send("ice", e.candidate.toJSON());
    p.ontrack = (e) => {
      if (remoteEl.current) remoteEl.current.srcObject = e.streams[0];
    };
    p.onconnectionstatechange = () => {
      if (p.connectionState === "connected" && phaseRef.current !== "live") {
        liveAt.current = Date.now();
        setPhase("live");
        haptic("success");
      }
      // "disconnected" can recover on its own; if it hasn't after a few seconds, the call is over
      if (p.connectionState === "disconnected") setTimeout(() => pc.current === p && p.connectionState !== "connected" && finish("The connection dropped. Try calling again."), DROP_AFTER_MS);
      if (p.connectionState === "failed") finish("The connection dropped. Try calling again.");
    };
    pc.current = p;
    return p;
  }

  async function flushIce() {
    const p = pc.current;
    if (!p?.remoteDescription) return;
    for (const c of pendingIce.current.splice(0)) await p.addIceCandidate(c).catch(() => {});
  }

  async function accept(withVideo: boolean) {
    setVideo(withVideo);
    setCamOn(withVideo);
    setPhase("connecting");
    const s = await media(withVideo);
    if (!s) return;
    peer(s);
    const r = await send("accept", null, { video: withVideo });
    // the server did not take the answer: nobody is on the other end, so let go of the camera and mic
    if (!r?.ok) finish("Couldn't answer the call. Try again from the chat.");
  }

  // "connecting" must not hang for ever (a handshake that never completes keeps the camera and mic on)
  useEffect(() => {
    if (phase !== "connecting") return;
    const t = setTimeout(() => phaseRef.current === "connecting" && finish("Couldn't connect. Try calling again."), CONNECT_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // incoming: stop ringing after a while, in case the caller's hang-up never arrived
  useEffect(() => {
    if (start.dir !== "in") return;
    const t = setTimeout(() => phaseRef.current === "incoming" && finish("Missed call", false), RING_FOR_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // outgoing: ring until answered, or give up after a while
  useEffect(() => {
    if (start.dir !== "out") return;
    send("ring");
    const again = setInterval(() => phaseRef.current === "ringing" && send("ring"), RE_RING_MS);
    const giveUp = setTimeout(() => phaseRef.current === "ringing" && finish(`${name} didn't pick up`), RING_FOR_MS);
    return () => {
      clearInterval(again);
      clearTimeout(giveUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the other side's signals
  useEffect(() => {
    const on = async (e: Event) => {
      const s = (e as CustomEvent<CallSignal>).detail;
      if (s.type === "decline" || s.type === "busy") return finish(`${name} can't talk right now`, false);
      if (s.type === "end") return finish(phaseRef.current === "live" ? "Call ended" : "Missed call", false);
      if (s.type === "accept" && start.dir === "out" && phaseRef.current === "ringing") {
        setPhase("connecting");
        if (!s.video) {
          // they picked up with voice only, so this becomes a voice call for both
          setVideo(false);
          setCamOn(false);
        }
        const st = await media(s.video && video);
        if (!st) return;
        const p = peer(st);
        const offer = await p.createOffer();
        await p.setLocalDescription(offer);
        send("offer", offer);
      }
      if (s.type === "offer" && pc.current) {
        await pc.current.setRemoteDescription(s.data as RTCSessionDescriptionInit);
        const answer = await pc.current.createAnswer();
        await pc.current.setLocalDescription(answer);
        send("answer", answer);
        flushIce();
      }
      if (s.type === "answer" && pc.current) {
        await pc.current.setRemoteDescription(s.data as RTCSessionDescriptionInit);
        flushIce();
      }
      if (s.type === "ice") {
        pendingIce.current.push(s.data as RTCIceCandidateInit);
        flushIce();
      }
    };
    signals.addEventListener("signal", on);
    return () => signals.removeEventListener("signal", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signals]);

  // call clock
  useEffect(() => {
    if (phase !== "live") return;
    const t = setInterval(() => setSecs(Math.round((Date.now() - liveAt.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // hang up if the page goes away mid-call
  useEffect(() => {
    gone.current = false;
    const bye = () => phaseRef.current !== "ended" && send("end");
    window.addEventListener("pagehide", bye);
    return () => {
      window.removeEventListener("pagehide", bye);
      // leaving the chat by in-app navigation hangs up too, so the other phone stops ringing.
      // A tick later, so React's dev-mode remount (which runs this cleanup once) can cancel it.
      gone.current = true;
      setTimeout(() => {
        if (!gone.current || phaseRef.current === "ended") return;
        phaseRef.current = "ended";
        send("end");
        cleanup();
      }, 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = (kind: "audio" | "video") => {
    const on = kind === "audio" ? !micOn : !camOn;
    local.current?.getTracks().filter((t) => t.kind === kind).forEach((t) => (t.enabled = on));
    if (kind === "audio") setMicOn(on);
    else setCamOn(on);
    haptic("tick");
  };

  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const first = name.split(" ")[0];
  const status =
    phase === "ringing" ? `Calling ${first}…` : phase === "incoming" ? `${first} is ${video ? "video " : ""}calling` : phase === "connecting" ? "Connecting…" : phase === "live" ? clock : note;

  return (
    <motion.div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label={`Call with ${first}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] mx-auto flex max-w-[440px] flex-col overflow-hidden bg-[#0b0707] text-white"
    >
      {/* the other person fills the screen once video flows; their photo until then */}
      <video ref={remoteEl} autoPlay playsInline className={`absolute inset-0 size-full object-cover ${phase === "live" && video ? "opacity-100" : "opacity-0"}`} />
      {!(phase === "live" && video) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-35 blur-2xl" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70" />

      <div className="relative flex flex-1 flex-col items-center pt-[max(3rem,env(safe-area-inset-top))] text-center">
        {!(phase === "live" && video) && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="" className={`mt-10 size-28 rounded-full object-cover ring-4 ring-white/15 ${phase === "ringing" || phase === "incoming" ? "animate-pulse motion-reduce:animate-none" : ""}`} />
            <p className="mt-5 font-display text-[30px]">{first}</p>
          </>
        )}
        <p aria-live="polite" className={`tnum mt-1 text-[15px] ${phase === "live" && video ? "rounded-full bg-black/40 px-3 py-1 backdrop-blur" : "text-white/75"}`}>
          {status}
        </p>
        {(phase === "incoming" || phase === "ringing") && (
          <p className="mt-6 flex items-center gap-1.5 px-8 text-[12.5px] text-white/55">
            <ShieldCheck size={14} /> Calls stay inside Spot. Your number is never shared.
          </p>
        )}
      </div>

      {/* your own picture-in-picture; always mounted so the camera has somewhere to go */}
      <video
        ref={localEl}
        autoPlay
        playsInline
        muted
        className={`absolute right-4 top-[max(1rem,env(safe-area-inset-top))] h-40 w-28 rounded-2xl object-cover ring-2 ring-white/25 [transform:scaleX(-1)] ${video && camOn && (phase === "connecting" || phase === "live") ? "" : "hidden"}`}
      />

      <div className="relative flex items-center justify-center gap-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-6">
        {phase === "incoming" ? (
          <>
            <button onClick={() => { send("decline"); finish("Declined", false); }} aria-label="Decline" className="press grid size-16 place-items-center rounded-full bg-[#e5484d]">
              <PhoneOff size={26} />
            </button>
            {video && (
              <button onClick={() => accept(false)} aria-label="Answer with voice only" className="press grid size-16 place-items-center rounded-full bg-white/15 backdrop-blur">
                <Phone size={24} />
              </button>
            )}
            <button onClick={() => accept(video)} aria-label={video ? "Answer with video" : "Answer"} className="press grid size-16 place-items-center rounded-full bg-[#2fb26a]">
              {video ? <Video size={26} /> : <Phone size={26} />}
            </button>
          </>
        ) : phase !== "ended" ? (
          <>
            <button onClick={() => toggle("audio")} aria-pressed={!micOn} aria-label={micOn ? "Mute" : "Unmute"} className={`press grid size-14 place-items-center rounded-full backdrop-blur ${micOn ? "bg-white/15" : "bg-white text-black"}`}>
              {micOn ? <Mic size={22} /> : <MicOff size={22} />}
            </button>
            <button onClick={() => finish("Call ended")} aria-label="End call" className="press grid size-16 place-items-center rounded-full bg-[#e5484d]">
              <PhoneOff size={26} />
            </button>
            {video && (
              <button onClick={() => toggle("video")} aria-pressed={!camOn} aria-label={camOn ? "Turn camera off" : "Turn camera on"} className={`press grid size-14 place-items-center rounded-full backdrop-blur ${camOn ? "bg-white/15" : "bg-white text-black"}`}>
                {camOn ? <Video size={22} /> : <VideoOff size={22} />}
              </button>
            )}
          </>
        ) : null}
      </div>
    </motion.div>
  );
}
