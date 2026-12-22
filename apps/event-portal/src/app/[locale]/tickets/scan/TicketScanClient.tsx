'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { demoCopy } from '@/libs/i18n/demo-copy';
import { withLocale } from '@/libs/i18n/localeRoutes';
import { ticketIdFromScan } from '@/libs/tickets/ticket-id-from-scan';

type BarcodeDetectorLike = {
  detect: (source: CanvasImageSource) => Promise<Array<{ rawValue?: string }>>;
};

function createDetector(): BarcodeDetectorLike | null {
  const Detector = (
    window as Window & {
      BarcodeDetector?: new (options: { formats: string[] }) => BarcodeDetectorLike;
    }
  ).BarcodeDetector;
  if (!Detector) return null;
  return new Detector({ formats: ['qr_code'] });
}

export function TicketScanClient() {
  const locale = String(useParams()?.locale ?? 'zh-TW');
  const copy = demoCopy(locale);
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ticketInput, setTicketInput] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [cameraReady, setCameraReady] = useState(false);

  const openTicket = (raw: string) => {
    const ticketId = ticketIdFromScan(raw);
    if (!ticketId) return;
    router.push(withLocale(`/tickets/verify/${ticketId}`, locale));
  };

  useEffect(() => {
    const detector = createDetector();
    const video = videoRef.current;
    if (!detector || !video || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(copy.scanCameraHint);
      return;
    }

    let stream: MediaStream | undefined;
    let stopped = false;
    let timer = 0;

    const scan = async () => {
      if (stopped || !videoRef.current) return;
      try {
        const codes = await detector.detect(videoRef.current);
        const raw = codes.find(code => code.rawValue)?.rawValue;
        if (raw) {
          openTicket(raw);
          return;
        }
      } catch {
        // Keep scanning until the staff member types a ticket number.
      }
      timer = window.setTimeout(scan, 400);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then(next => {
        if (stopped) {
          next.getTracks().forEach(track => track.stop());
          return;
        }
        stream = next;
        video.srcObject = next;
        return video.play();
      })
      .then(() => {
        if (!stopped) {
          setCameraReady(true);
          void scan();
        }
      })
      .catch(() => {
        if (!stopped) setCameraError(copy.scanCameraHint);
      });

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [copy.scanCameraHint, locale]);

  return (
    <div className='space-y-6'>
      <div className='rounded-lg bg-white p-6 shadow-md'>
        <h1 className='text-3xl font-bold text-gray-900'>{copy.scanTitle}</h1>
        <p className='mt-2 text-gray-600'>{copy.scanLead}</p>
        <p className='mt-2 text-sm text-gray-600'>{copy.scanGuestHint}</p>
      </div>

      <div className='rounded-lg bg-white p-6 shadow-md'>
        <video
          ref={videoRef}
          className={
            cameraReady
              ? 'mb-4 aspect-video w-full rounded-lg bg-gray-900'
              : 'hidden'
          }
          muted
          playsInline
          data-testid='ticket-scan-camera'
        />
        {cameraError ? (
          <p className='mb-4 text-sm text-gray-600' data-testid='ticket-scan-camera-hint'>
            {cameraError}
          </p>
        ) : (
          <p className='mb-4 text-sm text-gray-600'>{copy.scanCameraHint}</p>
        )}

        <form
          className='space-y-3'
          onSubmit={event => {
            event.preventDefault();
            openTicket(ticketInput);
          }}
        >
          <label className='block text-sm font-medium text-gray-900' htmlFor='ticket-scan-input'>
            {copy.scanTicketLabel}
          </label>
          <input
            id='ticket-scan-input'
            data-testid='ticket-scan-input'
            className='w-full rounded-md border border-gray-300 px-3 py-2'
            value={ticketInput}
            onChange={event => setTicketInput(event.target.value)}
            autoComplete='off'
          />
          <button
            type='submit'
            className='w-full rounded-md bg-gray-900 px-4 py-3 text-white'
            disabled={!ticketIdFromScan(ticketInput)}
          >
            {copy.scanSubmit}
          </button>
        </form>
      </div>
    </div>
  );
}
