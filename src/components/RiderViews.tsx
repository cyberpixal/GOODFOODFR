import React, { useState } from 'react';
import {
  Banknote,
  Bike,
  Camera,
  CheckCircle2,
  ExternalLink,
  Eye,
  MapPin,
  Navigation,
  PackageCheck,
  Store,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import {
  buildGoogleMapsDirectionsUrl,
  canRiderConfirmStep,
  formatProofSummary,
  rm,
} from '../store/logic';
import type { Delivery } from '../store/types';
import { ProofCaptureModal, ProofViewerModal } from './ProofOfDeliveryModal';

export const RiderDashboardView: React.FC = () => {
  const {
    me,
    deliveries,
    orders,
    restaurants,
    payments,
    users,
    riderOnline,
    setRiderOnline,
    setDeliveryStatus,
    attachDeliveryPhoto,
  } = useGoodFood();

  const [codConfirmDelivery, setCodConfirmDelivery] = useState<Delivery | null>(null);
  const [captureTarget, setCaptureTarget] = useState<{
    delivery: Delivery;
    stage: 'pickup' | 'dropoff';
    locationLabel: string;
  } | null>(null);
  const [viewerDelivery, setViewerDelivery] = useState<Delivery | null>(null);

  const myDeliveries = deliveries.filter((d) => d.riderUserId === me?.id);
  const displayList = myDeliveries.length > 0 ? myDeliveries : deliveries;
  const activeTasks = displayList.filter((d) => d.status !== 'Delivered');
  const recentTasks = displayList.slice(0, 6);

  const counts = {
    assigned: displayList.filter((d) => d.status === 'Assigned').length,
    picked: displayList.filter((d) => d.status === 'Picked up').length,
    delivered: displayList.filter((d) => d.status === 'Delivered').length,
  };

  const handleAdvance = (d: Delivery) => {
    const check = canRiderConfirmStep(d);
    if (!check.ok) return;

    if (d.status === 'Assigned') {
      setDeliveryStatus(d.id, 'Picked up');
      return;
    }
    const pay = payments.find((p) => p.orderId === d.orderId);
    const isCodPending = pay && pay.method === 'Cash on delivery' && pay.status !== 'Paid';
    if (isCodPending) {
      setCodConfirmDelivery(d);
      return;
    }
    setDeliveryStatus(d.id, 'Delivered');
  };

  const viewerOrder = viewerDelivery
    ? orders.find((o) => o.id === viewerDelivery.orderId)
    : undefined;
  const viewerRider = viewerDelivery
    ? users.find((u) => u.id === viewerDelivery.riderUserId)
    : undefined;

  return (
    <div className="space-y-6">
      {/* Rider Online Banner */}
      <div className="p-5 rounded-[28px] bg-[#071C46] text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-[#FB9CBE]">
            {riderOnline ? 'Online · Available for Dispatch' : 'Offline · Paused'}
          </div>
          <h2 className="text-2xl font-extrabold mt-1">
            Hi, {me?.name.split(' ')[0] ?? 'Rider'}
          </h2>
          <p className="text-xs text-[#FAE3EB]/80 mt-0.5">
            {riderOnline
              ? 'Capture pickup and doorstep drop-off proof photos to complete each delivery.'
              : 'Go online to start new pickups; active drop-offs can still be completed.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRiderOnline(!riderOnline)}
          className={`px-5 py-2.5 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
            riderOnline
              ? 'bg-emerald-500 text-white'
              : 'bg-white/15 text-white hover:bg-white/25'
          }`}
        >
          {riderOnline ? 'Online · Tap to Go Offline' : 'Offline · Tap to Go Online'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Assigned', value: counts.assigned },
          { label: 'On the Way', value: counts.picked },
          { label: 'Delivered', value: counts.delivered },
        ].map((st) => (
          <div
            key={st.label}
            className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A]"
          >
            <div className="text-2xl font-extrabold font-mono text-[#071C46] dark:text-white">
              {st.value}
            </div>
            <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">{st.label}</div>
          </div>
        ))}
      </div>

      {/* Active Delivery Tasks */}
      <section className="space-y-3">
        <h3 className="text-lg font-extrabold text-[#071C46] dark:text-white">
          Active Delivery Tasks
        </h3>
        {activeTasks.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] text-center space-y-2">
            <Bike className="w-8 h-8 mx-auto text-[#F5297F]" />
            <p className="text-sm font-bold">All caught up! No active deliveries.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {activeTasks.map((d) => {
              const order = orders.find((o) => o.id === d.orderId);
              const rest = restaurants.find((r) => r.id === order?.restId);
              const cust = users.find((u) => u.id === order?.customerId);
              const pay = payments.find((p) => p.orderId === d.orderId);
              const isCod = pay && pay.method === 'Cash on delivery' && pay.status !== 'Paid';
              const pickupAddr = rest ? `${rest.address}, ${rest.area}` : 'Jalan Ampang, KLCC';
              const dropAddr = order?.address ?? '12 Jalan Ampang, Kuala Lumpur';
              const pickupUrl = buildGoogleMapsDirectionsUrl(pickupAddr);
              const dropUrl = buildGoogleMapsDirectionsUrl(dropAddr);

              const activeStage: 'pickup' | 'dropoff' =
                d.status === 'Assigned' ? 'pickup' : 'dropoff';
              const activeLocation =
                activeStage === 'pickup'
                  ? `${rest?.name ?? 'Restaurant'} · ${pickupAddr}`
                  : dropAddr;
              const currentPhoto =
                activeStage === 'pickup' ? d.pickupPhotoUrl : d.dropoffPhotoUrl;
              const currentPhotoAt =
                activeStage === 'pickup' ? d.pickupPhotoAt : d.dropoffPhotoAt;
              const stepCheck = canRiderConfirmStep(d);
              const blockedByOffline = d.status === 'Assigned' && !riderOnline;

              return (
                <article
                  key={d.id}
                  className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-lg font-extrabold text-[#071C46] dark:text-white">
                        Order #{d.orderId}
                      </span>
                      <span className="text-xs font-extrabold uppercase tracking-wide text-[#F5297F]">
                        {d.status === 'Assigned' ? 'Go to Restaurant' : 'On the way'}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-start gap-2">
                        <Store className="w-4 h-4 text-[#F5297F] shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-[#071C46] dark:text-white">
                            Pickup · {rest?.name ?? 'Restaurant'}
                          </div>
                          <div className="text-[#5D6581] dark:text-[#A1A1AA]">{pickupAddr}</div>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-[#071C46] dark:text-[#FB9CBE] shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-[#071C46] dark:text-white">
                            Drop-off · {cust?.name ?? 'Customer'}
                          </div>
                          <div className="text-[#5D6581] dark:text-[#A1A1AA]">{dropAddr}</div>
                        </div>
                      </div>

                      <div
                        className={`flex items-center gap-2 pt-1 font-bold ${
                          isCod ? 'text-[#F5297F]' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        <Banknote className="w-4 h-4 shrink-0" />
                        <span>
                          {isCod
                            ? `CASH ON DELIVERY · Collect ${rm(pay.amount)}`
                            : `${pay?.method ?? 'Paid'} · ${pay?.status ?? 'Paid'}`}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={pickupUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] text-xs font-bold hover:border-[#F5297F]"
                      >
                        <Navigation className="w-3.5 h-3.5 text-[#F5297F]" />
                        <span>Pickup Map</span>
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </a>
                      <a
                        href={dropUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] text-xs font-bold hover:border-[#F5297F]"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#F5297F]" />
                        <span>Drop-off Map</span>
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </a>
                    </div>

                    {/* Proof of Delivery Stage Section */}
                    <div className="pt-3 border-t border-[#FABFD7]/40 dark:border-[#2D2D3A] space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-extrabold text-[#071C46] dark:text-white">
                          {activeStage === 'pickup'
                            ? 'Pickup Proof Photo'
                            : 'Drop-off Proof of Delivery'}
                        </span>
                        {d.status === 'Picked up' && d.pickupPhotoUrl && (
                          <button
                            type="button"
                            onClick={() => setViewerDelivery(d)}
                            className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Pickup Verified ({d.pickupPhotoAt || 'Saved'})
                          </button>
                        )}
                      </div>

                      {currentPhoto ? (
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setViewerDelivery(d)}
                            aria-label={`Inspect proof photo for Order #${d.orderId}`}
                            className="w-20 h-14 rounded-xl overflow-hidden border border-[#FABFD7] dark:border-[#2D2D3A] shrink-0 cursor-pointer"
                          >
                            <img
                              src={currentPhoto}
                              alt={`${activeStage} proof for Order #${d.orderId}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <div className="flex-1 min-w-0 text-xs">
                            <div className="font-bold text-emerald-600 dark:text-emerald-400">
                              {activeStage === 'pickup' ? 'Pickup photo ready' : 'Drop-off photo ready'}{' '}
                              <span className="font-mono">
                                · {currentPhotoAt || 'Attached'}
                              </span>
                            </div>
                            {activeStage === 'dropoff' && (d.dropoffHandoff || d.dropoffNote) && (
                              <div className="text-[#5D6581] dark:text-[#A1A1AA] truncate mt-0.5">
                                {d.dropoffHandoff}
                                {d.dropoffNote ? ` · ${d.dropoffNote}` : ''}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setCaptureTarget({
                                delivery: d,
                                stage: activeStage,
                                locationLabel: activeLocation,
                              })
                            }
                            className="px-3 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] text-xs font-bold hover:border-[#F5297F] cursor-pointer shrink-0"
                          >
                            Retake
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                            {stepCheck.reason}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setCaptureTarget({
                                delivery: d,
                                stage: activeStage,
                                locationLabel: activeLocation,
                              })
                            }
                            aria-label={`Attach ${activeStage} proof for Order #${d.orderId}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#071C46] dark:bg-[#262632] text-white text-xs font-bold hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Camera className="w-3.5 h-3.5 text-[#FB9CBE]" />
                            <span>
                              {activeStage === 'pickup' ? 'Attach Pickup Proof' : 'Attach Drop-off Proof'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={blockedByOffline || !stepCheck.ok}
                    onClick={() => handleAdvance(d)}
                    className="w-full py-2.5 rounded-full bg-[#F5297F] hover:bg-[#d91e6d] disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {d.status === 'Assigned' ? (
                      <>
                        <PackageCheck className="w-4 h-4" />
                        <span>
                          {stepCheck.ok ? 'Start Pickup / Picked up' : 'Pickup Photo Required First'}
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {stepCheck.ok ? 'Mark Delivered' : 'Drop-off Proof Required First'}
                        </span>
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Activity */}
      <section className="space-y-2.5">
        <h3 className="text-lg font-extrabold text-[#071C46] dark:text-white">
          Recent Delivery Activity
        </h3>
        <div className="space-y-2">
          {recentTasks.map((d) => {
            const hasAnyProof = Boolean(d.pickupPhotoUrl || d.dropoffPhotoUrl);
            return (
              <div
                key={d.id}
                className="p-3.5 rounded-2xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/60 dark:border-[#2D2D3A] flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <div>
                    <span className="font-bold">Delivery #{d.id}</span> · Order #{d.orderId}
                  </div>
                  <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] font-mono">
                    Pickup: {d.pickup || '-'} · Delivered: {d.done || '-'}
                  </div>
                  <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] mt-0.5">
                    {formatProofSummary(d)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {hasAnyProof && (
                    <button
                      type="button"
                      onClick={() => setViewerDelivery(d)}
                      aria-label={`View proof for Delivery #${d.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] hover:border-[#F5297F] text-xs font-bold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#F5297F]" />
                      <span>View Proof</span>
                    </button>
                  )}
                  <span className="text-xs font-bold text-[#071C46] dark:text-[#FB9CBE]">
                    {d.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Proof Capture Modal */}
      {captureTarget && (
        <ProofCaptureModal
          delivery={captureTarget.delivery}
          stage={captureTarget.stage}
          locationLabel={captureTarget.locationLabel}
          onClose={() => setCaptureTarget(null)}
          onSave={(dataUrl, meta) => {
            attachDeliveryPhoto(captureTarget.delivery.id, captureTarget.stage, dataUrl, meta);
            setCaptureTarget(null);
          }}
        />
      )}

      {/* Proof Viewer Modal */}
      {viewerDelivery && (
        <ProofViewerModal
          delivery={viewerDelivery}
          riderName={viewerRider?.name}
          orderAddress={viewerOrder?.address}
          onClose={() => setViewerDelivery(null)}
        />
      )}

      {/* Cash Collection Confirm Modal */}
      {codConfirmDelivery && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm cash collection"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-6 space-y-4">
            <h2 className="text-lg font-extrabold">Collect Cash on Delivery</h2>
            {codConfirmDelivery.dropoffPhotoUrl && (
              <div className="flex items-center gap-3 pb-2 border-b border-[#FABFD7]/40 dark:border-[#2D2D3A]">
                <img
                  src={codConfirmDelivery.dropoffPhotoUrl}
                  alt={`Drop-off proof for Order #${codConfirmDelivery.orderId}`}
                  referrerPolicy="no-referrer"
                  className="w-16 h-12 rounded-xl object-cover border border-emerald-500/40 shrink-0"
                />
                <div className="text-xs">
                  <div className="font-bold text-emerald-600 dark:text-emerald-400">
                    Drop-off proof verified
                  </div>
                  <div className="text-[#5D6581] dark:text-[#A1A1AA]">
                    {codConfirmDelivery.dropoffHandoff ?? 'Delivered'}
                  </div>
                </div>
              </div>
            )}
            <p className="text-sm text-[#5D6581] dark:text-[#A1A1AA]">
              Confirm you collected{' '}
              <span className="font-mono font-bold text-[#F5297F]">
                {rm(
                  payments.find((p) => p.orderId === codConfirmDelivery.orderId)?.amount ?? 0,
                )}
              </span>{' '}
              in cash from the customer before marking Order #{codConfirmDelivery.orderId} delivered.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCodConfirmDelivery(null)}
                className="px-4 py-2 text-xs font-bold text-[#5D6581] cursor-pointer"
              >
                Not yet
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeliveryStatus(codConfirmDelivery.id, 'Delivered');
                  setCodConfirmDelivery(null);
                }}
                className="px-5 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
              >
                Cash Collected & Delivered
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
