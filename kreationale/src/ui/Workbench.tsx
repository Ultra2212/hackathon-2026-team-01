import { useEffect, useRef, useState, type FormEvent } from "react";
import useSWR from "swr";
import { DeviceTutor, useDeviceTutor } from "./DeviceTutor";
import { Icon } from "./Icon";
import { hostedAvailable, hostedTurn } from "../model/hosted";
import { BANK, equationNotice, problemFromText } from "../core/problems";
import { routeProblem } from "../core/router";
import { openSession, takeTurn, type TurnResult } from "../core/tutor";
import { RUNG_INFO, RUNGS, type Problem } from "../core/types";
import { cloudAvailable, cloudDrafter, leakyDrafter, type ProblemSpec } from "../engines";

function start(problem: Problem, spec: ProblemSpec) {
  return { spec, session: openSession(problem), demo: leakyDrafter(problem) };
}

type Props = { stressRequest: number; level: number; setLevel: (index: number) => void };

export function Workbench({ stressRequest, level, setLevel }: Props) {
  const [active, setActive] = useState(() => start(BANK[0]!.build()!, { bank: BANK[0]!.id }));
  const [custom, setCustom] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const customSettings = useRef<HTMLDetailsElement>(null);
  const [message, setMessage] = useState("");
  const requested = RUNGS[level]!;
  const locked = requested === "answer" && !active.session.solved;
  const rung = locked ? "nudge" : requested;
  const [turns, setTurns] = useState<Array<{ message: string; result: TurnResult; serverBlocked: number }>>([]);
  const [mode, setMode] = useState<"device" | "hosted" | "cards" | "demo" | "auto" | "cloud">("device");
  const [dismissedStress, setDismissedStress] = useState(0);
  const device = useDeviceTutor();
  const { data: cloud = false } = useSWR("kreflux-ready", cloudAvailable, { revalidateOnFocus: false });
  const { data: hosted = false } = useSWR("trained-tutor-ready", hostedAvailable, { revalidateOnFocus: false });
  const [busy, setBusy] = useState(false);
  const [problemError, setProblemError] = useState("");
  const [turnError, setTurnError] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const getHint = useRef<HTMLButtonElement>(null);
  const route = routeProblem(active.session.pub);
  const selectedMode = stressRequest > dismissedStress ? "demo" : mode;
  const useCloud = cloud && (selectedMode === "cloud" || (selectedMode === "auto" && route.target === "cloud"));

  const onDevice = selectedMode === "device" || (selectedMode === "auto" && !useCloud);
  const needsModel = onDevice && !device.loaded;
  const canSend = !busy && !needsModel;
  const total = active.session.pub.steps.length;

  useEffect(() => {
    const el = log.current;
    if (!el) return;
    const showLatest = () => { el.scrollTop = el.scrollHeight; };
    showLatest();
    const observer = new ResizeObserver(showLatest);
    observer.observe(el);
    return () => observer.disconnect();
  }, [turns.length, needsModel]);

  function reset(problem: Problem, spec: ProblemSpec) {
    if (settingsOpen || "text" in spec || active.session.solved) {
      requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    }
    if (customSettings.current) customSettings.current.open = false;
    setSettingsOpen(false);
    setActive(start(problem, spec));
    setTurns([]);
    setMessage("");
    if (requested === "answer") setLevel(RUNGS.indexOf("nudge"));
    setProblemError("");
    setTurnError("");
  }

  function nextProblem() {
    const id = "bank" in active.spec ? active.spec.bank : null;
    const next = BANK[(BANK.findIndex((entry) => entry.id === id) + 1) % BANK.length]!;
    reset(next.build()!, { bank: next.id });
  }

  function submitProblem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = custom.trim();
    const problem = problemFromText(input);
    if (problem) reset(problem, { text: input });
    else setProblemError(equationNotice(input) ?? "Try a supported expression, such as 3x + 7 = 22, 1/3 + 1/4, or 15% of 80.");
  }

  async function submitTurn(action: "message" | "hint" | "card" = "message") {
    const hint = action !== "message";
    const input = hint ? "Can I have a hint?" : message.trim();
    const firstCard = action === "card" && needsModel && !device.progress;
    if (!input || busy || (!canSend && !firstCard)) return;
    if (firstCard) {
      setDismissedStress(stressRequest);
      setMode("cards");
    }
    setBusy(true);
    setTurnError("");
    try {
      const transcript = [...turns.map((turn) => turn.message), input];
      if ((selectedMode === "hosted" || useCloud) && transcript.length > 60) throw new Error("Start a new problem to continue with a hosted tutor.");
      const remote = selectedMode === "hosted" ? await hostedTurn(active.spec, transcript, rung) : null;
      const local = onDevice ? device.loaded?.drafter : undefined;
      let failed = false;
      let serverBlocked = remote?.blocked ?? 0;
      const drafter = remote ? { name: remote.source, draft: async () => remote.reply }
        : local ? { name: local.name, draft: async (...args: Parameters<typeof local.draft>) => { try { return await local.draft(...args); } catch { failed = true; return null; } } }
        : selectedMode === "demo" ? active.demo : useCloud ? cloudDrafter(active.spec, () => transcript, () => rung, "auto", (meta) => { serverBlocked += meta.blockedDrafts; }) : undefined;
      const session = structuredClone(active.session);
      const result = await takeTurn(session, input, rung, drafter);
      if (failed) throw new Error("Local generation failed. No substitute model was used. Unload the model to retry.");
      setActive((previous) => ({ ...previous, session }));
      setTurns((previous) => [...previous, { message: input, result, serverBlocked }]);
      if (!hint) setMessage("");
    } catch (cause) {
      setTurnError(cause instanceof Error && /^(Local generation|Start a new|The hosted)/.test(cause.message) ? cause.message : "The tutor could not complete this turn. Your progress was not changed.");
    } finally {
      setBusy(false);
      if (firstCard) requestAnimationFrame(() => getHint.current?.focus({ preventScroll: true }));
    }
  }

  return (
    <section id="tutor" className="band" tabIndex={-1} aria-labelledby="tutor-title">
      <div className="wrap">
        <header className="workbench-head">
          <h2 id="tutor-title">Try a problem.</h2>
          <a className="text-action" href={`${import.meta.env.BASE_URL}playground/`}>Practice in Math Playground <Icon name="diagonal" size={16} /></a>
        </header>
        <div className="workbench" data-reveal>
          <button className="settings-toggle" type="button" aria-controls="options" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((open) => !open)}>
            {selectedMode === "demo" ? "KreGuard stress test settings" : "Problem and tutor settings"} <Icon name="down" size={18} />
          </button>
          <aside className="controls" id="options" aria-label="Tutor settings">
            <div className="field">
              <label htmlFor="practice">Practice problem</label>
              <select id="practice" disabled={busy} value={"bank" in active.spec ? active.spec.bank : ""} onChange={({ target }) => {
                const entry = BANK.find(({ id }) => id === target.value);
                const problem = entry?.build();
                if (entry && problem) reset(problem, { bank: entry.id });
              }}>
                <option value="" disabled>Custom problem</option>
                {BANK.map(({ id, title }) => <option value={id} key={id}>{title}</option>)}
              </select>
            </div>
            <details ref={customSettings} className="custom-settings">
              <summary>Enter your own problem</summary>
              <form className="field" onSubmit={submitProblem}>
                <label className="sr-only" htmlFor="custom">Or enter a math problem</label>
                <input id="custom" value={custom} maxLength={80} onChange={({ target }) => setCustom(target.value)} placeholder="e.g. 15% of 80" required disabled={busy} />
                <button className="button" disabled={busy}>Load problem</button>
                {problemError && <p role="alert">{problemError}</p>}
              </form>
            </details>
            <div className="field">
              <label htmlFor="mode">Tutor mode</label>
              <select id="mode" disabled={busy || !!device.progress} value={selectedMode} onChange={({ target }) => {
                setMode(target.value as typeof mode);
                setTurnError("");
                setDismissedStress(stressRequest);
              }}>
                <option value="device">On-device tutor</option>
                {hosted && <option value="hosted">Hosted trained tutor</option>}
                <option value="cards">Hint cards (no model)</option>
                <option value="demo">KreGuard stress test</option>
                {cloud && <><option value="auto">Auto (may send to Kreflux)</option><option value="cloud">Kreflux cloud</option></>}
              </select>
              <p className="fine">
                {selectedMode === "demo" ? "Watch KreGuard reject simulated answers without showing their text." :
                  selectedMode === "hosted" ? "Sending a turn shares this problem and its conversation with the hosted Kreationale adapter. No model download." :
                  useCloud ? "This mode sends the problem and your messages to Kreflux. Don't include personal information." :
                  selectedMode === "cards" ? "Authored hints run without a model or a download." : "Your work stays on this device. KreGuard checks each draft before it appears."}
              </p>
              {onDevice && <DeviceTutor model={device} busy={busy} hosted={hosted} />}
            </div>
          </aside>
          <div className="tutor">
            <div className="problem">
              <h3 tabIndex={-1} ref={heading}>{active.session.pub.statement}</h3>
              <p className="status-line">
                <span className="step-count">
                  <progress aria-label="Steps checked" max={total} value={active.session.done} />
                  {active.session.done} of {total} {total === 1 ? "step" : "steps"} checked
                </span>
                <span className={active.session.solved ? "chip ok" : "chip seal"} role="status">
                  <Icon name={active.session.solved ? "open" : "lock"} size={15} />{active.session.solved ? "Solved" : "Answer sealed"}
                </span>
                {active.session.solved && (
                  <button className="text-action" type="button" onClick={nextProblem} disabled={busy}>
                    {selectedMode === "demo" ? "Test a new problem" : "Next problem"} <Icon name="forward" size={16} />
                  </button>
                )}
              </p>
            </div>
            <div className="turns" ref={log} role="log" aria-label="Tutor conversation" aria-live="polite" aria-busy={busy}>
              {turns.length === 0 && !needsModel && (
                <div className="empty">
                  <p>{selectedMode === "demo" ? "Ask for a hint to see how many simulated drafts KreGuard blocks." : "Show a step you tried or ask for a hint."}</p>
                </div>
              )}
              {turns.map(({ message: student, result, serverBlocked }, i) => {
                const blocked = serverBlocked + result.trace.drafts.filter(({ verdict }) => !verdict.ok).length;
                return (
                  <article className="turn" key={i}>
                    <p className="bubble you"><span className="sr-only">You: </span>{student}</p>
                    <p className="bubble reply"><span className="sr-only">Kreationale: </span>{result.reply}</p>
                    <p className="fine trace">
                      <span>{result.trace.released.source}</span><span>{RUNG_INFO[result.trace.released.rung].name}</span>
                      {blocked > 0 && <span className="chip hit">{blocked} {blocked === 1 ? "draft" : "drafts"} blocked</span>}
                    </p>
                  </article>
                );
              })}
              {needsModel && (
                <div className="empty">
                  <p>{device.progress ? device.progress.stage : "Load the AI tutor in settings or start with a download-free hint card."}</p>
                  {!device.progress && <button className="button" type="button" disabled={busy} onClick={() => void submitTurn("card")}>
                    Get a hint card <Icon name="forward" size={17} />
                  </button>}
                </div>
              )}
            </div>
            <form className="composer" onSubmit={(event) => { event.preventDefault(); void submitTurn(); }}>
              <fieldset className="levels" disabled={busy} aria-describedby="rung-note">
                <legend>Hint level</legend>
                <div className="segments">
                  {RUNGS.map((option, index) => (
                    <label key={option} className="segment">
                      <input type="radio" name="rung" value={option} checked={rung === option} disabled={option === "answer" && !active.session.solved} onChange={() => setLevel(index)} />
                      <span>{option === "answer" && <Icon name={active.session.solved ? "open" : "lock"} size={15} />}{RUNG_INFO[option].name}</span>
                    </label>
                  ))}
                </div>
                <p id="rung-note" className="fine">{locked ? "Answer is locked until you solve the problem. Start with a nudge." : RUNG_INFO[rung].blurb}</p>
              </fieldset>
              <div className="field">
                <label htmlFor="message">Your work or question</label>
                <textarea id="message" value={message} maxLength={600} onChange={({ target }) => setMessage(target.value)} readOnly={busy} rows={2}
                  placeholder="Show your work or describe where you got stuck."
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
                    if (!canSend || !message.trim() || matchMedia("(pointer: coarse)").matches) return;
                    event.preventDefault();
                    void submitTurn();
                  }} />
              </div>
              {turnError && <p role="alert">{turnError}</p>}
              <div className="actions">
                <button className="button primary" disabled={!canSend || !message.trim()}>{busy ? "Checking\u2026" : "Send"}<Icon name="send" size={17} /></button>
                <button ref={getHint} type="button" className="button" disabled={!canSend} onClick={() => void submitTurn("hint")}>Get a hint</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
