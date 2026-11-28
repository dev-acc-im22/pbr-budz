import { useState, useEffect } from "react";
import { X, Calendar, Clock, Sparkles, Loader2, MessageSquare, Bold, Italic, Check } from "lucide-react";
import { savePost } from "@/services/firebaseService";
import { generatePostContent } from "@/services/geminiService";
import { getConnectedProfiles, getActiveProfile } from "@/services/linkedinProfileService";
import { LinkedInProfile } from "@/types/linkedin";
import { useToast } from "@/components/ui/use-toast";
import { toUnicodeBold, toUnicodeItalic } from "@/utils/linkedinFormatters";

interface NewPostModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDate?: Date | null;
  initialHour?: number;
}

const NewPostModal = ({ isOpen, onClose, initialDate, initialHour }: NewPostModalProps) => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [platform, setPlatform] = useState<'linkedin' | 'youtube' | 'instagram' | 'x'>('linkedin');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // LinkedIn enhancements
  const [profiles, setProfiles] = useState<LinkedInProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<LinkedInProfile | null>(null);
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledDateTime, setScheduledDateTime] = useState("");

  const { toast } = useToast();

  const formatDateTimeLocal = (date: Date) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  useEffect(() => {
    if (isOpen) {
      const list = getConnectedProfiles();
      setProfiles(list);
      setSelectedProfile(getActiveProfile());

      if (initialDate) {
        setIsScheduled(true);
        const d = new Date(initialDate);
        if (typeof initialHour === 'number') {
          d.setHours(initialHour, 0, 0, 0);
        }
        setScheduledDateTime(formatDateTimeLocal(d));
      } else {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setHours(8, 15, 0, 0);
        setScheduledDateTime(formatDateTimeLocal(d));
      }
    }
  }, [isOpen, initialDate, initialHour]);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!title) return;
    setIsGenerating(true);
    try {
      const generated = await generatePostContent(title, platform);
      setContent(generated);
      toast({ title: "Generated!", description: "Content draft ready." });
    } catch (error) {
      console.error("Failed to generate post:", error);
      toast({ title: "Error", description: "Failed to generate post.", variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyBold = () => {
    const textarea = document.getElementById("new-post-content-area") as HTMLTextAreaElement;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === end) return;
    const selectedText = content.slice(start, end);
    const transformed = toUnicodeBold(selectedText);
    setContent(content.slice(0, start) + transformed + content.slice(end));
  };

  const handleApplyItalic = () => {
    const textarea = document.getElementById("new-post-content-area") as HTMLTextAreaElement;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === end) return;
    const selectedText = content.slice(start, end);
    const transformed = toUnicodeItalic(selectedText);
    setContent(content.slice(0, start) + transformed + content.slice(end));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      toast({ title: "Content Required", description: "Please enter post content.", variant: "destructive" });
      return;
    }

    setIsSaving(true);
    try {
      const parsedDate = isScheduled && scheduledDateTime ? new Date(scheduledDateTime) : null;
      if (isScheduled && (!parsedDate || Number.isNaN(parsedDate.getTime()))) {
        toast({ title: "Invalid Date", description: "Please choose a valid schedule date and time.", variant: "destructive" });
        setIsSaving(false);
        return;
      }
      const scheduledDateObj = parsedDate;
      const status = scheduledDateObj ? 'scheduled' : 'draft';

      await savePost({
        title: title.trim() || content.split("\n")[0].slice(0, 50) || "New Post",
        content,
        platform,
        status,
        scheduledDate: scheduledDateObj,
        profileName: platform === 'linkedin' ? selectedProfile?.name : undefined,
        profileHeadline: platform === 'linkedin' ? selectedProfile?.headline : undefined,
        profileAvatar: platform === 'linkedin' ? selectedProfile?.avatarUrl : undefined,
        profileHandle: platform === 'linkedin' ? selectedProfile?.handle : undefined,
      });

      toast({ 
        title: isScheduled ? "Post Scheduled!" : "Draft Saved!", 
        description: isScheduled ? "Synced directly to your Content Calendar." : "Stored in your drafts queue." 
      });

      setTitle("");
      setContent("");
      onClose();
    } catch (error) {
      console.error("Failed to save post:", error);
      toast({ title: "Error", description: "Failed to save post.", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 md:p-8 relative max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0a66c2] text-white flex items-center justify-center font-bold">
              +
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Create & Schedule Post</h3>
              <p className="text-xs text-slate-500">Plan and schedule content across your connected channels</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">Target Platform</label>
              <select 
                value={platform} 
                onChange={(e) => setPlatform(e.target.value as 'linkedin' | 'youtube' | 'instagram' | 'x')}
                className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-bold bg-slate-50 text-slate-900 outline-none focus:ring-2 focus:ring-[#0a66c2]/30"
              >
                <option value="linkedin">LinkedIn</option>
                <option value="youtube">YouTube</option>
                <option value="x">X (Twitter)</option>
                <option value="instagram">Instagram</option>
              </select>
            </div>

            {platform === 'linkedin' && (
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">LinkedIn Profile</label>
                <select
                  value={selectedProfile?.id || ""}
                  onChange={(e) => {
                    const found = profiles.find((p) => p.id === e.target.value);
                    if (found) setSelectedProfile(found);
                  }}
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-bold bg-slate-50 text-slate-900 outline-none focus:ring-2 focus:ring-[#0a66c2]/30"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.isCompanyPage ? "(Company Page)" : "(Personal)"}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 mb-1.5 block">Topic / Title</label>
            <input 
              type="text" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-slate-200 rounded-xl p-3 text-xs bg-slate-50 text-slate-900 outline-none focus:ring-2 focus:ring-[#0a66c2]/30"
              placeholder="e.g. 5 Growth tactics that 10x'd our client pipeline..."
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-bold text-slate-700 block">Post Body</label>
              <div className="flex items-center gap-2">
                {platform === 'linkedin' && (
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg mr-2">
                    <button
                      type="button"
                      onClick={handleApplyBold}
                      className="p-1 hover:bg-white rounded text-slate-700"
                      title="Bold selection"
                    >
                      <Bold className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyItalic}
                      className="p-1 hover:bg-white rounded text-slate-700"
                      title="Italic selection"
                    >
                      <Italic className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <button 
                  type="button"
                  onClick={handleGenerate}
                  disabled={!title || isGenerating}
                  className="text-xs text-[#0a66c2] hover:text-[#004182] font-bold flex items-center gap-1.5 bg-[#0a66c2]/10 px-2.5 py-1 rounded-lg transition-colors disabled:opacity-50"
                >
                  {isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  Generate with AI
                </button>
              </div>
            </div>
            <textarea 
              id="new-post-content-area"
              value={content} 
              onChange={(e) => setContent(e.target.value)}
              className="w-full border border-slate-200 rounded-2xl p-3.5 text-xs bg-slate-50 text-slate-900 min-h-[140px] resize-none outline-none focus:ring-2 focus:ring-[#0a66c2]/30 font-sans"
              placeholder="Write your post here or use AI Generate..."
              required
            />
          </div>

          {/* Schedule Toggle & Picker */}
          <div className="border border-slate-200 rounded-2xl p-3.5 bg-slate-50 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer">
                <Calendar className="w-3.5 h-3.5 text-[#0a66c2]" />
                <span>Schedule for Content Calendar</span>
              </label>
              <input
                type="checkbox"
                checked={isScheduled}
                onChange={(e) => setIsScheduled(e.target.checked)}
                className="rounded text-[#0a66c2]"
              />
            </div>

            {isScheduled && (
              <div>
                <input
                  type="datetime-local"
                  value={scheduledDateTime}
                  onChange={(e) => setScheduledDateTime(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-[#0a66c2]/30"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button 
              type="button" 
              onClick={onClose}
              className="px-5 py-2.5 border border-slate-200 rounded-xl font-bold text-xs hover:bg-slate-50 text-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={isSaving || !content.trim()}
              className="px-6 py-2.5 bg-[#0a66c2] text-white rounded-xl font-bold text-xs hover:bg-[#004182] transition-all flex items-center gap-2 shadow-md shadow-[#0a66c2]/20 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              {isScheduled ? "Confirm & Schedule" : "Save as Draft"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewPostModal;
