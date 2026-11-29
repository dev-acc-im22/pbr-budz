import React, { useState, useEffect, useRef } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Mic,
  Brain,
  Sparkles,
  Play,
  Square,
  FileAudio,
  RefreshCw,
  CheckCircle2,
  Loader2,
  Upload,
  Copy,
  Check,
  Calendar,
  Trash2,
  Bookmark,
  BookmarkCheck,
} from "lucide-react";
import { generatePostFromTranscript, transcribeAudioFile } from "@/services/geminiService";
import { savePost } from "@/services/firebaseService";
import { GuidedScheduleModal } from "@/components/scheduling/GuidedScheduleModal";
import type { SocialPlatformId } from "@/services/socialChannelsService";
import { toast } from "sonner";

interface VoiceNoteItem {
  id: string;
  title: string;
  transcript: string;
  durationSec: number;
  source: "mic" | "upload" | "note";
  fileName?: string;
  createdAt: string;
}

const VOICE_NOTES_STORAGE_KEY = "brandpilot_voice_notes_v1";

function loadVoiceNotes(): VoiceNoteItem[] {
  try {
    const raw = localStorage.getItem(VOICE_NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as VoiceNoteItem[]) : [];
  } catch {
    return [];
  }
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = dataUrl.indexOf(",");
      resolve(commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl);
    };
    reader.onerror = () => reject(new Error("Could not read audio data."));
    reader.readAsDataURL(blob);
  });
}

function getAudioFileDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(file);
      const audio = document.createElement("audio");
      audio.preload = "metadata";
      audio.onloadedmetadata = () => {
        const secs = Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0;
        URL.revokeObjectURL(url);
        resolve(secs);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(0);
      };
      audio.src = url;
    } catch {
      resolve(0);
    }
  });
}

const VoiceToPost: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [post, setPost] = useState("");
  const [recordingTime, setRecordingTime] = useState(0);
  const [lastDurationSec, setLastDurationSec] = useState(0);
  const [activeTab, setActiveTab] = useState<"record" | "library">("record");
  const [persona, setPersona] = useState("My Default Style");
  const [formatting, setFormatting] = useState("Short Sentences");
  const [targetPlatform, setTargetPlatform] = useState<SocialPlatformId>("linkedin");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNoteItem[]>(loadVoiceNotes);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordingSecondsRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(VOICE_NOTES_STORAGE_KEY, JSON.stringify(voiceNotes));
    } catch {
      // Ignore quota errors
    }
  }, [voiceNotes]);

  const saveNoteToLibrary = (
    text: string,
    durationSec: number,
    source: "mic" | "upload" | "note",
    fileName?: string
  ) => {
    const clean = text.trim();
    if (!clean) return;
    const firstSentence = clean.split(/[.!?\n]/).map((s) => s.trim()).find(Boolean) || "Voice Note";
    const title = firstSentence.slice(0, 64);

    setVoiceNotes((prev) => {
      const duplicate = prev.find((n) => n.transcript === clean);
      if (duplicate) return prev;
      const item: VoiceNoteItem = {
        id: `vn_${Date.now().toString(36)}`,
        title,
        transcript: clean,
        durationSec,
        source,
        fileName,
        createdAt: new Date().toISOString(),
      };
      return [item, ...prev].slice(0, 30);
    });
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const SpeechRecognitionConstructor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognition }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognition }).webkitSpeechRecognition;

    if (typeof SpeechRecognitionConstructor === "function") {
      const recognition = new SpeechRecognitionConstructor();
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let currentTranscript = "";
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript.trim());
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        setIsRecording(false);
        toast.error("Speech recognition stopped or permission was denied.");
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isRecording) {
      recordingSecondsRef.current = 0;
      interval = setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingTime(recordingSecondsRef.current);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording]);

  const startMediaRecorderFallback = async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      toast.error("Microphone recording is unavailable in this browser. Upload an audio file or type your note.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const dur = recordingSecondsRef.current;
        setLastDurationSec(dur);
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;

        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 100) return;
        setIsTranscribing(true);
        try {
          const base64 = await blobToBase64(blob);
          const transcribed = await transcribeAudioFile(base64, blob.type || "audio/webm", "voice-recording.webm");
          setTranscript(transcribed);
          saveNoteToLibrary(transcribed, dur, "mic");
          toast.success("Audio recording transcribed and saved to Library.");
        } catch {
          toast.error("Could not transcribe recorded audio. Try uploading a clear audio file.");
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      toast.error("Microphone permission denied. Upload an audio file or type directly in the transcript box.");
    }
  };

  const handleRecord = async () => {
    if (isRecording) {
      const dur = recordingSecondsRef.current;
      setLastDurationSec(dur);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
        setIsRecording(false);
        return;
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        setIsRecording(false);
        if (transcript.trim()) {
          saveNoteToLibrary(transcript, dur, "mic");
          toast.success("Recording stopped & voice note saved to Library.");
        }
      }
      return;
    }

    setUploadedFileName(null);
    if (recognitionRef.current) {
      try {
        setTranscript("");
        recognitionRef.current.start();
        setIsRecording(true);
        return;
      } catch {
        // Fall back to MediaRecorder if SpeechRecognition cannot start in current iframe/browser context
      }
    }

    await startMediaRecorderFallback();
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 14 * 1024 * 1024) {
      toast.error("Please select an audio file under 14 MB.");
      return;
    }

    setUploadedFileName(file.name);
    setIsTranscribing(true);
    try {
      const [base64, durationSec] = await Promise.all([blobToBase64(file), getAudioFileDuration(file)]);
      setLastDurationSec(durationSec);
      const mimeType = file.type || "audio/mp3";
      const transcribed = await transcribeAudioFile(base64, mimeType, file.name);
      setTranscript(transcribed);
      saveNoteToLibrary(transcribed, durationSec, "upload", file.name);
      toast.success(`Transcribed "${file.name}" and added it to your Library.`);
    } catch (error) {
      console.error("Audio upload transcription failed:", error);
      toast.error("Could not transcribe that audio file.");
    } finally {
      setIsTranscribing(false);
    }
  };

  const runGeneratePost = async (textOverride?: string) => {
    const sourceTranscript = (textOverride ?? transcript).trim();
    if (!sourceTranscript) {
      toast.error("Record a voice note, upload audio, or type a transcript first.");
      return;
    }
    setIsGenerating(true);
    setDraftSaved(false);
    try {
      const generatedPost = await generatePostFromTranscript(sourceTranscript, persona, formatting);
      setPost(generatedPost);
      toast.success("Post generated from voice note.");
    } catch (error) {
      console.error("Failed to generate post:", error);
      toast.error("Failed to generate post. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyPost = async () => {
    if (!post.trim()) return;
    try {
      await navigator.clipboard.writeText(post);
      setCopied(true);
      toast.success("Copied generated post to clipboard.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Clipboard copy failed. Select the text and copy manually.");
    }
  };

  const deriveTitle = (content: string): string => {
    const line = content
      .split("\n")
      .map((l) => l.trim())
      .find(Boolean);
    return (line || "Voice to Post Draft").slice(0, 72);
  };

  const handleSaveDraft = async () => {
    if (!post.trim()) return;
    setIsSavingDraft(true);
    try {
      await savePost({
        title: deriveTitle(post),
        content: post,
        platform: targetPlatform,
        status: "draft",
        tags: ["VoiceToPost", persona],
        mediaType: "text",
      });
      setDraftSaved(true);
      toast.success("Saved to drafts!");
    } catch {
      toast.error("Could not save draft.");
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleLoadNote = (note: VoiceNoteItem, generateImmediately = false) => {
    setTranscript(note.transcript);
    setLastDurationSec(note.durationSec);
    setUploadedFileName(note.fileName || null);
    setActiveTab("record");
    if (generateImmediately) {
      void runGeneratePost(note.transcript);
    } else {
      toast.success(`Loaded "${note.title}" into editor.`);
    }
  };

  const handleDeleteNote = (id: string) => {
    setVoiceNotes((prev) => prev.filter((n) => n.id !== id));
    toast.info("Removed voice note from Library.");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-24 max-w-7xl flex gap-8">
        {/* Sidebar */}
        <aside className="w-72 hidden lg:flex flex-col gap-6 shrink-0">
          <div className="bg-card border border-border/50 rounded-xl p-4">
            <h3 className="font-bold text-sm mb-4 text-muted-foreground uppercase tracking-wider">Voice Notes</h3>
            <nav className="space-y-2">
              <button
                type="button"
                onClick={() => setActiveTab("record")}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === "record"
                    ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold shadow-md border border-transparent"
                    : "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
                }`}
              >
                <Mic className="w-4 h-4 shrink-0" /> New Recording
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("library")}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === "library"
                    ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold shadow-md border border-transparent"
                    : "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <FileAudio className="w-4 h-4 shrink-0" /> Library
                </span>
                {voiceNotes.length > 0 && (
                  <span className="text-[11px] opacity-80 tabular-nums">{voiceNotes.length}</span>
                )}
              </button>
            </nav>
          </div>

          <div className="bg-card border border-border/50 rounded-xl p-4 flex-1">
            <h3 className="font-bold text-sm mb-4 text-muted-foreground uppercase tracking-wider">Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Target Platform</label>
                <select
                  value={targetPlatform}
                  onChange={(e) => setTargetPlatform(e.target.value as SocialPlatformId)}
                  className="w-full bg-background border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                >
                  <option value="linkedin">LinkedIn</option>
                  <option value="x">X (Twitter)</option>
                  <option value="instagram">Instagram</option>
                  <option value="reddit">Reddit</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Voice Persona</label>
                <select
                  value={persona}
                  onChange={(e) => setPersona(e.target.value)}
                  className="w-full bg-background border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                >
                  <option>My Default Style</option>
                  <option>Thought Leader</option>
                  <option>Storyteller</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Formatting</label>
                <select
                  value={formatting}
                  onChange={(e) => setFormatting(e.target.value)}
                  className="w-full bg-background border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                >
                  <option>Short Sentences</option>
                  <option>Bullet Points</option>
                  <option>Paragraphs</option>
                </select>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col gap-6 min-w-0">
          <div className="mb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-heading font-bold text-3xl md:text-4xl mb-2 flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500/10 text-blue-500 rounded-xl flex items-center justify-center">
                  <Mic className="w-5 h-5" />
                </div>
                Voice to Post
              </h1>
              <p className="text-muted-foreground">
                Speak or upload an audio clip. AI transcribes your thinking into a publish-ready post.
              </p>
            </div>

            <div className="flex lg:hidden items-center gap-1.5 border border-border rounded-xl p-1 bg-card self-start">
              <button
                type="button"
                onClick={() => setActiveTab("record")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeTab === "record" ? "bg-blue-600 text-white" : "text-muted-foreground"
                }`}
              >
                New Recording
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("library")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeTab === "library" ? "bg-blue-600 text-white" : "text-muted-foreground"
                }`}
              >
                Library ({voiceNotes.length})
              </button>
            </div>
          </div>

          {activeTab === "record" ? (
            <div className="grid md:grid-cols-2 gap-6 h-full">
              {/* Recording & Transcript Area */}
              <div className="bg-card border border-border/50 rounded-xl p-6 flex flex-col shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-bold text-lg">1. Capture Idea</h3>
                  {isRecording && (
                    <div className="flex items-center gap-2 bg-red-500/10 text-red-500 px-3 py-1 rounded-full text-sm font-bold animate-pulse">
                      <div className="w-2 h-2 rounded-full bg-red-500" />
                      {formatDuration(recordingTime)}
                    </div>
                  )}
                  {isTranscribing && (
                    <div className="flex items-center gap-1.5 bg-blue-500/10 text-blue-600 px-3 py-1 rounded-full text-xs font-bold">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Transcribing audio...</span>
                    </div>
                  )}
                </div>

                {/* Visualizer */}
                <div className="border border-border/50 rounded-xl p-8 bg-background/50 flex flex-col items-center justify-center min-h-[185px] mb-6 relative overflow-hidden">
                  {isRecording ? (
                    <div className="flex items-center justify-center h-full gap-1.5 w-full max-w-xs">
                      {[...Array(24)].map((_, i) => (
                        <div
                          key={i}
                          className="w-2 bg-blue-500 rounded-full animate-bounce transition-all duration-75"
                          style={{
                            height: `${Math.max(18, ((i * 29) % 85) + 15)}%`,
                            animationDelay: `${i * 0.05}s`,
                            animationDuration: `${0.55 + (i % 4) * 0.12}s`,
                          }}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-muted-foreground text-center">
                      <Mic className="w-11 h-11 mb-3 opacity-25" />
                      <p className="text-sm font-medium">
                        {uploadedFileName ? `Audio uploaded: ${uploadedFileName}` : "Click record to start speaking"}
                      </p>
                      <p className="text-xs opacity-70 mt-1">Or upload an MP3, WAV, M4A, or WebM voice memo</p>
                    </div>
                  )}
                </div>

                {/* Controls */}
                <div className="flex items-center justify-center gap-4 mb-6">
                  <button
                    type="button"
                    onClick={handleRecord}
                    disabled={isTranscribing}
                    aria-label={isRecording ? "Stop recording" : "Start recording"}
                    className={`w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-lg cursor-pointer disabled:opacity-50 ${
                      isRecording
                        ? "bg-red-500 hover:bg-red-600 text-white scale-110"
                        : "bg-blue-600 hover:bg-blue-700 text-white"
                    }`}
                  >
                    {isRecording ? <Square className="w-6 h-6 fill-current" /> : <Mic className="w-6 h-6" />}
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
                    onChange={handleAudioUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isRecording || isTranscribing}
                    className="px-4 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Audio</span>
                  </button>
                </div>

                {/* Editable Transcript */}
                <div className="flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-bold flex items-center gap-2">
                      Transcript
                      {transcript.trim() && (
                        <span className="text-xs font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                          Ready
                        </span>
                      )}
                    </h4>
                    {transcript.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          saveNoteToLibrary(transcript, lastDurationSec, uploadedFileName ? "upload" : "note", uploadedFileName || undefined);
                          toast.success("Saved transcript to Voice Note Library.");
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>Save Note</span>
                      </button>
                    )}
                  </div>
                  <div className="flex-1 border border-border/50 rounded-lg p-3 bg-background/50 min-h-[150px] flex">
                    <textarea
                      className="w-full min-h-[130px] bg-transparent resize-none focus:outline-none text-sm leading-relaxed"
                      placeholder="Speak into your mic, upload an audio file, or type your rough thoughts here..."
                      value={transcript}
                      onChange={(e) => setTranscript(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void runGeneratePost()}
                  disabled={!transcript.trim() || isGenerating || isTranscribing}
                  className="w-full mt-6 bg-primary text-primary-foreground py-3 rounded-lg font-bold hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/20 cursor-pointer"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" /> Generating Post...
                    </>
                  ) : (
                    <>
                      <Brain className="w-5 h-5" /> Apply Content DNA &amp; Generate Post
                    </>
                  )}
                </button>
              </div>

              {/* Generated Post Area */}
              <div className="bg-card border border-border/50 rounded-xl p-6 flex flex-col shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#5A54F9]" />
                    2. Review Post
                  </h3>
                  {post && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void runGeneratePost()}
                        disabled={isGenerating}
                        className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1.5 bg-muted/60 hover:bg-muted px-2.5 py-1.5 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? "animate-spin" : ""}`} />
                        <span>Retry</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="border border-border/50 rounded-xl p-6 bg-background/50 flex-1 flex flex-col relative min-h-[300px]">
                  {post ? (
                    <textarea
                      className="w-full flex-1 min-h-[260px] bg-transparent resize-none focus:outline-none text-sm leading-relaxed"
                      value={post}
                      onChange={(e) => {
                        setPost(e.target.value);
                        setDraftSaved(false);
                      }}
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-6 text-center">
                      <Sparkles className="w-12 h-12 mb-4 opacity-20" />
                      <p className="text-sm font-medium">Your generated post will appear here</p>
                      <p className="text-xs opacity-60 mt-1">
                        Formatted in your Brand Voice DNA for maximum engagement.
                      </p>
                    </div>
                  )}
                </div>

                {post && (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      disabled={isSavingDraft}
                      className="px-4 py-2.5 border border-border rounded-lg text-sm font-semibold hover:bg-muted transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isSavingDraft ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : draftSaved ? (
                        <BookmarkCheck className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                      <span>{draftSaved ? "Saved Draft" : "Save Draft"}</span>
                    </button>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleCopyPost}
                        className="px-5 py-2.5 border border-border rounded-lg text-sm font-bold hover:bg-muted transition-colors inline-flex items-center gap-2 cursor-pointer"
                      >
                        {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                        <span>{copied ? "Copied" : "Copy Text"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsScheduleOpen(true)}
                        className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors inline-flex items-center gap-2 shadow-md shadow-blue-500/20 cursor-pointer"
                      >
                        <Calendar className="w-4 h-4" />
                        <span>Schedule Post</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-card border border-border/50 rounded-xl p-6 flex-1 flex flex-col shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-bold text-lg">Voice Note Library</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Saved microphone captures and transcribed audio memos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("record")}
                  className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
                >
                  New Voice Note
                </button>
              </div>

              {voiceNotes.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <FileAudio className="w-10 h-10 mx-auto text-muted-foreground/30" />
                  <p className="text-sm font-medium text-muted-foreground">No saved voice notes yet.</p>
                  <p className="text-xs text-muted-foreground">
                    Record a quick idea or upload an audio file to populate your library.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {voiceNotes.map((note) => (
                    <div
                      key={note.id}
                      onClick={() => handleLoadNote(note, false)}
                      className="border border-border/50 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-500/50 transition-colors cursor-pointer bg-background/50"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0 mt-0.5">
                          <Play className="w-4 h-4 ml-0.5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm truncate">{note.title}</h4>
                          <p className="text-xs text-muted-foreground">
                            {note.source === "upload" ? `Audio Upload (${note.fileName || "file"})` : "Recorded Note"} •{" "}
                            {formatRelativeTime(note.createdAt)}
                            {note.durationSec > 0 ? ` • ${formatDuration(note.durationSec)}` : ""}
                          </p>
                          <p className="text-xs text-muted-foreground/80 line-clamp-1 mt-1">{note.transcript}</p>
                        </div>
                      </div>
                      <div
                        className="flex items-center gap-2 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleLoadNote(note, true)}
                          className="px-3 py-1.5 rounded-lg bg-blue-500/10 text-blue-600 text-xs font-bold hover:bg-blue-500/20 cursor-pointer"
                        >
                          Generate Post
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(note.id)}
                          aria-label={`Delete ${note.title}`}
                          className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />

      <GuidedScheduleModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        initialPlatform={targetPlatform}
        initialTitle={deriveTitle(post)}
        initialContent={post}
        initialStep={2}
      />
    </div>
  );
};

export default VoiceToPost;
