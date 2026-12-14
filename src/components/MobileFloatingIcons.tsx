const LOGOS = [
  // Curated peripheral / visual-zone positions clear of the sticky navbar pill & headline text
  { top: "14%", left: "3%",   delay: "0s",    size: 22, src: "https://cdn.simpleicons.org/html5/E34F26",       label: "HTML5" },
  { top: "82%", left: "46%",  delay: "0.8s",  size: 20, src: "https://cdn.simpleicons.org/javascript/F7DF1E",  label: "JavaScript" },
  { top: "14%", left: "92%",  delay: "1.4s",  size: 22, src: "https://cdn.simpleicons.org/typescript/3178C6",  label: "TypeScript" },

  { top: "28%", left: "93%",  delay: "0.3s",  size: 22, src: "https://cdn.simpleicons.org/react/61DAFB",       label: "React" },
  { top: "46%", left: "93%",  delay: "0.9s",  size: 20, src: "https://cdn.simpleicons.org/tailwindcss/06B6D4", label: "Tailwind" },
  { top: "64%", left: "93%",  delay: "0.7s",  size: 22, src: "https://cdn.simpleicons.org/docker/2496ED",      label: "Docker" },

  { top: "80%", left: "3%",   delay: "0.6s",  size: 22, src: "https://cdn.simpleicons.org/python/3776AB",      label: "Python" },
  { top: "44%", left: "2%",   delay: "1.2s",  size: 20, src: "https://cdn.simpleicons.org/nodedotjs/339933",   label: "Node.js" },
  { top: "82%", left: "91%",  delay: "1.7s",  size: 20, src: "https://cdn.simpleicons.org/git/F05032",         label: "Git" },
];

export function MobileFloatingIcons() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden hidden lg:block" aria-hidden="true">
      {LOGOS.map((l, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            top: l.top,
            left: l.left,
            willChange: "transform",
            animation: `float ${4.2 + (i % 4) * 0.7}s ease-in-out ${l.delay} infinite alternate`,
            zIndex: 1,
          }}
        >
          <div className="p-2 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-[#181619]/[0.07] dark:border-white/[0.09] backdrop-blur-sm shadow-sm opacity-80 dark:opacity-65">
            <img
              src={l.src}
              alt={l.label}
              title={l.label}
              loading="lazy"
              style={{
                width: l.size,
                height: l.size,
                display: "block",
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
