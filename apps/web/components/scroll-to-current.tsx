"use client";

/**
 * Brings the current lesson into view inside a scrolling lesson list, without moving the page.
 * Renders nothing; it marks the list item it is placed in.
 */
export function ScrollToCurrent() {
  return (
    <span
      hidden
      ref={(marker) => {
        const item = marker?.parentElement;
        const list = item?.closest<HTMLElement>("[data-lesson-list]");
        if (!item || !list || list.scrollHeight <= list.clientHeight) return;
        // The list is positioned, so it is the item's offset parent.
        list.scrollTop = item.offsetTop - list.clientHeight / 3;
      }}
    />
  );
}
