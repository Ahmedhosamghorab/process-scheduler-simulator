import type { AlgorithmType, ProcessState } from '../types';
import type { TraceEvent } from '../engine/trace';

type Name = (pid: number) => string;

const units = (n: number) => `${n} ${n === 1 ? 'unit' : 'units'}`;
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

interface AlgoText {
  name: string;
  short: string;
  preempts: string;
  picks: string;
  ties: string;
  watchOut: string;
}

const en = {
  appTitle: 'Process Scheduler Simulator',
  byline: (names: string[]) => `By ${list(names)}`,
  tagline: 'Watch a CPU decide which process goes next, one tick at a time.',
  skip: 'Skip to content',
  loadingCompare: 'Loading the comparison…',
  course: 'Operating Systems, Fall 2026',

  nav: { label: 'Pages', simulator: 'Simulator', compare: 'Compare algorithms', guide: 'How it works' },

  lang: { label: 'Language', 'en-GB': 'English', 'ar-EG': 'العربية (مصر)', 'ar-SA': 'العربية (السعودية)' },

  tutorial: {
    toggle: 'Tutorial',
    on: 'Turn the tutorial off',
    off: 'Show a step-by-step tutorial',
    stepOf: (i: number, n: number) => `Step ${i} of ${n}`,
    next: 'Next',
    back: 'Back',
    finish: 'Finish',
    close: 'Close the tutorial',
    steps: [
      { title: 'Welcome', body: 'This short tour shows each part of the simulator. Use Next to move on, or close it whenever you like.' },
      { title: 'Pick an algorithm', body: 'Choose one of the five algorithms. Round robin also needs a time slice, Priority needs a mode, and you can charge time for context switches.' },
      { title: 'Set up the processes', body: 'Each process has an arrival time, a burst (the CPU time it needs) and a priority. Add your own, load an example, or press Random.' },
      { title: 'Play it', body: 'Press Play to run the schedule, or step one time unit at a time. Drag the slider to jump anywhere. The space bar and arrow keys work too.' },
      { title: 'Watch the scheduler', body: 'Processes move from Not arrived into the ready queue, onto the CPU and into Finished. The sentences underneath explain every move.' },
      { title: 'Read the timeline', body: 'The Gantt chart fills in as time passes. The red line is the current moment. Click the chart to jump to a time.' },
      { title: 'Check the numbers', body: 'Waiting, turnaround and response times for each process, with the averages for the whole run.' },
      { title: 'Compare and learn', body: 'Compare algorithms runs all five on the same processes. How it works explains the rules and the formulas.' },
    ],
  },

  footer: { builtBy: 'Built by', whoDidWhat: 'Who did what', id: (id: string) => `ID ${id}` },

  team: [
    {
      name: 'Kareem Ashraf',
      role: 'React implementation',
      focus: 'Workspace and analytics',
      owns: ['Process manager: add, edit, random', 'Scheduler settings', 'Metrics, comparison and themes'],
    },
    {
      name: 'Ahmed Hossam',
      role: 'React implementation',
      focus: 'Simulation core',
      owns: ['Scheduling engine and algorithms', 'Playback: play, pause, step, speed', 'Gantt chart and time cursor'],
    },
    {
      name: 'Mariam Khaled',
      role: 'Scheduling in real-world apps',
      focus: 'Research into features',
      owns: ['How real operating systems schedule work', 'Workload presets', 'Hand-worked examples the tests check'],
    },
  ],

  states: { new: 'New', ready: 'Ready', running: 'Running', waiting: 'Waiting', terminated: 'Terminated' } as Record<ProcessState, string>,

  algo: {
    fcfs: {
      name: 'First come, first served',
      short: 'FCFS',
      preempts: 'No',
      picks: 'whoever arrived first',
      ties: 'PID',
      watchOut: 'Convoy effect: short jobs get stuck behind a long one.',
    },
    sjf: {
      name: 'Shortest job first',
      short: 'SJF',
      preempts: 'No',
      picks: 'the shortest burst among processes that have arrived',
      ties: 'Arrival, then PID',
      watchOut: 'Long jobs can starve if short ones keep arriving.',
    },
    srtf: {
      name: 'Shortest remaining time first',
      short: 'SRTF',
      preempts: 'Yes',
      picks: 'the least remaining time, re-checked on every arrival',
      ties: 'Keeps the running process, then arrival, then PID',
      watchOut: 'Many more context switches.',
    },
    rr: {
      name: 'Round robin',
      short: 'RR',
      preempts: 'Yes',
      picks: 'the next process in a FIFO queue, for at most q units',
      ties: 'Queue order. New arrivals join before the preempted process',
      watchOut: 'A tiny q wastes time on switches. A huge q turns into FCFS.',
    },
    priority: {
      name: 'Priority',
      short: 'Priority',
      preempts: 'Either mode',
      picks: 'the lowest priority number',
      ties: 'Arrival, then PID',
      watchOut: 'Low-priority work can starve.',
    },
  } as Record<AlgorithmType, AlgoText>,
  preemptive: 'preemptive',
  nonPreemptive: 'non-preemptive',
  picks: (what: string) => `Picks ${what}.`,

  queueRule: {
    fcfs: 'in arrival order',
    sjf: 'shortest burst first',
    srtf: 'least time left first',
    rr: 'first in, first out',
    priority: 'highest priority first',
  } as Record<AlgorithmType, string>,

  scheduler: {
    title: 'Scheduler',
    note: 'Changing anything here rewinds the playback.',
    algorithm: 'Algorithm',
    quantum: 'Time quantum (q)',
    quantumHint: 'Longest a process runs before it goes to the back of the queue.',
    quantumSpoken: 'time quantum',
    modeLegend: 'When a higher-priority process arrives',
    letFinish: 'Let the current one finish',
    takeCpu: 'Take the CPU straight away',
    estimateWarning: (short: string) =>
      `${short} needs each burst time in advance. A real OS can only estimate it from past behaviour, so treat these results as a best case.`,
    cs: 'Charge for context switches',
    csHint: 'Each switch between processes costs CPU time.',
    csCost: 'Cost per switch',
    csSpoken: 'switch cost',
  },

  scheduleTitle: (algo: string, opts: { q?: number; mode?: 'preemptive' | 'non-preemptive'; cost?: number }) => {
    let s = algo;
    if (opts.q !== undefined) s += `, q = ${opts.q}`;
    if (opts.mode) s += opts.mode === 'preemptive' ? ', preemptive' : ', non-preemptive';
    if (opts.cost !== undefined) s += `, switch cost ${opts.cost}`;
    return s;
  },

  workload: {
    title: 'Workload',
    empty: 'No processes yet.',
    count: (n: number) => `${n} ${n === 1 ? 'process' : 'processes'}. A lower priority number runs first.`,
    loadExample: 'Load an example workload',
    loadPlaceholder: 'Load an example…',
    random: 'Random',
    presets: {
      convoy: { name: 'Convoy', description: 'One long job arrives first. FCFS makes everyone wait behind it.' },
      interactive: { name: 'Interactive', description: 'Lots of short jobs arriving close together, like a busy desktop.' },
      batch: { name: 'Batch', description: 'A few long jobs with gaps between them, so the CPU sometimes idles.' },
    } as Record<string, { name: string; description: string }>,
    undo: 'Undo',
    dismiss: 'Dismiss',
    removedAll: (n: number) => `Removed ${n} processes.`,
    removed: (name: string) => `Removed ${name}.`,
    caption: 'Processes in the workload and their state at the time cursor',
    process: 'Process',
    arrivesAt: 'Arrives at',
    burst: 'Burst',
    priority: 'Priority',
    state: 'State',
    actions: 'Actions',
    edit: (name: string) => `Edit ${name}`,
    remove: (name: string) => `Remove ${name}`,
    editing: 'Editing',
    save: 'Save changes',
    cancel: 'Cancel editing',
    max: (n: number) => `That's ${n} processes, the most the chart can show clearly. Remove one to add another.`,
    clearAll: 'Clear all',
    addForm: 'Add a process',
    add: (pid: number) => `Add P${pid}`,
    spoken: { arrivalTime: 'arrival time', burstTime: 'burst time', priority: 'priority' },
    decrease: (what: string) => `Decrease ${what}`,
    increase: (what: string) => `Increase ${what}`,
    errors: {
      arrival: 'Arrival time must be a whole number, 0 or more.',
      burst: 'Burst time must be a whole number, 1 or more.',
      priority: 'Priority must be a whole number, 0 or more.',
    },
  },

  playback: {
    region: 'Playback',
    toStart: 'Back to t = 0',
    stepBack: 'Step back one unit',
    stepBackTitle: 'Step back (←)',
    play: 'Play',
    pause: 'Pause',
    resume: 'Resume',
    replay: 'Replay',
    playTitle: 'Play or pause (space)',
    stepForward: 'Step forward one unit',
    stepForwardTitle: 'Step forward (→)',
    empty: 'Add a process to start.',
    done: (total: number) => `Every process finished by t = ${total}.`,
    running: 'Running.',
    paused: 'Paused. Step through one unit at a time, or drag the slider.',
    cursor: 'Time cursor',
    speed: 'Speed',
  },

  stage: {
    title: 'Scheduler at work',
    empty: 'Add a process or load an example to see the scheduler at work.',
    notArrived: 'Not arrived',
    readyQueue: 'Ready queue',
    cpu: 'CPU',
    switching: 'switching',
    idle: 'idle',
    finished: 'Finished',
    front: 'front →',
    backRR: 'back of the queue',
    backReady: 'back to the ready queue',
    preempted: (label: string) => `preempted: ${label}`,
    at: (t: number) => `at t=${t}`,
    left: (n: number) => `${n} left`,
    burst: (n: number) => `burst ${n}`,
    prio: (n: number) => `prio ${n}`,
    tooltip: (name: string, a: number, b: number, p: number) => `${name}: arrives at t=${a}, burst ${b}, priority ${p}`,
  },

  narration: {
    at: (t: number) => `At t = ${t}`,
    keepsRunning: (name: string, left: number) => `${name} keeps running. ${units(left)} to go.`,
    stillSwitching: 'Still switching context. No process runs.',
    stillIdle: 'The CPU is still idle.',
    event: (e: TraceEvent, name: Name): string => {
      switch (e.kind) {
        case 'arrive':
          return e.rr
            ? `${name(e.pid)} arrives and joins the back of the ready queue.`
            : `${name(e.pid)} arrives and joins the ready queue.`;
        case 'finish':
          return `${name(e.pid)} finishes. It waited ${units(e.waited)} in total, and its turnaround was ${e.turnaround}.`;
        case 'quantum':
          return e.keeps
            ? `${name(e.pid)} has used its time slice of ${e.q}, but nothing else is ready, so it keeps the CPU.`
            : `${name(e.pid)} has used its time slice of ${e.q} and goes to the back of the ready queue${
                e.ahead > 0 ? `, behind ${e.ahead} ${e.ahead === 1 ? 'process' : 'processes'}` : ''
              }. It still needs ${units(e.left)}.`;
        case 'preempt':
          return e.rule === 'srtf'
            ? `${name(e.by)} needs only ${units(e.byValue)}, less than the ${e.ownValue} ${name(e.pid)} has left, so ${name(e.pid)} is preempted and goes back to the ready queue.`
            : `${name(e.by)} has priority ${e.byValue}, higher than ${name(e.pid)}'s ${e.ownValue}, so ${name(e.pid)} is preempted and goes back to the ready queue.`;
        case 'switch': {
          const saved = e.saved !== null ? `${name(e.saved)}'s` : 'the old';
          if (e.late && e.pid !== undefined)
            return `Context switch (${units(e.duration)}): the CPU saves ${saved} state. ${name(e.pid)} arrives during the switch and is the better pick, so it is the one loaded.`;
          return `Context switch (${units(e.duration)}): the CPU saves ${saved} state and loads ${
            e.pid !== undefined ? name(e.pid) : 'the next process'
          }. No process runs meanwhile.`;
        }
        case 'idle':
          return `Nothing is ready, so the CPU sits idle until t = ${e.until}.`;
        case 'dispatch':
        case 'resume': {
          const why = {
            only: 'It is the only process ready.',
            fcfs: `It arrived first, at t = ${e.arrival}.`,
            sjf: `Its burst of ${e.burst} is the shortest of the ready processes.`,
            srtf: `It has the least time left (${e.left}).`,
            priority: `Its priority of ${e.priority} is the highest ready (lower numbers win).`,
            rr: `It was at the front of the queue, and may run for up to ${e.q} before it is sent back.`,
          }[e.reason];
          return e.kind === 'resume'
            ? `${name(e.pid)} gets the CPU back with ${units(e.left)} to go. ${why}`
            : `${name(e.pid)} gets the CPU. ${why}`;
        }
        case 'done':
          return `Every process has finished, at t = ${e.total}.`;
      }
    },
  },

  gantt: {
    title: 'Schedule',
    empty: 'Add a process or load an example, and the schedule will be drawn here.',
    region: (total: number) => `Gantt chart, ${total} time units. Click to move the time cursor.`,
    span: (s: number, e: number, d: number) => `t = ${s} to ${e} (${units(d)})`,
    idle: (span: string) => `CPU idle, ${span}`,
    cs: (span: string) => `Context switch, ${span}`,
    runs: (name: string, span: string) => `${name} runs, ${span}`,
    idleShort: 'idle',
    csShort: 'cs',
    notRun: 'Not run yet',
    cpuIdle: 'CPU idle',
    contextSwitch: 'Context switch',
    cursor: 'Time cursor',
  },

  results: {
    title: 'Results',
    note: 'Numbers for the whole run.',
    empty: 'Results appear once there is at least one process.',
    avgWait: 'Average wait',
    avgTurnaround: 'Average turnaround',
    avgResponse: 'Average response',
    utilisation: 'CPU utilisation',
    throughput: 'Throughput',
    perUnit: (n: string) => `${n} per unit`,
    switches: 'Context switches',
    idle: 'CPU idle',
    units,
    caption: 'Per-process results for the whole run',
    process: 'Process',
    arrives: 'Arrives',
    burst: 'Burst',
    finishes: 'Finishes',
    finishesHint: 'Completion time',
    turnaround: 'Turnaround',
    turnaroundHint: 'Finishes − arrives',
    waiting: 'Waiting',
    waitingHint: 'Turnaround − burst',
    response: 'Response',
    responseHint: 'First run − arrives',
    average: 'Average',
    finished: '(finished)',
  },

  compare: {
    title: 'Compare algorithms',
    empty: 'Add some processes on the Simulator page first, then come back here to see all five algorithms side by side.',
    heading: 'Five algorithms, one workload',
    intro: (n: number, settings: string) => `The ${n} processes from the Simulator, scheduled every way. Settings: ${settings}.`,
    settings: (q: number, preemptive: boolean, cost: number | null) =>
      [
        `q = ${q} for round robin`,
        `${preemptive ? 'preemptive' : 'non-preemptive'} priority`,
        cost !== null ? `switch cost ${cost}` : 'free context switches',
      ].join(', '),
    findingsTitle: 'What the numbers say',
    waitFinding: (winners: string[], best: string, worst: string, worstValue: string) =>
      `${list(winners)} ${winners.length > 1 ? 'tie for' : 'has'} the shortest average wait (${best}). ${worst} has the longest (${worstValue}).`,
    responseSame: (winners: string[], best: string) =>
      `${list(winners)} also ${winners.length > 1 ? 'respond' : 'responds'} fastest on average (${best}).`,
    responseOther: (winners: string[], best: string, runnerUp: string) =>
      `For first response, ${list(winners)} ${winners.length > 1 ? 'are' : 'is'} quickest (${best}), ahead of ${runnerUp}.`,
    switchFinding: (who: string, n: number, costOn: boolean) =>
      `${who} switches the most (${n} times)${costOn ? ', and pays for each one.' : '. Turn on switch cost in the Simulator to see what that costs.'}`,
    noSwitches: 'No algorithm needed a context switch for this workload.',
    tableTitle: 'Side by side',
    tableNote: 'The best value in each column is ticked.',
    algorithm: 'Algorithm',
    best: 'best',
    metrics: {
      avgWaitingTime: 'Average wait',
      avgTurnaroundTime: 'Average turnaround',
      avgResponseTime: 'Average response',
      cpuUtilization: 'CPU utilisation',
      totalContextSwitches: 'Context switches',
      totalTime: 'Finishes at',
    } as Record<string, string>,
    schedulesTitle: 'Schedules',
    schedulesNote: 'All drawn on the same time scale, so a shorter strip finished sooner. Hover a block for its times.',
    schedule: 'Schedule',
    ends: (t: number) => `ends t = ${t}`,
    idleSpan: (s: number, e: number) => `Idle, t = ${s} to ${e}`,
    csSpan: (s: number, e: number) => `Context switch, t = ${s} to ${e}`,
    runSpan: (name: string, s: number, e: number) => `${name}, t = ${s} to ${e}`,
    chartsTitle: 'Charts',
    chartsNote: 'The best algorithm for each measure is drawn in blue.',
    shorterBetter: 'shorter is better',
    longerBetter: 'longer is better',
  },

  guide: {
    heading: 'How the simulator works',
    intro:
      'When you change the workload or a setting, the scheduler works out the whole timeline at once. Playback then moves a time cursor across it, which is why stepping backwards is instant and always gives the same answer. Nothing is random: ties are broken by fixed rules, so every result can be checked by hand.',
    algorithmsTitle: 'The five algorithms',
    cols: { algorithm: 'Algorithm', preempts: 'Preempts?', picks: 'Picks next', ties: 'Ties go to', watch: 'Watch out for' },
    switchNote:
      'When switching has a cost, the dispatcher picks its next process at the end of the switch. A process that arrives during the switch can therefore take the CPU, as long as it would have won anyway.',
    measureTitle: 'What we measure',
    formulas: [
      ['Turnaround', 'completion − arrival', 'How long the process spent in the system.'],
      ['Waiting', 'turnaround − burst', 'Time spent ready but not running.'],
      ['Response', 'first run − arrival', 'How long until it first got the CPU.'],
      ['Utilisation', 'busy time ÷ total time', 'Idle gaps and switch time both count against it.'],
      ['Throughput', 'processes ÷ total time', 'Processes finished per time unit.'],
    ] as [string, string, string][],
    switchCount: 'A context switch is counted each time the CPU goes straight from one process to a different one, whether or not switching costs time.',
    realTitle: 'Outside the textbook',
    realNote: 'Real schedulers mix these ideas.',
    real: [
      ['Linux', 'Close to round robin with fairness', 'CFS, replaced by EEVDF in kernel 6.6, gives each task a fair share based on how much CPU it has already used.'],
      ['Windows', 'Preemptive priority with aging', '32 priority levels. Threads on the same level take turns, and short boosts stop low-priority threads from starving.'],
      ['Android and iOS', 'Priority classes', 'The app on screen gets priority and background work is throttled. Response time matters more than throughput.'],
      ['React', 'Priority with time slicing', 'React splits rendering into roughly 5 ms chunks so typing beats background updates. This app runs on it.'],
    ] as [string, string, string][],
    teamTitle: 'The team',
  },
};

export type Dict = typeof en;
export default en;
