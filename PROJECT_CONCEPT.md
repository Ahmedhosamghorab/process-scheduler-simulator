# CPU Process Scheduler Simulator
## Project Concept, Architectural Vision & Theoretical Foundations

---

## 1. Executive Summary & Vision

The **CPU Process Scheduler Simulator** is an interactive, browser-native operating systems educational platform and algorithmic analysis laboratory. It bridges the gap between abstract computer science textbook theory and tangible operational mechanics by modeling, simulating, and visualizing how modern operating system kernels arbitrate CPU access across competing processes.

### The Educational Problem
In standard operating system courses, CPU scheduling is typically introduced using static Gantt charts, manual arithmetic calculation of Turnaround Time ($TAT$) and Waiting Time ($WT$), and theoretical comparisons of algorithm complexities. Students and software engineers frequently struggle to intuitively grasp:
- The dynamic mechanics of **preemption** when higher-priority or shorter jobs arrive mid-execution.
- The compounding penalty of **Context-Switch (CS) overhead** on system throughput and CPU utilization.
- How variations in **Time Quantum ($q$)** in Round Robin alter scheduling behavior between pure FCFS and processor sharing.
- Subtle edge-case behaviors such as simultaneous arrivals, starvation, and tie-breaking deterministic cascades.

### The Solution
This application provides a **zero-backend, deterministic, single-page simulation environment** built with **React 19**, **TypeScript (Strict Mode)**, **Tailwind CSS**, and **Vitest**. It computes complete scheduling timelines deterministically upfront, then drives a fluid, step-controllable playback engine accompanied by real-time state visualization, interactive Gantt charts, and comparative performance analytics.

```
+-------------------------------------------------------------------------+
|                        CPU SCHEDULER SIMULATOR                          |
+--------------------+--------------------------------+-------------------+
|  Process Manager   |       Simulation Workspace     |   Configuration   |
| - Custom Creation  | - Time Cursor Playback         | - 5 Algorithms    |
| - Random Workloads | - Interactive Gantt Timeline   | - Preemption Mode |
| - JSON Import/Exp  | - Dynamic Ready / State Queues | - Context Switch  |
+--------------------+--------------------------------+-------------------+
|                        Comparative Analytics                            |
| - Side-by-Side Metric Tables  |  Multi-Algorithm Recharts Bar Graphs   |
+-------------------------------------------------------------------------+
```

---

## 2. Core Architectural Philosophy

### Separation of Scheduling Computation from Animation
A critical architectural mandate of the simulator is the strict decoupling of **pure algorithmic computation** from **visual presentation and playback**:

```mermaid
flowchart LR
    A["Process Dataset\n+ Config"] --> B["Scheduling Engine\n(fcfs / sjf / srtf / rr / priority)"]
    B --> C["Execution Timeline\n(Segments: Process, Idle, CS)"]
    B --> D["Performance Metrics\n(CT, TAT, WT, RT, Util, Throughput)"]
    C --> E["Simulation Controller\n(Ticks, Step, Play/Pause, Speed)"]
    E --> F["Interactive UI\n(Gantt Chart, State Queues, Charts)"]
```

1. **Pure Algorithmic Computation**:
   All 5 algorithms run synchronously and deterministically over an immutable clone of the process list. The output is a complete array of `ExecutionSegment` objects, timestamped metrics per process, and aggregate system metrics.
2. **Discrete Timeline Generation**:
   The execution timeline contains explicit representation for three distinct segment types:
   - `process`: Active CPU execution of a specific Process ID (`pid`).
   - `idle`: Periods where no processes have arrived or all arrived processes are completed.
   - `context_switch`: Micro-architectural overhead introduced when swapping process contexts.
3. **Reactive Playback Engine**:
   A dedicated React hook (`useSimulation`) consumes the pre-calculated timeline and runs a clock-driven virtual execution cursor $t \in [0, T_{\text{total}}]$. The user can step forward, step backward, pause, resume, and adjust speeds from $0.5\times$ to $8\times$ without re-running the scheduling logic.

---

## 3. Theoretical Foundations & Process Life Cycle

### Process Control Block (PCB) Abstraction
In the simulator, every process models an operating system Process Control Block containing:
- $\text{PID}$: Unique numerical Process Identifier.
- $\text{Arrival Time } (AT)$: The discrete clock tick when the process enters the system.
- $\text{Burst Time } (BT)$: Total CPU execution time required for completion.
- $\text{Priority}$: Numerical priority level (where lower integer value represents higher priority).
- $\text{Remaining Time } (RT_{\text{rem}})$: Dynamic execution time left to execute.
- $\text{State}$: Dynamic process life cycle phase.

### Five-State Process Model
The simulator tracks the exact life cycle state of every process at any virtual time tick $t$:

```mermaid
stateDiagram-v2
    [*] --> New: Process Created / Imported
    New --> Ready: Virtual Time >= Arrival Time
    Ready --> Running: Dispatched to CPU
    Running --> Ready: Preempted (Time Slice / Shorter Job)
    Running --> Waiting: Context Switch in progress
    Waiting --> Running: Context Switch complete
    Running --> Terminated: Remaining Burst == 0
    Terminated --> [*]
```

- **NEW**: The process has been configured but current virtual time $t < AT$.
- **READY**: $t \ge AT$, the process is in the queue waiting for CPU allocation.
- **RUNNING**: The process is actively occupying the CPU segment at time $t$.
- **WAITING**: Process is suspended during context switch cycles or waiting for re-dispatch.
- **TERMINATED**: The process has consumed its full burst time ($RT_{\text{rem}} = 0$).

---

## 4. In-Depth Scheduling Algorithm Implementations

The project implements the five foundational CPU scheduling algorithms in independent, zero-dependency TypeScript modules:

### 1. First-Come, First-Served (FCFS)
* **Type**: Non-preemptive.
* **Selection Policy**: Processes are dispatched strictly in order of their arrival time ($AT$).
* **Tie-Breaking**: If simultaneous arrivals occur ($AT_a = AT_b$), deterministic ordering breaks ties via numerical $\text{PID}$.
* **Characteristics**:
  - Susceptible to the **Convoy Effect**, where short processes queue behind a long-burst process, leading to elevated average waiting times.
  - Zero scheduling decision overhead; simplest algorithm to implement in hardware or software.

### 2. Shortest Job First (SJF)
* **Type**: Non-preemptive.
* **Selection Policy**: At each scheduling epoch, among all arrived processes ($AT_i \le t$), the process with the minimum initial burst time ($\min BT_i$) is selected and executes to completion.
* **Tie-Breaking**: $\min BT \to \min AT \to \min \text{PID}$.
* **Characteristics**:
  - Mathematically provable minimal average waiting time among all non-preemptive algorithms.
  - Vulnerable to **Starvation** (indefinite postponement) of long-burst jobs if short jobs continually arrive.

### 3. Shortest Remaining Time First (SRTF)
* **Type**: Preemptive variant of SJF.
* **Selection Policy**: At every arrival event or tick boundary, the scheduler compares the remaining burst time of the currently executing process with all other ready processes. If an arrived process satisfies $RT_{\text{rem, incoming}} < RT_{\text{rem, current}}$, preemption occurs immediately.
* **Characteristics**:
  - Minimizes average turnaround and waiting times dynamically.
  - Significantly higher context-switching frequency than non-preemptive SJF.

### 4. Round Robin (RR)
* **Type**: Preemptive, time-sliced.
* **Selection Policy**: Processes are maintained in a cyclic FIFO ready queue. The CPU allocates an execution window of up to **Time Quantum ($q$)** units.
* **Queue Re-entry Rules**:
  - If a process finishes within $q$, it terminates.
  - If a process exceeds $q$, it is preempted. Newly arrived processes at the exact preemption boundary are placed in the ready queue **before** the preempted process re-enters, mirroring standard POSIX queue semantics.
* **Time Quantum Tradeoffs**:
  - If $q \to \infty$, Round Robin degenerates into FCFS.
  - If $q \to 0$, Round Robin approximates ideal processor sharing at the expense of overwhelming context-switch penalties.

### 5. Priority Scheduling (Preemptive & Non-Preemptive)
* **Convention**: **Lower numerical value indicates higher scheduling priority** ($0$ = highest priority).
* **Modes**:
  - **Non-preemptive**: Once a process captures the CPU, it runs to completion regardless of new arrivals.
  - **Preemptive**: Arrival of a process with strictly lower priority number ($P_{\text{new}} < P_{\text{current}}$) triggers immediate preemption.
* **Tie-Breaking**: $\min \text{Priority} \to \min AT \to \min \text{PID}$.

---

## 5. Mathematical Formulations & Performance Metrics

For every simulated schedule, the engine computes exact per-process and macroscopic system metrics:

### Per-Process Metrics

1. **Completion Time ($CT_i$)**:
   The exact clock tick when Process $i$ completes its final execution segment:
   $$CT_i = \max \{ \text{endTime}(s) \mid s \in \text{Segments}, \text{PID}(s) = i \}$$

2. **Turnaround Time ($TAT_i$)**:
   The total elapsed interval from submission to termination:
   $$TAT_i = CT_i - AT_i$$

3. **Waiting Time ($WT_i$)**:
   Total time spent in the ready queue awaiting CPU execution:
   $$WT_i = TAT_i - BT_i$$

4. **Response Time ($RT_i$)**:
   Latency from process arrival until first CPU execution segment begins:
   $$RT_i = \min \{ \text{startTime}(s) \mid s \in \text{Segments}, \text{PID}(s) = i \} - AT_i$$

---

### Macroscopic System Metrics

1. **Average Waiting Time ($\overline{WT}$)**:
   $$\overline{WT} = \frac{1}{N} \sum_{i=1}^{N} WT_i$$

2. **Average Turnaround Time ($\overline{TAT}$)**:
   $$\overline{TAT} = \frac{1}{N} \sum_{i=1}^{N} TAT_i$$

3. **Average Response Time ($\overline{RT}$)**:
   $$\overline{RT} = \frac{1}{N} \sum_{i=1}^{N} RT_i$$

4. **Total Elapsed Time ($T_{\text{total}}$)**:
   $$T_{\text{total}} = \max \{ \text{endTime}(s) \mid s \in \text{Segments} \}$$

5. **CPU Utilization ($\eta$)**:
   Accounting for idle time and optional context-switch penalties:
   $$T_{\text{busy}} = \sum_{s \in \text{Process Segments}} \text{duration}(s)$$
   $$\eta = \left( \frac{T_{\text{busy}}}{T_{\text{total}}} \right) \times 100\%$$

6. **Throughput ($\Theta$)**:
   Number of completed processes per unit time:
   $$\Theta = \frac{N}{T_{\text{total}}}$$

7. **Context Switch Overhead Impact**:
   When Context Switch time $CS > 0$ is enabled, every transition between distinct processes ($PID_A \ne PID_B$) injects an overhead block:
   $$T_{\text{total}}' = T_{\text{busy}} + T_{\text{idle}} + (K \times CS)$$
   where $K$ is the total count of process-to-process context switches. This visibly depresses CPU utilization and inflates both turnaround and waiting times.

---

## 6. Comprehensive Project Structure

The codebase is organized strictly by responsibility, isolating business logic from React presentation components:

```
src/
├── algorithms/                 # Pure scheduling mathematical modules
│   ├── algorithms.test.ts      # 23 automated unit tests
│   ├── fcfs.ts                 # First-Come, First-Served logic
│   ├── sjf.ts                  # Shortest Job First logic
│   ├── srtf.ts                 # Shortest Remaining Time First logic
│   ├── roundRobin.ts           # Round Robin with configurable quantum
│   ├── priority.ts             # Preemptive & Non-preemptive priority logic
│   └── index.ts                # Unified algorithm exports
│
├── engine/                     # Simulation execution pipeline
│   ├── simulationEngine.ts     # Configuration mapper and algorithm runner
│   └── index.ts
│
├── hooks/                      # Custom React hooks
│   ├── useProcesses.ts         # Process dataset state, validation, JSON I/O
│   ├── useSimulation.ts        # Playback state machine & timeline cursor
│   ├── useTheme.ts             # Dark/Light mode persistence
│   └── index.ts
│
├── types/                      # Strict TypeScript interface contracts
│   ├── process.ts              # Process, ProcessState, ProcessFormData
│   ├── scheduler.ts            # SchedulerConfig, AlgorithmType, PriorityMode
│   ├── simulation.ts           # ExecutionSegment, Metrics, SimulationState
│   └── index.ts
│
├── utils/                      # Helper utilities
│   ├── colors.ts               # Accessible, distinct process color mapping
│   ├── metrics.ts              # Mathematical calculation formulas
│   ├── processGenerator.ts     # Realistic randomized OS workload generator
│   ├── validation.ts           # Input domain boundaries & validation
│   └── index.ts
│
├── components/                 # UI building blocks
│   ├── layout/Header.tsx       # Navigation bar & theme switcher
│   ├── processes/              # Process Manager, table, modal, forms
│   ├── scheduler/              # Algorithm selector & configuration panel
│   ├── simulation/             # Simulation playback controls & ReadyQueue
│   ├── charts/GanttChart.tsx   # Interactive timeline Gantt visualization
│   └── metrics/MetricsTable.tsx# Detailed per-process & macroscopic metric grid
│
├── pages/                      # Top-level application views
│   ├── Dashboard.tsx           # High-level overview, status badges, quick stats
│   ├── Simulator.tsx           # Full workspace (Controls, Gantt, Queues, PCB)
│   └── Comparison.tsx          # Multi-algorithm side-by-side benchmark & charts
│
├── App.tsx                     # Top-level view coordinator
├── main.tsx                    # React 19 entry point
└── index.css                   # Tailwind CSS styling and theme setup
```

---

## 7. Interactive Feature Matrix

| Feature | Description | Implementation |
|---|---|---|
| **Dynamic Gantt Chart** | Horizontal execution timeline with zoom ($50\% - 300\%$) and active time indicator. | Dynamic DOM canvas with CSS transitions and time cursor. |
| **Step-by-Step Playback** | Step backward, step forward, play, pause, and reset timeline execution. | Controlled interval generator in `useSimulation`. |
| **Variable Speed** | Playback rates of $0.5\times, 1\times, 2\times, 4\times, 8\times$. | Dynamic interval recalculation preserving state. |
| **Ready Queue State Tracker** | Visual grouping of processes into New, Ready, Running, Waiting, Terminated. | Reactive state mapping synchronized with current virtual time $t$. |
| **Context Switch Simulation** | Realistically models hardware/OS context-switching penalty cycles. | Injected `context_switch` timeline blocks. |
| **Algorithm Comparison Hub** | Runs all 5 algorithms on identical datasets to rank metrics. | Multi-series Recharts visualizations and ranking tables. |
| **JSON Workload Import/Export** | Allows sharing, saving, and grading reproducible scheduling test cases. | Validated JSON serialization with schema checks. |
| **Random Workload Generator** | Generates realistic process bursts, arrival intervals, and priorities. | Seeded process generator with friendly OS service names. |
| **Dark & Light Mode** | High-contrast dark theme optimized for technical presentations. | Tailwind CSS with system preference auto-detection. |

---

## 8. Verification & Test Suite

The algorithmic implementations are verified via **23 automated unit tests** in Vitest covering classical textbook cases, edge cases, and arithmetic invariants:

```
 ✓ src/algorithms/algorithms.test.ts (23 tests) 32ms
   ✓ FCFS (6 tests)
     - Empty process handling
     - Single process execution
     - In-order arrival timeline
     - Idle CPU gap insertion
     - Simultaneous arrivals with deterministic PID tie-breaking
     - Context switch overhead calculation
   ✓ SJF (3 tests)
     - Optimal burst selection
     - Staggered arrival handling
     - Idle CPU tracking
   ✓ SRTF (2 tests)
     - Preemption when shorter burst arrives
     - Single process execution
   ✓ Round Robin (5 tests)
     - Quantum rotation cycles
     - Process completion inside quantum
     - Staggered arrivals and queue re-ordering
     - Context switch tracking across slices
     - Single process multi-slice execution
   ✓ Priority Scheduling (3 tests)
     - Non-preemptive highest priority selection
     - Priority tie-breaking on arrival time
     - Preemptive priority preemption on new arrivals
   ✓ Metrics (4 tests)
     - Exact match with manual textbook calculations
     - Idle time accounting in CPU utilization
     - Throughput calculations
     - Context switch counting accuracy
```

---

## 9. Conclusion & Impact

The **CPU Process Scheduler Simulator** transforms operating system concepts from static equations into a dynamic, tangible laboratory. By combining strict algorithmic precision, clean software architecture, and modern frontend design, it delivers an educational tool that serves both as an instructional aid and an exploration platform for systems programming concepts.
