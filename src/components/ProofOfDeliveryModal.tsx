import React, { useState } from 'react';
import { Camera, CheckCircle2, MapPin, RotateCcw, Upload, X } from 'lucide-react';
import { createProofSnapshotDataUrl, nowTimeLabel } from '../store/logic';
import {
  DELIVERY_HANDOFF_OPTIONS,
  type Delivery,
  type DeliveryHandoffType,
} from '../store/types';

interface ProofCaptureModalProps {
  delivery: Delivery;
  stage: 'pickup' | 'dropoff';
  locationLabel: string;
  onSave: (dataUrl: string, meta?: { handoff?: DeliveryHandoffType; note?: string }) => void;
  onClose: () => void;
}

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export const ProofCaptureModal: React.FC<ProofCaptureModalProps> = ({
  delivery,
  stage,
  locationLabel,
  onSave,
  onClose,
}) => {
  const existingUrl = stage === 'pickup' ? delivery.pickupPhotoUrl : delivery.dropoffPhotoUrl;
  const [previewUrl, setPreviewUrl] = useState<string>(existingUrl ?? '');
  const [isGenerated, setIsGenerated] = useState<boolean>(false);
  const [handoff, setHandoff] = useState<DeliveryHandoffType>(
    delivery.dropoffHandoff ?? 'Left at doorstep',
  );
  const [note, setNote] = useState<string>(delivery.dropoffNote ?? '');
  const [uploadError, setUploadError] = useState<string>('');

  const isPickup = stage === 'pickup';

  const handleSnap = () => {
    setUploadError('');
    const snap = createProofSnapshotDataUrl({
      stage,
      orderId: delivery.orderId,
      location: locationLabel,
      timestamp: nowTimeLabel(),
      handoff: isPickup ? 'Sealed bag collected by rider' : handoff,
      note: isPickup ? undefined : note.trim() || undefined,
    });
    setPreviewUrl(snap);
    setIsGenerated(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    try {
      setUploadError('');
      const dataUrl = await readImageAsDataUrl(file);
      setPreviewUrl(dataUrl);
      setIsGenerated(false);
    } catch {
      setUploadError('Unable to load the selected image. Try another file or snap a camera proof.');
    }
  };

  const handleConfirm = () => {
    if (!previewUrl) return;
    const finalUrl = isGenerated
      ? createProofSnapshotDataUrl({
          stage,
          orderId: delivery.orderId,
          location: locationLabel,
          timestamp: nowTimeLabel(),
          handoff: isPickup ? 'Sealed bag collected by rider' : handoff,
          note: isPickup ? undefined : note.trim() || undefined,
        })
      : previewUrl;

    onSave(
      finalUrl,
      isPickup ? undefined : { handoff, note: note.trim() },
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isPickup ? `Capture pickup proof for Order #${delivery.orderId}` : `Capture drop-off proof for Order #${delivery.orderId}`}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-[28px] bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#F5297F]">
              {isPickup ? 'Step 1 · Restaurant Pickup' : 'Step 2 · Customer Drop-off'}
            </div>
            <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white mt-0.5">
              {isPickup ? 'Capture Sealed Package Proof' : 'Capture Proof of Delivery'}
            </h2>
            <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA] mt-0.5">
              Order #{delivery.orderId} · {locationLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close proof capture modal"
            className="p-2 rounded-full hover:bg-[#FAE3EB] dark:hover:bg-[#262632] text-[#5D6581] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Viewfinder / Photo Preview */}
        <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#071C46]/5 dark:bg-[#121216] border border-[#FABFD7]/80 dark:border-[#2D2D3A] flex items-center justify-center">
          {previewUrl ? (
            <>
              <img
                src={previewUrl}
                alt={isPickup ? `Pickup proof preview for Order #${delivery.orderId}` : `Drop-off proof preview for Order #${delivery.orderId}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  setPreviewUrl('');
                  setIsGenerated(false);
                }}
                aria-label="Clear selected proof photo"
                className="absolute top-3 right-3 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#071C46]/85 text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </>
          ) : (
            <div className="text-center px-6 space-y-2">
              <Camera className="w-9 h-9 mx-auto text-[#F5297F]" />
              <div className="text-sm font-bold text-[#071C46] dark:text-white">
                {isPickup
                  ? 'Photograph the sealed order bag at the counter'
                  : 'Photograph the order at the doorstep or handoff'}
              </div>
              <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                Snap an instant timestamped camera proof or upload a photo from your device.
              </p>
            </div>
          )}
        </div>

        {/* Capture & Upload Controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleSnap}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#071C46] dark:bg-[#262632] hover:opacity-90 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-4 h-4 text-[#FB9CBE]" />
            <span>{previewUrl ? 'Retake Camera Snap' : 'Snap Camera Photo'}</span>
          </button>

          <label className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] hover:border-[#F5297F] text-xs font-bold text-[#071C46] dark:text-white cursor-pointer whitespace-nowrap">
            <Upload className="w-4 h-4 text-[#F5297F]" />
            <span>Upload Photo</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              aria-label="Upload proof photo file"
              className="sr-only"
            />
          </label>
        </div>

        {uploadError && (
          <p className="text-xs font-semibold text-[#F5297F]" role="alert">
            {uploadError}
          </p>
        )}

        {/* Drop-off Handoff & Note */}
        {!isPickup && (
          <div className="space-y-3 pt-1 border-t border-[#FABFD7]/40 dark:border-[#2D2D3A]">
            <div>
              <div className="text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1.5">
                Handoff Method
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DELIVERY_HANDOFF_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setHandoff(option)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      handoff === option
                        ? 'bg-[#F5297F] text-white'
                        : 'bg-[#FAE3EB]/70 dark:bg-[#262632] text-[#071C46] dark:text-[#E2E8F0]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor={`pod-note-${delivery.id}`}
                className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1"
              >
                Delivery Note (Optional)
              </label>
              <input
                id={`pod-note-${delivery.id}`}
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Left on bench outside unit 12A"
                className="w-full px-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm text-[#071C46] dark:text-white focus:outline-none focus:border-[#F5297F]"
              />
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!previewUrl}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F5297F] hover:bg-[#d91e6d] disabled:opacity-45 text-white text-xs font-extrabold cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isPickup ? 'Save Pickup Proof' : 'Save Drop-off Proof'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ProofViewerModalProps {
  delivery: Delivery;
  riderName?: string;
  orderAddress?: string;
  onClose: () => void;
}

export const ProofViewerModal: React.FC<ProofViewerModalProps> = ({
  delivery,
  riderName,
  orderAddress,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Proof of Delivery for Order #${delivery.orderId}`}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl rounded-[28px] bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#F5297F]">
              Verified Chain of Custody
            </div>
            <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white mt-0.5">
              Proof of Delivery · Order #{delivery.orderId}
            </h2>
            <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA] mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>Delivery #{delivery.id}</span>
              <span>·</span>
              <span>Rider: {riderName ?? 'Assigned Rider'}</span>
              {orderAddress && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#F5297F]" />
                    {orderAddress}
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close proof viewer"
            className="p-2 rounded-full hover:bg-[#FAE3EB] dark:hover:bg-[#262632] text-[#5D6581] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {/* Pickup Proof Column */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-[#071C46] dark:text-white">
                1. Restaurant Pickup Proof
              </span>
              <span className="font-mono text-[#5D6581] dark:text-[#A1A1AA]">
                {delivery.pickupPhotoAt || (delivery.pickupPhotoUrl ? 'Attached' : 'Pending')}
              </span>
            </div>
            {delivery.pickupPhotoUrl ? (
              <div className="rounded-2xl overflow-hidden border border-[#FABFD7]/70 dark:border-[#2D2D3A] aspect-[16/10] bg-[#121216]">
                <img
                  src={delivery.pickupPhotoUrl}
                  alt={`Pickup proof for Order #${delivery.orderId}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#FABFD7] dark:border-[#2D2D3A] aspect-[16/10] flex items-center justify-center text-xs text-[#5D6581] dark:text-[#A1A1AA] px-4 text-center">
                No pickup photo attached yet.
              </div>
            )}
          </div>

          {/* Drop-off Proof Column */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-[#071C46] dark:text-white">
                2. Doorstep Drop-off Proof
              </span>
              <span className="font-mono text-[#5D6581] dark:text-[#A1A1AA]">
                {delivery.dropoffPhotoAt || (delivery.dropoffPhotoUrl ? 'Attached' : 'Pending')}
              </span>
            </div>
            {delivery.dropoffPhotoUrl ? (
              <div className="rounded-2xl overflow-hidden border border-emerald-500/40 aspect-[16/10] bg-[#121216]">
                <img
                  src={delivery.dropoffPhotoUrl}
                  alt={`Drop-off proof for Order #${delivery.orderId}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#FABFD7] dark:border-[#2D2D3A] aspect-[16/10] flex items-center justify-center text-xs text-[#5D6581] dark:text-[#A1A1AA] px-4 text-center">
                No drop-off photo attached yet.
              </div>
            )}
            {(delivery.dropoffHandoff || delivery.dropoffNote) && (
              <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] pt-0.5">
                {delivery.dropoffHandoff && (
                  <span className="font-bold text-[#071C46] dark:text-white">
                    {delivery.dropoffHandoff}
                  </span>
                )}
                {delivery.dropoffHandoff && delivery.dropoffNote && <span> · </span>}
                {delivery.dropoffNote && <span>{delivery.dropoffNote}</span>}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
