const fs = require('fs');
const path = require('path');

const directories = ['src/components', 'src/pages', 'src/pages/tools'];

const replacements = [
  { regex: /bg-gradient-to-r from-indigo-600 to-indigo-950 dark:from-\[#5A54F9\] dark:to-\[#5A54F9\] bg-clip-text text-transparent/g, replacement: 'text-[#5A54F9]' },
  { regex: /bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-500 dark:from-\[#5A54F9\] dark:via-\[#5A54F9\] dark:to-\[#5A54F9\] bg-clip-text text-transparent/g, replacement: 'text-[#5A54F9]' },
  { regex: /bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-500/g, replacement: 'bg-[#5A54F9]' },
  { regex: /bg-gradient-to-r from-indigo-600 to-indigo-950/g, replacement: 'bg-[#5A54F9]' },
  { regex: /bg-gradient-to-br from-indigo-600 to-indigo-950/g, replacement: 'bg-[#5A54F9]' },
  { regex: /bg-indigo-600/g, replacement: 'bg-[#5A54F9]' },
  { regex: /text-indigo-600/g, replacement: 'text-[#5A54F9]' },
  { regex: /text-indigo-500/g, replacement: 'text-[#5A54F9]' },
  { regex: /border-indigo-600/g, replacement: 'border-[#5A54F9]' },
  { regex: /border-indigo-500/g, replacement: 'border-[#5A54F9]' },
  { regex: /shadow-indigo-500/g, replacement: 'shadow-[#5A54F9]' },
  { regex: /shadow-indigo-200/g, replacement: 'shadow-[#5A54F9]/20' },
  { regex: /bg-indigo-50\/50/g, replacement: 'bg-[#5A54F9]/5' },
  { regex: /bg-indigo-100/g, replacement: 'bg-[#5A54F9]/10' },
  { regex: /bg-indigo-500\/10/g, replacement: 'bg-[#5A54F9]/10' },
  { regex: /text-purple-500/g, replacement: 'text-[#5A54F9]' },
  { regex: /bg-purple-500/g, replacement: 'bg-[#5A54F9]' },
  { regex: /text-purple-600/g, replacement: 'text-[#5A54F9]' },
  { regex: /text-purple-400/g, replacement: 'text-[#5A54F9]' },
  { regex: /border-purple-500/g, replacement: 'border-[#5A54F9]' },
  { regex: /ring-purple-500/g, replacement: 'ring-[#5A54F9]' },
  { regex: /text-purple-300/g, replacement: 'text-[#5A54F9]' },
  { regex: /bg-purple-600/g, replacement: 'bg-[#5A54F9]' },
  { regex: /bg-purple-700/g, replacement: 'bg-[#5A54F9]/90' },
  { regex: /bg-purple-100/g, replacement: 'bg-[#5A54F9]/10' },
  { regex: /bg-purple-900\/30/g, replacement: 'bg-[#5A54F9]/20' },
  { regex: /bg-gradient-to-r from-purple-500 to-pink-500/g, replacement: 'bg-[#5A54F9]' },
  { regex: /bg-gradient-to-r from-purple-500\/10 to-pink-500\/10/g, replacement: 'bg-[#5A54F9]/10' },
  { regex: /bg-gradient-to-r from-purple-500 to-purple-600/g, replacement: 'bg-[#5A54F9]' },
  { regex: /bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500/g, replacement: 'bg-[#5A54F9]' },
  { regex: /from-purple-500 via-pink-500 to-orange-500/g, replacement: 'from-[#5A54F9] to-[#5A54F9]' },
  { regex: /from-purple-500 to-pink-500/g, replacement: 'from-[#5A54F9] to-[#5A54F9]' },
  { regex: /via-purple-500/g, replacement: 'via-[#5A54F9]' },
  { regex: /from-violet-600/g, replacement: 'from-[#5A54F9]' },
  { regex: /to-fuchsia-500/g, replacement: 'to-[#5A54F9]' },
  { regex: /bg-fuchsia-500\/20/g, replacement: 'bg-[#5A54F9]/20' },
  { regex: /bg-violet-500\/20/g, replacement: 'bg-[#5A54F9]/20' }
];

directories.forEach(directory => {
  if (!fs.existsSync(directory)) return;
  const files = fs.readdirSync(directory).filter(f => f.endsWith('.tsx'));
  
  files.forEach(file => {
    const filePath = path.join(directory, file);
    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;
    
    replacements.forEach(({ regex, replacement }) => {
      if (regex.test(content)) {
        content = content.replace(regex, replacement);
        changed = true;
      }
    });
    
    if (changed) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`Updated ${file}`);
    }
  });
});
