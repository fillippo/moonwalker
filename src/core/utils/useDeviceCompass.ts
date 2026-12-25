import { useCallback, useEffect, useRef, useState } from 'react';
import {
  startNativeCompassAccuracyMonitor,
  stopNativeCompassAccuracyMonitor,
} from '@/core/native/moonWalkerNative';
import { normalizeDegrees } from '@/core/utils/timeUtils';

export type CompassStatus =
  | 'idle'
  | 'needs_permission'
  | 'requesting'
  | 'active'
  | 'denied'
  | 'unavailable';

export type CompassCalibrationState = 'unknown' | 'needs_calibration' | 'calibrated';

interface IOSDeviceOrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
}

interface DeviceOrientationEventConstructorWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Diferencia angular firmada más corta entre el rumbo actual del móvil (`deviceHeadingDeg`)
 * y el azimut objetivo de la luna (`targetAzimuthDeg`), en el rango (-180, +180].
 */
export function computeSignedAngleDelta(
  deviceHeadingDeg: number,
  targetAzimuthDeg: number,
): number {
  return ((targetAzimuthDeg - deviceHeadingDeg + 540) % 360) - 180;
}

function getScreenOrientationAngle(): number {
  if (typeof window === 'undefined') return 0;
  const angle = window.screen?.orientation?.angle;
  if (typeof angle === 'number') return angle;
  const legacy = (window as unknown as { orientation?: number }).orientation;
  return typeof legacy === 'number' ? legacy : 0;
}

/**
 * Calcula el rumbo geográfico compensado por inclinación (W3C Z-X'-Y'') a partir de alpha, beta, gamma.
 */
export function computeTiltCompensatedHeading(
  alphaDeg: number,
  betaDeg: number | null,
  gammaDeg: number | null,
  screenAngleDeg = 0,
): number {
  if (betaDeg === null || gammaDeg === null) {
    return normalizeDegrees(360 - alphaDeg + screenAngleDeg);
  }

  const alpha = alphaDeg * DEG_TO_RAD;
  const beta = betaDeg * DEG_TO_RAD;
  const gamma = gammaDeg * DEG_TO_RAD;

  const cA = Math.cos(alpha);
  const sA = Math.sin(alpha);
  const cB = Math.cos(beta);
  const sB = Math.sin(beta);
  const cG = Math.cos(gamma);
  const sG = Math.sin(gamma);

  let vx: number;
  let vy: number;

  if (Math.abs(betaDeg) > 35) {
    vx = -cA * sG - sA * sB * cG;
    vy = -sA * sG + cA * sB * cG;
  } else {
    vx = -sA * cB;
    vy = cA * cB;
  }

  if (Math.abs(vx) < 1e-6 && Math.abs(vy) < 1e-6) {
    return normalizeDegrees(360 - alphaDeg + screenAngleDeg);
  }

  const heading = Math.atan2(vx, vy) * RAD_TO_DEG;
  return normalizeDegrees(heading + screenAngleDeg);
}

/**
 * Calcula la elevación sobre el horizonte (en grados, -90° a +90°) hacia la que apunta
 * la parte trasera del móvil (línea de visión tipo cámara / visor celeste):
 * - Móvil plano boca arriba (cámara mirando al suelo): beta=0° -> -90°
 * - Móvil inclinado leyendo hacia el suelo (beta=45°): -> -45°
 * - Móvil vertical mirando de frente al horizonte (beta=90°): -> 0°
 * - Móvil elevado apuntando al cielo a 45° (beta=135°): -> +45°
 * - Móvil apuntando al cenit (beta=180°): -> +90°
 */
export function computeBackCameraElevationDeg(
  betaDeg: number,
  gammaDeg: number | null = 0,
): number {
  const beta = betaDeg * DEG_TO_RAD;
  const gamma = (gammaDeg ?? 0) * DEG_TO_RAD;
  const zUp = Math.max(-1, Math.min(1, -Math.cos(beta) * Math.cos(gamma)));
  return Math.asin(zUp) * RAD_TO_DEG;
}

function requiresExplicitPermission(): boolean {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return false;
  const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventConstructorWithPermission;
  return typeof ctor?.requestPermission === 'function';
}

function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

/**
 * Hook multiplataforma (Android Chrome/Brave + iOS Safari) para brújula magnética móvil:
 * - Si el navegador no exige `requestPermission()`: arranca AUTOMÁTICAMENTE sin botón.
 * - Si el navegador exige `requestPermission()` (iOS Safari, Brave con escudos, etc.):
 *   ejecuta `requestPermission()` de forma síncrona dentro del toque del usuario.
 */
export function useDeviceCompass(options?: { autoStart?: boolean }) {
  const autoStart = options?.autoStart ?? true;
  const isSupported =
    typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
  const needsUserGesture = requiresExplicitPermission();

  const [status, setStatus] = useState<CompassStatus>(() => {
    if (!isSupported) return 'unavailable';
    if (needsUserGesture) return 'needs_permission';
    return 'idle';
  });
  const [headingDeg, setHeadingDeg] = useState<number | null>(null);
  const [pitchDeg, setPitchDeg] = useState<number | null>(null);
  const [isAbsolute, setIsAbsolute] = useState(false);
  const [calibrationState, setCalibrationState] = useState<CompassCalibrationState>('unknown');
  const [nativeMagAccuracy, setNativeMagAccuracy] = useState<number | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  const smoothHeadingRef = useRef<number | null>(null);
  const smoothPitchRef = useRef<number | null>(null);
  const receivedReadingRef = useRef(false);
  const hasAbsoluteStreamRef = useRef(false);
  const listenStartedAtMsRef = useRef(0);
  const activeRef = useRef(false);
  const pausedForBgRef = useRef(false);
  const lastUiCommitMsRef = useRef(0);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleOrientation = useCallback((rawEvent: Event) => {
    if (!activeRef.current) return;
    const e = rawEvent as IOSDeviceOrientationEvent;
    const isAbsEvent = e.type === 'deviceorientationabsolute';

    if (!isAbsEvent && hasAbsoluteStreamRef.current && typeof e.webkitCompassHeading !== 'number') {
      return;
    }

    let rawHeading: number | null = null;
    let absoluteFlag = false;
    let iosNeedsCal: boolean | null = null;

    if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
      rawHeading = normalizeDegrees(e.webkitCompassHeading);
      absoluteFlag = true;
      if (typeof e.webkitCompassAccuracy === 'number' && !Number.isNaN(e.webkitCompassAccuracy)) {
        // iOS: < 0 indica sin calibrar; > 25° indica baja precisión magnética
        iosNeedsCal = e.webkitCompassAccuracy < 0 || e.webkitCompassAccuracy > 25;
      }
    } else if (typeof e.alpha === 'number' && !Number.isNaN(e.alpha)) {
      const screenAngle = getScreenOrientationAngle();
      rawHeading = computeTiltCompensatedHeading(e.alpha, e.beta, e.gamma, screenAngle);
      absoluteFlag = isAbsEvent || e.absolute === true;
      if (isAbsEvent) {
        hasAbsoluteStreamRef.current = true;
      }
      // En Android evitamos pintar el rumbo relativo (0° donde miraba el móvil -> desvío ~90°)
      // durante los primeros 1,2 s mientras despierta `deviceorientationabsolute`.
      if (!absoluteFlag && performance.now() - listenStartedAtMsRef.current < 1200) {
        return;
      }
    }

    if (rawHeading === null) return;

    receivedReadingRef.current = true;
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    if (smoothHeadingRef.current === null) {
      smoothHeadingRef.current = rawHeading;
    } else {
      const delta = computeSignedAngleDelta(smoothHeadingRef.current, rawHeading);
      smoothHeadingRef.current = normalizeDegrees(smoothHeadingRef.current + delta * 0.32);
    }

    // Elevación real de la línea de visión trasera del móvil (-90° suelo, 0° horizonte vertical, +90° cenit)
    if (typeof e.beta === 'number' && !Number.isNaN(e.beta)) {
      const rawElev = computeBackCameraElevationDeg(e.beta, e.gamma);
      if (smoothPitchRef.current === null) {
        smoothPitchRef.current = rawElev;
      } else {
        smoothPitchRef.current =
          smoothPitchRef.current + (rawElev - smoothPitchRef.current) * 0.28;
      }
    }

    // Limitar repintados React a ~16 Hz (ahorro notable de CPU y batería sin perder fluidez visual)
    const now = performance.now();
    if (now - lastUiCommitMsRef.current < 60) return;
    lastUiCommitMsRef.current = now;

    if (smoothPitchRef.current !== null) {
      setPitchDeg(Number(smoothPitchRef.current.toFixed(1)));
    }
    setIsAbsolute(absoluteFlag);
    if (iosNeedsCal !== null) {
      setCalibrationState(iosNeedsCal ? 'needs_calibration' : 'calibrated');
    } else if (!absoluteFlag) {
      setCalibrationState('needs_calibration');
    }
    setHeadingDeg(Number(smoothHeadingRef.current.toFixed(1)));
    setErrorDetail(null);
    setStatus('active');
  }, []);

  const attachListeners = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('deviceorientationabsolute', handleOrientation, true);
    window.addEventListener('deviceorientation', handleOrientation, true);
    void startNativeCompassAccuracyMonitor();
  }, [handleOrientation]);

  const detachListeners = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.removeEventListener('deviceorientationabsolute', handleOrientation, true);
    window.removeEventListener('deviceorientation', handleOrientation, true);
    void stopNativeCompassAccuracyMonitor();
  }, [handleOrientation]);

  // Escuchar precisión real del magnetómetro nativo en Android (0=UNRELIABLE, 1=LOW, 2=MEDIUM, 3=HIGH)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onNativeAcc = (ev: Event) => {
      const detail = (ev as CustomEvent<{ accuracy?: number }>).detail;
      if (typeof detail?.accuracy === 'number') {
        setNativeMagAccuracy(detail.accuracy);
        setCalibrationState(detail.accuracy <= 1 ? 'needs_calibration' : 'calibrated');
      }
    };
    window.addEventListener('mw-compass-accuracy', onNativeAcc);
    return () => window.removeEventListener('mw-compass-accuracy', onNativeAcc);
  }, []);

  const beginListening = useCallback(() => {
    activeRef.current = true;
    receivedReadingRef.current = false;
    hasAbsoluteStreamRef.current = false;
    listenStartedAtMsRef.current = performance.now();
    smoothHeadingRef.current = null;
    smoothPitchRef.current = null;
    detachListeners();
    attachListeners();

    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    fallbackTimerRef.current = setTimeout(() => {
      if (!receivedReadingRef.current && activeRef.current) {
        activeRef.current = false;
        detachListeners();
        setHeadingDeg(null);
        setStatus('unavailable');
      }
    }, 2_200);
  }, [attachListeners, detachListeners]);

  const stop = useCallback(() => {
    activeRef.current = false;
    receivedReadingRef.current = false;
    hasAbsoluteStreamRef.current = false;
    smoothHeadingRef.current = null;
    smoothPitchRef.current = null;
    detachListeners();
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    setHeadingDeg(null);
    setPitchDeg(null);
    setIsAbsolute(false);
    setCalibrationState('unknown');
    setNativeMagAccuracy(null);
    setStatus(needsUserGesture ? 'needs_permission' : 'idle');
  }, [detachListeners, needsUserGesture]);

  /**
   * Solicita permiso (debe llamarse directamente desde un click/tap) y arranca el sensor.
   */
  const start = useCallback(() => {
    if (!isSupported) {
      setStatus('unavailable');
      return;
    }

    setErrorDetail(null);

    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventConstructorWithPermission;
    if (typeof ctor?.requestPermission === 'function') {
      try {
        const permPromise = ctor.requestPermission();
        setStatus('requesting');
        permPromise
          .then((result) => {
            if (result === 'granted') {
              beginListening();
            } else {
              setErrorDetail(
                isIOSDevice()
                  ? 'Permiso bloqueado. Recarga en Safari (HTTPS) y pulsa Permitir en Movimiento y Orientación.'
                  : 'Sensores bloqueados por el navegador (p. ej. Brave Shields). Toca el icono junto a la URL → Permisos → Sensores de movimiento → Permitir y recarga.',
              );
              setStatus('denied');
            }
          })
          .catch((err: unknown) => {
            const msg = err instanceof Error ? err.message : '';
            setErrorDetail(
              isIOSDevice()
                ? 'Bloqueado por Safari. Recarga en HTTPS y permite el acceso a Movimiento y Orientación.'
                : `Bloqueado por el navegador${msg ? ` (${msg})` : ''}. En Brave/Chrome revisa el escudo o los permisos del sitio → Sensores de movimiento.`,
            );
            setStatus('denied');
          });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : '';
        setErrorDetail(
          msg
            ? `No se pudo solicitar permiso (${msg}).`
            : 'No se pudo solicitar permiso de brújula en este navegador.',
        );
        setStatus('denied');
      }
      return;
    }

    setStatus('requesting');
    beginListening();
  }, [beginListening, isSupported]);

  // Auto-arranque automático en navegadores que no requieren gesto previo
  useEffect(() => {
    if (!autoStart || !isSupported || needsUserGesture) return;
    beginListening();
    return () => {
      activeRef.current = false;
      detachListeners();
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, [autoStart, isSupported, needsUserGesture, beginListening, detachListeners]);

  // Ahorro de batería: desconectar magnetómetro/giroscopio al pasar a segundo plano o apagar pantalla
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const pauseSensors = () => {
      if (activeRef.current) {
        pausedForBgRef.current = true;
        detachListeners();
      }
    };
    const resumeSensors = () => {
      if (document.visibilityState === 'visible' && pausedForBgRef.current && activeRef.current) {
        pausedForBgRef.current = false;
        attachListeners();
      }
    };
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        pauseSensors();
      } else {
        resumeSensors();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('pagehide', pauseSensors);
    window.addEventListener('pageshow', resumeSensors);
    return () => {
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('pagehide', pauseSensors);
      window.removeEventListener('pageshow', resumeSensors);
    };
  }, [attachListeners, detachListeners]);

  useEffect(() => {
    return () => {
      activeRef.current = false;
      pausedForBgRef.current = false;
      detachListeners();
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, [detachListeners]);

  const needsCalibration =
    status === 'active' &&
    (calibrationState === 'needs_calibration' ||
      (nativeMagAccuracy !== null && nativeMagAccuracy <= 1) ||
      !isAbsolute);

  return {
    isSupported,
    needsUserGesture,
    status,
    headingDeg,
    pitchDeg,
    isAbsolute,
    calibrationState,
    needsCalibration,
    errorDetail,
    start,
    stop,
  };
}
