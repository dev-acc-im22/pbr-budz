import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { toast } from "sonner";
import {
  Users,
  Link2,
  Plus,
  Check,
  Copy,
  ExternalLink,
  Trash2,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Loader2,
  MessageSquare,
  X,
} from "lucide-react";
import { Post, subscribeToAllPosts } from "@/services/firebaseService";
import {
  ApprovalPortal,
  RolePermissionSpec,
  SocialPlatform,
  WorkspaceMember,
  WorkspaceRole,
  createApprovalPortal,
  deleteApprovalPortal,
  fetchApprovalPortals,
  fetchTeamState,
  getApprovalPortalUrl,
  inviteTeamMember,
  removeTeamMember,
  setActiveWorkspaceRole,
  subscribeToGrowthEvents,
  updateTeamMemberRole,
} from "@/services/growthService";

type TabKey = "approvals" | "team";

const VALID_PLATFORMS: SocialPlatform[] = ["linkedin", "x", "instagram", "youtube", "pinterest", "reddit"];

const TeamApprovals: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>("approvals");
  const [portals, setPortals] = useState<ApprovalPortal[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [activeRole, setActiveRole] = useState<WorkspaceRole>("admin");
  const [roleMatrix, setRoleMatrix] = useState<Record<WorkspaceRole, RolePermissionSpec> | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  // 3-step Create Client Approval Portal Wizard
  const [showPortalWizard, setShowPortalWizard] = useState(false);
  const [portalStep, setPortalStep] = useState<1 | 2 | 3>(1);
  const [portalTitle, setPortalTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [allowComments, setAllowComments] = useState(true);
  const [allowApprove, setAllowApprove] = useState(true);
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);
  const [isCreatingPortal, setIsCreatingPortal] = useState(false);
  const [createdPortal, setCreatedPortal] = useState<ApprovalPortal | null>(null);

  // Invite Teammate Modal
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>("writer");
  const [isInviting, setIsInviting] = useState(false);

  const loadData = async () => {
    try {
      const [portalRes, teamRes] = await Promise.all([fetchApprovalPortals(), fetchTeamState()]);
      setPortals(portalRes.portals);
      setMembers(teamRes.members);
      setActiveRole(teamRes.activeRole);
      setRoleMatrix(teamRes.roleMatrix);
    } catch (err) {
      console.error("Failed to load approvals & team:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsubPosts = subscribeToAllPosts((list) => setPosts(list));
    const unsubEvents = subscribeToGrowthEvents((evt) => {
      if (evt.type === "approval_updated" || evt.type === "team_updated") {
        loadData();
      }
    });
    return () => {
      unsubPosts();
      unsubEvents();
    };
  }, []);

  const selectablePosts = useMemo(() => {
    return posts.slice(0, 12);
  }, [posts]);

  const togglePostSelection = (id: string) => {
    setSelectedPostIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetPortalWizard = () => {
    setPortalStep(1);
    setPortalTitle("");
    setClientName("");
    setAllowComments(true);
    setAllowApprove(true);
    setSelectedPostIds([]);
    setCreatedPortal(null);
    setShowPortalWizard(false);
  };

  const handleCreatePortal = async () => {
    const picked = selectablePosts.filter((p) => p.id && selectedPostIds.includes(p.id));
    if (picked.length === 0) {
      toast.error("Select at least one post for the client to review.");
      return;
    }

    setIsCreatingPortal(true);
    try {
      const res = await createApprovalPortal({
        title: portalTitle.trim() || "Client Social Calendar Review",
        clientName: clientName.trim() || "Client Reviewer",
        allowComments,
        allowApprove,
        posts: picked.map((p, idx) => ({
          id: p.id || `post_${idx + 1}`,
          title: p.title || "Untitled Post",
          content: p.content,
          platform: VALID_PLATFORMS.includes(p.platform as SocialPlatform)
            ? (p.platform as SocialPlatform)
            : "linkedin",
          scheduledDate: p.scheduledDate ? new Date(p.scheduledDate).toISOString() : null,
        })),
      });
      setPortals(res.portals);
      setCreatedPortal(res.portal);
      setPortalStep(3);
      toast.success("1-click client approval link generated.");
    } catch (err) {
      toast.error((err as Error).message || "Could not create portal.");
    } finally {
      setIsCreatingPortal(false);
    }
  };

  const handleCopyLink = async (token: string) => {
    try {
      await navigator.clipboard.writeText(getApprovalPortalUrl(token));
      toast.success("Approval link copied — clients can open it without creating an account.");
    } catch {
      toast.error("Failed to copy link.");
    }
  };

  const handleDeletePortal = async (id: string) => {
    try {
      const res = await deleteApprovalPortal(id);
      setPortals(res.portals);
      toast.success("Approval portal removed.");
    } catch {
      toast.error("Could not delete portal.");
    }
  };

  const handleSwitchActiveRole = async (role: WorkspaceRole) => {
    try {
      const res = await setActiveWorkspaceRole(role);
      setActiveRole(res.activeRole);
      setMembers(res.members);
      toast.success(`Switched active workspace role to ${res.permissions.label}.`);
    } catch {
      toast.error("Failed to switch role.");
    }
  };

  const handleChangeMemberRole = async (memberId: string, role: WorkspaceRole) => {
    try {
      const res = await updateTeamMemberRole(memberId, role);
      setMembers(res.members);
      toast.success("Updated member permissions.");
    } catch {
      toast.error("Failed to update role.");
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      const res = await removeTeamMember(memberId);
      setMembers(res.members);
      toast.success("Member removed from workspace.");
    } catch {
      toast.error("Failed to remove member.");
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) {
      toast.error("Name and email are required.");
      return;
    }
    setIsInviting(true);
    try {
      const res = await inviteTeamMember({
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      setMembers(res.members);
      setInviteName("");
      setInviteEmail("");
      setShowInviteModal(false);
      toast.success(`Invited ${res.member.name} as ${inviteRole}.`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to invite member.");
    } finally {
      setIsInviting(false);
    }
  };

  const currentPermissions = roleMatrix ? roleMatrix[activeRole] : null;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full space-y-6">
        {/* Clean Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Link to="/apps" className="hover:text-foreground transition-colors">
                Apps
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-foreground font-medium">Team &amp; Client Approvals</span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Team Collaboration &amp; Client Approvals
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Share 1-click sign-off portals with clients (no login required) and manage Writer, Editor, and Publisher permissions.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab === "approvals" ? (
              <button
                type="button"
                onClick={() => setShowPortalWizard(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5A54F9] hover:bg-[#4943E6] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Approval Link</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowInviteModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5A54F9] hover:bg-[#4943E6] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Invite Member</span>
              </button>
            )}
          </div>
        </div>

        {/* Clean Tab Bar */}
        <div className="flex items-center gap-2 border-b border-border/80">
          <button
            type="button"
            onClick={() => setActiveTab("approvals")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "approvals"
                ? "border-[#5A54F9] text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Client Approval Portals ({portals.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("team")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "team"
                ? "border-[#5A54F9] text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Team &amp; Role Permissions ({members.length})
          </button>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center text-xs text-muted-foreground gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading collaboration workspace...</span>
          </div>
        ) : activeTab === "approvals" ? (
          <div className="space-y-4">
            {portals.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-foreground">No client approval portals yet</p>
                <p className="text-xs text-muted-foreground">
                  Bundle scheduled posts into a clean external preview link so clients can approve or comment without signing up.
                </p>
                <button
                  type="button"
                  onClick={() => setShowPortalWizard(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create First Approval Link</span>
                </button>
              </div>
            ) : (
              portals.map((portal) => {
                const approvedCount = portal.posts.filter((p) => p.reviewStatus === "approved").length;
                const changesCount = portal.posts.filter((p) => p.reviewStatus === "changes_requested").length;
                const pendingCount = portal.posts.length - approvedCount - changesCount;

                return (
                  <div
                    key={portal.id}
                    className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <h2 className="font-heading text-base font-bold text-foreground">
                          {portal.title}
                        </h2>
                        <div className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                          Client: <span className="text-foreground font-medium">{portal.clientName}</span> ·{" "}
                          {portal.posts.length} posts · {approvedCount} approved · {pendingCount} pending ·{" "}
                          {changesCount > 0 ? `${changesCount} edits requested · ` : ""}
                          {portal.comments.length} comments
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyLink(portal.token)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary hover:bg-muted text-xs font-semibold text-foreground whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link</span>
                        </button>
                        <Link
                          to={`/approve/${portal.token}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5A54F9] hover:bg-[#4943E6] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Portal</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeletePortal(portal.id)}
                          aria-label={`Delete ${portal.title}`}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Post review breakdown */}
                    <div className="pt-3 border-t border-border/60 divide-y divide-border/50">
                      {portal.posts.map((post) => (
                        <div key={post.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <div className="font-semibold text-foreground truncate">{post.title}</div>
                            <div className="text-[11px] text-muted-foreground capitalize mt-0.5">
                              {post.platform}
                            </div>
                          </div>
                          <span
                            className={`text-xs font-semibold shrink-0 ${
                              post.reviewStatus === "approved"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : post.reviewStatus === "changes_requested"
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-muted-foreground"
                            }`}
                          >
                            {post.reviewStatus === "approved"
                              ? "Approved"
                              : post.reviewStatus === "changes_requested"
                              ? "Changes Requested"
                              : "Awaiting Review"}
                          </span>
                        </div>
                      ))}
                    </div>

                    {portal.comments.length > 0 && (
                      <div className="pt-3 border-t border-border/60 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Latest Client Feedback</span>
                        </div>
                        {portal.comments.slice(-2).map((cmt) => (
                          <div key={cmt.id} className="text-xs text-foreground/90">
                            <span className="font-semibold">{cmt.authorName}:</span>{" "}
                            <span className="text-muted-foreground">{cmt.text}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* TAB 2: TEAM & ROLE PERMISSIONS */
          <div className="space-y-6">
            {/* Interactive Active Role Switcher */}
            <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Active Workspace Permission Mode
                  </span>
                  <h2 className="font-heading text-lg font-bold text-foreground mt-0.5">
                    Currently acting as: {currentPermissions?.label || activeRole}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {currentPermissions?.description} Switch roles below to test how Writers, Editors, and Publishers collaborate cleanly inside the Schedule flow.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                {(["admin", "publisher", "editor", "writer"] as WorkspaceRole[]).map((role) => {
                  const spec = roleMatrix?.[role];
                  const selected = activeRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => handleSwitchActiveRole(role)}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? "border-[#5A54F9] bg-[#5A54F9]/8"
                          : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">{spec?.label || role}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#5A54F9]" />}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-1">
                        {spec?.canPublishNow ? "Can publish live" : "Requires approval"}
                      </div>
                    </button>
                  );
                })}
              </div>

              {currentPermissions && (
                <div className="pt-3 border-t border-border/60 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  {[
                    { label: "Create Drafts", ok: currentPermissions.canDraft },
                    { label: "Edit Team Drafts", ok: currentPermissions.canEditOthers },
                    { label: "Approve Posts", ok: currentPermissions.canApprove },
                    { label: "Publish Live Now", ok: currentPermissions.canPublishNow },
                    { label: "Manage Team", ok: currentPermissions.canManageTeam },
                  ].map((perm) => (
                    <div key={perm.label} className="flex items-center gap-1.5">
                      <ShieldCheck
                        className={`w-3.5 h-3.5 shrink-0 ${
                          perm.ok ? "text-emerald-500" : "text-muted-foreground/40"
                        }`}
                      />
                      <span className={perm.ok ? "text-foreground font-medium" : "text-muted-foreground line-through"}>
                        {perm.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Workspace Members List */}
            <section className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <h3 className="text-sm font-bold text-foreground">Workspace Members</h3>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">{members.length} seats</span>
              </div>

              <div className="divide-y divide-border/60">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-foreground">{member.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {member.email} · {member.status === "active" ? "Active" : "Invited"}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={member.role}
                        aria-label={`Role for ${member.name}`}
                        onChange={(e) => handleChangeMemberRole(member.id, e.target.value as WorkspaceRole)}
                        className="px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-medium"
                      >
                        <option value="admin">Admin</option>
                        <option value="publisher">Publisher</option>
                        <option value="editor">Editor</option>
                        <option value="writer">Writer</option>
                      </select>

                      {member.id !== "member_owner" && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member.id)}
                          aria-label={`Remove ${member.name}`}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* 3-STEP CREATE APPROVAL PORTAL WIZARD */}
      {showPortalWizard && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-xl w-full p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <div className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                  Step {portalStep} of 3
                </div>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  {portalStep === 1 && "Client & Portal Details"}
                  {portalStep === 2 && "Select Posts for Review"}
                  {portalStep === 3 && "Share 1-Click Approval Link"}
                </h2>
              </div>
              <button
                type="button"
                onClick={resetPortalWizard}
                aria-label="Close portal wizard"
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {portalStep === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Batch / Campaign Name
                  </label>
                  <input
                    type="text"
                    value={portalTitle}
                    onChange={(e) => setPortalTitle(e.target.value)}
                    placeholder="e.g. November Week 3 LinkedIn & X Queue"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Client or Stakeholder Name
                  </label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g. Acme Cloud Marketing"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm"
                  />
                </div>
                <div className="flex flex-col gap-2 pt-1 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowApprove}
                      onChange={(e) => setAllowApprove(e.target.checked)}
                      className="rounded accent-[#5A54F9]"
                    />
                    <span>Allow client to Approve or Request Edits</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowComments}
                      onChange={(e) => setAllowComments(e.target.checked)}
                      className="rounded accent-[#5A54F9]"
                    />
                    <span>Allow inline feedback comments without signing in</span>
                  </label>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setPortalStep(2)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Next: Select Posts</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {portalStep === 2 && (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  Choose which drafts or scheduled posts to include in this client review link:
                </p>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {selectablePosts.map((post) => {
                    const id = post.id || "";
                    const checked = selectedPostIds.includes(id);
                    return (
                      <label
                        key={id}
                        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                          checked ? "border-[#5A54F9] bg-[#5A54F9]/6" : "border-border hover:bg-muted/40"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePostSelection(id)}
                          className="mt-0.5 rounded accent-[#5A54F9]"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">{post.title}</div>
                          <div className="text-[11px] text-muted-foreground capitalize mt-0.5">
                            {post.platform} · {post.status}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setPortalStep(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={isCreatingPortal || selectedPostIds.length === 0}
                    onClick={handleCreatePortal}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {isCreatingPortal ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5" />
                    )}
                    <span>Generate Approval Link ({selectedPostIds.length})</span>
                  </button>
                </div>
              </div>
            )}

            {portalStep === 3 && createdPortal && (
              <div className="space-y-4">
                <div className="rounded-xl bg-secondary/40 border border-border p-4 space-y-2">
                  <div className="text-xs font-semibold text-foreground">
                    Client Review URL Ready (No login needed)
                  </div>
                  <div className="text-xs font-mono text-foreground bg-background border border-border rounded-lg p-2.5 break-all">
                    {getApprovalPortalUrl(createdPortal.token)}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyLink(createdPortal.token)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-secondary hover:bg-muted text-xs font-semibold text-foreground cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </button>
                  <Link
                    to={`/approve/${createdPortal.token}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Client View</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* INVITE MEMBER MODAL */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleInviteMember}
            className="bg-card border border-border rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-heading text-lg font-bold text-foreground">Invite Team Member</h2>
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Full Name</label>
              <input
                type="text"
                required
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Jordan Taylor"
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Work Email</label>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="jordan@company.com"
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Workspace Role</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as WorkspaceRole)}
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-sm"
              >
                <option value="writer">Writer — Drafts only, requires review to publish</option>
                <option value="editor">Editor — Review &amp; approve drafts</option>
                <option value="publisher">Publisher — Full scheduling &amp; live publishing</option>
                <option value="admin">Admin — Full control &amp; team management</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isInviting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5A54F9] text-white text-xs font-semibold cursor-pointer"
              >
                {isInviting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>Send Invite</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default TeamApprovals;
