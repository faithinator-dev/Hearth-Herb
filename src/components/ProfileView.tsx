import React, { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Database,
  LogOut,
  RefreshCw,
  RotateCcw,
  User as UserIcon,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DIETARY_OPTIONS, MeasurementUnit } from '../types/recipe';

interface ProfileViewProps {
  onOpenFlutterModal: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ onOpenFlutterModal }) => {
  const {
    user,
    profile,
    openAuthModal,
    logout,
    updateProfile,
    isOnline,
    simulatedOffline,
    setSimulatedOffline,
    syncQueue,
    isSyncing,
    flushSyncQueue,
    cachedImageCount,
    cacheAllFavoritesOffline,
    replayOnboarding,
  } = useApp();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [measurementUnit, setMeasurementUnit] = useState<MeasurementUnit>(
    profile?.measurementUnit || 'metric'
  );
  const [offlineAutoCache, setOfflineAutoCache] = useState(profile?.offlineAutoCache ?? true);
  const [dietaryPreferences, setDietaryPreferences] = useState<string[]>(
    profile?.dietaryPreferences || []
  );

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setBio(profile.bio);
    setMeasurementUnit(profile.measurementUnit);
    setOfflineAutoCache(profile.offlineAutoCache);
    setDietaryPreferences(profile.dietaryPreferences);
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    await updateProfile({
      ...profile,
      displayName: displayName.trim() || 'Home Cook',
      bio: bio.trim(),
      measurementUnit,
      offlineAutoCache,
      dietaryPreferences,
      updatedAtMs: Date.now(),
    });
  };

  const toggleDietary = (tag: string) => {
    setDietaryPreferences((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 8 ? [...prev, tag] : prev
    );
  };

  return (
    <div className="space-y-8 pb-12 max-w-4xl">
      <div>
        <h1 className="font-editorial text-3xl font-semibold text-slate-900">
          Profile &amp; Account Settings
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage your culinary preferences, offline cache, and Firebase synchronization.
        </p>
      </div>

      {/* Account Card */}
      {!user ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
              <UserIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Guest Session</h2>
              <p className="text-sm text-slate-600">
                Sign in with Google to sync recipes, favorites, and personal preferences.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAuthModal}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors shrink-0 cursor-pointer"
          >
            Sign In
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-4">
              {profile?.photoUrl ? (
                <img
                  src={profile.photoUrl}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-editorial text-xl font-semibold">
                  {(profile?.displayName || 'H').charAt(0)}
                </div>
              )}
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{profile?.displayName}</h2>
                <p className="text-sm text-slate-500">{profile?.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 self-start sm:self-auto cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Display Name</label>
              <input
                type="text"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Default Measurement Units
              </label>
              <select
                value={measurementUnit}
                onChange={(e) => setMeasurementUnit(e.target.value as MeasurementUnit)}
                className="w-full min-h-[42px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                <option value="metric">Metric (g, ml, °C)</option>
                <option value="imperial">Imperial (oz, cups, °F)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Kitchen Bio</label>
            <textarea
              rows={2}
              maxLength={280}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-2">
              Dietary Preferences
            </label>
            <div className="flex flex-wrap gap-2">
              {DIETARY_OPTIONS.map((tag) => {
                const active = dietaryPreferences.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleDietary(tag)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-800 border-emerald-800 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={offlineAutoCache}
                onChange={(e) => setOfflineAutoCache(e.target.checked)}
                className="w-4 h-4 accent-emerald-800 rounded"
              />
              Automatically cache favorited recipes &amp; photos for offline access
            </label>

            <button
              type="submit"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Save Preferences
            </button>
          </div>
        </form>
      )}

      {/* Offline Persistence & Sync Queue Controls */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-editorial text-xl font-semibold text-slate-900">
              Offline Cache &amp; Synchronization
            </h2>
            <p className="text-sm text-slate-600">
              Test offline write queueing, inspect pending mutations, and manage cached photography.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSimulatedOffline(!simulatedOffline)}
            className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
              simulatedOffline
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isOnline ? <Wifi className="w-4 h-4 text-emerald-700" /> : <WifiOff className="w-4 h-4 text-amber-700" />}
            {simulatedOffline ? 'Go Back Online' : 'Simulate Offline Mode'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 tabular-nums">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Connection State</p>
            <p className="text-base font-semibold text-slate-900 mt-1">
              {isOnline ? 'Connected to Firebase' : 'Offline (Local Queue Active)'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Queued Sync Operations</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{syncQueue.length} pending</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Cached Recipe Images</p>
            <p className="text-base font-semibold text-slate-900 mt-1">{cachedImageCount} cached</p>
          </div>
        </div>

        {syncQueue.length > 0 && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-amber-900">
                Pending Offline Queue (deduplicated by target ID)
              </p>
              {isOnline && user && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void flushSyncQueue()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 hover:underline cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  Sync Now
                </button>
              )}
            </div>
            <ul className="space-y-1 text-xs font-mono text-amber-900">
              {syncQueue.map((op) => (
                <li key={op.opKey}>
                  {op.type} · {op.targetId}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => void cacheAllFavoritesOffline()}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Database className="w-4 h-4" />
            Pre-cache Images Now
          </button>

          <button
            type="button"
            onClick={replayOnboarding}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Replay Onboarding
          </button>

          <button
            type="button"
            onClick={onOpenFlutterModal}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Code2 className="w-4 h-4" />
            Flutter Project &amp; Setup Guide
          </button>
        </div>
      </section>
    </div>
  );
};
