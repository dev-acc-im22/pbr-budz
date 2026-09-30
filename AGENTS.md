# BrandPilot - Agent Context & Guidelines

BrandPilot is an AI-powered multi-platform social media operating system for creators, founders, and marketing teams to write, remix, schedule, and analyze content across **LinkedIn, Instagram, X (Twitter), YouTube, Pinterest, and Reddit**.

---

## 1. Tech Stack & Architecture

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion + Lucide React.
- **Backend / Dev Server**: Express (`server.ts`) on **port 3000** (strict container constraint) with Vite middleware.
- **Database & Auth**: Firebase Firestore + Firebase Auth via `/src/services/firebaseService.ts`.
  - Database ID: `ai-studio-4756fd55-4fb8-4a9e-ad83-db8a1cd6ac44`
  - Collections: `posts` (scheduled, drafts, published), `profiles` (social accounts), `settings`.
- **AI Integration**: `@google/genai` via `/src/services/geminiService.ts` for caption/hook generation, carousels, video scripts, SEO titles/descriptions, and post repurposing.

---

## 2. Directory Structure & Key Files

- `/src/pages/tools/`:
  - `SchedulingCalendar.tsx`: Unified multi-channel content calendar with Day/Week/Month views, queue managers, and analytics.
  - `LinkedInAssistTool.tsx`: Post writer, carousel maker, persona modeling, and algorithm simulator.
  - `XAssistTool.tsx`: Thread builder, viral tweet remixer, hook analyzer, and scheduling hooks.
  - `InstaAssistTool.tsx`: Caption generator, hashtag optimizer, reel script ideas, and scheduling modal.
  - `YouTubeAssistTool.tsx`: Video script outline, timestamps/chapters, community posts, and thumbnail concept generators.
  - `PinterestAssistTool.tsx`: SEO title/description generator, board strategy, and pin scheduler.
  - `RedditAssistTool.tsx`: High-karma case studies, AMA blueprints, anti-self-promotion guides, and markdown scheduling.
  - `CarouselMaker.tsx`, `ContentRepurposing.tsx`, `VoiceToPost.tsx`.
- `/src/components/scheduling/`:
  - `GuidedScheduleModal.tsx`: Standardized 4-step scheduling flow (Platform Selection -> Date -> Post/Assist Content -> Time Preset / Auto-Publish).
  - `ConnectedChannelsBar.tsx`: Visual channel status bar for onboarding and quick-action scheduling.
- `/src/services/`:
  - `firebaseService.ts`: Firestore CRUD operations (`savePost`, `getScheduledPosts`, `updatePostStatus`, `deletePost`).
  - `linkedinProfileService.ts`: Manages connected social accounts and mock connection profiles.
  - `geminiService.ts`: Server/client Gemini prompts and generation pipelines.

---

## 3. Standard Patterns & Rules

1. **Guided Scheduling Workflow**:
   - Any Assist tool producing text or media must allow direct scheduling using `<GuidedScheduleModal>` with `initialPlatform`, `initialTitle`, and `initialContent`.
   - Posts scheduled or saved as drafts use `savePost({ title, content, platform, status: "draft" | "scheduled", scheduledTime, tags })`.
2. **Social Platforms**:
   - Supported platform IDs: `'linkedin' | 'twitter' | 'instagram' | 'youtube' | 'pinterest' | 'reddit'`.
   - Each platform retains its designated brand identity (colors, icons, format guidelines).
3. **Container & Environment**:
   - **Port**: Always listen on `0.0.0.0:3000`. Never change the port.
   - **API Keys**: Gemini API calls are managed server-side or via standard client SDK integration without custom API key forms.
4. **Design Consistency**:
   - Tailwind CSS utility classes; high-contrast readable text, subtle border accents (`border-border/60`), and dark/light mode compatibility.
   - Icons strictly from `lucide-react`.
