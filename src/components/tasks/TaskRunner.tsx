"use client";

import type { StageDefinition, TaskResult } from "@/types/game";
import { BlessingTask } from "./BlessingTask";
import { CameraTask } from "./CameraTask";
import { ColoringTask } from "./ColoringTask";
import { McqTask } from "./McqTask";
import { ScratchTask } from "./ScratchTask";
import { StickersTask } from "./StickersTask";
import { StoryCodeTask } from "./StoryCodeTask";
import { TapBurstTask } from "./TapBurstTask";
import { TimelineTask } from "./TimelineTask";
import { VoiceTask } from "./VoiceTask";

interface TaskRunnerProps {
  stage: StageDefinition;
  playerName: string;
  isReplay?: boolean;
  onComplete: (result: TaskResult) => void;
  onCancelReplay?: () => void;
}

export function TaskRunner({
  stage,
  playerName,
  isReplay = false,
  onComplete,
  onCancelReplay,
}: TaskRunnerProps) {
  const renderTask = () => {
    const commonProps = { stage, playerName, onComplete };
    switch (stage.kind) {
      case "camera":
        return <CameraTask {...commonProps} />;
      case "voice":
        return <VoiceTask {...commonProps} />;
      case "scratch":
        return <ScratchTask {...commonProps} />;
      case "coloring":
        return <ColoringTask {...commonProps} />;
      case "timeline":
        return <TimelineTask {...commonProps} />;
      case "mcq":
        return <McqTask {...commonProps} />;
      case "blessing":
        return <BlessingTask {...commonProps} />;
      case "stickers":
        return <StickersTask {...commonProps} />;
      case "code":
        return <StoryCodeTask {...commonProps} />;
      case "tap_burst":
        return <TapBurstTask {...commonProps} />;
    }
  };

  return (
    <section
      key={`${stage.stage}-${isReplay ? "replay" : "live"}`}
      aria-label={`משימת שלב ${stage.stage}: ${stage.title}`}
      className="paper-card animate-pop-in rounded-3xl p-5"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-teal)]">
              שלב {stage.stage} מתוך 10
            </span>
            <span className="rounded-full bg-[var(--bg-warm)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-secondary)]">
              {stage.badgeText}
            </span>
            {isReplay && (
              <span className="rounded-full bg-[var(--accent-gold-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--status-warn)]">
                משחק חוזר
              </span>
            )}
          </div>
          <h2 className="font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
            {stage.title}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {stage.instruction}
          </p>
        </div>

        {isReplay && onCancelReplay && (
          <button
            type="button"
            onClick={onCancelReplay}
            className="shrink-0 rounded-xl bg-[var(--bg-warm)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-warm-deep)]"
          >
            חזרה
          </button>
        )}
      </div>

      {renderTask()}
    </section>
  );
}
