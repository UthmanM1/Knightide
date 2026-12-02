import type { Delegate, LandmarkerLike, ProviderEnv, StreamLike, VideoLike } from './env';

/**
 * The real browser/Electron environment. Not covered by unit tests (it needs a
 * camera and the model); everything it wires up is exercised through fakes in
 * MediaPipeWebProvider.test.ts, and it is what the benchmark app runs on a device.
 */
export function createBrowserEnv(): ProviderEnv {
  let probe: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null = null;

  return {
    async getUserMedia(constraints) {
      const devices = (globalThis as { navigator?: Navigator }).navigator?.mediaDevices;
      if (!devices?.getUserMedia) {
        throw Object.assign(new Error('Camera access needs a secure (https) page and a supported browser'), { name: 'NotSupportedError' });
      }
      return (await devices.getUserMedia(constraints as MediaStreamConstraints)) as unknown as StreamLike;
    },

    createVideo() {
      const v = document.createElement('video');
      v.setAttribute('playsinline', '');
      v.muted = true;
      return v as unknown as VideoLike;
    },

    async createLandmarker({ delegate, modelAssetPath, wasmBasePath }): Promise<LandmarkerLike> {
      // Loaded on demand so the library (and its WASM) is not touched until a camera session starts.
      const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
      const fileset = await FilesetResolver.forVisionTasks(wasmBasePath);
      const landmarker = await PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath, delegate: delegate as Delegate },
        runningMode: 'VIDEO',
        numPoses: 1,
        outputSegmentationMasks: false,
      });
      return landmarker as unknown as LandmarkerLike;
    },

    now: () => performance.now(),
    requestFrame: (cb) => requestAnimationFrame(cb),
    cancelFrame: (h) => cancelAnimationFrame(h as number),
    setInterval: (cb, ms) => setInterval(cb, ms),
    clearInterval: (h) => clearInterval(h as ReturnType<typeof setInterval>),

    probeLuminance(video) {
      try {
        if (!probe) {
          const canvas = document.createElement('canvas');
          canvas.width = 16;
          canvas.height = 12;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return null;
          probe = { canvas, ctx };
        }
        probe.ctx.drawImage(video as unknown as CanvasImageSource, 0, 0, 16, 12);
        const { data } = probe.ctx.getImageData(0, 0, 16, 12);
        let sum = 0;
        for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
        return sum / (data.length / 4) / 255; // the 16x12 sample is discarded; nothing is kept
      } catch {
        return null;
      }
    },

    onVisibilityChange(cb) {
      const handler = () => cb(document.visibilityState === 'hidden');
      document.addEventListener('visibilitychange', handler);
      return () => document.removeEventListener('visibilitychange', handler);
    },
  };
}
