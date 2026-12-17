import type { PoseLandmark2D } from '../../types/taekwondo';

export type WebcamTrackerFailureReason =
  | 'unsupported'
  | 'permission-denied'
  | 'no-camera'
  | 'model-load-failed';

export interface WebcamStartResult {
  ok: boolean;
  reason?: WebcamTrackerFailureReason;
  message?: string;
}

export interface WebcamPoseTrackerController {
  start: (
    videoEl: HTMLVideoElement,
    onLandmarks: (landmarks: PoseLandmark2D[] | null) => void
  ) => Promise<WebcamStartResult>;
  stop: () => void;
  isRunning: () => boolean;
}

interface MediaPipePoseLandmarkerLike {
  detectForVideo: (
    video: HTMLVideoElement,
    timestampMs: number
  ) => {
    landmarks?: Array<Array<{ x: number; y: number; z?: number; visibility?: number }>>;
  };
  close?: () => void;
}

const MEDIAPIPE_WASM_CDN =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm';
const MEDIAPIPE_POSE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

/**
 * Privacy-First 100% Local Browser Webcam Pose Tracker.
 * - Lazily imports `@mediapipe/tasks-vision` ONLY when the user explicitly starts webcam mode
 *   so zero WASM or model bytes are fetched on initial page load.
 * - All video frames remain strictly inside browser memory — never uploaded.
 * - Gracefully handles missing camera, denied permission, or offline WASM load with zero throws.
 */
export function createWebcamPoseTracker(): WebcamPoseTrackerController {
  let stream: MediaStream | null = null;
  let landmarker: MediaPipePoseLandmarkerLike | null = null;
  let attachedVideo: HTMLVideoElement | null = null;
  let rafId = 0;
  let running = false;
  let lastVideoTime = -1;

  const stop = () => {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (stream) {
      try {
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        // Safe cleanup
      }
      stream = null;
    }
    if (attachedVideo) {
      try {
        attachedVideo.pause();
        attachedVideo.srcObject = null;
      } catch {
        // Safe cleanup
      }
      attachedVideo = null;
    }
    if (landmarker) {
      try {
        landmarker.close?.();
      } catch {
        // Safe cleanup
      }
      landmarker = null;
    }
    lastVideoTime = -1;
  };

  const start = async (
    videoEl: HTMLVideoElement,
    onLandmarks: (landmarks: PoseLandmark2D[] | null) => void
  ): Promise<WebcamStartResult> => {
    stop();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      return {
        ok: false,
        reason: 'unsupported',
        message: 'MediaDevices getUserMedia API is unavailable in this browser.',
      };
    }

    // 1. Request local camera feed (strictly client-side, user-facing)
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      const isDenied =
        name === 'NotAllowedError' ||
        name === 'PermissionDeniedError' ||
        name === 'SecurityError';
      stop();
      return {
        ok: false,
        reason: isDenied ? 'permission-denied' : 'no-camera',
        message: err instanceof Error ? err.message : 'Camera access unavailable.',
      };
    }

    // 2. Attach live MediaStream to <video>
    try {
      attachedVideo = videoEl;
      videoEl.srcObject = stream;
      videoEl.muted = true;
      videoEl.playsInline = true;
      await videoEl.play();
    } catch (err) {
      stop();
      return {
        ok: false,
        reason: 'no-camera',
        message: err instanceof Error ? err.message : 'Failed to start camera stream playback.',
      };
    }

    // 3. Dynamically load @mediapipe/tasks-vision PoseLandmarker ONLY now!
    try {
      const visionMod = await import('@mediapipe/tasks-vision');
      const fileset = await visionMod.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN);
      landmarker = (await visionMod.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: MEDIAPIPE_POSE_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
      })) as unknown as MediaPipePoseLandmarkerLike;
    } catch {
      // Fallback to CPU delegate once before cleanly degrading to Demo Skeleton mode
      try {
        const visionMod = await import('@mediapipe/tasks-vision');
        const fileset = await visionMod.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN);
        landmarker = (await visionMod.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: MEDIAPIPE_POSE_MODEL_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        })) as unknown as MediaPipePoseLandmarkerLike;
      } catch (err) {
        stop();
        return {
          ok: false,
          reason: 'model-load-failed',
          message: err instanceof Error ? err.message : 'Could not initialize local MediaPipe PoseLandmarker.',
        };
      }
    }

    running = true;
    lastVideoTime = -1;

    const loop = () => {
      if (!running || !attachedVideo || !landmarker) return;

      if (
        attachedVideo.readyState >= 2 &&
        attachedVideo.currentTime !== lastVideoTime
      ) {
        lastVideoTime = attachedVideo.currentTime;
        try {
          const result = landmarker.detectForVideo(attachedVideo, performance.now());
          const firstPose = result.landmarks?.[0];
          if (firstPose && firstPose.length >= 29) {
            // Mirror X horizontally so skeleton aligns 1:1 with user-facing mirrored webcam view
            const mirrored: PoseLandmark2D[] = firstPose.map((pt) => ({
              x: 1 - pt.x,
              y: pt.y,
              z: pt.z ?? 0,
              visibility: pt.visibility ?? 0.9,
            }));
            onLandmarks(mirrored);
          } else {
            onLandmarks(null);
          }
        } catch {
          // Ignore occasional dropped video frame
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return { ok: true };
  };

  return {
    start,
    stop,
    isRunning: () => running,
  };
}
