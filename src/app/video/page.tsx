"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  RotateCw,
  PhoneOff,
  Flag,
  Volume2,
} from "lucide-react";
import confetti from "canvas-confetti";
import { useChatSocket, UserProfile } from "@/hooks/useChatSocket";

export default function VideoPage() {
  const [hasCamPermission, setHasCamPermission] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [isRemoteMutedByPolicy, setIsRemoteMutedByPolicy] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [myProfile, setMyProfile] = useState<UserProfile>({
    name: "Anonymous",
    gender: "male",
    age: "22",
  });

  const myVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const streamPromiseRef = useRef<Promise<MediaStream | null> | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const pendingSignalsRef = useRef<any[]>([]);
  const sendSignalRef = useRef<(data: any) => void>(() => {});

  // Load user profile from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("cs_user_profile");
      if (saved) {
        setMyProfile(JSON.parse(saved));
      }
    } catch (e) {
      console.warn("Could not load user profile", e);
    }
  }, []);

  // Lock outer document scroll on /video so mobile UI never clips or scrolls
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyHeight = body.style.height;
    const prevBodyMinHeight = body.style.minHeight;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.minHeight = "0px";

    const syncHeight = () => {
      const vv = window.visualViewport;
      const h = vv ? vv.height : window.innerHeight;
      body.style.height = `${Math.round(h)}px`;
    };
    syncHeight();
    window.visualViewport?.addEventListener("resize", syncHeight);
    window.addEventListener("resize", syncHeight);

    return () => {
      window.visualViewport?.removeEventListener("resize", syncHeight);
      window.removeEventListener("resize", syncHeight);
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.height = prevBodyHeight;
      body.style.minHeight = prevBodyMinHeight;
    };
  }, []);

  const flushPendingCandidates = async (pc: RTCPeerConnection) => {
    const queue = pendingCandidatesRef.current;
    pendingCandidatesRef.current = [];
    for (const candidate of queue) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.warn("Failed queued ICE candidate:", err);
      }
    }
  };

  const handleIncomingSignal = useCallback(async (data: any) => {
    const pc = pcRef.current;
    if (!pc) {
      // Buffer signals that arrive while PeerConnection is still initializing
      pendingSignalsRef.current.push(data);
      return;
    }

    try {
      if (data.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        await flushPendingCandidates(pc);
        if (data.sdp.type === "offer") {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignalRef.current({ sdp: answer });
        }
      } else if (data.candidate) {
        if (pc.remoteDescription && pc.remoteDescription.type) {
          await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        } else {
          pendingCandidatesRef.current.push(data.candidate);
        }
      }
    } catch (err) {
      console.warn("Video WebRTC signal error:", err);
    }
  }, []);

  // WebRTC socket connection
  const {
    status: socketStatus,
    partnerProfile: strangerProfile,
    isInitiator,
    sendSignal,
    nextStranger,
  } = useChatSocket({
    mode: "video",
    profile: myProfile,
    autoConnect: true,
    autoNext,
    onSignal: handleIncomingSignal,
  });

  sendSignalRef.current = sendSignal;

  const status = socketStatus === "searching" ? "searching" : socketStatus === "connected" ? "connected" : "ended";

  // Request camera access on mount
  useEffect(() => {
    const promise = navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: true,
      })
      .then((stream) => {
        streamRef.current = stream;
        if (myVideoRef.current) {
          myVideoRef.current.srcObject = stream;
          myVideoRef.current.play().catch(() => {});
        }
        setHasCamPermission(true);
        return stream;
      })
      .catch((err) => {
        console.warn("Camera permission not granted:", err);
        return null;
      });

    streamPromiseRef.current = promise;

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // When matched, establish PeerConnection
  useEffect(() => {
    let cancelled = false;

    async function setupPeer() {
      if (socketStatus !== "connected") {
        setHasRemoteVideo(false);
        setIsRemoteMutedByPolicy(false);
        pendingCandidatesRef.current = [];
        pendingSignalsRef.current = [];
        if (pcRef.current) {
          pcRef.current.close();
          pcRef.current = null;
        }
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = null;
        }
        remoteStreamRef.current = null;
        return;
      }

      confetti({ particleCount: 30, spread: 60 });

      try {
        // Wait for local camera/mic stream before creating PeerConnection
        if (!streamRef.current && streamPromiseRef.current) {
          await streamPromiseRef.current;
        }
        if (cancelled) return;

        const pc = new RTCPeerConnection({
          iceCandidatePoolSize: 4,
          iceServers: [
            { urls: "stun:stun.l.google.com:19302" },
            { urls: "stun:stun1.l.google.com:19302" },
            { urls: "stun:stun2.l.google.com:19302" },
            { urls: "stun:stun3.l.google.com:19302" },
          ],
        });
        pcRef.current = pc;
        pendingCandidatesRef.current = [];

        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => pc.addTrack(track, streamRef.current!));
        } else {
          // Ensure SDP still negotiates recvonly media even if local cam wasn't granted
          pc.addTransceiver("video", { direction: "recvonly" });
          pc.addTransceiver("audio", { direction: "recvonly" });
        }

        pc.onicecandidate = (e) => {
          if (e.candidate) {
            sendSignalRef.current({ candidate: e.candidate });
          }
        };

        pc.ontrack = (e) => {
          let remoteStream = e.streams?.[0];
          if (!remoteStream) {
            if (!remoteStreamRef.current) {
              remoteStreamRef.current = new MediaStream();
            }
            remoteStreamRef.current.addTrack(e.track);
            remoteStream = remoteStreamRef.current;
          } else {
            remoteStreamRef.current = remoteStream;
          }

          const videoEl = remoteVideoRef.current;
          if (videoEl) {
            videoEl.srcObject = remoteStream;
            videoEl.play().catch(() => {
              // If mobile autoplay blocks unmuted video, mute so video plays immediately
              videoEl.muted = true;
              setIsRemoteMutedByPolicy(true);
              videoEl.play().catch(() => {});
            });
          }
          if (e.track.kind === "video") {
            setHasRemoteVideo(true);
          }
        };

        // Drain any signals that arrived while getUserMedia was resolving
        if (pendingSignalsRef.current.length > 0) {
          const queued = [...pendingSignalsRef.current];
          pendingSignalsRef.current = [];
          for (const sig of queued) {
            await handleIncomingSignal(sig);
          }
        }

        if (isInitiator) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          sendSignalRef.current({ sdp: offer });
        }
      } catch (err) {
        console.warn("WebRTC setup error:", err);
      }
    }

    setupPeer();

    return () => {
      cancelled = true;
      setHasRemoteVideo(false);
      setIsRemoteMutedByPolicy(false);
      pendingCandidatesRef.current = [];
      pendingSignalsRef.current = [];
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
    };
  }, [socketStatus, isInitiator, handleIncomingSignal]);

  const unmuteRemoteByTap = () => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = false;
      remoteVideoRef.current.play().catch(() => {});
      setIsRemoteMutedByPolicy(false);
    }
  };

  const toggleCam = () => {
    if (!streamRef.current) return;
    const videoTrack = streamRef.current.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      setIsCamOff(!videoTrack.enabled);
    }
  };

  const toggleMic = () => {
    if (!streamRef.current) return;
    const audioTrack = streamRef.current.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setIsMuted(!audioTrack.enabled);
    }
  };

  const handleNext = () => {
    nextStranger();
  };

  return (
    <div className="w-full flex-1 min-h-0 flex flex-col overflow-hidden bg-[#07070b]">
      {/* Video Screens: Full-screen + PiP on mobile, 50/50 split on desktop */}
      <div className="relative flex-1 min-h-0 overflow-hidden md:grid md:grid-cols-2 md:gap-3 p-2.5 sm:p-4">
        {/* Stranger's Video Frame */}
        <div className="relative h-full min-h-0 w-full rounded-2xl bg-[#0f0f18] border border-white/10 overflow-hidden flex items-center justify-center">
          {/* Keep <video> mounted (opacity-0 when idle) so mobile decoder binds immediately */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            onLoadedData={() => setHasRemoteVideo(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
              status === "connected" && hasRemoteVideo ? "opacity-100" : "opacity-0"
            }`}
          />

          {status !== "connected" && (
            <div className="text-center space-y-3 p-6 z-10">
              <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-2xl animate-pulse">
                🔍
              </div>
              <h4 className="text-lg font-bold text-white">Searching for video partner...</h4>
              <p className="text-xs text-slate-400">Connecting you with a live online user worldwide</p>
            </div>
          )}

          {status === "connected" && !hasRemoteVideo && (
            <div className="text-center space-y-2 p-6 z-10">
              <div className="w-10 h-10 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin mx-auto" />
              <p className="text-xs font-semibold text-cyan-300">Connecting partner video...</p>
            </div>
          )}

          {status === "connected" && isRemoteMutedByPolicy && (
            <button
              type="button"
              onClick={unmuteRemoteByTap}
              className="absolute bottom-4 left-4 z-20 px-3 py-1.5 rounded-full bg-cyan-600/90 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Tap for Sound</span>
            </button>
          )}

          <div className="absolute top-3 left-3 z-20 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-md text-xs font-semibold text-white border border-white/10 flex items-center gap-1.5 max-w-[calc(100%-24px)]">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse-dot shrink-0" />
            <span className="shrink-0">Stranger:</span>
            {strangerProfile ? (
              <span className="text-cyan-300 font-bold truncate">
                {strangerProfile.name} ({strangerProfile.age} · {strangerProfile.gender === "female" ? "♀" : strangerProfile.gender === "male" ? "♂" : "⚧"})
              </span>
            ) : (
              <span className="text-slate-400">Finding...</span>
            )}
          </div>
        </div>

        {/* My Video Preview: Floating PiP on mobile, full right card on desktop */}
        <div className="absolute bottom-4 right-4 z-20 w-28 h-40 sm:w-32 sm:h-44 md:relative md:bottom-auto md:right-auto md:w-full md:h-full md:min-h-0 rounded-2xl bg-[#0f0f18] border-2 md:border border-purple-500/50 md:border-white/10 shadow-2xl md:shadow-none overflow-hidden flex items-center justify-center">
          <video
            ref={myVideoRef}
            autoPlay
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover -scale-x-100 ${isCamOff ? "hidden" : "block"}`}
          />

          {(!hasCamPermission || isCamOff) && (
            <div className="text-center space-y-1.5 p-2 md:p-6">
              <div className="w-9 h-9 md:w-14 md:h-14 rounded-full bg-white/5 flex items-center justify-center mx-auto text-slate-400">
                <CameraOff className="w-4 h-4 md:w-6 md:h-6" />
              </div>
              <p className="text-[10px] md:text-sm font-semibold text-slate-300">
                {isCamOff ? "Cam off" : "No cam"}
              </p>
            </div>
          )}

          <div className="absolute top-2 left-2 md:top-3 md:left-3 px-2 md:px-3 py-0.5 md:py-1.5 rounded-full bg-black/70 backdrop-blur-md text-[10px] md:text-xs font-semibold text-white border border-white/10 flex items-center gap-1">
            <span className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-purple-400 shrink-0" />
            <span>You</span>
            <span className="hidden md:inline text-purple-300 font-bold">
              : {myProfile.name || "Anonymous"} ({myProfile.age} · {myProfile.gender === "female" ? "♀" : myProfile.gender === "male" ? "♂" : "⚧"})
            </span>
          </div>
        </div>
      </div>

      {/* Floating Controls Dock */}
      <div className="h-18 sm:h-20 bg-[#0d0d16] border-t border-white/5 px-3 sm:px-4 flex items-center justify-center gap-2.5 sm:gap-4 shrink-0">
        {/* Toggle Cam */}
        <button
          onClick={toggleCam}
          className={`p-3 sm:p-3.5 rounded-full transition cursor-pointer shrink-0 ${
            isCamOff
              ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
              : "bg-white/5 hover:bg-white/10 text-white"
          }`}
          title={isCamOff ? "Turn Camera On" : "Turn Camera Off"}
        >
          {isCamOff ? <CameraOff className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
        </button>

        {/* Toggle Mic */}
        <button
          onClick={toggleMic}
          className={`p-3 sm:p-3.5 rounded-full transition cursor-pointer shrink-0 ${
            isMuted
              ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
              : "bg-white/5 hover:bg-white/10 text-white"
          }`}
          title={isMuted ? "Unmute Mic" : "Mute Mic"}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        {/* Next Stranger */}
        <button
          onClick={handleNext}
          className="px-4 sm:px-6 py-3 sm:py-3.5 rounded-full font-bold text-xs sm:text-sm text-white bg-gradient-to-r from-purple-600 to-cyan-500 hover:opacity-95 glow-btn transition flex items-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCw className="w-4 h-4 shrink-0" />
          <span>Next Stranger</span>
        </button>

        {/* End */}
        <Link
          href="/"
          className="p-3 sm:p-3.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 transition cursor-pointer shrink-0"
          title="End Video Chat"
        >
          <PhoneOff className="w-5 h-5" />
        </Link>

        {/* Report */}
        <button
          onClick={() => alert("User reported to moderation.")}
          className="p-3 sm:p-3.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-yellow-400 transition shrink-0"
          title="Report User"
        >
          <Flag className="w-4 h-4" />
        </button>

        {/* Auto-Next on Disconnect Toggle */}
        <label className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-full bg-white/[0.03] border border-white/10 cursor-pointer select-none shrink-0">
          <span className="text-xs text-slate-300 font-medium">Auto-Next</span>
          <button
            type="button"
            role="switch"
            aria-checked={autoNext}
            onClick={() => setAutoNext((prev) => !prev)}
            className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
              autoNext ? "bg-emerald-500" : "bg-slate-700"
            }`}
          >
            <span
              className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                autoNext ? "translate-x-4" : "translate-x-0"
              }`}
            />
          </button>
        </label>
      </div>
    </div>
  );
}
