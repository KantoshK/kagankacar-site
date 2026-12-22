import React, { useEffect, useRef, useState } from 'react';
import { X, Camera, RefreshCw, Zap, ZapOff, Check, AlertCircle } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import { sound } from '../utils/sound';
import { useLockBodyScroll } from '../utils/useLockBodyScroll';

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (dataUrl: string) => void;
}

type CameraErrorCode = 'unsupported' | 'denied' | 'failed';

const CAMERA_TEXT = {
  en: {
    confirmTitle: 'Confirm Photo',
    captureTitle: 'Take Product Photo',
    close: 'Close',
    capturedAlt: 'Captured Photo',
    errorUnsupported: 'Camera is not supported on this device.',
    errorDenied: 'Camera permission denied. Please allow camera access in your browser or device settings.',
    errorFailed: 'Could not start the camera. Make sure it is not in use by another app.',
    retry: 'Try Again',
    torchTitle: 'Flash / Light',
    switchCameraTitle: 'Switch Camera',
    startingCamera: 'Starting camera...',
    retake: 'Retake',
    usePhoto: 'Use Photo',
    takePhotoTitle: 'Take Photo',
  },
  tr: {
    confirmTitle: 'Fotoğrafı Onayla',
    captureTitle: 'Ürün Fotoğrafı Çek',
    close: 'Kapat',
    capturedAlt: 'Çekilen Fotoğraf',
    errorUnsupported: 'Cihazınızda kamera desteği bulunamadı.',
    errorDenied: 'Kamera izni verilmedi. Lütfen tarayıcı/cihaz ayarlarından kamera erişimine izin verin.',
    errorFailed: 'Kamera başlatılamadı. Cihazınızda kameranın başka bir uygulama tarafından kullanılmadığından emin olun.',
    retry: 'Yeniden Dene',
    torchTitle: 'Flaş / Işık',
    switchCameraTitle: 'Kamera Değiştir',
    startingCamera: 'Kamera başlatılıyor...',
    retake: 'Tekrar Çek',
    usePhoto: 'Kullan',
    takePhotoTitle: 'Fotoğrafı Çek',
  },
  de: {
    confirmTitle: 'Foto bestätigen',
    captureTitle: 'Produktfoto aufnehmen',
    close: 'Schließen',
    capturedAlt: 'Aufgenommenes Foto',
    errorUnsupported: 'Auf diesem Gerät wird keine Kamera unterstützt.',
    errorDenied: 'Kamerazugriff verweigert. Bitte erlaube den Kamerazugriff in den Browser- oder Geräteeinstellungen.',
    errorFailed: 'Kamera konnte nicht gestartet werden. Stelle sicher, dass sie nicht von einer anderen App verwendet wird.',
    retry: 'Erneut versuchen',
    torchTitle: 'Blitz / Licht',
    switchCameraTitle: 'Kamera wechseln',
    startingCamera: 'Kamera wird gestartet...',
    retake: 'Neu aufnehmen',
    usePhoto: 'Verwenden',
    takePhotoTitle: 'Foto aufnehmen',
  },
} as const;

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
}) => {
  const { locale } = useLanguage();
  const copy = CAMERA_TEXT[locale];

  useLockBodyScroll(isOpen);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(true);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraErrorCode, setCameraErrorCode] = useState<CameraErrorCode | null>(null);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);

  const cameraError =
    cameraErrorCode === 'unsupported'
      ? copy.errorUnsupported
      : cameraErrorCode === 'denied'
        ? copy.errorDenied
        : cameraErrorCode === 'failed'
          ? copy.errorFailed
          : null;

  // Stop camera tracks helper
  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  };

  // Check available video devices
  const checkCameraDevices = async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevs = devices.filter((d) => d.kind === 'videoinput');
        const isMobile = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || ('ontouchstart' in window);
        setHasMultipleCameras(videoDevs.length > 1 || isMobile || videoDevs.length === 0);
      } catch {
        setHasMultipleCameras(true);
      }
    } else {
      setHasMultipleCameras(true);
    }
  };

  useEffect(() => {
    if (isOpen) {
      checkCameraDevices();
    }
  }, [isOpen]);

  // Start Camera
  const startCamera = async (currentFacing: 'environment' | 'user') => {
    setIsStartingCamera(true);
    setCameraErrorCode(null);
    stopCameraStream();

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraErrorCode('unsupported');
        return;
      }

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: currentFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      // Re-check devices now that permission is definitely granted
      checkCameraDevices();

      // Check torch support on back camera
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities = (videoTrack.getCapabilities ? videoTrack.getCapabilities() : {}) as { torch?: boolean };
        if (capabilities.torch) {
          setTorchSupported(true);
        }
      }
    } catch (err: unknown) {
      console.error('Camera start error:', err);
      // Fallback try without specific facingMode if first attempt failed
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        checkCameraDevices();
      } catch (fallbackErr: unknown) {
        const errorName = fallbackErr instanceof Error ? fallbackErr.name : '';
        setCameraErrorCode(errorName === 'NotAllowedError' ? 'denied' : 'failed');
      }
    } finally {
      setIsStartingCamera(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setCapturedPhoto(null);
      startCamera(facingMode);
    } else {
      stopCameraStream();
    }

    return () => {
      stopCameraStream();
    };
  }, [isOpen, facingMode]);

  // Toggle Torch
  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (track) {
      try {
        const nextState = !torchOn;
        await track.applyConstraints({
          advanced: [{ torch: nextState } as MediaTrackConstraintSet],
        });
        setTorchOn(nextState);
        sound.playClick();
      } catch (e) {
        console.log('Torch toggle error:', e);
      }
    }
  };

  // Flip Camera
  const toggleFacingMode = () => {
    sound.playClick();
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // Capture Snapshot
  const handleTakeSnapshot = () => {
    if (!videoRef.current) return;
    sound.playClick();

    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement('canvas');

    const maxDim = 800;
    let width = video.videoWidth || 640;
    let height = video.videoHeight || 480;

    if (width > maxDim || height > maxDim) {
      if (width > height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      // If user facing camera, mirror it horizontally for natural look
      if (facingMode === 'user') {
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setCapturedPhoto(dataUrl);
      stopCameraStream();
    }
  };

  // Confirm photo
  const handleConfirmPhoto = () => {
    if (capturedPhoto) {
      sound.playSuccessChime();
      onCapture(capturedPhoto);
      onClose();
    }
  };

  // Retake
  const handleRetake = () => {
    sound.playClick();
    setCapturedPhoto(null);
    startCamera(facingMode);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-md bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80 bg-slate-900/90 z-10">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">
              {capturedPhoto ? copy.confirmTitle : copy.captureTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              stopCameraStream();
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-white rounded-full bg-slate-800/80 hover:bg-slate-700 transition-colors cursor-pointer"
            title={copy.close}
            aria-label={copy.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder / Preview */}
        <div className="relative flex-1 bg-black flex items-center justify-center min-h-[320px] max-h-[460px] overflow-hidden">
          {capturedPhoto ? (
            <img
              src={capturedPhoto}
              alt={copy.capturedAlt}
              className="w-full h-full object-contain max-h-[460px]"
            />
          ) : cameraError ? (
            <div className="p-6 text-center text-slate-300 max-w-xs flex flex-col items-center">
              <AlertCircle className="w-10 h-10 text-rose-400 mb-2" />
              <p className="text-xs text-rose-300 font-medium mb-3">{cameraError}</p>
              <button
                type="button"
                onClick={() => startCamera(facingMode)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                {copy.retry}
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className={`w-full h-full object-cover max-h-[460px] ${
                  facingMode === 'user' ? 'scale-x-[-1]' : ''
                }`}
              />

              {/* Viewfinder guides */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6">
                <div className="w-full h-full max-w-[260px] max-h-[260px] border-2 border-dashed border-white/40 rounded-2xl relative">
                  <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-emerald-400 rounded-tl-md" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-emerald-400 rounded-tr-md" />
                  <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-emerald-400 rounded-bl-md" />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-emerald-400 rounded-br-md" />
                </div>
              </div>

              {/* Controls Overlay on live camera */}
              <div className="absolute top-3 right-3 flex items-center gap-2">
                {torchSupported && facingMode === 'environment' && (
                  <button
                    type="button"
                    onClick={toggleTorch}
                    className={`p-2.5 rounded-full backdrop-blur-md transition-all cursor-pointer ${
                      torchOn
                        ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/30'
                        : 'bg-black/50 text-white hover:bg-black/70'
                    }`}
                    title={copy.torchTitle}
                    aria-label={copy.torchTitle}
                  >
                    {torchOn ? <Zap className="w-4 h-4" /> : <ZapOff className="w-4 h-4" />}
                  </button>
                )}

                {hasMultipleCameras && (
                  <button
                    type="button"
                    onClick={toggleFacingMode}
                    className="p-2.5 rounded-full bg-black/50 hover:bg-black/70 text-white backdrop-blur-md transition-all active:scale-90 cursor-pointer"
                    title={copy.switchCameraTitle}
                    aria-label={copy.switchCameraTitle}
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                )}
              </div>

              {isStartingCamera && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-xs font-medium">
                  {copy.startingCamera}
                </div>
              )}
            </>
          )}

          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Bottom Actions */}
        <div className="p-4 bg-slate-900 border-t border-slate-800">
          {capturedPhoto ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleRetake}
                className="flex-1 py-3 px-4 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-200 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{copy.retake}</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmPhoto}
                className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/30 transition-all active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{copy.usePhoto}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={handleTakeSnapshot}
                disabled={isStartingCamera || !!cameraError}
                className="w-16 h-16 rounded-full bg-white hover:bg-slate-100 p-1 flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer disabled:opacity-50"
                title={copy.takePhotoTitle}
                aria-label={copy.takePhotoTitle}
              >
                <div className="w-13 h-13 rounded-full border-2 border-slate-900 bg-white" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
