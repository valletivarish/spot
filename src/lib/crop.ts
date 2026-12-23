// The maths behind the photo cropper: an image covers a frame, and can be zoomed and dragged,
// but never so far that an empty edge shows.
export type Size = { w: number; h: number };
export type View = { zoom: number; x: number; y: number }; // x, y: how far the image's centre sits from the frame's, in screen px
export const MAX_ZOOM = 4;

const baseScale = (img: Size, frame: Size) => Math.max(frame.w / img.w, frame.h / img.h);

export function clampView(img: Size, frame: Size, v: View): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, v.zoom));
  const s = baseScale(img, frame) * zoom;
  const mx = Math.max(0, (img.w * s - frame.w) / 2);
  const my = Math.max(0, (img.h * s - frame.h) / 2);
  return { zoom, x: Math.min(mx, Math.max(-mx, v.x)), y: Math.min(my, Math.max(-my, v.y)) };
}

/** On-screen size of the image at this zoom. */
export const shownSize = (img: Size, frame: Size, zoom: number): Size => {
  const s = baseScale(img, frame) * zoom;
  return { w: img.w * s, h: img.h * s };
};

/** The part of the original image inside the frame, in image pixels. */
export function cropRect(img: Size, frame: Size, view: View) {
  const v = clampView(img, frame, view);
  const s = baseScale(img, frame) * v.zoom;
  const w = frame.w / s;
  const h = frame.h / s;
  return { x: (img.w - w) / 2 - v.x / s, y: (img.h - h) / 2 - v.y / s, w, h };
}
