"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, RotateCcw, Hourglass } from "lucide-react";
import type { Rubric, SpeakingTask as Task } from "@/lib/content/schema";
import { isSpeechSupported, transcribeFrench, type TranscriptionHandle } from "@/lib/speech/recognize";
import { stopAudio } from "@/lib/audio/player";
import { cn } from "@/lib/utils";
import { ProductionReview } from "./ProductionReview";
import { TaskPrompt, formatClock } from "./TaskPrompt";

type Phase = "ready" | "prep" | "starting" | "speak" | "done";

export function SpeakingTask({ task, rubric }: { task: Task; rubric: Rubric }) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [left, setLeft] = useState(0);
  const [notes, setNotes] = useState("");
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [canRecognize, setCanRecognize] = useState(true);
  const [reviewing, setReviewing] = useState(false);

  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stt = useRef<TranscriptionHandle | null>(null);
  const stopping = useRef(false);

  useEffect(() => setCanRecognize(isSpeechSupported()), []);

  // đồng hồ chuẩn bị / nói
  useEffect(() => {
    if (phase !== "prep" && phase !== "speak") return;
    if (left <= 0) {
      if (phase === "prep") void startSpeaking();
      else void stopSpeaking();
      return;
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, phase]);

  // dọn micro và file ghi âm khi rời trang
  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      void stt.current?.stop();
    },
    [],
  );
  useEffect(() => () => void (audioUrl && URL.revokeObjectURL(audioUrl)), [audioUrl]);

  const startPrep = () => {
    setError("");
    setLeft(task.prepSeconds);
    setPhase("prep");
  };

  async function startSpeaking() {
    if (phase === "starting" || phase === "speak") return;
    setPhase("starting");
    stopAudio();
    setError("");
    setTranscript("");
    setInterim("");
    setReviewing(false);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    stopping.current = false;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      if (typeof MediaRecorder !== "undefined") {
        const rec = new MediaRecorder(s);
        chunks.current = [];
        rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
        rec.onstop = () => {
          const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" });
          setAudioUrl(URL.createObjectURL(blob));
        };
        rec.start();
        recorder.current = rec;
      }
    } catch {
      setError("Không mở được micro. Hãy cho phép trình duyệt dùng micro (biểu tượng ổ khoá cạnh thanh địa chỉ) rồi thử lại.");
      setPhase("ready");
      return;
    }
    stt.current = transcribeFrench(
      (t, i) => {
        setTranscript(t);
        setInterim(i);
      },
      () => setError("Trình duyệt không cho nhận diện giọng nói — bạn vẫn ghi âm được, hãy tự gõ lại phần đã nói để AI chấm."),
    );
    setLeft(task.speakSeconds);
    setPhase("speak");
  }

  async function stopSpeaking() {
    if (stopping.current) return;
    stopping.current = true;
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
    recorder.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (stt.current) {
      const final = await stt.current.stop();
      stt.current = null;
      setTranscript((cur) => (final.length >= cur.length ? final : cur));
    }
    setInterim("");
    setPhase("done");
  }

  const chips = [task.level, ...(task.prepSeconds ? [`chuẩn bị ${formatClock(task.prepSeconds)}`] : []), `nói ${formatClock(task.speakSeconds)}`];

  return (
    <div className="sticker-sm bg-card p-5 sm:p-6">
      <TaskPrompt icon={<Mic size={20} />} title={task.title} chips={chips} prompt={task.prompt} promptVi={task.promptVi} tips={task.tips} />

      {error && <p className="mt-4 rounded-xl bg-rouge-soft px-4 py-3 text-sm font-semibold text-rouge">{error}</p>}

      {phase === "ready" && (
        <div className="mt-5">
          <div className="flex flex-wrap gap-3">
            {task.prepSeconds > 0 && (
              <button type="button" className="btn btn-primary" onClick={startPrep}>
                <Hourglass size={18} /> Chuẩn bị {formatClock(task.prepSeconds)}
              </button>
            )}
            <button type="button" className={cn("btn", task.prepSeconds > 0 ? "btn-ghost" : "btn-primary")} onClick={() => void startSpeaking()}>
              <Mic size={18} /> Nói ngay
            </button>
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Cần micro. Bài nói được ghi âm ngay trên máy để bạn nghe lại{canRecognize ? " và chuyển thành chữ để chấm" : ""} — không gửi file ghi âm lên máy chủ.
            {!canRecognize && " Trình duyệt này không nhận diện được giọng nói (nên dùng Chrome hoặc Edge); bạn có thể tự gõ lại phần đã nói."}
          </p>
        </div>
      )}

      {phase === "prep" && (
        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-display text-4xl font-extrabold tabular-nums">{formatClock(left)}</span>
            <span className="text-ink-soft">Thời gian chuẩn bị — ghi dàn ý, đừng viết cả bài.</span>
            <button type="button" className="btn btn-primary btn-sm ml-auto" onClick={() => void startSpeaking()}>
              <Mic size={16} /> Bắt đầu nói
            </button>
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={5}
            lang="fr"
            spellCheck={false}
            placeholder="Dàn ý : introduction → idée 1 + exemple → idée 2 + exemple → conclusion"
            className="input-field mt-3 w-full resize-y"
          />
        </div>
      )}

      {phase === "speak" && (
        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-4">
            <span className="relative flex h-4 w-4">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rouge opacity-60" />
              <span className="relative inline-flex h-4 w-4 rounded-full bg-rouge" />
            </span>
            <span className="font-display text-4xl font-extrabold tabular-nums">{formatClock(left)}</span>
            <span className="text-ink-soft">Đang ghi âm…</span>
            <button type="button" className="btn btn-rouge btn-sm ml-auto" onClick={() => void stopSpeaking()}>
              <Square size={16} /> Dừng
            </button>
          </div>
          {notes && (
            <p lang="fr" className="mt-3 whitespace-pre-line rounded-xl bg-paper-2 p-3 text-sm text-ink-soft">
              {notes}
            </p>
          )}
          {canRecognize && (
            <p lang="fr" className="mt-3 min-h-16 rounded-xl border-2 border-dashed border-ink/30 p-3 leading-relaxed">
              {transcript} <span className="text-ink-soft">{interim}</span>
              {!transcript && !interim && <span className="text-ink-soft">Lời bạn nói sẽ hiện ở đây…</span>}
            </p>
          )}
        </div>
      )}

      {phase === "done" && (
        <div className="mt-5">
          {audioUrl && (
            <div>
              <div className="text-sm font-semibold">Nghe lại bài nói của bạn</div>
              <audio controls src={audioUrl} className="mt-1 w-full" />
            </div>
          )}
          <label htmlFor={`t-${task.id}`} className="mt-4 block font-semibold">
            Bản ghi lời nói
          </label>
          <p className="text-sm text-ink-soft">Máy nhận diện có thể nghe nhầm — hãy sửa những chỗ nhận sai (không sửa lỗi của chính bạn) để chấm cho công bằng.</p>
          <textarea
            id={`t-${task.id}`}
            lang="fr"
            spellCheck={false}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={6}
            placeholder="(Chưa nhận diện được lời nói — bạn có thể gõ lại phần đã nói ở đây.)"
            className="input-field mt-2 w-full resize-y leading-relaxed"
          />
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPhase("ready")}>
              <RotateCcw size={15} /> Nói lại
            </button>
            {!reviewing && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setReviewing(true)}>
                Chấm bài nói
              </button>
            )}
          </div>
          {reviewing && <ProductionReview taskId={task.id} kind="speaking" rubric={rubric} checklist={task.checklist} model={task.model} text={transcript} />}
        </div>
      )}
    </div>
  );
}
