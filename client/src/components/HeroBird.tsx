import { useEffect, useRef, type Ref } from 'react';
import './HeroBird.css';

/* Chim bói cá của trang chủ. Bản trong tệp Rive được làm trong suốt; chim ở đây vỗ cánh bằng đúng
   các ảnh gốc, bay theo tần số màn hình và chỉ cất cánh khi chạm nút "Đặt lịch khám".
   Chim luôn quay mặt sang phải: bay đi về góc trên phải, bay về từ góc trên trái nên không phải lật. */

type Point = { x: number; y: number };
type Pose = 'gone' | 'cruise' | 'brake' | 'perched';

/** Các điểm tính bằng cqw, so với chỗ đậu. */
const PERCH: Point = { x: 0, y: 0 };
const AWAY: Point = { x: 52, y: -16 };
const ENTRY: Point = { x: -62, y: -9 };

const RETURN_DELAY = 2000;
const INTRO_DELAY = 1300;
/* Chim bói cá bay nhanh và thẳng; kéo dài đường bay thì trông như hình dán trôi. */
const LEAVE_MS = 1000;
const RETURN_MS = 1400;
/** Phần cuối đường về dành cho việc hãm cánh, rồi chạm cành. */
const BRAKE_AT = 0.68;
const TOUCH_AT = 0.95;

/** Điểm trên đường Bezier bậc ba. */
function bezier(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const axis = (k: 'x' | 'y') =>
    (1 - t) ** 3 * p0[k] +
    3 * (1 - t) ** 2 * t * p1[k] +
    3 * (1 - t) * t ** 2 * p2[k] +
    t ** 3 * p3[k];
  return { x: axis('x'), y: axis('y') };
}

export function HeroBird({ away, ref }: { away: boolean; ref?: Ref<HTMLDivElement> }) {
  const bird = useRef<HTMLSpanElement>(null);
  const arrived = useRef(false);

  useEffect(() => {
    const element = bird.current;
    if (!element || typeof element.animate !== 'function') return;

    const timers: number[] = [];
    const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    const pose = (value: Pose) => {
      element.dataset.pose = value;
    };
    const unit = () => (element.parentElement?.clientWidth ?? 1440) / 100;

    /** Dừng đường bay đang chạy mà chim vẫn ở đúng chỗ, để đổi hướng không nhảy cóc. */
    const stop = () => {
      const style = getComputedStyle(element);
      const [x = 0, y = 0] = style.translate.split(' ').map((part) => Number.parseFloat(part) || 0);
      const tilt = Number.parseFloat(style.rotate) || 0;
      element.style.translate = `${x}px ${y}px`;
      element.style.rotate = `${tilt}deg`;
      element.getAnimations?.().forEach((animation) => animation.cancel());
      return { x: x / unit(), y: y / unit(), tilt };
    };

    /** Bay dọc đường cong; `pace` quyết định tăng tốc hay chậm dần, giữa các điểm tự nội suy. */
    const fly = (p: [Point, Point, Point, Point], ms: number, pace: (u: number) => number) => {
      const scale = unit();
      const frames = Array.from({ length: 41 }, (_, i) => {
        const at = bezier(...p, pace(i / 40));
        return { translate: `${(at.x * scale).toFixed(1)}px ${(at.y * scale).toFixed(1)}px` };
      });
      return element.animate(frames, { duration: ms, fill: 'forwards' });
    };
    const turn = (stops: [number, number][], ms: number) =>
      element.animate(
        stops.map(([offset, angle]) => ({ rotate: `${angle}deg`, offset })),
        { duration: ms, fill: 'forwards', easing: 'ease-in-out' },
      );

    const leave = () => {
      const from = stop();
      pose('cruise');
      const flight = fly(
        [from, { x: from.x + 4, y: from.y - 9 }, { x: from.x + 22, y: AWAY.y - 1 }, AWAY],
        LEAVE_MS,
        (u) => u ** 1.6,
      );
      turn(
        [
          [0, from.tilt],
          [0.25, -11],
          [1, -4],
        ],
        LEAVE_MS,
      );
      flight.onfinish = () => pose('gone');
    };

    const comeBack = () => {
      const current = stop();
      const from = element.dataset.pose === 'gone' ? ENTRY : current;
      pose('cruise');
      // Lượn vào từ trên trái, hạ dốc dần rồi chậm hẳn khi tới cành.
      fly(
        [from, { x: from.x * 0.55, y: from.y - 4 }, { x: -9, y: -7.5 }, PERCH],
        RETURN_MS,
        (u) => 1 - (1 - u) ** 2.2,
      );
      turn(
        [
          [0, 4],
          [0.5, 6],
          [0.82, -12],
          [TOUCH_AT, -5],
          [1, 0],
        ],
        RETURN_MS,
      );
      later(RETURN_MS * BRAKE_AT, () => pose('brake'));
      later(RETURN_MS * TOUCH_AT, () => pose('perched'));
    };

    if (away) {
      arrived.current = true;
      leave();
    } else {
      later(arrived.current ? RETURN_DELAY : INTRO_DELAY, () => {
        arrived.current = true;
        comeBack();
      });
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [away]);

  return (
    <div ref={ref} className="hero-bird" aria-hidden="true">
      <span ref={bird} className="hero-bird__body" data-pose="gone">
        <span className="hero-bird__layer hero-bird__wings">
          <span className="hero-bird__strip" />
        </span>
        <span className="hero-bird__layer hero-bird__perch">
          <span className="hero-bird__strip" />
        </span>
      </span>
    </div>
  );
}
