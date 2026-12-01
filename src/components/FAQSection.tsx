import { useState } from "react";
import { ChevronDown, HelpCircle, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";

const faqs = [
  {
    q: "How does BrandPilot sound like me instead of a robot?",
    a: "You simply paste a few examples of your past posts or articles. BrandPilot analyzes how you speak, your favorite words, how short or long your sentences are, and your point of view. When it writes new posts, it uses your exact style so nobody can tell an AI helped you.",
  },
  {
    q: "How much time and money will I actually save?",
    a: "Most creators save between 15 to 20 hours every week because they no longer spend hours brainstorming, writing drafts from scratch, or re-formatting for 5 different apps. Financially, you save $2,000 to $4,500 every month by not having to hire expensive freelance copywriters, scriptwriters, or multiple software tools.",
  },
  {
    q: "Do I need to be a professional writer or prompt engineer?",
    a: "Not at all! You simply enter a quick topic idea or paste a link. BrandPilot does all the heavy lifting in the background and gives you ready-to-publish posts in seconds.",
  },
  {
    q: "Can I connect and manage YouTube, X, LinkedIn, Instagram, and Pinterest together?",
    a: "Yes! All 5 major platforms are built right into your dashboard. You can create content for each specific platform or take 1 idea and automatically turn it into 5 platform-ready formats with one click.",
  },
  {
    q: "Is there a free trial?",
    a: "Yes, you get a full 14-day free trial on all plans with zero commitment. You can test all the tools and create as much content as you like.",
  },
  {
    q: "Can I cancel whenever I want?",
    a: "Yes, you can cancel in one click right inside your account settings at any time. There are no long contracts or hidden fees.",
  },
];

const FAQSection = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="py-16 bg-gradient-to-r from-[#2D1B4E] via-[#170D2B] to-[#050608]">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* LIGHT GRAY CONTAINER */}
        <div className="bg-[#ECEFF3] dark:bg-slate-900/60 rounded-3xl p-8 sm:p-12 border border-slate-200/90 dark:border-slate-800 shadow-xl">
          <div className="text-center mb-12 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5A54F9]/10 text-[#5A54F9] text-xs font-bold uppercase tracking-wider mb-4 border border-[#5A54F9]/20">
              <HelpCircle className="w-3.5 h-3.5" />
              Common Questions
            </div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl md:text-5xl mb-4 text-slate-900 dark:text-white tracking-tight">
              Frequently Asked <span className="text-[#5A54F9]">Questions</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed">
              Everything you need to know about saving time and growing your audience with BrandPilot.
            </p>
          </div>

          {/* FAQ Accordion */}
          <div className="space-y-3.5 mb-10">
            {faqs.map((faq, i) => {
              const isOpen = openIndex === i;
              return (
                <div
                  key={faq.q}
                  className={`rounded-2xl transition-all duration-200 overflow-hidden bg-white dark:bg-slate-950 border ${
                    isOpen
                      ? "border-[#5A54F9]/50 shadow-md shadow-[#5A54F9]/5"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <button
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    className="w-full flex items-center justify-between p-5 text-left"
                  >
                    <span className="font-heading font-bold text-sm sm:text-base text-slate-900 dark:text-white pr-4">
                      {faq.q}
                    </span>
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 ${
                        isOpen
                          ? "bg-[#5A54F9] text-white rotate-180"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                      }`}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </div>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1 border-t border-slate-100 dark:border-slate-800">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Help Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-left">
              <div className="w-10 h-10 rounded-xl bg-[#5A54F9]/10 text-[#5A54F9] flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <div className="font-heading font-bold text-sm text-slate-900 dark:text-white">Still have a question?</div>
                <div className="text-xs text-slate-500">We're here to help you anytime.</div>
              </div>
            </div>
            <Link
              to="/contact"
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-xs border border-slate-200 dark:border-slate-700 transition-colors shrink-0"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
