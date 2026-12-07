'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import '../watch.css';
import '../remote.css';
import {
  ArrowDownToLine, ArrowLeft, ArrowUpRight, Check, ChevronRight,
  CircleAlert, Clapperboard, Download, ExternalLink, LoaderCircle,
  Maximize2, Minimize2, MonitorPlay, Play, Radio, RefreshCw, RotateCcw,
  RotateCw, Settings2, Volume2, X,
} from 'lucide-react';

type Host = { id: string; name: string; k: string };
type Episode = { ep: string | null; hosts: Host[] };
type Option = { id: string; name: string; kind: string; k: string; ks: string };
type ApiError = { error?: string };

function slugify(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '') || 'watch';
}

function WatchContent() {
  const params = useSearchParams();
  const titleId = params.get('id') || '';
  const groupKey = params.get('group') || '';
  const [title, setTitle] = useState('Now playing');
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
  const [playbackRate, setPlaybackRate] = useState(1);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [autoPlay, setAutoPlay] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [seekFeedback, setSeekFeedback] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoWindowRef = useRef<HTMLDivElement>(null);
  const feedbackTimer = useRef<number | null>(null);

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
        const data = await res.json() as { items?: Episode[] } & ApiError;
        if (!res.ok || data.error) throw new Error(data.error || 'Could not find sources for this version.');
        return data.items || [];
      }),
      titleId ? fetch(`/api/v1/title/${encodeURIComponent(titleId)}`).then((res) => res.json()).catch(() => null) : Promise.resolve(null),
    ]).then(([items, detail]) => {
      if (!alive) return;
      setEpisodes(items);
      setSelectedEpisodeIndex(0);
      setTitle(detail?.meta?.name || detail?.title || 'Now playing');
      if (!items.length) setError('No playable sources were returned for this version. Try another version on the title page.');
    }).catch((err: unknown) => {
      if (alive) setError(err instanceof Error ? err.message : 'Could not load the available sources.');
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [groupKey, titleId]);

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

  function jumpPlayback(seconds: -10 | 10) {
    const video = videoRef.current;
    if (!video) return;
    const end = Number.isFinite(video.duration) ? video.duration : Number.POSITIVE_INFINITY;
    video.currentTime = Math.max(0, Math.min(end, video.currentTime + seconds));
    setSeekFeedback(seconds < 0 ? '−10s' : '+10s');
    if (feedbackTimer.current) window.clearTimeout(feedbackTimer.current);
    feedbackTimer.current = window.setTimeout(() => setSeekFeedback(''), 750);
  }

  async function toggleFullscreen() {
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
  }

  const selectedEpisode = episodes[selectedEpisodeIndex] || null;
  const selectedHost = selectedEpisode?.hosts?.find((host) => host.k === selectedHostKey) || null;
  const originalTitleUrl = titleId ? `https://histream.lol/t/${encodeURIComponent(titleId)}/${slugify(title)}` : 'https://histream.lol/';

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
  }, []);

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
      const data = await res.json() as { options?: Option[] } & ApiError;
      if (!res.ok || data.error) throw new Error(data.error || 'That host could not be opened. Try another source.');
      setOptions(data.options || []);
      if (!data.options?.length) setError('This host has no playback options right now. Try another host.');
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
    try {
      // Match HiStream's native-first flow: the direct file URL is often playable
      // in-browser, and only then do we ask its relay to work around the failed URL.
      const res = await fetch(`/api/v1/go?k=${encodeURIComponent(option.ks)}&m=u`);
      const data = await res.json() as { url?: string } & ApiError;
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
      const data = await res.json() as { t?: string; gw?: string } & ApiError;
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
      const data = await res.json() as { url?: string } & ApiError;
      if (!res.ok || data.error || !data.url) throw new Error(data.error || 'The download link could not be prepared. Try again or choose another source.');
      setDownloadUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not prepare this download.');
    } finally {
      setDownloading('');
    }
  }

  const episodeLabel = (episode: Episode, index: number) => episode.ep ? `Episode ${episode.ep}` : episodes.length > 1 ? `Part ${index + 1}` : 'Feature';

  return (
    <div className="page-wrap inner-page watch-page">
      <div className="watch-topline">
        <Link className="back-link" href={titleId ? `/title/${encodeURIComponent(titleId)}` : '/'}><ArrowLeft size={15}/> BACK TO TITLE</Link>
        <span className="watch-status"><i/> SOURCE PLAYER</span>
      </div>

      <header className="watch-titlebar">
        <div className="watch-title-copy">
          <span className="section-kicker">FRAME / WATCH ROOM 001</span>
          <h1>{title}<span className="brand-dot">.</span></h1>
          <p>Choose a source, then settle in.</p>
        </div>
        <div className="watch-title-mark"><Clapperboard size={21}/><span>FRAME<br/>CINEMA</span></div>
      </header>

      {playerUrl ? (
        <section className="cinema-stage" aria-label="Video player">
          <div className="stage-topline"><span><Radio size={13}/> {playerMode === 'direct' ? 'DIRECT FILE' : 'STREAM GATEWAY'}</span><span>UPSTREAM PLAYER <i/></span></div>
          <div className="video-window" ref={videoWindowRef}>
            <video ref={videoRef} key={playerUrl} src={playerUrl} controls autoPlay={autoPlay} playsInline preload="metadata" style={{ objectFit: fitMode }} onError={handlePlayerError} onCanPlay={() => setPlayerError(false)} />
            <div className="player-quick-controls" aria-label="Seek controls">
              <button type="button" className="player-skip-button" aria-label="Rewind 10 seconds" title="Back 10 seconds" onClick={() => jumpPlayback(-10)}><RotateCcw size={21}/><span>10</span></button>
              <button type="button" className="player-skip-button" aria-label="Forward 10 seconds" title="Forward 10 seconds" onClick={() => jumpPlayback(10)}><RotateCw size={21}/><span>10</span></button>
            </div>
            {seekFeedback && <div className={`player-seek-feedback ${seekFeedback.startsWith('+') ? 'seek-forward' : 'seek-back'}`} role="status">{seekFeedback}</div>}
            <div className="player-settings-anchor">
              <div className="player-top-actions">
                <button type="button" className="player-settings-trigger player-fullscreen-trigger" aria-label={isFullscreen ? 'Exit fullscreen' : 'View fullscreen'} title={isFullscreen ? 'Exit fullscreen' : 'View fullscreen'} onClick={() => void toggleFullscreen()}>{isFullscreen ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}<span>{isFullscreen ? 'Exit' : 'Fullscreen'}</span></button>
                <button type="button" className="player-settings-trigger" aria-expanded={settingsOpen} aria-label="Open player settings" onClick={() => setSettingsOpen(value => !value)}><Settings2 size={16}/><span>Settings</span></button>
              </div>
              {settingsOpen && <div className="player-settings-menu" role="group" aria-label="Player settings">
                <div className="player-settings-heading"><span>PLAYER SETTINGS</span><button type="button" onClick={() => setSettingsOpen(false)} aria-label="Close player settings"><X size={15}/></button></div>
                <label className="player-setting-row"><span><b>Playback speed</b><small>Adjust the pace</small></span><select value={playbackRate} onChange={event => setPlaybackRate(Number(event.target.value))}><option value="0.75">0.75×</option><option value="1">Normal</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="1.75">1.75×</option><option value="2">2×</option></select></label>
                <div className="player-setting-row"><span><b>Picture fit</b><small>Fit video to screen</small></span><button type="button" className="player-setting-value" onClick={() => setFitMode(value => value === 'contain' ? 'cover' : 'contain')}>{fitMode === 'contain' ? 'Fit' : 'Fill'}</button></div>
                <div className="player-setting-row"><span><b>Autoplay</b><small>Start when ready</small></span><button type="button" role="switch" aria-checked={autoPlay} className={`player-setting-switch ${autoPlay ? 'is-on' : ''}`} onClick={() => { const next = !autoPlay; setAutoPlay(next); if (next && videoRef.current?.paused) void videoRef.current.play().catch(() => undefined); }}><i/></button></div>
                {options.length > 1 && <label className="player-setting-row player-source-setting"><span><b>Source</b><small>Choose stream variant</small></span><select value={activeOption?.ks || ''} onChange={event => { const option = options.find(item => item.ks === event.target.value); if (option) void startStream(option); }} aria-label="Stream source">{options.map((option, index) => <option key={`${option.ks}-${index}`} value={option.ks}>{option.name}</option>)}</select></label>}
              </div>}
            </div>
            {starting && <div className="video-fallback"><LoaderCircle className="spin" size={24}/><strong>Trying the alternate stream route…</strong><span>Checking the upstream gateway.</span></div>}
            {playerError && <div className="video-fallback"><CircleAlert size={25}/><strong>In-browser playback isn’t available for this source.</strong><span>Some upstream files are MKV or the relay may be rate-limited. Retry, download the file, or open the title in HiStream’s own player.</span><div className="video-fallback-actions"><a href={playerUrl} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={14}/></a>{activeOption && <button type="button" onClick={() => { fallbackAttempted.current = true; void startGatewayFallback(activeOption, playerUrl); }} disabled={!!starting}><RefreshCw size={13}/> Retry stream</button>}<a href={originalTitleUrl} target="_blank" rel="noreferrer">HiStream player <ExternalLink size={13}/></a></div></div>}
          </div>
          <div className="stage-footer"><span><Volume2 size={14}/> Volume, fullscreen and 10-second skip controls</span><a href={playerUrl} target="_blank" rel="noreferrer">OPEN SOURCE <ExternalLink size={13}/></a></div>
        </section>
      ) : (
        <section className="cinema-placeholder">
          <div className="placeholder-grid"/>
          <div className="placeholder-center"><span className="placeholder-icon"><MonitorPlay size={24}/></span><span className="section-kicker">YOUR SCREENING ROOM</span><h2>Make it a movie night.</h2><p>Select a host below to see the available stream and download options.</p></div>
          <span className="placeholder-counter">FRAME / 16:09</span>
        </section>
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
          {resolving ? <div className="watch-loading"><LoaderCircle className="spin" size={17}/> Checking this host</div> : options.length ? <div className="option-list">{options.map((option, index) => <div className="playback-option" key={`${option.ks || option.k || option.id}-${index}`}><div className="option-info"><span className="option-symbol"><Radio size={15}/></span><span><b>{option.name}</b><small>{option.kind || 'Direct source'}{option.id && option.id !== option.name ? ` · ${option.id}` : ''}</small></span></div><div className="option-actions"><button type="button" className="watch-action watch-action-play" disabled={!!starting || !!downloading} onClick={() => startStream(option)}>{starting === option.ks ? <LoaderCircle className="spin" size={14}/> : <Play size={13} fill="currentColor"/>}<span>{starting === option.ks ? 'Starting' : 'Watch'}</span></button><button type="button" className="watch-action watch-action-download" disabled={!!starting || !!downloading} onClick={() => prepareDownload(option)}>{downloading === option.ks ? <LoaderCircle className="spin" size={14}/> : <ArrowDownToLine size={14}/>}<span>{downloading === option.ks ? 'Preparing' : 'Download'}</span></button></div></div>)}</div> : <div className="playback-empty"><span className="empty-signal"><Radio size={17}/></span><p>{selectedHost ? 'No options reported for this host.' : 'Select an episode and host to load its playback options.'}</p></div>}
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
