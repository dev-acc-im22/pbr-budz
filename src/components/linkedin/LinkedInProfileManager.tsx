import React, { useState, useEffect } from "react";
import { 
  User, Building2, Plus, Sparkles, Check, Link as LinkIcon, 
  RefreshCw, Globe, MapPin, Users, Edit3, Trash2, CheckCircle2, Sliders, ShieldCheck,
  PenTool, ArrowRight
} from "lucide-react";
import { LinkedInProfile } from "@/types/linkedin";
import { 
  getConnectedProfiles, saveProfiles, getActiveProfile, 
  setActiveProfile, addOrUpdateProfile, deleteProfile 
} from "@/services/linkedinProfileService";
import { generatePersonaFromLinkedIn } from "@/services/geminiService";
import { useToast } from "@/components/ui/use-toast";

interface LinkedInProfileManagerProps {
  onProfileChange?: (profile: LinkedInProfile) => void;
  onExploreWriter?: () => void;
  onPersonaGenerated?: (persona: string) => void;
}

export const LinkedInProfileManager: React.FC<LinkedInProfileManagerProps> = ({ 
  onProfileChange,
  onExploreWriter,
  onPersonaGenerated
}) => {
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<LinkedInProfile[]>([]);
  const [activeProf, setActiveProf] = useState<LinkedInProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<LinkedInProfile>>({
    name: "",
    headline: "",
    handle: "",
    avatarUrl: "",
    isCompanyPage: false,
    companyName: "",
    followerCount: "",
    location: "",
    aboutBio: "",
    personaVoice: "",
    tone: "Thought Leader",
  });

  const loadData = () => {
    const list = getConnectedProfiles();
    setProfiles(list);
    const active = getActiveProfile();
    setActiveProf(active);
    if (onProfileChange && active) {
      onProfileChange(active);
    }
  };

  useEffect(() => {
    loadData();

    const handleUpdate = () => {
      loadData();
    };

    window.addEventListener("brandpilot_profiles_updated", handleUpdate);
    return () => window.removeEventListener("brandpilot_profiles_updated", handleUpdate);
  }, []);

  const handleSelectProfile = (p: LinkedInProfile) => {
    setActiveProfile(p.id);
    setActiveProf(p);
    if (onProfileChange) {
      onProfileChange(p);
    }
    toast({
      title: "Profile Switched",
      description: `Active publishing profile set to ${p.name}.`,
    });
  };

  const handleExploreWriter = () => {
    if (onExploreWriter) {
      onExploreWriter();
      return;
    }

    // Attempt to activate writer tab via DOM selector
    const writerBtn = document.querySelector('[data-tab="writer"]') as HTMLButtonElement | null;
    if (writerBtn) {
      writerBtn.click();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Default navigation if standalone
    window.location.href = "/linkedin-assist";
  };

  const handleOpenEdit = (p: LinkedInProfile) => {
    setFormData(p);
    setIsEditing(true);
    setIsAddingNew(false);
  };

  const handleOpenAdd = () => {
    setFormData({
      id: 'profile_' + Date.now(),
      name: "",
      headline: "",
      handle: "https://linkedin.com/in/",
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=250&auto=format&fit=crop&q=80",
      isCompanyPage: false,
      companyName: "",
      followerCount: "5,000+ followers",
      location: "San Francisco, CA",
      aboutBio: "",
      personaVoice: "",
      tone: "Thought Leader",
      isConnected: true,
      lastSynced: "Just now",
    });
    setIsAddingNew(true);
    setIsEditing(true);
  };

  const handleAnalyzePersona = async () => {
    if (!formData.handle && !formData.name) {
      toast({
        title: "Input required",
        description: "Please enter your LinkedIn handle or name to analyze.",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    try {
      const bioText = formData.aboutBio ? `Bio: ${formData.aboutBio}. Title: ${formData.headline}` : (formData.handle || formData.name || '');
      const persona = await generatePersonaFromLinkedIn(bioText);
      setFormData((prev) => ({
        ...prev,
        personaVoice: persona,
      }));
      toast({
        title: "Persona Generated!",
        description: "AI analyzed your LinkedIn style & voice persona.",
      });
    } catch (e) {
      toast({
        title: "Analysis notice",
        description: "Set a default high-converting thought leadership voice.",
      });
      setFormData((prev) => ({
        ...prev,
        personaVoice: "Authoritative yet approachable thought leadership. Focuses on authentic learnings, practical frameworks, and data-backed milestones.",
      }));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) {
      toast({ title: "Name is required", variant: "destructive" });
      return;
    }

    const updatedProfile: LinkedInProfile = {
      id: formData.id || 'profile_' + Date.now(),
      name: formData.name,
      headline: formData.headline || "LinkedIn Creator & Thought Leader",
      handle: formData.handle || `https://linkedin.com/in/${formData.name.toLowerCase().replace(/\s+/g, '-')}`,
      avatarUrl: formData.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80",
      isCompanyPage: !!formData.isCompanyPage,
      companyName: formData.companyName,
      followerCount: formData.followerCount || "10,000 followers",
      location: formData.location || "United States",
      aboutBio: formData.aboutBio || "",
      personaVoice: formData.personaVoice || "Direct, actionable, value-packed insights with clean readability.",
      tone: formData.tone || "Thought Leader",
      isConnected: true,
      lastSynced: "Just now",
    };

    addOrUpdateProfile(updatedProfile);
    setIsEditing(false);
    setIsAddingNew(false);
    toast({
      title: isAddingNew ? "Profile Connected!" : "Profile Updated!",
      description: `${updatedProfile.name} is ready for AI post generation and scheduling.`,
    });
  };

  const handleDeleteProfile = (id: string, name: string) => {
    if (profiles.length <= 1) {
      toast({
        title: "Cannot delete",
        description: "You must have at least one connected LinkedIn profile.",
        variant: "destructive",
      });
      return;
    }
    deleteProfile(id);
    toast({
      title: "Profile Removed",
      description: `${name} has been disconnected.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Profile Switcher Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0a66c2]" />
              Connected LinkedIn Accounts
            </h3>
            <p className="text-xs text-slate-500">
              Select which profile to post as or manage AI voice personas.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {profiles.map((p) => {
              const isSelected = activeProf?.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => handleSelectProfile(p)}
                  className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                    isSelected
                      ? "bg-[#0a66c2]/10 border-[#0a66c2] text-[#0a66c2] ring-2 ring-[#0a66c2]/20"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <img
                    src={p.avatarUrl}
                    alt={p.name}
                    className="w-5 h-5 rounded-full object-cover border border-slate-200"
                    referrerPolicy="no-referrer"
                  />
                  <span className="truncate max-w-[130px]">{p.name}</span>
                  {p.isCompanyPage ? (
                    <span className="bg-slate-200 text-slate-700 text-[9px] px-1 rounded uppercase font-bold">Page</span>
                  ) : null}
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-[#0a66c2]" />}
                </button>
              );
            })}

            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-slate-300 text-slate-600 hover:text-[#0a66c2] hover:border-[#0a66c2] text-xs font-semibold bg-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Connect Account</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Profile Card */}
      {activeProf && (
        <div className="rounded-[2rem] bg-gradient-to-br from-[#0a66c2] to-[#004182] p-2 md:p-3 shadow-xl">
          <div className="rounded-[1.5rem] bg-white p-6 md:p-8">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-slate-100">
              <div className="flex items-start gap-4">
                <div className="relative">
                  <img
                    src={activeProf.avatarUrl}
                    alt={activeProf.name}
                    className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-md"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute -bottom-1 -right-1 bg-[#0a66c2] text-white p-1 rounded-full border-2 border-white">
                    {activeProf.isCompanyPage ? (
                      <Building2 className="w-3.5 h-3.5" />
                    ) : (
                      <User className="w-3.5 h-3.5" />
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-bold text-slate-900">{activeProf.name}</h2>
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-xs font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      Synced
                    </span>
                    {activeProf.id === 'profile_personal_1' && (
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 text-[11px] font-semibold px-2 py-0.5 rounded-full border border-amber-200">
                        Demo Profile
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 font-medium max-w-xl line-clamp-2">
                    {activeProf.headline}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-slate-500 pt-1 flex-wrap">
                    <span className="flex items-center gap-1">
                      <LinkIcon className="w-3.5 h-3.5 text-[#0a66c2]" />
                      <a
                        href={activeProf.handle.startsWith("http") ? activeProf.handle : `https://${activeProf.handle}`}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline text-[#0a66c2] font-medium"
                      >
                        {activeProf.handle.replace(/https?:\/\/(www\.)?linkedin\.com\/(in|company)\//, '@')}
                      </a>
                    </span>
                    {activeProf.followerCount && (
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {activeProf.followerCount}
                      </span>
                    )}
                    {activeProf.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {activeProf.location}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenEdit(activeProf)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Profile
                </button>
                {profiles.length > 1 && (
                  <button
                    onClick={() => handleDeleteProfile(activeProf.id, activeProf.name)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                    title="Disconnect"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* AI Persona Section */}
            <div className="mt-6 pt-2">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0a66c2]" />
                  <h4 className="text-sm font-bold text-slate-900">Custom AI Voice & Writing Persona</h4>
                  <span className="bg-[#0a66c2]/10 text-[#0a66c2] text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {activeProf.tone || "Thought Leader"}
                  </span>
                </div>
                <button
                  onClick={() => handleOpenEdit(activeProf)}
                  className="text-xs text-[#0a66c2] hover:underline font-bold"
                >
                  Fine-tune Persona
                </button>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                <p className="text-xs text-slate-700 leading-relaxed">
                  {activeProf.personaVoice || "Custom voice configured to write authentically in your tone, matching your career experiences and audience focus."}
                </p>
                {activeProf.aboutBio && (
                  <div className="mt-3 pt-3 border-t border-slate-200/60 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">Bio Context: </span>
                    {activeProf.aboutBio}
                  </div>
                )}
              </div>

              {/* Action Button beneath this section */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Sparkles className="w-3.5 h-3.5 text-[#0a66c2]" />
                  <span>Persona synced & ready for content generation.</span>
                </div>
                <button
                  id="explore-linkedin-ai-post-writer-btn"
                  type="button"
                  onClick={handleExploreWriter}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0a66c2] hover:bg-[#004182] active:scale-[0.98] text-white font-bold text-xs shadow-md shadow-[#0a66c2]/20 hover:shadow-lg hover:shadow-[#0a66c2]/30 transition-all group shrink-0"
                >
                  <PenTool className="w-3.5 h-3.5 group-hover:rotate-12 transition-transform" />
                  <span>Explore AI Post Writer for LinkedIn</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile Edit / Connect Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 md:p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 mb-6 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {isAddingNew ? "Connect LinkedIn Profile" : "Edit Profile & AI Voice"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure your real profile details and customized writing voice.
                </p>
              </div>
              <button
                onClick={() => setIsEditing(false)}
                className="text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="profileType"
                    checked={!formData.isCompanyPage}
                    onChange={() => setFormData({ ...formData, isCompanyPage: false })}
                    className="text-[#0a66c2]"
                  />
                  <span className="text-xs font-bold text-slate-800">Personal Profile</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="profileType"
                    checked={!!formData.isCompanyPage}
                    onChange={() => setFormData({ ...formData, isCompanyPage: true })}
                    className="text-[#0a66c2]"
                  />
                  <span className="text-xs font-bold text-slate-800">Company / Brand Page</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                    Full Name / Page Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name || ""}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Sarah Jenkins"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#0a66c2]/40 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                    LinkedIn Handle or Vanity URL
                  </label>
                  <input
                    type="text"
                    value={formData.handle || ""}
                    onChange={(e) => setFormData({ ...formData, handle: e.target.value })}
                    placeholder="e.g. linkedin.com/in/sarahjenkins"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#0a66c2]/40 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                  Professional Headline / Title
                </label>
                <input
                  type="text"
                  value={formData.headline || ""}
                  onChange={(e) => setFormData({ ...formData, headline: e.target.value })}
                  placeholder="e.g. Founder @ AI Studio | Building B2B Systems | 20k+ Audience"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#0a66c2]/40 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                    Avatar Image URL
                  </label>
                  <input
                    type="url"
                    value={formData.avatarUrl || ""}
                    onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#0a66c2]/40 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                    Followers Count
                  </label>
                  <input
                    type="text"
                    value={formData.followerCount || ""}
                    onChange={(e) => setFormData({ ...formData, followerCount: e.target.value })}
                    placeholder="e.g. 15,200 followers"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#0a66c2]/40 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                    Tone Archetype
                  </label>
                  <select
                    value={formData.tone || "Thought Leader"}
                    onChange={(e) => setFormData({ ...formData, tone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#0a66c2]/40 outline-none"
                  >
                    <option value="Thought Leader">Thought Leader</option>
                    <option value="Conversational & Storytelling">Conversational & Storytelling</option>
                    <option value="Direct & Data-Driven">Direct & Data-Driven</option>
                    <option value="Founder & Building in Public">Founder & Building in Public</option>
                    <option value="Bold & Contrarian">Bold & Contrarian</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                  Bio / About Summary Context
                </label>
                <textarea
                  value={formData.aboutBio || ""}
                  onChange={(e) => setFormData({ ...formData, aboutBio: e.target.value })}
                  placeholder="Paste your LinkedIn 'About' section or key accomplishments here..."
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#0a66c2]/40 outline-none"
                />
              </div>

              {/* AI Persona Builder */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#0a66c2]" />
                    AI Writing Style & Persona Instructions
                  </label>
                  <button
                    type="button"
                    onClick={handleAnalyzePersona}
                    disabled={isAnalyzing}
                    className="text-[11px] font-bold text-[#0a66c2] hover:text-[#004182] flex items-center gap-1 bg-[#0a66c2]/10 px-2.5 py-1 rounded-lg transition-colors"
                  >
                    <RefreshCw className={`w-3 h-3 ${isAnalyzing ? 'animate-spin' : ''}`} />
                    {isAnalyzing ? "Analyzing..." : "Auto-Generate Persona"}
                  </button>
                </div>
                <textarea
                  value={formData.personaVoice || ""}
                  onChange={(e) => setFormData({ ...formData, personaVoice: e.target.value })}
                  placeholder="Describe your writing voice, structural preferences (e.g. punchy 1-line hooks, no fluff, bullet points), and audience..."
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#0a66c2]/40 outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#0a66c2] hover:bg-[#004182] text-white text-xs font-bold transition-all shadow-md shadow-[#0a66c2]/20"
                >
                  {isAddingNew ? "Connect Profile" : "Save Profile"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
