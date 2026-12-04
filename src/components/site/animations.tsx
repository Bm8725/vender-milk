/**
 * src/components/site/animations.tsx
 * Animațiile paginii de start (CSS pur). Se pune o singură dată, în pagină: <SiteAnimations />.
 * Respectă „reduce motion”: cine are animațiile oprite în sistem vede pagina statică.
 */
const css = `
@keyframes vm-fade-up { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }
@keyframes vm-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
@keyframes vm-blob { 0%, 100% { transform: translate(0, 0) scale(1); } 33% { transform: translate(34px, -22px) scale(1.08); } 66% { transform: translate(-24px, 24px) scale(.95); } }
@keyframes vm-marquee { to { transform: translateX(-50%); } }
@keyframes vm-ring { 0% { transform: scale(.4); opacity: .8; } 100% { transform: scale(2.8); opacity: 0; } }
@keyframes vm-pop { 0% { opacity: 0; transform: translateY(8px) scale(.96); } 100% { opacity: 1; transform: none; } }
@keyframes vm-draw { to { stroke-dashoffset: 0; } }
@keyframes vm-shine { to { background-position: 200% center; } }

.vm-fade-up { opacity: 0; animation: vm-fade-up .85s cubic-bezier(.2, .7, .2, 1) forwards; animation-delay: var(--d, 0ms); }
.vm-float { animation: vm-float 6s ease-in-out infinite; }
.vm-float-slow { animation: vm-float 9s ease-in-out infinite; }
.vm-blob { animation: vm-blob 18s ease-in-out infinite; }
.vm-pop { animation: vm-pop .45s cubic-bezier(.2, .7, .2, 1) both; }
.vm-ring { animation: vm-ring 2.8s ease-out infinite; }
.vm-marquee-track { display: flex; width: max-content; animation: vm-marquee 42s linear infinite; }
.vm-marquee:hover .vm-marquee-track { animation-play-state: paused; }
.vm-gradient-text {
  background: linear-gradient(90deg, #2563eb, #38bdf8, #2563eb);
  background-size: 200% auto;
  -webkit-background-clip: text; background-clip: text;
  color: transparent; -webkit-text-fill-color: transparent;
  animation: vm-shine 6s linear infinite;
}
.vm-underline path { stroke-dasharray: 260; stroke-dashoffset: 260; animation: vm-draw 1.2s .9s ease forwards; }

[data-reveal] { transition: opacity .85s cubic-bezier(.2, .7, .2, 1), transform .85s cubic-bezier(.2, .7, .2, 1); transition-delay: var(--d, 0ms); }
[data-reveal="pending"] { opacity: 0; }
[data-reveal="pending"][data-dir="up"] { transform: translateY(30px); }
[data-reveal="pending"][data-dir="left"] { transform: translateX(-40px); }
[data-reveal="pending"][data-dir="right"] { transform: translateX(40px); }
[data-reveal="pending"][data-dir="scale"] { transform: scale(.94); }
[data-reveal="in"] { opacity: 1; transform: none; }

@media (prefers-reduced-motion: reduce) {
  .vm-fade-up { opacity: 1; animation: none; }
  .vm-float, .vm-float-slow, .vm-blob, .vm-ring, .vm-pop, .vm-gradient-text { animation: none; }
  .vm-marquee-track { animation: none; }
  .vm-underline path { animation: none; stroke-dashoffset: 0; }
  [data-reveal] { opacity: 1 !important; transform: none !important; transition: none !important; }
}
`;

export default function SiteAnimations() {
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}