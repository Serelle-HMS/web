import type { Rive } from '@rive-app/webgl2';

export interface HomeMotion {
  hover(active: boolean): void;
  near(active: boolean): void;
  scroll(progress: number): void;
  press(): boolean;
}

export function mountHomeRive(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  onReady: (motion: HomeMotion | null) => void,
) {
  let player: Rive | undefined;
  let disposed = false;
  let visible = false;
  let controls: HomeMotion | null = null;
  const resize = new ResizeObserver(() =>
    player?.resizeDrawingSurfaceToCanvas(Math.min(2, window.devicePixelRatio || 1)),
  );

  function updatePlayback() {
    if (!controls) return;
    if (visible && !document.hidden) player?.play();
    else player?.pause();
  }

  function fail() {
    controls = null;
    onReady(null);
    player?.cleanup();
    player = undefined;
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !player) void load();
    updatePlayback();
  });

  let loading = false;
  async function load() {
    if (loading) return;
    loading = true;
    try {
      if (!('WebGL2RenderingContext' in window)) return;
      const [runtime, wasm] = await Promise.all([
        import('@rive-app/webgl2'),
        import('@rive-app/webgl2/rive.wasm?url'),
      ]);
      if (disposed) return;

      runtime.RuntimeLoader.setWasmUrl(wasm.default);
      player = new runtime.Rive({
        src: '/rive/serelle-home.riv',
        canvas,
        artboard: 'Hero',
        stateMachines: 'HeroSM',
        autoplay: false,
        autoBind: true,
        layout: new runtime.Layout({ fit: runtime.Fit.Contain }),
        onLoad() {
          if (disposed || !player) return;
          const model = player.viewModelInstance;
          const hover = model?.boolean('hover');
          const near = model?.boolean('near');
          const scroll = model?.number('scroll');
          const press = model?.trigger('press');
          if (!hover || !near || !scroll || !press) {
            fail();
            return;
          }
          player.resizeDrawingSurfaceToCanvas(Math.min(2, window.devicePixelRatio || 1));
          controls = {
            hover: (value) => {
              hover.value = value;
            },
            near: (value) => {
              near.value = value;
            },
            scroll: (value) => {
              scroll.value = value;
            },
            press: () => {
              press.trigger();
              return true;
            },
          };
          onReady(controls);
          updatePlayback();
        },
        onLoadError: () => {
          if (!disposed) fail();
        },
      });
      resize.observe(stage);
    } catch {
      if (!disposed) fail();
    }
  }

  observer.observe(stage);
  document.addEventListener('visibilitychange', updatePlayback);
  canvas.addEventListener('webglcontextlost', fail);
  return () => {
    disposed = true;
    observer.disconnect();
    resize.disconnect();
    document.removeEventListener('visibilitychange', updatePlayback);
    canvas.removeEventListener('webglcontextlost', fail);
    player?.cleanup();
  };
}
