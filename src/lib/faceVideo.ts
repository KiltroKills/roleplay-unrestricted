/**
 * One video on many small pictures. A chat shows a face beside every message, and
 * a video of its own for each would soon be more than a browser plays at once, and
 * all of them at different moments. So each video plays once, out of the page, and
 * its frames are drawn on every canvas that is in view.
 */
interface Reel {
  video: HTMLVideoElement;
  canvases: Set<HTMLCanvasElement>;
  /** The moment that is on the canvases now. */
  drawn: number;
  stop: () => void;
}

const FRAME_MS = 1000 / 30;
const reels = new Map<string, Reel>();
let timer = 0;
let drawnAt = 0;

/** Fills the canvas like `object-fit: cover` at `50% 22%`, which is where faces are. */
function draw(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
  const { videoWidth, videoHeight } = video;
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  const height = Math.round(canvas.clientHeight * devicePixelRatio);
  const ctx = canvas.getContext('2d');
  if (!ctx || !width || !height || !videoWidth || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const scale = Math.max(width / videoWidth, height / videoHeight);
  const [w, h] = [width / scale, height / scale];
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(video, (videoWidth - w) * 0.5, (videoHeight - h) * 0.22, w, h, 0, 0, width, height);
}

function tick(now: number) {
  timer = requestAnimationFrame(tick);
  // A little early counts, or a 60 Hz screen would skip two frames in three.
  if (now - drawnAt < FRAME_MS - 3) return;
  drawnAt = now;
  for (const reel of reels.values()) {
    const { video, canvases } = reel;
    if (video.currentTime === reel.drawn) continue;
    reel.drawn = video.currentTime;
    for (const canvas of canvases) draw(video, canvas);
  }
}

function openReel(src: string): Reel {
  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.src = src;
  // Some browsers stop a video while the tab is hidden, and leave it at that.
  const play = () => {
    if (!document.hidden) void video.play().catch(() => undefined);
  };
  play();
  document.addEventListener('visibilitychange', play);
  const stop = () => {
    document.removeEventListener('visibilitychange', play);
    video.pause();
    video.removeAttribute('src');
    video.load();
  };
  return { video, canvases: new Set(), drawn: -1, stop };
}

function join(src: string, canvas: HTMLCanvasElement) {
  const reel = reels.get(src) ?? openReel(src);
  reels.set(src, reel);
  reel.canvases.add(canvas);
  draw(reel.video, canvas);
  if (!timer) timer = requestAnimationFrame(tick);
}

function leave(src: string, canvas: HTMLCanvasElement) {
  const reel = reels.get(src);
  if (!reel?.canvases.delete(canvas) || reel.canvases.size > 0) return;
  reel.stop();
  reels.delete(src);
  if (reels.size > 0) return;
  cancelAnimationFrame(timer);
  timer = 0;
}

/** Plays the video on the canvas while that is in view. Returns how to stop. */
export function playOn(canvas: HTMLCanvasElement, src: string): () => void {
  const observer = new IntersectionObserver(
    (entries) => (entries[entries.length - 1].isIntersecting ? join(src, canvas) : leave(src, canvas)),
    { rootMargin: '80px' },
  );
  observer.observe(canvas);
  return () => {
    observer.disconnect();
    leave(src, canvas);
  };
}
