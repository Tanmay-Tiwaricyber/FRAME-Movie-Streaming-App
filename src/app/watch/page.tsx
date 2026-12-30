'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import '../watch.css';
import '../remote.css';
import {
  ArrowDownToLine, ArrowLeft, ArrowUpRight, Captions, Check, ChevronLeft, ChevronRight,
  CircleAlert, Clapperboard, Download, ExternalLink, FastForward, Keyboard, Languages, LoaderCircle,
  Lock, Maximize2, Menu, Minimize2, Monitor, MonitorPlay, Moon, Pause, PictureInPicture2, Play,
  Radio, RefreshCw, RotateCcw, RotateCw, SkipForward, Smartphone, Unlock, Users,
  Volume2, VolumeX, X,
} from 'lucide-react';
import {
  formatPlaybackTime,
  getTitleProgress,
  saveWatchProgress,
} from '@/lib/watchProgress';
import { getTitleStatus, setTitleStatus } from '@/lib/watchlistStore';
import { extractAudioLanguage, extractStreamTags, parseSubtitleFile, type SubtitleCue } from '@/lib/subtitles';

type Host = { id: string; name: string; k: string };
type Episode = { ep: string | null; hosts: Host[] };
type Option = { id: string; name: string; kind: string; k: string; ks: string };
type ApiError = { error?: string };

function slugify(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '') || 'watch';
}

async function safeJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    const clean = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    throw new Error(clean || `Server returned an unexpected response (${res.status}).`);
  }
}

function WatchContent() {
  const params = useSearchParams();
  const titleId = params.get('id') || '';
  const groupKey = params.get('group') || '';
  const initialEpParam = Number(params.get('ep'));
  const syncTimeParam = Number(params.get('t'));
  const syncRoom = params.get('room') || '';

  const [title, setTitle] = useState('Now playing');
  const [posterUrl, setPosterUrl] = useState('');
  const [kind, setKind] = useState('');
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [selectedEpisodeIndex, setSelectedEpisodeIndex] = useState(0);
  const [selectedHostKey, setSelectedHostKey] = useState('');
  const [options, setOptions] = useState<Option[]>([]);
  const [playerUrl, setPlayerUrl] = useState('');
  const [playerMode, setPlayerMode] = useState<'direct' | 'gateway'>('direct');
  const [activeOption, setActiveOption] = useState<Option | null>(null);
  const fallbackAttempted = useRef(false);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState(false);
  const [starting, setStarting] = useState('');
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');
  const [playerError, setPlayerError] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [autoPlay, setAutoPlay] = useState(true);
  const [theaterMode, setTheaterMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRotated, setIsRotated] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [screenLocked, setScreenLocked] = useState(false);
  const [brightness, setBrightness] = useState(1);
  const [seekFeedback, setSeekFeedback] = useState('');
  const [resumePrompt, setResumePrompt] = useState<number | null>(null);
  const [sleepMinutes, setSleepMinutes] = useState<number | 'end' | 0>(0);
  const [sleepRemaining, setSleepRemaining] = useState<number>(0);
  const [upNextCountdown, setUpNextCountdown] = useState<number | null>(null);
  const [showSkipIntro, setShowSkipIntro] = useState(false);
  const [introSkipped, setIntroSkipped] = useState(false);
  const [skipIntroSeconds, setSkipIntroSeconds] = useState(85);
  const [autoSkipIntro, setAutoSkipIntro] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');

  // Custom Subtitle State
  const [subCues, setSubCues] = useState<SubtitleCue[]>([]);
  const [subName, setSubName] = useState('');
  const [subOffset, setSubOffset] = useState(0);
  const [subSize, setSubSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [subBg, setSubBg] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);

  // Audio track & language switching state
  const [audioTracks, setAudioTracks] = useState<{ index: number; label: string; lang: string; enabled: boolean }[]>([]);
  const [audioOpen, setAudioOpen] = useState(false);
  const [audioFilter, setAudioFilter] = useState('All');

  const videoRef = useRef<HTMLVideoElement>(null);
  const videoWindowRef = useRef<HTMLDivElement>(null);
  const subInputRef = useRef<HTMLInputElement>(null);
  const feedbackTimer = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' }>({ time: 0, side: 'left' });
  const touchSwipeRef = useRef<{ startY: number; side: 'left' | 'right'; startVal: number } | null>(null);
  const lastSavedAtRef = useRef<number>(0);
  const syncAppliedRef = useRef(false);
  const completedMarkedRef = useRef(false);

  const episodeLabel = useCallback(
    (episode: Episode, index: number) => episode.ep ? `Episode ${episode.ep}` : episodes.length > 1 ? `Part ${index + 1}` : 'Feature',
    [episodes.length],
  );

  useEffect(() => {
    let alive = true;
    if (!groupKey) {
      setError('This player link is missing its source selection. Return to the title page and choose a version.');
      setLoading(false);
      return () => { alive = false; };
    }
    setLoading(true);
    setError('');
    Promise.all([
      fetch(`/api/v1/episodes?k=${encodeURIComponent(groupKey)}`).then(async (res) => {
        const data = await safeJson<{ items?: Episode[] } & ApiError>(res);
        if (!res.ok || data.error) throw new Error(data.error || 'Could not find sources for this version.');
        return data.items || [];
      }),
      titleId ? fetch(`/api/v1/title/${encodeURIComponent(titleId)}`).then((res) => safeJson<{ meta?: { name?: string; poster?: string }; title?: string; kind?: string }>(res)).catch(() => null) : Promise.resolve(null),
    ]).then(([items, detail]) => {
      if (!alive) return;
      setEpisodes(items);
      const safeEp = Number.isInteger(initialEpParam) && initialEpParam >= 0 && initialEpParam < items.length ? initialEpParam : 0;
      setSelectedEpisodeIndex(safeEp);
      setTitle(detail?.meta?.name || detail?.title || 'Now playing');
      setPosterUrl(detail?.meta?.poster || '');
      setKind(detail?.kind || '');
      if (!items.length) setError('No playable sources were returned for this version. Try another version on the title page.');
    }).catch((err: unknown) => {
      if (alive) setError(err instanceof Error ? err.message : 'Could not load the available sources.');
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [groupKey, titleId, initialEpParam]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate;
  }, [playbackRate, playerUrl]);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === videoWindowRef.current);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      if (feedbackTimer.current) window.clearTimeout(feedbackTimer.current);
    };
  }, []);

  const showFeedback = useCallback((text: string) => {
    setSeekFeedback(text);
    if (feedbackTimer.current) window.clearTimeout(feedbackTimer.current);
    feedbackTimer.current = window.setTimeout(() => setSeekFeedback(''), 850);
  }, []);

  const jumpPlayback = useCallback((seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    const hasDuration = Number.isFinite(video.duration) && video.duration > 1;
    const maxTime = hasDuration ? Math.max(0, video.duration - 0.5) : Number.POSITIVE_INFINITY;
    const wasPlaying = !video.paused;
    video.currentTime = Math.max(0, Math.min(maxTime, video.currentTime + seconds));
    if (wasPlaying || autoPlay) {
      void video.play().catch(() => undefined);
    }
    showFeedback(seconds < 0 ? `${seconds}s` : `+${seconds}s`);
  }, [autoPlay, showFeedback]);

  const triggerSkipIntro = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const hasDuration = Number.isFinite(video.duration) && video.duration > 1;
    const maxTime = hasDuration ? Math.max(0, video.duration - 0.5) : Number.POSITIVE_INFINITY;
    video.currentTime = Math.min(maxTime, video.currentTime + skipIntroSeconds);
    setIntroSkipped(true);
    setShowSkipIntro(false);
    void video.play().catch(() => undefined);
    showFeedback(`Skipped Intro (+${skipIntroSeconds}s)`);
  }, [skipIntroSeconds, showFeedback]);
  const togglePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => undefined);
      showFeedback('Play');
    } else {
      video.pause();
      showFeedback('Paused');
    }
  }, [showFeedback]);

  const toggleScreenRotate = useCallback(async () => {
    const target = videoWindowRef.current;
    const orientation = (typeof screen !== 'undefined' ? screen.orientation : undefined) as (ScreenOrientation & {
      lock?: (mode: string) => Promise<void>;
      unlock?: () => void;
    }) | undefined;

    const nextLandscape = !isRotated;
    try {
      if (target && !document.fullscreenElement && target.requestFullscreen && nextLandscape) {
        await target.requestFullscreen().catch(() => undefined);
      }
      if (orientation?.lock) {
        await orientation.lock(nextLandscape ? 'landscape' : 'portrait');
        setIsRotated(nextLandscape);
        showFeedback(nextLandscape ? 'Landscape' : 'Portrait');
        return;
      }
    } catch {
      /* fallback to CSS rotation below */
    }
    setIsRotated(nextLandscape);
    showFeedback(nextLandscape ? 'Rotated 90°' : 'Normal view');
  }, [isRotated, showFeedback]);

  const toggleFullscreen = useCallback(async () => {
    const target = videoWindowRef.current;
    if (!target) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (target.requestFullscreen) {
        await target.requestFullscreen();
      } else {
        const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
        video?.webkitEnterFullscreen?.();
      }
    } catch {
      const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
      video?.webkitEnterFullscreen?.();
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const video = videoRef.current as (HTMLVideoElement & {
      requestPictureInPicture?: () => Promise<PictureInPictureWindow>;
    }) | null;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        showFeedback('PiP off');
      } else if (video.requestPictureInPicture) {
        await video.requestPictureInPicture();
        showFeedback('Picture-in-Picture');
      } else {
        showFeedback('PiP unsupported');
      }
    } catch {
      showFeedback('PiP unavailable');
    }
  }, [showFeedback]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
    showFeedback(video.muted ? 'Muted' : 'Sound on');
  }, [showFeedback]);

  const persistProgress = useCallback((force = false) => {
    const video = videoRef.current;
    if (!video || !titleId || !groupKey || !playerUrl) return;
    const now = Date.now();
    if (!force && now - lastSavedAtRef.current < 4500) return;
    if (video.currentTime < 3) return;
    lastSavedAtRef.current = now;
    const ep = episodes[selectedEpisodeIndex];
    saveWatchProgress({
      id: titleId,
      groupKey,
      title,
      poster: posterUrl,
      kind,
      episodeIndex: selectedEpisodeIndex,
      episodeLabel: ep ? episodeLabel(ep, selectedEpisodeIndex) : undefined,
      hostKey: selectedHostKey,
      currentTime: video.currentTime,
      duration: Number.isFinite(video.duration) ? video.duration : 0,
      updatedAt: now,
    });
  }, [episodeLabel, episodes, groupKey, kind, playerUrl, posterUrl, selectedEpisodeIndex, selectedHostKey, title, titleId]);

  useEffect(() => {
    if (!playerUrl || !titleId) {
      setResumePrompt(null);
      return;
    }
    const saved = getTitleProgress(titleId, selectedEpisodeIndex);
    if (saved && saved.currentTime > 15 && (!saved.duration || saved.currentTime < saved.duration - 20)) {
      setResumePrompt(saved.currentTime);
    } else {
      setResumePrompt(null);
    }
  }, [playerUrl, titleId, selectedEpisodeIndex]);

  useEffect(() => {
    if (typeof sleepMinutes !== 'number' || sleepMinutes <= 0) {
      setSleepRemaining(0);
      return;
    }
    setSleepRemaining(sleepMinutes * 60);
    const interval = window.setInterval(() => {
      setSleepRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          videoRef.current?.pause();
          setSleepMinutes(0);
          showFeedback('Sleep timer paused');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sleepMinutes, showFeedback]);

  const selectedEpisode = episodes[selectedEpisodeIndex] || null;
  const selectedHost = selectedEpisode?.hosts?.find((host) => host.k === selectedHostKey) || null;
  const originalTitleUrl = titleId ? `https://histream.lol/t/${encodeURIComponent(titleId)}/${slugify(title)}` : 'https://histream.lol/';
  const hasPrevEpisode = selectedEpisodeIndex > 0;
  const hasNextEpisode = selectedEpisodeIndex < episodes.length - 1;

  const chooseEpisode = useCallback((index: number) => {
    setSelectedEpisodeIndex(index);
    setSelectedHostKey('');
    setOptions([]);
    setPlayerUrl('');
    setActiveOption(null);
    setPlayerMode('direct');
    fallbackAttempted.current = false;
    setDownloadUrl('');
    setPlayerError(false);
    setError('');
    setUpNextCountdown(null);
    setIntroSkipped(false);
    setShowSkipIntro(false);
  }, []);

  useEffect(() => {
    if (upNextCountdown === null) return;
    if (upNextCountdown <= 0) {
      setUpNextCountdown(null);
      if (hasNextEpisode) chooseEpisode(selectedEpisodeIndex + 1);
      return;
    }
    const timer = window.setTimeout(() => setUpNextCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(timer);
  }, [upNextCountdown, hasNextEpisode, selectedEpisodeIndex, chooseEpisode]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (isInput) return;

      if (event.key === '?' || (event.key === '/' && event.shiftKey)) {
        event.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }
      if (event.key === 'Escape') {
        setShortcutsOpen(false);
        setSettingsOpen(false);
        return;
      }
      if (!playerUrl || screenLocked) return;
      const video = videoRef.current;

      switch (event.key.toLowerCase()) {
        case ' ':
        case 'k':
          if (!video) return;
          event.preventDefault();
          if (video.paused) {
            void video.play().catch(() => undefined);
            showFeedback('Play');
          } else {
            video.pause();
            showFeedback('Paused');
          }
          break;
        case 'j':
        case 'arrowleft':
          event.preventDefault();
          jumpPlayback(-10);
          break;
        case 'l':
        case 'arrowright':
          event.preventDefault();
          jumpPlayback(10);
          break;
        case 'arrowup':
          if (!video) return;
          event.preventDefault();
          video.volume = Math.min(1, Math.round((video.volume + 0.1) * 10) / 10);
          showFeedback(`Vol ${Math.round(video.volume * 100)}%`);
          break;
        case 'arrowdown':
          if (!video) return;
          event.preventDefault();
          video.volume = Math.max(0, Math.round((video.volume - 0.1) * 10) / 10);
          showFeedback(`Vol ${Math.round(video.volume * 100)}%`);
          break;
        case 'm':
          event.preventDefault();
          toggleMute();
          break;
        case 'f':
          event.preventDefault();
          void toggleFullscreen();
          break;
        case 'p':
          event.preventDefault();
          void togglePiP();
          break;
        case 't':
          event.preventDefault();
          setTheaterMode((v) => !v);
          break;
        case 'n':
          if (hasNextEpisode) {
            event.preventDefault();
            chooseEpisode(selectedEpisodeIndex + 1);
          }
          break;
        case 's':
          if (showSkipIntro) {
            event.preventDefault();
            triggerSkipIntro();
          }
          break;
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playerUrl, screenLocked, jumpPlayback, toggleMute, toggleFullscreen, togglePiP, showFeedback, hasNextEpisode, chooseEpisode, selectedEpisodeIndex, showSkipIntro, triggerSkipIntro]);

  const availableAudioLangs = useMemo(() => {
    const langs = new Set<string>();
    for (const opt of options) {
      const lang = extractAudioLanguage(opt.name);
      if (lang) langs.add(lang);
    }
    return Array.from(langs);
  }, [options]);

  const filteredOptions = useMemo(() => {
    if (audioFilter === 'All') return options;
    return options.filter((opt) => extractAudioLanguage(opt.name) === audioFilter);
  }, [options, audioFilter]);

  function syncVideoAudioTracks() {
    const video = videoRef.current as (HTMLVideoElement & {
      audioTracks?: ArrayLike<{ label?: string; language?: string; enabled: boolean }>;
    }) | null;
    if (!video?.audioTracks || video.audioTracks.length === 0) {
      setAudioTracks([]);
      return;
    }
    const list = Array.from(video.audioTracks).map((track, index) => ({
      index,
      label: track.label || track.language || `Track ${index + 1}`,
      lang: track.language || '',
      enabled: track.enabled,
    }));
    setAudioTracks(list);
  }

  function switchEmbeddedAudioTrack(targetIndex: number) {
    const video = videoRef.current as (HTMLVideoElement & {
      audioTracks?: ArrayLike<{ label?: string; language?: string; enabled: boolean }>;
    }) | null;
    if (!video?.audioTracks) return;
    for (let i = 0; i < video.audioTracks.length; i++) {
      video.audioTracks[i].enabled = i === targetIndex;
    }
    syncVideoAudioTracks();
    const chosen = video.audioTracks[targetIndex];
    showFeedback(`Audio: ${chosen?.label || chosen?.language || `Track ${targetIndex + 1}`}`);
    setAudioOpen(false);
  }
  const activeSubtitle = useMemo(() => {
    if (!subCues.length) return '';
    const adjusted = currentTime + subOffset;
    const cue = subCues.find((c) => adjusted >= c.start && adjusted <= c.end);
    return cue?.text || '';
  }, [subCues, currentTime, subOffset]);

  // Keep reference to activeSubtitle before chooseHost

  async function chooseHost(host: Host) {
    setSelectedHostKey(host.k);
    setOptions([]);
    setPlayerUrl('');
    setActiveOption(null);
    setPlayerMode('direct');
    fallbackAttempted.current = false;
    setDownloadUrl('');
    setPlayerError(false);
    setError('');
    setResolving(true);
    try {
      const res = await fetch(`/api/v1/resolve?k=${encodeURIComponent(host.k)}`);
      const data = await safeJson<{ options?: Option[] } & ApiError>(res);
      if (!res.ok || data.error) throw new Error(data.error || 'That host could not be opened. Try another source.');
      const resolved = data.options || [];
      setOptions(resolved);
      if (!resolved.length) {
        setError('This host has no playback options right now. Try another host.');
      } else {
        void startStream(resolved[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resolve this host.');
    } finally {
      setResolving(false);
    }
  }

  async function startStream(option: Option) {
    setStarting(option.ks);
    setError('');
    setPlayerError(false);
    setPlayerUrl('');
    setDownloadUrl('');
    setActiveOption(option);
    setPlayerMode('direct');
    fallbackAttempted.current = false;
    setUpNextCountdown(null);
    setIntroSkipped(false);
    setShowSkipIntro(false);
    syncAppliedRef.current = false;
    try {
      const res = await fetch(`/api/v1/go?k=${encodeURIComponent(option.ks)}&m=u`);
      const data = await safeJson<{ url?: string } & ApiError>(res);
      if (!res.ok || data.error || !data.url) throw new Error(data.error || 'The source link could not be opened. Try another playback option.');
      setPlayerUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open this source.');
    } finally {
      setStarting('');
    }
  }

  async function startGatewayFallback(option: Option, failedUrl: string) {
    setStarting(option.ks);
    setError('');
    setPlayerError(false);
    try {
      const query = new URLSearchParams({ k: option.ks, bad: failedUrl });
      const res = await fetch(`/api/v1/stream?${query}`);
      const data = await safeJson<{ t?: string; gw?: string } & ApiError>(res);
      if (!res.ok || data.error || !data.t || !data.gw) throw new Error(data.error || 'The relay could not start. Try another host or use Download.');
      setPlayerMode('gateway');
      const gateway = data.gw.endsWith('/') ? data.gw.slice(0, -1) : data.gw;
      setPlayerUrl(`${gateway}/?t=${encodeURIComponent(data.t)}`);
    } catch (err) {
      setPlayerError(true);
      setError(err instanceof Error ? err.message : 'The relay could not start. Try another host or use Download.');
    } finally {
      setStarting('');
    }
  }

  function handlePlayerError() {
    if (playerMode === 'direct' && activeOption && !fallbackAttempted.current) {
      fallbackAttempted.current = true;
      void startGatewayFallback(activeOption, playerUrl);
      return;
    }
    setPlayerError(true);
  }

  async function prepareDownload(option: Option) {
    setDownloading(option.ks);
    setError('');
    setDownloadUrl('');
    try {
      const res = await fetch(`/api/v1/go?k=${encodeURIComponent(option.ks)}&m=u`);
      const data = await safeJson<{ url?: string } & ApiError>(res);
      if (!res.ok || data.error || !data.url) throw new Error(data.error || 'The download link could not be prepared. Try again or choose another source.');
      setDownloadUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not prepare this download.');
    } finally {
      setDownloading('');
    }
  }

  function handleTapZone(side: 'left' | 'right') {
    if (screenLocked) return;
    const now = Date.now();
    if (lastTapRef.current.side === side && now - lastTapRef.current.time < 300) {
      jumpPlayback(side === 'left' ? -10 : 10);
      lastTapRef.current.time = 0;
    } else {
      lastTapRef.current = { time: now, side };
    }
  }

  function handleTouchStart(side: 'left' | 'right', e: React.TouchEvent) {
    if (screenLocked || !e.touches[0]) return;
    const video = videoRef.current;
    touchSwipeRef.current = {
      startY: e.touches[0].clientY,
      side,
      startVal: side === 'left' ? brightness : (video?.volume ?? 1),
    };
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (screenLocked || !touchSwipeRef.current || !e.touches[0]) return;
    const delta = (touchSwipeRef.current.startY - e.touches[0].clientY) / 180;
    if (Math.abs(delta) < 0.05) return;
    if (touchSwipeRef.current.side === 'left') {
      const nextB = Math.max(0.3, Math.min(1, touchSwipeRef.current.startVal + delta));
      setBrightness(nextB);
      showFeedback(`Brightness ${Math.round(nextB * 100)}%`);
    } else if (videoRef.current) {
      const nextV = Math.max(0, Math.min(1, touchSwipeRef.current.startVal + delta));
      videoRef.current.volume = nextV;
      showFeedback(`Volume ${Math.round(nextV * 100)}%`);
    }
  }

  function handleVideoTimeUpdate() {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);
    persistProgress(false);

    if (autoSkipIntro && !introSkipped && video.currentTime >= 2 && video.currentTime <= 15) {
      triggerSkipIntro();
      return;
    }

    if (
      titleId &&
      !completedMarkedRef.current &&
      Number.isFinite(video.duration) &&
      video.duration > 0 &&
      video.currentTime / video.duration >= 0.9
    ) {
      completedMarkedRef.current = true;
      setTitleStatus(titleId, 'completed');
    }

    setShowSkipIntro(!introSkipped && video.currentTime >= 3 && video.currentTime <= 180);
    if (
      hasNextEpisode &&
      autoPlay &&
      Number.isFinite(video.duration) &&
      video.duration > 120 &&
      video.duration - video.currentTime <= 35 &&
      upNextCountdown === null
    ) {
      setUpNextCountdown(10);
    }
  }

  function handleVideoEnded() {
    persistProgress(true);
    if (sleepMinutes === 'end') {
      setSleepMinutes(0);
      showFeedback('Sleep timer ended');
      return;
    }
    if (hasNextEpisode && autoPlay) {
      setUpNextCountdown(5);
    }
  }

  function handleSubtitleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const cues = parseSubtitleFile(String(reader.result || ''));
      setSubCues(cues);
      setSubName(file.name);
      showFeedback(cues.length ? `Loaded ${cues.length} subs` : 'No cues found');
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  async function copyWatchTogetherLink() {
    const room = syncRoom || Math.random().toString(36).slice(2, 7).toUpperCase();
    const url = new URL(window.location.href);
    url.searchParams.set('ep', String(selectedEpisodeIndex));
    url.searchParams.set('t', String(Math.floor(videoRef.current?.currentTime || 0)));
    url.searchParams.set('room', room);
    try {
      await navigator.clipboard.writeText(url.toString());
      setSyncNotice(`Sync link copied (Room ${room})`);
      window.setTimeout(() => setSyncNotice(''), 3000);
    } catch {
      setSyncNotice(`Room ${room} ready`);
    }
  }

  return (
    <div className={`page-wrap inner-page watch-page ${theaterMode ? 'watch-theater' : ''}`}>
      <div className="watch-topline">
        <Link className="back-link" href={titleId ? `/title/${encodeURIComponent(titleId)}` : '/'}><ArrowLeft size={15}/> BACK TO TITLE</Link>
        <div className="watch-topline-right">
          {syncRoom && <span className="stage-sleep-badge"><Users size={11}/> ROOM {syncRoom}</span>}
          <button type="button" className="watch-shortcut-pill" onClick={() => setShortcutsOpen(v => !v)} aria-label="Keyboard shortcuts">
            <Keyboard size={13} /> <span>SHORTCUTS</span>
          </button>
          <span className="watch-status"><i/> SOURCE PLAYER</span>
        </div>
      </div>

      <header className="watch-titlebar">
        <div className="watch-title-copy">
          <span className="section-kicker">FRAME / WATCH ROOM 001</span>
          <h1>{title}<span className="brand-dot">.</span></h1>
          <p>{episodes.length > 1 && selectedEpisode ? `${episodeLabel(selectedEpisode, selectedEpisodeIndex)} · ` : ''}Choose a source, then settle in.</p>
        </div>
        <div className="watch-title-mark"><Clapperboard size={21}/><span>FRAME<br/>CINEMA</span></div>
      </header>

      {playerUrl ? (
        <section className={`cinema-stage ${theaterMode ? 'cinema-stage-theater' : ''}`} aria-label="Video player">
          <div className="stage-topline">
            <span><Radio size={13}/> {playerMode === 'direct' ? 'DIRECT FILE' : 'STREAM GATEWAY'}</span>
            <div className="stage-topline-badges">
              {syncNotice && <span className="stage-sleep-badge">{syncNotice}</span>}
              {sleepMinutes !== 0 && (
                <span className="stage-sleep-badge">
                  <Moon size={11} />
                  {sleepMinutes === 'end' ? 'End of episode' : formatPlaybackTime(sleepRemaining)}
                </span>
              )}
              <span>UPSTREAM PLAYER <i/></span>
            </div>
          </div>
          <div className={`video-window ${isRotated ? 'video-window-rotated' : ''}`} ref={videoWindowRef}>
            <video
              ref={videoRef}
              key={playerUrl}
              src={playerUrl}
              controls={!screenLocked}
              autoPlay={autoPlay}
              playsInline
              preload="metadata"
              style={{ objectFit: fitMode, filter: `brightness(${brightness})` }}
              onError={handlePlayerError}
              onCanPlay={() => {
                setPlayerError(false);
                syncVideoAudioTracks();
                if (!syncAppliedRef.current && Number.isFinite(syncTimeParam) && syncTimeParam > 0 && videoRef.current) {
                  syncAppliedRef.current = true;
                  videoRef.current.currentTime = syncTimeParam;
                  showFeedback(`Synced to ${formatPlaybackTime(syncTimeParam)}`);
                }
                if (autoPlay && videoRef.current?.paused) {
                  void videoRef.current.play().catch(() => undefined);
                }
              }}
              onSeeked={() => {
                if (autoPlay && videoRef.current?.paused) {
                  void videoRef.current.play().catch(() => undefined);
                }
              }}
              onLoadedMetadata={syncVideoAudioTracks}
              onTimeUpdate={handleVideoTimeUpdate}
              onPlay={() => {
                setIsPlaying(true);
                if (titleId && getTitleStatus(titleId) !== 'completed') {
                  setTitleStatus(titleId, 'watching');
                }
              }}
              onPause={() => { setIsPlaying(false); persistProgress(true); }}
              onVolumeChange={() => { if (videoRef.current) setIsMuted(videoRef.current.muted); }}
              onEnded={handleVideoEnded}
            />

            {activeSubtitle && (
              <div className={`player-sub-overlay sub-${subSize} ${subBg ? 'sub-bg' : ''}`} aria-live="polite">
                {activeSubtitle}
              </div>
            )}

            <div className="player-tap-zones" aria-hidden="true">
              <div
                className="player-tap-zone"
                onClick={() => handleTapZone('left')}
                onTouchStart={(e) => handleTouchStart('left', e)}
                onTouchMove={handleTouchMove}
              />
              <div
                className="player-tap-zone"
                onClick={() => handleTapZone('right')}
                onTouchStart={(e) => handleTouchStart('right', e)}
                onTouchMove={handleTouchMove}
              />
            </div>

            {!screenLocked && (
              <div className="player-quick-controls" aria-label="Playback and seek controls">
                <button type="button" className="player-skip-button" aria-label="Rewind 10 seconds" title="Back 10 seconds (J)" onClick={() => jumpPlayback(-10)}><RotateCcw size={21}/><span>10</span></button>
                <button type="button" className="player-skip-button player-play-toggle" aria-label={isPlaying ? 'Pause video' : 'Play video'} title={isPlaying ? 'Pause (Space)' : 'Play (Space)'} onClick={togglePlayPause}>
                  {isPlaying ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
                </button>
                <button type="button" className="player-skip-button" aria-label="Forward 10 seconds" title="Forward 10 seconds (L)" onClick={() => jumpPlayback(10)}><RotateCw size={21}/><span>10</span></button>
              </div>
            )}

            {showSkipIntro && !screenLocked && (
              <button type="button" className="player-skip-intro-btn" onClick={triggerSkipIntro} title={`Skip Intro (S) · +${skipIntroSeconds}s`}>
                <FastForward size={14} /> Skip Intro (+{skipIntroSeconds}s)
              </button>
            )}

            {seekFeedback && <div className={`player-seek-feedback ${seekFeedback.startsWith('+') ? 'seek-forward' : 'seek-back'}`} role="status">{seekFeedback}</div>}

            {resumePrompt !== null && !screenLocked && (
              <div className="player-resume-banner" role="region" aria-label="Resume playback">
                <span>Resume from <b>{formatPlaybackTime(resumePrompt)}</b>?</span>
                <button type="button" className="player-resume-go" onClick={() => {
                  if (videoRef.current) {
                    videoRef.current.currentTime = resumePrompt;
                    void videoRef.current.play().catch(() => undefined);
                  }
                  setResumePrompt(null);
                }}>Resume</button>
                <button type="button" className="player-resume-dismiss" onClick={() => setResumePrompt(null)}>Start over</button>
              </div>
            )}

            {upNextCountdown !== null && hasNextEpisode && !screenLocked && (
              <div className="player-upnext-overlay" role="dialog" aria-label="Up next">
                <span className="section-kicker">UP NEXT IN {upNextCountdown}S</span>
                <strong>{episodeLabel(episodes[selectedEpisodeIndex + 1], selectedEpisodeIndex + 1)}</strong>
                <div className="player-upnext-actions">
                  <button type="button" className="player-resume-go" onClick={() => { setUpNextCountdown(null); chooseEpisode(selectedEpisodeIndex + 1); }}>
                    <SkipForward size={14} /> Play now
                  </button>
                  <button type="button" className="player-resume-dismiss" onClick={() => setUpNextCountdown(null)}>Cancel</button>
                </div>
              </div>
            )}

            <div className="player-settings-anchor">
              <div className="player-top-actions">
                <input ref={subInputRef} type="file" accept=".vtt,.srt,text/vtt" hidden onChange={handleSubtitleUpload} />
                {screenLocked ? (
                  <button
                    type="button"
                    className="player-settings-trigger is-locked"
                    aria-label="Unlock player controls"
                    title="Unlock screen"
                    onClick={() => setScreenLocked(false)}
                  >
                    <Lock size={16} />
                    <span>Unlock</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className={`player-settings-trigger ${isRotated ? 'is-rotated' : ''}`}
                      aria-label="Rotate screen"
                      title="Rotate screen"
                      onClick={() => void toggleScreenRotate()}
                    >
                      <Smartphone size={16} />
                      <span>Rotate</span>
                    </button>
                    <button
                      type="button"
                      className="player-settings-trigger"
                      aria-expanded={settingsOpen}
                      aria-label="Open player menu"
                      onClick={() => setSettingsOpen((value) => !value)}
                    >
                      {settingsOpen ? <X size={17} /> : <Menu size={17} />}
                      <span>Menu</span>
                    </button>
                  </>
                )}
              </div>
              {settingsOpen && !screenLocked && <div className="player-settings-menu ag-curated-player-menu" role="group" aria-label="Player controls and settings">
                <div className="player-settings-heading"><span>PLAYER CONTROLS</span><button type="button" onClick={() => setSettingsOpen(false)} aria-label="Close player menu"><X size={15}/></button></div>
                <div className="ag-player-quick-grid">
                  <button type="button" onClick={() => { void toggleFullscreen(); setSettingsOpen(false); }}>
                    {isFullscreen ? <Minimize2 size={15}/> : <Maximize2 size={15}/>}
                    <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
                  </button>
                  <button type="button" onClick={() => { void toggleScreenRotate(); setSettingsOpen(false); }}>
                    <Smartphone size={15}/><span>{isRotated ? 'Portrait' : 'Rotate'}</span>
                  </button>
                  <button type="button" onClick={() => { void togglePiP(); setSettingsOpen(false); }}>
                    <PictureInPicture2 size={15}/><span>PiP</span>
                  </button>
                  <button type="button" className="player-theater-trigger" onClick={() => setTheaterMode(v => !v)}>
                    <Monitor size={15}/><span>{theaterMode ? 'Normal' : 'Theater'}</span>
                  </button>
                  <button type="button" onClick={toggleMute}>
                    {isMuted ? <VolumeX size={15}/> : <Volume2 size={15}/>}
                    <span>{isMuted ? 'Unmute' : 'Mute'}</span>
                  </button>
                  <button type="button" onClick={() => { setScreenLocked(true); setSettingsOpen(false); }}>
                    <Unlock size={15}/><span>Lock</span>
                  </button>
                  <button type="button" onClick={() => { void copyWatchTogetherLink(); setSettingsOpen(false); }}>
                    <Users size={15}/><span>Sync Link</span>
                  </button>
                </div>
                {audioTracks.length > 0 && (
                  <div className="ag-audio-track-list">
                    {audioTracks.map((track) => (
                      <button
                        key={track.index}
                        type="button"
                        className={`ag-audio-track-btn ${track.enabled ? 'active' : ''}`}
                        onClick={() => switchEmbeddedAudioTrack(track.index)}
                      >
                        <span><Languages size={13} /> {track.label}{track.lang ? ` (${track.lang.toUpperCase()})` : ''}</span>
                        {track.enabled && <Check size={14} />}
                      </button>
                    ))}
                  </div>
                )}
                <label className="player-setting-row"><span><b>Playback speed</b><small>Adjust the pace</small></span><select value={playbackRate} onChange={event => setPlaybackRate(Number(event.target.value))}><option value="0.75">0.75×</option><option value="1">Normal</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="1.75">1.75×</option><option value="2">2×</option></select></label>
                <div className="player-setting-row"><span><b>Picture fit</b><small>Fit video to screen</small></span><button type="button" className="player-setting-value" onClick={() => setFitMode(value => value === 'contain' ? 'cover' : 'contain')}>{fitMode === 'contain' ? 'Fit' : 'Fill'}</button></div>
                <div className="player-setting-row"><span><b>Autoplay</b><small>Start &amp; advance episodes</small></span><button type="button" role="switch" aria-checked={autoPlay} className={`player-setting-switch ${autoPlay ? 'is-on' : ''}`} onClick={() => { const next = !autoPlay; setAutoPlay(next); if (next && videoRef.current?.paused) void videoRef.current.play().catch(() => undefined); }}><i/></button></div>
                <div className="player-setting-row"><span><b>Auto-skip intro</b><small>Skip openings automatically</small></span><button type="button" role="switch" aria-checked={autoSkipIntro} className={`player-setting-switch ${autoSkipIntro ? 'is-on' : ''}`} onClick={() => setAutoSkipIntro(v => !v)}><i/></button></div>
                <label className="player-setting-row"><span><b>Skip intro length</b><small>Jump duration</small></span><select value={skipIntroSeconds} onChange={e => setSkipIntroSeconds(Number(e.target.value))}><option value="30">30s</option><option value="60">60s</option><option value="85">85s</option><option value="90">90s</option><option value="120">120s</option></select></label>
                <label className="player-setting-row">
                  <span><b>Sleep timer</b><small>Auto-pause playback</small></span>
                  <select value={String(sleepMinutes)} onChange={event => {
                    const val = event.target.value;
                    setSleepMinutes(val === 'end' ? 'end' : Number(val));
                  }}>
                    <option value="0">Off</option>
                    <option value="15">15 min</option>
                    <option value="30">30 min</option>
                    <option value="45">45 min</option>
                    <option value="60">60 min</option>
                    {episodes.length > 1 && <option value="end">End of episode</option>}
                  </select>
                </label>
                <div className="player-setting-row">
                  <span><b>Subtitles</b><small>{subName || 'Load .vtt / .srt'}</small></span>
                  <button type="button" className="player-setting-value" onClick={() => subInputRef.current?.click()}><Captions size={13} /> Load</button>
                </div>
                {subCues.length > 0 && (
                  <>
                    <div className="player-setting-row">
                      <span><b>Sub sync</b><small>{subOffset >= 0 ? `+${subOffset.toFixed(1)}s` : `${subOffset.toFixed(1)}s`}</small></span>
                      <div className="ag-sub-sync-btns">
                        <button type="button" className="player-setting-value" onClick={() => setSubOffset(v => Math.round((v - 0.5) * 10) / 10)}>−0.5s</button>
                        <button type="button" className="player-setting-value" onClick={() => setSubOffset(v => Math.round((v + 0.5) * 10) / 10)}>+0.5s</button>
                      </div>
                    </div>
                    <div className="player-setting-row">
                      <span><b>Sub size / bg</b><small>Readability</small></span>
                      <div className="ag-sub-sync-btns">
                        <button type="button" className="player-setting-value" onClick={() => setSubSize(s => s === 'sm' ? 'md' : s === 'md' ? 'lg' : 'sm')}>{subSize.toUpperCase()}</button>
                        <button type="button" className="player-setting-value" onClick={() => setSubBg(b => !b)}>{subBg ? 'Box' : 'Clean'}</button>
                      </div>
                    </div>
                  </>
                )}
                {options.length > 1 && <label className="player-setting-row player-source-setting"><span><b>Source / Audio</b><small>Switch quality or language</small></span><select value={activeOption?.ks || ''} onChange={event => { const option = options.find(item => item.ks === event.target.value); if (option) { void startStream(option); setSettingsOpen(false); } }} aria-label="Stream source">{options.map((option, index) => { const tags = extractStreamTags(option.name); const lang = extractAudioLanguage(option.name); return <option key={`${option.ks}-${index}`} value={option.ks}>{lang ? `[${lang}] ` : ''}{option.name}{tags.length ? ` (${tags.join(' · ')})` : ''}</option>; })}</select></label>}
              </div>}
            </div>
            {starting && <div className="video-fallback"><LoaderCircle className="spin" size={24}/><strong>Trying the alternate stream route…</strong><span>Checking the upstream gateway.</span></div>}
            {playerError && <div className="video-fallback"><CircleAlert size={25}/><strong>In-browser playback isn’t available for this source.</strong><span>Some upstream files are MKV or the relay may be rate-limited. Retry, download the file, or open the title in HiStream’s own player.</span><div className="video-fallback-actions"><a href={playerUrl} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={14}/></a>{activeOption && <button type="button" onClick={() => { fallbackAttempted.current = true; void startGatewayFallback(activeOption, playerUrl); }} disabled={!!starting}><RefreshCw size={13}/> Retry stream</button>}<a href={originalTitleUrl} target="_blank" rel="noreferrer">HiStream player <ExternalLink size={13}/></a></div></div>}
          </div>
          <div className="stage-footer">
            <span><Volume2 size={14}/> Swipe L/R on mobile for brightness &amp; volume · Double-tap ±10s</span>
            <div className="stage-footer-actions">
              {episodes.length > 1 && (
                <div className="stage-ep-nav">
                  <button type="button" disabled={!hasPrevEpisode} onClick={() => chooseEpisode(selectedEpisodeIndex - 1)} aria-label="Previous episode"><ChevronLeft size={14}/> Prev</button>
                  <button type="button" disabled={!hasNextEpisode} onClick={() => chooseEpisode(selectedEpisodeIndex + 1)} aria-label="Next episode">Next <ChevronRight size={14}/></button>
                </div>
              )}
              <a href={playerUrl} target="_blank" rel="noreferrer">OPEN SOURCE <ExternalLink size={13}/></a>
            </div>
          </div>
        </section>
      ) : (
        <section className="cinema-placeholder">
          <div className="placeholder-grid"/>
          <div className="placeholder-center"><span className="placeholder-icon"><MonitorPlay size={24}/></span><span className="section-kicker">YOUR SCREENING ROOM</span><h2>Make it a movie night.</h2><p>Select a host below to see the available stream and download options.</p></div>
          <span className="placeholder-counter">FRAME / 16:09</span>
        </section>
      )}

      {shortcutsOpen && (
        <div className="watch-shortcuts-modal" role="dialog" aria-label="Keyboard shortcuts">
          <div className="watch-shortcuts-card">
            <div className="watch-shortcuts-head">
              <span>PLAYER SHORTCUTS</span>
              <button type="button" onClick={() => setShortcutsOpen(false)} aria-label="Close shortcuts"><X size={16} /></button>
            </div>
            <div className="watch-shortcuts-grid">
              <div><kbd>Space</kbd> / <kbd>K</kbd><span>Play or Pause</span></div>
              <div><kbd>J</kbd> / <kbd>←</kbd><span>Rewind 10s</span></div>
              <div><kbd>L</kbd> / <kbd>→</kbd><span>Forward 10s</span></div>
              <div><kbd>↑</kbd> / <kbd>↓</kbd><span>Volume up / down</span></div>
              <div><kbd>M</kbd><span>Mute / Unmute</span></div>
              <div><kbd>F</kbd><span>Fullscreen</span></div>
              <div><kbd>P</kbd><span>Picture-in-Picture</span></div>
              <div><kbd>T</kbd><span>Theater mode</span></div>
              <div><kbd>N</kbd><span>Next episode</span></div>
              <div><kbd>S</kbd><span>Skip intro</span></div>
              <div><kbd>?</kbd><span>Toggle shortcuts</span></div>
            </div>
          </div>
        </div>
      )}

      <div className="watch-controls">
        <section className="watch-panel episode-panel">
          <div className="watch-panel-head"><div className="panel-index">01</div><div><span className="section-kicker">PICK YOUR PLACE</span><h2>{episodes.length > 1 ? 'Choose episode' : 'Available source'}</h2></div><span className="panel-count">{String(episodes.length).padStart(2, '0')}</span></div>
          {loading ? <div className="watch-loading"><LoaderCircle className="spin" size={17}/> Looking for sources</div> : episodes.length > 1 ? (
            <div className="episode-picker">{episodes.map((episode, index) => {
              const epKey = `${episode.ep ?? 'feature'}-${index}`;
              return <button type="button" key={epKey} className={`episode-choice ${selectedEpisodeIndex === index ? 'episode-selected' : ''}`} onClick={() => chooseEpisode(index)}><span className="episode-index">{String(index + 1).padStart(2, '0')}</span><span>{episodeLabel(episode, index)}</span>{selectedEpisodeIndex === index && <Check size={14}/>}</button>;
            })}</div>
          ) : <div className="feature-source-label"><Clapperboard size={15}/><span>{episodes.length ? 'Feature film' : error ? 'Source unavailable' : 'Waiting for source'}</span></div>}
          {selectedEpisode && <div className="host-area"><div className="host-area-label">SELECT A HOST <span>{selectedEpisode.hosts?.length || 0} AVAILABLE</span></div><div className="host-list">{selectedEpisode.hosts?.map((host, index) => <button type="button" className={`host-choice ${selectedHostKey === host.k ? 'host-choice-active' : ''}`} key={`${host.id}-${host.k}-${index}`} onClick={() => chooseHost(host)}><span className="host-choice-icon"><Play size={13} fill="currentColor"/></span><span className="host-choice-copy"><b>{host.name}</b><small>{selectedHostKey === host.k ? 'SELECTED SOURCE' : 'STREAM / DOWNLOAD'}</small></span><ChevronRight size={15}/></button>)}</div></div>}
        </section>

        <section className="watch-panel playback-panel">
          <div className="watch-panel-head"><div className="panel-index">02</div><div><span className="section-kicker">SOURCE DETAILS</span><h2>{selectedHost?.name || 'Playback options'}</h2></div><span className={`source-indicator ${selectedHost ? 'source-ready' : ''}`}><i/>{selectedHost ? 'READY' : 'IDLE'}</span></div>
          {resolving ? <div className="watch-loading"><LoaderCircle className="spin" size={17}/> Checking this host</div> : options.length ? <>
            {availableAudioLangs.length > 1 && (
              <div className="ag-audio-filter-bar" aria-label="Filter by audio language">
                <span><Languages size={13} /> Audio:</span>
                {['All', ...availableAudioLangs].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    className={`ag-audio-chip ${audioFilter === lang ? 'active' : ''}`}
                    onClick={() => setAudioFilter(lang)}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            )}
            <div className="option-list">{filteredOptions.map((option, index) => { const tags = extractStreamTags(option.name); return <div className="playback-option" key={`${option.ks || option.k || option.id}-${index}`}><div className="option-info"><span className="option-symbol"><Radio size={15}/></span><span><b>{option.name}</b><small>{option.kind || 'Direct source'}{tags.length ? ` · ${tags.join(' · ')}` : ''}</small></span></div><div className="option-actions"><button type="button" className="watch-action watch-action-play" disabled={!!starting || !!downloading} onClick={() => startStream(option)}>{starting === option.ks ? <LoaderCircle className="spin" size={14}/> : <Play size={13} fill="currentColor"/>}<span>{starting === option.ks ? 'Starting' : 'Watch'}</span></button><button type="button" className="watch-action watch-action-download" disabled={!!starting || !!downloading} onClick={() => prepareDownload(option)}>{downloading === option.ks ? <LoaderCircle className="spin" size={14}/> : <ArrowDownToLine size={14}/>}<span>{downloading === option.ks ? 'Preparing' : 'Download'}</span></button></div></div>; })}</div>
          </> : <div className="playback-empty"><span className="empty-signal"><Radio size={17}/></span><p>{selectedHost ? 'No options reported for this host.' : 'Select an episode and host to load its playback options.'}</p></div>}
        </section>
      </div>

      {error && <div className="watch-alert"><CircleAlert size={16}/><span>{error}</span><button type="button" onClick={() => { setError(''); if (selectedHost) chooseHost(selectedHost); }}><RefreshCw size={13}/> Retry</button></div>}
      {downloadUrl && <div className="download-ready"><div className="download-ready-icon"><Download size={17}/></div><div className="download-ready-copy"><b>Your download link is ready</b><span>It opens at the upstream file host. Link availability may expire.</span></div><a className="download-open" href={downloadUrl} target="_blank" rel="noreferrer">Open file <ExternalLink size={14}/></a><button type="button" className="download-dismiss" aria-label="Dismiss download link" onClick={() => setDownloadUrl('')}>×</button></div>}

      <footer className="watch-disclaimer"><span><i/> LIVE SOURCE</span><p>Playback and downloads are provided by the upstream host. FRAME doesn’t host or store media files.</p></footer>
    </div>
  );
}

export default function WatchPage() {
  return <Suspense fallback={<div className="page-wrap loading-row">Opening screening room…</div>}><WatchContent/></Suspense>;
}
