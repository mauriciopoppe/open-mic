export function setDomText(el, text) {
  if (!el) return;
  const first = el.firstChild;
  if (first && first.nodeType === 3 && !first.nextSibling) {
    if (first.data !== text) first.data = text;
  } else {
    el.textContent = text;
  }
}
