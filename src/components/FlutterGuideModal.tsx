import React from 'react';
import { X } from 'lucide-react';

interface FlutterGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const FlutterGuideModal: React.FC<FlutterGuideModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="flutter-guide-title"
    >
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-3xl overflow-hidden max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="flutter-guide-title" className="font-editorial text-xl font-semibold text-slate-900">
            Flutter Project Architecture &amp; Firebase Setup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Flutter guide"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6 text-sm text-slate-700 leading-relaxed">
          <p>
            The complete, runnable Flutter project is included in the workspace under{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">flutter_app/</code>{' '}
            and shares the exact same Firestore data model and security rules deployed for this project (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">verdant-invention-l3kqt</code>).
          </p>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">1. Architecture Highlights</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>State &amp; Routing</strong>: <code className="font-mono text-xs">flutter_riverpod</code> + <code className="font-mono text-xs">go_router</code> with <code className="font-mono text-xs">StatefulShellRoute.indexedStack</code> for persistent bottom-tab state.
              </li>
              <li>
                <strong>Offline Persistence &amp; Queue</strong>: Cloud Firestore unlimited local cache + a Hive-backed <code className="font-mono text-xs">OfflineSyncService</code> listening to <code className="font-mono text-xs">connectivity_plus</code>. Mutations are deduplicated by <code className="font-mono text-xs">opKey</code> and guarded by <code className="font-mono text-xs">version</code> + <code className="font-mono text-xs">clientUpdatedAt</code>.
              </li>
              <li>
                <strong>URL Image Caching</strong>: Stores recipe photos strictly as URLs and caches assets on disk via <code className="font-mono text-xs">cached_network_image</code> + <code className="font-mono text-xs">flutter_cache_manager</code>.
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">2. Run Locally with FlutterFire</h3>
            <pre className="p-4 rounded-2xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto">
{`cd flutter_app
flutter pub get
dart pub global activate flutterfire_cli
flutterfire configure --project=verdant-invention-l3kqt
flutter run`}
            </pre>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">3. External Firebase Console Steps</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Enable Email/Password and Google Sign-In under <strong>Authentication → Sign-in method</strong>.</li>
              <li>Add Android SHA-1 &amp; SHA-256 fingerprints in Project Settings for Google Sign-In.</li>
              <li>For iOS, add <code className="font-mono text-xs">REVERSED_CLIENT_ID</code> URL scheme to <code className="font-mono text-xs">Info.plist</code>.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
