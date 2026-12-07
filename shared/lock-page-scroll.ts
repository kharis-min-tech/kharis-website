let activeLocks = 0;
let originalOverflow = "";

/** Keep the page locked until the last overlay closes. */
export function lockPageScroll() {
  const { style } = document.body;
  if (activeLocks === 0) {
    originalOverflow = style.overflow;
    style.overflow = "hidden";
  }
  activeLocks += 1;

  return () => {
    activeLocks -= 1;
    if (activeLocks === 0) style.overflow = originalOverflow;
  };
}
