/**
 * Rolling number drums (like a car odometer) for HUD-style readouts. Updated imperatively, so scroll-driven
 * values do not re-render React. Digits roll with a CSS transition; other characters are shown as they are.
 * The element should carry the plain text for assistive technology in an `aria-label` / sr-only sibling.
 */
export function setOdometer(el: HTMLElement | null, text: string, drumClass: string) {
  if (!el) return;
  if (el.dataset.value === text) return;
  const pattern = text.replace(/\d/g, "0");
  if (el.dataset.pattern !== pattern) {
    el.dataset.pattern = pattern;
    el.textContent = "";
    for (const ch of text) {
      const span = document.createElement("span");
      if (/\d/.test(ch)) {
        span.className = drumClass;
        const inner = document.createElement("span");
        inner.textContent = "0123456789".split("").join("\n");
        span.appendChild(inner);
      } else {
        span.textContent = ch;
      }
      el.appendChild(span);
    }
  }
  el.dataset.value = text;
  let i = 0;
  for (const ch of text) {
    const span = el.children[i++] as HTMLElement | undefined;
    if (span && /\d/.test(ch)) (span.firstChild as HTMLElement).style.translate = `0 ${-Number(ch)}lh`;
  }
}
