import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { Youtube, Twitter, Linkedin, Instagram, Pin, Sparkles, Heart, CreditCard, BookOpen } from "lucide-react";

interface FooterProps {
  forceDark?: boolean;
}

const Footer = ({ forceDark = false }: FooterProps) => {
  const footerBg = forceDark
    ? "dark border-t border-white/10 bg-neutral-950 text-zinc-100"
    : "border-t border-border/60 bg-secondary/30";
  const headingText = forceDark ? "text-white" : "text-foreground";
  const bodyText = forceDark ? "text-zinc-300" : "text-muted-foreground";
  const mutedText = forceDark ? "text-zinc-400" : "text-muted-foreground";
  const linkHover = forceDark ? "hover:text-indigo-300" : "hover:text-[#5A54F9]";
  const socialBtnClass = forceDark
    ? "w-8 h-8 rounded-lg bg-zinc-900 border border-white/15 flex items-center justify-center text-zinc-300"
    : "w-8 h-8 rounded-lg glass flex items-center justify-center text-muted-foreground";
  const accentColor = forceDark ? "text-indigo-400" : "text-[#5A54F9]";
  const dividerBorder = forceDark ? "border-white/10" : "border-border/60";
  const dotColor = forceDark ? "text-zinc-600" : "text-border";

  return (
    <footer className={`${footerBg} pt-16 pb-12 relative overflow-hidden`}>
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-14">
          {/* Brand Col */}
          <div className="col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <Logo className="h-8 w-8" />
              <span className={`font-heading font-black text-xl ${headingText}`}>
                BrandPilot <span className={accentColor}>AI</span>
              </span>
            </Link>
            <p className={`text-xs sm:text-sm ${bodyText} max-w-sm leading-relaxed`}>
              The next-generation personal branding operating system. Craft platform-native content, master your authentic voice, and automate multi-channel audience growth.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <Link to="/youtube-assist" className={`${socialBtnClass} hover:text-red-400 hover:border-red-500/50 transition-colors`}>
                <Youtube className="w-4 h-4" />
              </Link>
              <Link to="/x-assist" className={`${socialBtnClass} hover:text-sky-400 hover:border-sky-500/50 transition-colors`}>
                <Twitter className="w-4 h-4" />
              </Link>
              <Link to="/linkedin-assist" className={`${socialBtnClass} hover:text-blue-400 hover:border-blue-500/50 transition-colors`}>
                <Linkedin className="w-4 h-4" />
              </Link>
              <Link to="/instagram-assist" className={`${socialBtnClass} hover:text-pink-400 hover:border-pink-500/50 transition-colors`}>
                <Instagram className="w-4 h-4" />
              </Link>
              <Link to="/pinterest-assist" className={`${socialBtnClass} hover:text-red-400 hover:border-red-600/50 transition-colors`}>
                <Pin className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Platform Engines */}
          <div>
            <h4 className={`font-heading font-bold text-xs uppercase tracking-wider ${headingText} mb-4`}>
              Assist Engines
            </h4>
            <ul className={`space-y-2.5 text-xs ${bodyText}`}>
              <li><Link to="/youtube-assist" className={`${linkHover} transition-colors`}>YouTube Assist</Link></li>
              <li><Link to="/x-assist" className={`${linkHover} transition-colors`}>xAssist (Twitter)</Link></li>
              <li><Link to="/linkedin-assist" className={`${linkHover} transition-colors`}>LinkedIn Assist</Link></li>
              <li><Link to="/instagram-assist" className={`${linkHover} transition-colors`}>Instagram Assist</Link></li>
              <li><Link to="/pinterest-assist" className={`${linkHover} transition-colors`}>Pinterest Assist</Link></li>
            </ul>
          </div>

          {/* Tools & Features */}
          <div>
            <h4 className={`font-heading font-bold text-xs uppercase tracking-wider ${headingText} mb-4`}>
              Creator Tools
            </h4>
            <ul className={`space-y-2.5 text-xs ${bodyText}`}>
              <li><Link to="/schedule" className={`${linkHover} transition-colors`}>Schedule Content</Link></li>
              <li><Link to="/tools/scheduling-calendar" className={`${linkHover} transition-colors`}>Content Calendar</Link></li>
              <li>
                <Link to="/docs" className={`inline-flex items-center gap-1.5 font-medium ${headingText} ${linkHover} transition-colors`}>
                  <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                  <span>Docs & Guides</span>
                </Link>
              </li>
              <li><Link to="/tools/carousel-maker" className={`${linkHover} transition-colors`}>Carousel Studio</Link></li>
              <li><Link to="/tools/content-management" className={`${linkHover} transition-colors`}>Asset Manager</Link></li>
            </ul>
          </div>

          {/* Company & Support */}
          <div>
            <h4 className={`font-heading font-bold text-xs uppercase tracking-wider ${headingText} mb-4`}>
              Plans & Company
            </h4>
            <ul className={`space-y-2.5 text-xs ${bodyText}`}>
              <li>
                <Link to="/pricing" className={`inline-flex items-center gap-1.5 font-semibold ${headingText} ${linkHover} transition-colors`}>
                  <CreditCard className={`w-3.5 h-3.5 ${accentColor}`} />
                  <span>Pricing & Plans</span>
                </Link>
              </li>
              <li><Link to="/about" className={`${linkHover} transition-colors`}>About Us</Link></li>
              <li><Link to="/blog" className={`${linkHover} transition-colors`}>Creator Playbooks</Link></li>
              <li><Link to="/contact" className={`${linkHover} transition-colors`}>Contact Support</Link></li>
              <li><Link to="/privacy" className={`${linkHover} transition-colors`}>Privacy Policy</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className={`border-t ${dividerBorder} pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs ${mutedText}`}>
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
            <span>© {new Date().getFullYear()} BrandPilot AI.</span>
            <span className={dotColor}>·</span>
            <Link to="/pricing" className={`${linkHover} transition-colors font-medium ${headingText}`}>Pricing</Link>
            <span className={dotColor}>·</span>
            <Link to="/schedule" className={`${linkHover} transition-colors`}>Schedule</Link>
            <span className={dotColor}>·</span>
            <Link to="/docs" className={`${linkHover} transition-colors`}>Docs</Link>
            <span className={dotColor}>·</span>
            <Link to="/privacy" className={`${linkHover} transition-colors`}>Privacy</Link>
          </div>
          <div className="flex items-center gap-1">
            <span>Built with precision for top creators worldwide</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
