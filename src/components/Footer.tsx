import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { Youtube, Twitter, Linkedin, Instagram, Pin, Sparkles, Heart, CreditCard, BookOpen } from "lucide-react";

const Footer = () => {
  return (
    <footer className="border-t border-border/60 bg-secondary/30 pt-16 pb-12 relative overflow-hidden">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-14">
          {/* Brand Col */}
          <div className="col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <Logo className="h-8 w-8" />
              <span className="font-heading font-black text-xl text-foreground">
                BrandPilot <span className="text-[#5A54F9]">AI</span>
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-sm leading-relaxed">
              The next-generation personal branding operating system. Craft platform-native content, master your authentic voice, and automate multi-channel audience growth.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <Link to="/youtube-assist" className="w-8 h-8 rounded-lg glass flex items-center justify-center text-muted-foreground hover:text-red-500 hover:border-red-500/50 transition-colors">
                <Youtube className="w-4 h-4" />
              </Link>
              <Link to="/x-assist" className="w-8 h-8 rounded-lg glass flex items-center justify-center text-muted-foreground hover:text-sky-500 hover:border-sky-500/50 transition-colors">
                <Twitter className="w-4 h-4" />
              </Link>
              <Link to="/linkedin-assist" className="w-8 h-8 rounded-lg glass flex items-center justify-center text-muted-foreground hover:text-blue-500 hover:border-blue-500/50 transition-colors">
                <Linkedin className="w-4 h-4" />
              </Link>
              <Link to="/instagram-assist" className="w-8 h-8 rounded-lg glass flex items-center justify-center text-muted-foreground hover:text-pink-500 hover:border-pink-500/50 transition-colors">
                <Instagram className="w-4 h-4" />
              </Link>
              <Link to="/pinterest-assist" className="w-8 h-8 rounded-lg glass flex items-center justify-center text-muted-foreground hover:text-red-600 hover:border-red-600/50 transition-colors">
                <Pin className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Platform Engines */}
          <div>
            <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-foreground mb-4">
              Assist Engines
            </h4>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li><Link to="/youtube-assist" className="hover:text-[#5A54F9] transition-colors">YouTube Assist</Link></li>
              <li><Link to="/x-assist" className="hover:text-[#5A54F9] transition-colors">xAssist (Twitter)</Link></li>
              <li><Link to="/linkedin-assist" className="hover:text-[#5A54F9] transition-colors">LinkedIn Assist</Link></li>
              <li><Link to="/instagram-assist" className="hover:text-[#5A54F9] transition-colors">Instagram Assist</Link></li>
              <li><Link to="/pinterest-assist" className="hover:text-[#5A54F9] transition-colors">Pinterest Assist</Link></li>
            </ul>
          </div>

          {/* Tools & Features */}
          <div>
            <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-foreground mb-4">
              Creator Tools
            </h4>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li><Link to="/schedule" className="hover:text-[#5A54F9] transition-colors">Schedule Content</Link></li>
              <li><Link to="/tools/scheduling-calendar" className="hover:text-[#5A54F9] transition-colors">Content Calendar</Link></li>
              <li>
                <Link to="/docs" className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-[#5A54F9] transition-colors">
                  <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                  <span>Docs & Guides</span>
                </Link>
              </li>
              <li><Link to="/tools/carousel-maker" className="hover:text-[#5A54F9] transition-colors">Carousel Studio</Link></li>
              <li><Link to="/tools/content-management" className="hover:text-[#5A54F9] transition-colors">Asset Manager</Link></li>
            </ul>
          </div>

          {/* Company & Support */}
          <div>
            <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-foreground mb-4">
              Plans & Company
            </h4>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li>
                <Link to="/pricing" className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-[#5A54F9] transition-colors">
                  <CreditCard className="w-3.5 h-3.5 text-[#5A54F9]" />
                  <span>Pricing & Plans</span>
                </Link>
              </li>
              <li><Link to="/about" className="hover:text-[#5A54F9] transition-colors">About Us</Link></li>
              <li><Link to="/blog" className="hover:text-[#5A54F9] transition-colors">Creator Playbooks</Link></li>
              <li><Link to="/contact" className="hover:text-[#5A54F9] transition-colors">Contact Support</Link></li>
              <li><Link to="/privacy" className="hover:text-[#5A54F9] transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-border/60 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
            <span>© {new Date().getFullYear()} BrandPilot AI.</span>
            <span className="text-border">·</span>
            <Link to="/pricing" className="hover:text-[#5A54F9] transition-colors font-medium text-foreground">Pricing</Link>
            <span className="text-border">·</span>
            <Link to="/schedule" className="hover:text-[#5A54F9] transition-colors">Schedule</Link>
            <span className="text-border">·</span>
            <Link to="/docs" className="hover:text-[#5A54F9] transition-colors">Docs</Link>
            <span className="text-border">·</span>
            <Link to="/privacy" className="hover:text-[#5A54F9] transition-colors">Privacy</Link>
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
