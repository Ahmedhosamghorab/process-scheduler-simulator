import type { Dict } from './en';
import type { TraceEvent } from '../engine/trace';

type Name = (pid: number) => string;

// Simple Egyptian Arabic. Technical terms stay the ones students use in class.
const units = (n: number) =>
  n === 1 ? 'وحدة زمنية واحدة' : n === 2 ? 'وحدتين' : n <= 10 ? `${n} وحدات` : `${n} وحدة`;
const procs = (n: number) => (n === 1 ? 'عملية واحدة' : n === 2 ? 'عمليتين' : n <= 10 ? `${n} عمليات` : `${n} عملية`);
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join('، ')} و ${xs[xs.length - 1]}`);

const arEG: Dict = {
  appTitle: 'محاكي جدولة العمليات',
  byline: (names: string[]) => `عمل: ${list(names)}`,
  tagline: 'شوف المعالج بيختار العملية اللي عليها الدور، خطوة بخطوة.',
  skip: 'روح للمحتوى',
  loadingCompare: 'بنحمّل المقارنة…',
  course: 'مادة نظم التشغيل، خريف 2026',

  nav: { label: 'الصفحات', simulator: 'المحاكي', compare: 'قارن الخوارزميات', guide: 'إزاي بيشتغل' },

  lang: { label: 'اللغة', 'en-GB': 'English', 'ar-EG': 'العربية (مصر)', 'ar-SA': 'العربية (السعودية)' },

  tutorial: {
    toggle: 'الشرح',
    on: 'اقفل الشرح',
    off: 'اعرض شرح خطوة بخطوة',
    stepOf: (i: number, n: number) => `خطوة ${i} من ${n}`,
    next: 'اللي بعده',
    back: 'رجوع',
    finish: 'خلصنا',
    close: 'اقفل الشرح',
    steps: [
      { title: 'أهلًا بيك', body: 'الجولة دي هتوريك كل جزء في المحاكي. دوس «اللي بعده» عشان تكمّل، أو اقفلها في أي وقت.' },
      { title: 'اختار الخوارزمية', body: 'اختار واحدة من الخمس خوارزميات. الجدولة الدائرية محتاجة شريحة زمنية، والأولوية محتاجة تحدد النوع، وتقدر كمان تحسب وقت لتبديل السياق.' },
      { title: 'جهّز العمليات', body: 'كل عملية ليها وقت وصول، وزمن تنفيذ (الوقت اللي محتاجاه من المعالج)، وأولوية. ضيف بنفسك، أو حمّل مثال، أو دوس «عشوائي».' },
      { title: 'شغّلها', body: 'دوس «تشغيل» عشان تشوف الجدولة، أو امشي وحدة وحدة. اسحب المؤشر عشان تروح لأي لحظة. زرار المسافة والأسهم شغالين كمان.' },
      { title: 'تابع المُجدوِل', body: 'العمليات بتتنقل من «لسه ماوصلتش» لطابور الجاهزين، وبعدين للمعالج، وبعدين «خلصت». والكلام اللي تحت بيشرح كل حركة.' },
      { title: 'اقرا المخطط', body: 'مخطط جانت بيتملي مع الوقت. الخط الأحمر هو اللحظة الحالية، ولو دوست على المخطط هتروح للوقت ده.' },
      { title: 'بص على الأرقام', body: 'وقت الانتظار والإنجاز والاستجابة لكل عملية، ومعاهم المتوسطات للتشغيل كله.' },
      { title: 'قارن واتعلم', body: 'صفحة «قارن الخوارزميات» بتشغّل الخمسة على نفس العمليات، وصفحة «إزاي بيشتغل» بتشرح القواعد والمعادلات.' },
    ],
  },

  footer: { builtBy: 'فريق العمل', whoDidWhat: 'مين عمل إيه', id: (id: string) => `الرقم الجامعي ${id}` },

  team: [
    {
      name: 'كريم أشرف',
      role: 'برمجة الواجهة بـ React',
      focus: 'مساحة الشغل والتحليلات',
      owns: ['إدارة العمليات: إضافة وتعديل وعشوائي', 'إعدادات المُجدوِل', 'المقاييس والمقارنة والتصميم'],
    },
    {
      name: 'أحمد حسام',
      role: 'برمجة الواجهة بـ React',
      focus: 'قلب المحاكاة',
      owns: ['محرك الجدولة والخوارزميات', 'التشغيل: تشغيل وإيقاف وخطوة وسرعة', 'مخطط جانت ومؤشر الوقت'],
    },
    {
      name: 'مريم خالد',
      role: 'الجدولة في التطبيقات الحقيقية',
      focus: 'البحث وتحويله لمزايا',
      owns: ['أنظمة التشغيل الحقيقية بتجدول الشغل إزاي', 'أمثلة العمليات الجاهزة', 'أمثلة محلولة باليد والاختبارات بتراجعها'],
    },
  ],

  states: { new: 'جديدة', ready: 'جاهزة', running: 'شغالة', waiting: 'مستنية', terminated: 'خلصت' },

  algo: {
    fcfs: {
      name: 'اللي ييجي الأول يتخدم الأول',
      short: 'FCFS',
      preempts: 'لأ',
      picks: 'اللي وصلت الأول',
      ties: 'رقم العملية',
      watchOut: 'مشكلة القافلة: المهام القصيرة بتتزنق ورا مهمة طويلة.',
    },
    sjf: {
      name: 'أقصر مهمة الأول',
      short: 'SJF',
      preempts: 'لأ',
      picks: 'أقصر زمن تنفيذ من اللي وصلوا',
      ties: 'وقت الوصول، وبعدين رقم العملية',
      watchOut: 'المهام الطويلة ممكن تستنى كتير لو القصيرة فضلت توصل.',
    },
    srtf: {
      name: 'أقل وقت فاضل الأول',
      short: 'SRTF',
      preempts: 'آه',
      picks: 'أقل وقت فاضل، وبيتراجع مع كل وصول',
      ties: 'اللي شغالة تفضل، وبعدين وقت الوصول، وبعدين رقم العملية',
      watchOut: 'تبديلات سياق كتير جدًا.',
    },
    rr: {
      name: 'الجدولة الدائرية',
      short: 'RR',
      preempts: 'آه',
      picks: 'اللي عليها الدور في الطابور، لمدة q وحدات بالكتير',
      ties: 'ترتيب الطابور. اللي يوصل جديد يدخل قبل اللي اتوقفت',
      watchOut: 'لو q صغيرة أوي الوقت يضيع في التبديل، ولو كبيرة أوي تبقى زي FCFS.',
    },
    priority: {
      name: 'الأولوية',
      short: 'الأولوية',
      preempts: 'النوعين',
      picks: 'أصغر رقم أولوية',
      ties: 'وقت الوصول، وبعدين رقم العملية',
      watchOut: 'الشغل اللي أولويته قليلة ممكن يستنى كتير.',
    },
  },
  preemptive: 'بالمقاطعة',
  nonPreemptive: 'من غير مقاطعة',
  picks: (what: string) => `بتختار ${what}.`,

  queueRule: {
    fcfs: 'بترتيب الوصول',
    sjf: 'الأقصر الأول',
    srtf: 'الأقل وقتًا فاضل الأول',
    rr: 'اللي يدخل الأول يطلع الأول',
    priority: 'الأعلى أولوية الأول',
  },

  scheduler: {
    title: 'المُجدوِل',
    note: 'أي تغيير هنا بيرجّع التشغيل للأول.',
    algorithm: 'الخوارزمية',
    quantum: 'الشريحة الزمنية (q)',
    quantumHint: 'أطول وقت العملية تشتغله قبل ما ترجع آخر الطابور.',
    quantumSpoken: 'الشريحة الزمنية',
    modeLegend: 'لما توصل عملية أولويتها أعلى',
    letFinish: 'سيب اللي شغالة تخلّص',
    takeCpu: 'تاخد المعالج على طول',
    estimateWarning: (short: string) =>
      `${short} محتاجة تعرف زمن التنفيذ من الأول، ونظام التشغيل الحقيقي بيخمّنه بس من اللي فات، فاعتبر النتايج دي أحسن حالة.`,
    cs: 'احسب وقت لتبديل السياق',
    csHint: 'كل تبديل بين العمليات بياخد من وقت المعالج.',
    csCost: 'تكلفة كل تبديل',
    csSpoken: 'تكلفة التبديل',
  },

  scheduleTitle: (algo: string, opts: { q?: number; mode?: 'preemptive' | 'non-preemptive'; cost?: number }) => {
    let s = algo;
    if (opts.q !== undefined) s += `، q = ${opts.q}`;
    if (opts.mode) s += opts.mode === 'preemptive' ? '، بالمقاطعة' : '، من غير مقاطعة';
    if (opts.cost !== undefined) s += `، تكلفة التبديل ${opts.cost}`;
    return s;
  },

  workload: {
    title: 'العمليات',
    empty: 'مفيش عمليات لسه.',
    count: (n: number) => `${procs(n)}. رقم الأولوية الأصغر يشتغل الأول.`,
    loadExample: 'حمّل مثال جاهز',
    loadPlaceholder: 'حمّل مثال…',
    random: 'عشوائي',
    presets: {
      convoy: { name: 'القافلة', description: 'مهمة طويلة بتوصل الأول، وFCFS بيخلي الكل يستنى وراها.' },
      interactive: { name: 'تفاعلي', description: 'مهام قصيرة كتير بتوصل ورا بعض، زي كمبيوتر مشغول.' },
      batch: { name: 'دفعات', description: 'مهام طويلة قليلة وبينها فراغات، فالمعالج بيقعد فاضي ساعات.' },
    },
    undo: 'تراجع',
    dismiss: 'اخفي',
    removedAll: (n: number) => `اتمسح ${procs(n)}.`,
    removed: (name: string) => `اتمسحت ${name}.`,
    caption: 'العمليات وحالتها عند مؤشر الوقت',
    process: 'العملية',
    arrivesAt: 'وقت الوصول',
    burst: 'زمن التنفيذ',
    priority: 'الأولوية',
    state: 'الحالة',
    actions: 'إجراءات',
    edit: (name: string) => `عدّل ${name}`,
    remove: (name: string) => `امسح ${name}`,
    editing: 'بتتعدل',
    save: 'احفظ',
    cancel: 'الغي التعديل',
    max: (n: number) => `كده ${n} عملية، ودي أكتر حاجة تبان كويس في المخطط. امسح واحدة عشان تضيف غيرها.`,
    clearAll: 'امسح الكل',
    addForm: 'ضيف عملية',
    add: (pid: number) => `ضيف P${pid}`,
    spoken: { arrivalTime: 'وقت الوصول', burstTime: 'زمن التنفيذ', priority: 'الأولوية' },
    decrease: (what: string) => `قلّل ${what}`,
    increase: (what: string) => `زوّد ${what}`,
    errors: {
      arrival: 'وقت الوصول لازم يكون رقم صحيح، 0 أو أكتر.',
      burst: 'زمن التنفيذ لازم يكون رقم صحيح، 1 أو أكتر.',
      priority: 'الأولوية لازم تكون رقم صحيح، 0 أو أكتر.',
    },
  },

  playback: {
    region: 'التشغيل',
    toStart: 'ارجع لـ t = 0',
    stepBack: 'ارجع وحدة',
    stepBackTitle: 'رجوع (←)',
    play: 'تشغيل',
    pause: 'وقّف',
    resume: 'كمّل',
    replay: 'تاني',
    playTitle: 'شغّل أو وقّف (مسافة)',
    stepForward: 'اتقدم وحدة',
    stepForwardTitle: 'قدّام (→)',
    empty: 'ضيف عملية عشان تبدأ.',
    done: (total: number) => `كل العمليات خلصت عند t = ${total}.`,
    running: 'شغال.',
    paused: 'واقف. امشي وحدة وحدة، أو اسحب المؤشر.',
    cursor: 'مؤشر الوقت',
    speed: 'السرعة',
  },

  stage: {
    title: 'المُجدوِل وهو شغال',
    empty: 'ضيف عملية أو حمّل مثال عشان تشوف المُجدوِل وهو شغال.',
    notArrived: 'لسه ماوصلتش',
    readyQueue: 'طابور الجاهزين',
    cpu: 'المعالج',
    switching: 'بيبدّل',
    idle: 'فاضي',
    finished: 'خلصت',
    front: 'أول الطابور →',
    backRR: 'لآخر الطابور',
    backReady: 'ترجع لطابور الجاهزين',
    preempted: (label: string) => `لو اتقاطعت: ${label}`,
    at: (t: number) => `توصل t=${t}`,
    left: (n: number) => `فاضل ${n}`,
    burst: (n: number) => `تنفيذ ${n}`,
    prio: (n: number) => `أولوية ${n}`,
    tooltip: (name: string, a: number, b: number, p: number) => `${name}: توصل عند t=${a}، زمن التنفيذ ${b}، الأولوية ${p}`,
  },

  narration: {
    at: (t: number) => `عند t = ${t}`,
    keepsRunning: (name: string, left: number) => `${name} لسه شغالة، وفاضلها ${units(left)}.`,
    stillSwitching: 'لسه بيبدّل السياق، ومفيش عملية شغالة.',
    stillIdle: 'المعالج لسه فاضي.',
    event: (e: TraceEvent, name: Name): string => {
      switch (e.kind) {
        case 'arrive':
          return e.rr ? `${name(e.pid)} وصلت ووقفت في آخر طابور الجاهزين.` : `${name(e.pid)} وصلت ودخلت طابور الجاهزين.`;
        case 'finish':
          return `${name(e.pid)} خلصت. استنت ${units(e.waited)} في المجموع، وزمن إنجازها ${e.turnaround}.`;
        case 'quantum':
          return e.keeps
            ? `${name(e.pid)} خلّصت شريحتها (${e.q})، بس مفيش حد تاني جاهز، فهتفضل على المعالج.`
            : `${name(e.pid)} خلّصت شريحتها (${e.q}) ورجعت آخر طابور الجاهزين${
                e.ahead > 0 ? `، ورا ${procs(e.ahead)}` : ''
              }. لسه محتاجة ${units(e.left)}.`;
        case 'preempt':
          return e.rule === 'srtf'
            ? `${name(e.by)} محتاجة ${units(e.byValue)} بس، وده أقل من الـ ${e.ownValue} الفاضلين لـ ${name(e.pid)}، فـ ${name(e.pid)} اتقاطعت ورجعت لطابور الجاهزين.`
            : `أولوية ${name(e.by)} هي ${e.byValue}، أعلى من أولوية ${name(e.pid)} (${e.ownValue})، فـ ${name(e.pid)} اتقاطعت ورجعت لطابور الجاهزين.`;
        case 'switch': {
          const saved = e.saved !== null ? `حالة ${name(e.saved)}` : 'الحالة القديمة';
          if (e.late && e.pid !== undefined)
            return `تبديل سياق (${units(e.duration)}): المعالج بيحفظ ${saved}. ${name(e.pid)} وصلت وهو بيبدّل وهي الأحسن، فهي اللي اتحمّلت.`;
          return `تبديل سياق (${units(e.duration)}): المعالج بيحفظ ${saved} ويحمّل ${
            e.pid !== undefined ? name(e.pid) : 'العملية اللي بعدها'
          }. مفيش عملية شغالة في الوقت ده.`;
        }
        case 'idle':
          return `مفيش حاجة جاهزة، فالمعالج هيفضل فاضي لحد t = ${e.until}.`;
        case 'dispatch':
        case 'resume': {
          const why = {
            only: 'هي العملية الوحيدة الجاهزة.',
            fcfs: `عشان وصلت الأول، عند t = ${e.arrival}.`,
            sjf: `عشان زمن تنفيذها (${e.burst}) هو الأقصر من الجاهزين.`,
            srtf: `عشان الوقت الفاضل لها (${e.left}) هو الأقل.`,
            priority: `عشان أولويتها (${e.priority}) هي الأعلى من الجاهزين (الرقم الأصغر يكسب).`,
            rr: `عشان كانت أول الطابور، وتقدر تشتغل لحد ${e.q} قبل ما ترجع.`,
          }[e.reason];
          return e.kind === 'resume'
            ? `${name(e.pid)} رجعت خدت المعالج وفاضلها ${units(e.left)}. ${why}`
            : `${name(e.pid)} خدت المعالج. ${why}`;
        }
        case 'done':
          return `كل العمليات خلصت عند t = ${e.total}.`;
      }
    },
  },

  gantt: {
    title: 'المخطط الزمني',
    empty: 'ضيف عملية أو حمّل مثال، والمخطط هيترسم هنا.',
    region: (total: number) => `مخطط جانت، ${units(total)}. دوس عشان تحرك مؤشر الوقت.`,
    span: (s: number, e: number, d: number) => `من t = ${s} لـ ${e} (${units(d)})`,
    idle: (span: string) => `المعالج فاضي، ${span}`,
    cs: (span: string) => `تبديل سياق، ${span}`,
    runs: (name: string, span: string) => `${name} شغالة، ${span}`,
    idleShort: 'فاضي',
    csShort: 'تبديل',
    notRun: 'لسه مااشتغلتش',
    cpuIdle: 'المعالج فاضي',
    contextSwitch: 'تبديل سياق',
    cursor: 'مؤشر الوقت',
  },

  results: {
    title: 'النتايج',
    note: 'أرقام التشغيل كله.',
    empty: 'النتايج هتظهر لما يكون فيه عملية واحدة على الأقل.',
    avgWait: 'متوسط الانتظار',
    avgTurnaround: 'متوسط الإنجاز',
    avgResponse: 'متوسط الاستجابة',
    utilisation: 'استغلال المعالج',
    throughput: 'الإنتاجية',
    perUnit: (n: string) => `${n} في الوحدة`,
    switches: 'تبديلات السياق',
    idle: 'المعالج فاضي',
    units,
    caption: 'نتايج كل عملية في التشغيل كله',
    process: 'العملية',
    arrives: 'الوصول',
    burst: 'التنفيذ',
    finishes: 'الخلصان',
    finishesHint: 'وقت ما خلصت',
    turnaround: 'الإنجاز',
    turnaroundHint: 'الخلصان − الوصول',
    waiting: 'الانتظار',
    waitingHint: 'الإنجاز − التنفيذ',
    response: 'الاستجابة',
    responseHint: 'أول تشغيل − الوصول',
    average: 'المتوسط',
    finished: '(خلصت)',
  },

  compare: {
    title: 'قارن الخوارزميات',
    empty: 'ضيف شوية عمليات في صفحة المحاكي الأول، وارجع هنا تشوف الخمس خوارزميات جنب بعض.',
    heading: 'خمس خوارزميات على نفس العمليات',
    intro: (n: number, settings: string) => `${procs(n)} من المحاكي، اتجدولوا بكل الطرق. الإعدادات: ${settings}.`,
    settings: (q: number, preemptive: boolean, cost: number | null) =>
      [
        `q = ${q} للجدولة الدائرية`,
        `أولوية ${preemptive ? 'بالمقاطعة' : 'من غير مقاطعة'}`,
        cost !== null ? `تكلفة التبديل ${cost}` : 'التبديل ببلاش',
      ].join('، '),
    findingsTitle: 'الأرقام بتقول إيه',
    waitFinding: (winners: string[], best: string, worst: string, worstValue: string) =>
      `${list(winners)} ${winners.length > 1 ? 'متساويين في' : 'عندها'} أقل متوسط انتظار (${best})، أما ${worst} فهي الأطول (${worstValue}).`,
    responseSame: (winners: string[], best: string) => `${list(winners)} كمان الأسرع في الاستجابة (${best}).`,
    responseOther: (winners: string[], best: string, runnerUp: string) =>
      `في أول استجابة، ${list(winners)} الأسرع (${best})، قبل ${runnerUp}.`,
    switchFinding: (who: string, n: number, costOn: boolean) =>
      `${who} بتبدّل أكتر واحدة (${n} مرات)${costOn ? '، وبتدفع تمن كل تبديل.' : '. شغّل تكلفة التبديل في المحاكي وشوف تأثيرها.'}`,
    noSwitches: 'ولا خوارزمية احتاجت تبديل سياق مع العمليات دي.',
    tableTitle: 'جنب بعض',
    tableNote: 'أحسن رقم في كل عمود عليه علامة صح.',
    algorithm: 'الخوارزمية',
    best: 'الأحسن',
    metrics: {
      avgWaitingTime: 'متوسط الانتظار',
      avgTurnaroundTime: 'متوسط الإنجاز',
      avgResponseTime: 'متوسط الاستجابة',
      cpuUtilization: 'استغلال المعالج',
      totalContextSwitches: 'تبديلات السياق',
      totalTime: 'بتخلص عند',
    },
    schedulesTitle: 'الجداول',
    schedulesNote: 'كلهم بنفس مقياس الوقت، فالشريط الأقصر خلص أسرع. حط الماوس على أي جزء تشوف أوقاته.',
    schedule: 'الجدول',
    ends: (t: number) => `بتخلص t = ${t}`,
    idleSpan: (s: number, e: number) => `فاضي، من t = ${s} لـ ${e}`,
    csSpan: (s: number, e: number) => `تبديل سياق، من t = ${s} لـ ${e}`,
    runSpan: (name: string, s: number, e: number) => `${name}، من t = ${s} لـ ${e}`,
    chartsTitle: 'الرسومات',
    chartsNote: 'أحسن خوارزمية في كل مقياس مرسومة بالأزرق.',
    shorterBetter: 'الأقصر أحسن',
    longerBetter: 'الأطول أحسن',
  },

  guide: {
    heading: 'المحاكي بيشتغل إزاي',
    intro:
      'لما تغيّر العمليات أو أي إعداد، المُجدوِل بيحسب الجدول كله مرة واحدة، وبعدين التشغيل بيحرّك مؤشر الوقت عليه. عشان كده الرجوع لورا فوري وبيدي نفس النتيجة كل مرة. مفيش حاجة عشوائية: حالات التعادل ليها قواعد ثابتة، فتقدر تراجع أي نتيجة بإيدك.',
    algorithmsTitle: 'الخمس خوارزميات',
    cols: { algorithm: 'الخوارزمية', preempts: 'بتقاطع؟', picks: 'بتختار', ties: 'لو اتعادلوا', watch: 'خد بالك من' },
    switchNote:
      'لما يكون للتبديل تكلفة، الموزِّع بيختار العملية اللي بعدها في آخر التبديل. فلو عملية وصلت وهو بيبدّل ممكن تاخد المعالج، طالما كانت هتكسب كده كده.',
    measureTitle: 'بنقيس إيه',
    formulas: [
      ['الإنجاز', 'الخلصان − الوصول', 'المدة اللي العملية قضتها في النظام.'],
      ['الانتظار', 'الإنجاز − التنفيذ', 'الوقت اللي كانت فيه جاهزة ومش شغالة.'],
      ['الاستجابة', 'أول تشغيل − الوصول', 'استنت قد إيه لحد ما خدت المعالج أول مرة.'],
      ['الاستغلال', 'وقت الشغل ÷ الوقت كله', 'وقت الفراغ ووقت التبديل بيتحسبوا ضده.'],
      ['الإنتاجية', 'عدد العمليات ÷ الوقت كله', 'كام عملية بتخلص في كل وحدة زمنية.'],
    ],
    switchCount: 'تبديل السياق بيتحسب كل مرة المعالج ينقل على طول من عملية لعملية تانية، سواء التبديل ليه تكلفة أو لأ.',
    realTitle: 'بره الكتاب',
    realNote: 'المُجدوِلات الحقيقية بتخلط الأفكار دي.',
    real: [
      ['Linux', 'قريب من الجدولة الدائرية مع العدل', 'CFS، واللي اتبدل بـ EEVDF في النواة 6.6، بيدي كل مهمة نصيب عادل حسب هي استخدمت قد إيه من المعالج.'],
      ['Windows', 'أولوية بالمقاطعة مع التقادم', '32 مستوى أولوية. الخيوط اللي في نفس المستوى بتتبادل الدور، ورفع الأولوية لفترة قصيرة بيمنع الخيوط الضعيفة إنها تستنى كتير.'],
      ['Android و iOS', 'مجموعات أولوية', 'التطبيق اللي قدامك على الشاشة ليه الأولوية، وشغل الخلفية بيتحدد. الاستجابة أهم من الإنتاجية.'],
      ['React', 'أولوية مع تقسيم الوقت', 'React بتقسم الرسم لحتت حوالي 5 مللي ثانية، فالكتابة تسبق تحديثات الخلفية. والتطبيق ده معمول بيها.'],
    ],
    teamTitle: 'فريق العمل',
  },
};

export default arEG;
