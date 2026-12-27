import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, RotateCw, SkipForward, X } from 'lucide-react';
import { ChapterData } from '../types/bible';
import { getChapterVerses } from '../services/bibleApi';
import { getBookById } from '../data/books';

interface Props {
  chapter: ChapterData;
  speed: number;
  autoNext: boolean;
  onChangeSpeed: (s: number) => void;
  onNextChapter: () => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function AudioPlayerBar({ chapter, speed, autoNext, onChangeSpeed, onNextChapter, onClose, onToast }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [useTTS, setUseTTS] = useState(!chapter.audioUrl);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [ttsVerseIdx, setTtsVerseIdx] = useState(0);
  const ttsPlayingRef = useRef(false);

  const book = getBookById(chapter.bookId);
  const title = `${book?.nameHi || chapter.bookId} ${chapter.chapter}`;
  const verses = getChapterVerses(chapter);

  // Stop speech when unmounting or switching chapter
  const stopTTS = () => {
    ttsPlayingRef.current = false;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    stopTTS();
    setUseTTS(!chapter.audioUrl);
    setCurrentTime(0);
    setDuration(0);
    setTtsVerseIdx(0);
    setIsPlaying(false);

    if (chapter.audioUrl && audioRef.current) {
      audioRef.current.src = chapter.audioUrl;
      audioRef.current.playbackRate = speed;
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }

    return () => {
      stopTTS();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter.translationId, chapter.bookId, chapter.chapter, chapter.audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const speakFrom = (index: number) => {
    if (!('speechSynthesis' in window)) {
      onToast('आपके ब्राउज़र में वॉइस रीडर समर्थित नहीं है');
      return;
    }
    if (index >= verses.length) {
      setIsPlaying(false);
      ttsPlayingRef.current = false;
      if (autoNext) onNextChapter();
      return;
    }
    window.speechSynthesis.cancel();
    ttsPlayingRef.current = true;
    setIsPlaying(true);
    setTtsVerseIdx(index);

    const utter = new SpeechSynthesisUtterance(verses[index].text);
    const isEng = chapter.translationId === 'BSB' || chapter.translationId === 'eng_web' || chapter.translationId === 'eng_kjv';
    utter.lang = isEng ? 'en-US' : 'hi-IN';
    utter.rate = speed;
    utter.onend = () => {
      if (ttsPlayingRef.current) {
        speakFrom(index + 1);
      }
    };
    utter.onerror = () => {
      ttsPlayingRef.current = false;
      setIsPlaying(false);
    };
    window.speechSynthesis.speak(utter);
  };

  const togglePlay = () => {
    if (useTTS) {
      if (isPlaying) {
        stopTTS();
        setIsPlaying(false);
      } else {
        speakFrom(ttsVerseIdx);
      }
      return;
    }
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setUseTTS(true);
          onToast('MP3 उपलब्ध नहीं — हिन्दी वॉइस रीडर शुरू किया जा रहा है');
          speakFrom(0);
        });
    }
  };

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(speed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    onChangeSpeed(next);
  };

  return (
    <div className="audio-bar">
      {!useTTS && chapter.audioUrl && (
        <audio
          ref={audioRef}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onEnded={() => {
            setIsPlaying(false);
            if (autoNext) onNextChapter();
          }}
          onError={() => {
            setUseTTS(true);
            onToast('ऑडियो स्ट्रीम लोड नहीं हुई — वॉइस रीडर पर स्विच किया गया');
          }}
        />
      )}

      <button className="audio-play-btn" onClick={togglePlay} aria-label={isPlaying ? 'रोकें' : 'चलाएँ'}>
        {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: 2 }} />}
      </button>

      <div className="audio-info">
        <div className="audio-title">{title}</div>
        {!useTTS ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="audio-sub">{fmtTime(currentTime)}</span>
            <input
              type="range"
              className="audio-scrubber"
              min={0}
              max={duration || 1}
              step={1}
              value={currentTime}
              onChange={(e) => {
                const t = Number(e.target.value);
                if (audioRef.current) audioRef.current.currentTime = t;
                setCurrentTime(t);
              }}
            />
            <span className="audio-sub">{fmtTime(duration)}</span>
          </div>
        ) : (
          <div className="audio-sub">
            वॉइस रीडर • वचन {verses[ttsVerseIdx]?.number || 1} / {verses.length}
          </div>
        )}
      </div>

      {!useTTS && (
        <>
          <button
            className="icon-btn"
            style={{ width: 32, height: 32 }}
            onClick={() => {
              if (audioRef.current) audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 10);
            }}
            title="10 सेकंड पीछे"
          >
            <RotateCcw size={15} />
          </button>
          <button
            className="icon-btn"
            style={{ width: 32, height: 32 }}
            onClick={() => {
              if (audioRef.current) audioRef.current.currentTime = Math.min(duration, audioRef.current.currentTime + 10);
            }}
            title="10 सेकंड आगे"
          >
            <RotateCw size={15} />
          </button>
        </>
      )}

      <button className="audio-speed-btn" onClick={cycleSpeed} title="गति बदलें">
        {speed}x
      </button>
      <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={onNextChapter} title="अगला अध्याय">
        <SkipForward size={16} />
      </button>
      <button
        className="icon-btn"
        style={{ width: 32, height: 32 }}
        onClick={() => {
          stopTTS();
          audioRef.current?.pause();
          onClose();
        }}
        title="बंद करें"
      >
        <X size={16} />
      </button>
    </div>
  );
}
