"use client";

import { GoalProgress } from "./GoalProgress";

interface Props {
  raised: number;
  goal: number;
  onContinue: () => void;
}

export function WelcomeStep({ raised, goal, onContinue }: Props) {
  return (
    <div className="animate-fade-in-up max-w-xl mx-auto">
      <div className="mb-8">
        <GoalProgress raised={raised} goal={goal} />
      </div>
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-center">
        Hey, thanks for considering supporting my cause
      </h1>
      <div className="liquid-glass mt-5 rounded-3xl p-6 space-y-4 text-foreground leading-relaxed text-left">
        <p>
          This was a very difficult and humbling thing to set up, mostly
          because it requires asking people I&apos;ve never met for help. But I
          believe it&apos;s for a good reason.
        </p>
        <p>
          There are a number of good things your money could go towards, and I
          don&apos;t take that for granted. Know that every dollar put here does
          count towards something impactful.
        </p>
        <p>
          While I can&apos;t share the specific cause, I am very happy giving
          updates on how effective the push as a whole has and will be. I&apos;m
          currently considering the best way to do that, and if you could fill
          out the form on the step after your support donation it will really
          help.
        </p>
        <p>
          Speaking about that step, I&apos;ve added it because I want this to
          be a two-way interaction. If you have some task you&apos;d like to
          accomplish, maybe a drop-shipping website, a normal website, an app
          idea, a song you want me to react to, or something else, please feel
          free to note that down and I&apos;d like to help you achieve it. I
          think it could also be a fun way to say thank you where I can.
        </p>
        <p>
          Of course you don&apos;t have to add a task and can just give
          normally. Either way, appreciate you fam.
        </p>
        <p>
          Watching the streams and following on{" "}
          <a
            href="https://twitch.tv/example"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#9146FF] hover:underline"
          >
            Twitch
          </a>{" "}
          or{" "}
          <a
            href="https://kick.com/example"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#53FC18] hover:underline"
          >
            Kick
          </a>{" "}
          as well as subscribing on{" "}
          <a
            href="https://youtube.com/@example"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#FF0000] hover:underline"
          >
            YouTube
          </a>{" "}
          goes a long way also.
        </p>
      </div>
      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          onClick={onContinue}
          className="btn-action px-8 py-3.5 text-base"
        >
          Continue to donate
        </button>
        <span className="text-sm text-muted">or</span>
        <a
          href="/song-request"
          className="rounded-full px-8 py-3.5 text-base font-semibold text-foreground border border-primary transition-colors hover:bg-primary hover:text-on-primary"
        >
          Share a track
        </a>
      </div>
    </div>
  );
}
