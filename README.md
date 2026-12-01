# Interactive OS Process Scheduler Simulator

> A complete, modern, educational web application simulating CPU Process Scheduling algorithms in Operating Systems. Built with **React 19**, **TypeScript (Strict Mode)**, **Vite**, **Tailwind CSS**, **Recharts**, and **Vitest**.

[![Tests](https://img.shields.io/badge/tests-23%20passed-brightgreen.svg)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue.svg)]()
[![React](https://img.shields.io/badge/React-19-61dafb.svg)]()
[![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-38bdf8.svg)]()

---

## 📖 Deep-Dive Concept & Architecture Document
For an exhaustive breakdown of the project concept, educational philosophy, operating system theoretical foundations, mathematical formulas, and simulation architecture, refer to:

👉 **[PROJECT_CONCEPT.md](PROJECT_CONCEPT.md)**

---

## ⚡ Key Features

- **5 Core CPU Scheduling Algorithms**:
  - **FCFS** (First Come First Served) — Non-preemptive
  - **SJF** (Shortest Job First) — Non-preemptive
  - **SRTF** (Shortest Remaining Time First) — Preemptive
  - **Round Robin (RR)** — Preemptive with configurable Time Quantum
  - **Priority Scheduling** — Both Preemptive and Non-preemptive modes
- **Independent Simulation Engine**:
  - Deterministic timeline computation isolated from UI animation.
  - Step forward, step backward, play, pause, resume, reset.
  - Variable playback speed ($0.5\times$ to $8\times$).
  - Configurable **Context-Switch Overhead** simulation.
- **Interactive Visualizations**:
  - **Interactive Gantt Chart**: Color-coded processes, idle intervals, context-switching markers, zoom controls, and animated time cursor.
  - **Process State Queues**: Dynamic real-time tracking of processes across `New`, `Ready`, `Running`, `Waiting`, and `Terminated`.
- **Comprehensive Performance Metrics**:
  - Completion Time ($CT$), Turnaround Time ($TAT$), Waiting Time ($WT$), Response Time ($RT$).
  - System Averages ($\overline{WT}, \overline{TAT}, \overline{RT}$), CPU Utilization ($\%$), CPU Idle Time, Throughput, and Context Switch Counts.
- **Multi-Algorithm Comparison Hub**:
  - Side-by-side benchmark table comparing all 5 algorithms on identical process workloads.
  - Recharts visual bar charts for waiting times, turnaround times, and throughput.
- **Process Manager**:
  - Create, edit, and delete processes with input validation.
  - 1-Click randomized workload generator with realistic process names.
  - Example workloads to load in one click: Convoy, Interactive and Batch.
- **Modern OS-Inspired UI**:
  - A single light theme styled like graph paper, after the Phase 1 slides.
  - Responsive layout built with Tailwind CSS and Lucide icons.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **npm**

### Installation
```bash
# Clone the repository (or navigate to project directory)
cd OS-Project

# Install dependencies
npm install
```

### Development Server
Run the local Vite development server:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### Running Unit Tests
Execute the Vitest test suite verifying all 5 algorithms and metric calculations:
```bash
npm run test
```
To run tests in watch mode:
```bash
npm run test:watch
```

### Production Build
Build the minified production bundle:
```bash
npm run build
```
Preview the production build locally:
```bash
npm run preview
```

---

## 📂 Project Architecture

```
src/
├── algorithms/                 # Pure algorithm implementations & unit tests
│   ├── algorithms.test.ts      # Original unit tests
│   ├── correctness.test.ts     # Textbook answers, slide 5 example, invariants on random workloads
│   ├── preemptiveCore.ts       # Shared loop for SRTF and preemptive Priority
│   ├── fcfs.ts                 # First Come First Served
│   ├── sjf.ts                  # Shortest Job First
│   ├── srtf.ts                 # Shortest Remaining Time First
│   ├── roundRobin.ts           # Round Robin
│   ├── priority.ts             # Priority (preemptive & non-preemptive)
│   └── index.ts
├── engine/                     # Scheduling execution pipeline
│   └── simulationEngine.ts     # Dispatches algorithms & handles context switches
├── hooks/                      # Custom hooks for state and simulation
│   ├── useProcesses.ts         # Process CRUD, validation, presets
│   └── useSimulation.ts        # Timeline playback controller
├── types/                      # TypeScript definitions (Process, Config, Segments)
├── utils/                      # Metrics, colours, random generator, example workloads
├── data/                       # Algorithm summaries, team, state labels
├── components/                 # UI components
│   ├── layout/                 # Header and footer (team credits)
│   ├── processes/              # Process forms, tables, and manager
│   ├── scheduler/              # Algorithm config panel
│   ├── simulation/             # Playback bar, state board, CPU panel
│   ├── charts/                 # Interactive Gantt chart
│   └── metrics/                # Metrics table
└── pages/                      # Main views
    ├── Simulator.tsx           # Workload, settings, playback, Gantt chart, results
    ├── Comparison.tsx          # All five algorithms on one workload
    └── Guide.tsx               # How it works, formulas, team
```

---

## 🧪 Testing Coverage

The project includes 44 unit tests. They check:
- Accurate execution order across simultaneous and staggered arrivals.
- Preemption mechanics under SRTF and Preemptive Priority.
- Accurate Round Robin queue cycling and quantum exhaustion.
- Idle CPU duration and context-switch overhead insertion.
- Mathematical precision of $TAT$, $WT$, $RT$, CPU utilization, and throughput against standard textbook values.
- The worked example from slide 5 of the Phase 1 deck, for FCFS, SJF, SRTF and RR.
- Invariants on 300 random workloads for every algorithm, with and without switch cost: the timeline has no gaps, each process gets exactly its burst and never runs before it arrives, and the CPU never idles while a process is ready.

---

## Team

| Name | ID | Role |
|------|----|------|
| Kareem Ashraf | 250100351 | React implementation: workspace and analytics |
| Ahmed Hossam | 250100028 | React implementation: simulation core |
| Mariam Khaled | 250100124 | Scheduling in real-world apps: research into features |
