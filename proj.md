# Project Interactive OS Process Scheduler Simulator

Act as a Senior Frontend Engineer and Software Architect. Build a complete, modern, interactive web application that simulates CPU Process Scheduling algorithms in Operating Systems.

The application should be educational, visually appealing, technically accurate, and easy to use. It must demonstrate how an operating system schedules processes and allocates CPU execution time.

## 1. Technology Stack

Use the following technologies

- React 19
- TypeScript (strict mode)
- Vite
- Tailwind CSS
- Lucide React for icons
- Recharts for performance charts
- React Hooks for state management
- Vitest for unit testing

Do not introduce unnecessary backend services or databases. The application should run entirely in the browser.

## 2. Core Features

### A. Process Management

Allow users to create, edit, and delete processes.

Each process should have

- Process ID (PID)
- Arrival Time
- Burst Time
- Priority
- Remaining Time
- Process State

Supported process states

- New
- Ready
- Running
- Waiting
- Terminated

Provide
- Add process functionality.
- Delete individual processes.
- Edit process information.
- Generate random processes.
- Clear all processes.
- Input validation.
- Import and export process configurations as JSON.

### B. CPU Scheduling Algorithms

Implement the following algorithms as separate, independent TypeScript modules

1. First Come First Served (FCFS)
   - Non-preemptive.
   - Processes execute according to arrival time.

2. Shortest Job First (SJF)
   - Non-preemptive.
   - Select the process with the shortest burst time among arrived processes.

3. Shortest Remaining Time First (SRTF)
   - Preemptive.
   - Always execute the process with the shortest remaining time.

4. Round Robin (RR)
   - Preemptive.
   - Configurable time quantum.
   - Incomplete processes return to the end of the ready queue.

5. Priority Scheduling
   - Support both preemptive and non-preemptive modes.
   - Lower numerical value means higher priority.
   - Handle starvation considerations.

Each algorithm must correctly handle
- Different arrival times.
- Idle CPU periods.
- Multiple processes arriving simultaneously.
- Process completion.
- Context switching.
- Ties between processes using deterministic tie-breaking.

### C. Simulation Engine

Create a separate simulation engine that handles the execution timeline.

Important architectural requirement

Separate scheduling calculations from the visual animation.

The scheduling engine should calculate the complete execution timeline before visualization.

Each execution segment should contain

- Process ID (or IDLE  CONTEXT_SWITCH).
- Start Time.
- End Time.
- Duration.

The simulation controller should support

- Start simulation.
- Pause simulation.
- Resume simulation.
- Reset simulation.
- Step forward.
- Step backward.
- Adjustable simulation speed.
- Current simulation time.
- Automatic process state updates.
- Timeline-based execution animation.

Use a deterministic simulation model. Do not use actual operating system processes or real CPU execution.

### D. Gantt Chart Visualization

Create an interactive Gantt chart showing CPU execution.

Requirements

- Each process has a distinguishable color.
- Display process IDs inside execution blocks.
- Show start and end timestamps.
- Represent CPU idle time.
- Represent context-switch overhead if enabled.
- Update the timeline during playback.
- Support zooming or horizontal scrolling for long simulations.
- Display a timeline ruler.

The chart must accurately represent the calculated scheduling results.

### E. Performance Metrics

Calculate the following metrics for every process

- Completion Time (CT)
- Turnaround Time (TAT)
- Waiting Time (WT)
- Response Time (RT)

Use these formulas

TAT = Completion Time - Arrival Time

WT = Turnaround Time - Burst Time

RT = First CPU Start Time - Arrival Time

Also calculate

- Average Waiting Time.
- Average Turnaround Time.
- Average Response Time.
- CPU Utilization.
- CPU Idle Time.
- Throughput.
- Total Context Switches.

Make sure the calculations account correctly for context-switch overhead when enabled.

### F. Algorithm Comparison

Provide a comparison section where users can compare different scheduling algorithms using the same process dataset.

Display

- Average Waiting Time.
- Average Turnaround Time.
- Average Response Time.
- CPU Utilization.
- Throughput.

Use charts and tables to make the comparison understandable.

## 3. User Interface and Design

Build a professional dashboard with a modern operating-system-inspired visual identity.

Design requirements

- Clean and minimal interface.
- Responsive layout.
- Dark and light mode.
- Consistent spacing and typography.
- Subtle animations and transitions.
- Accessible controls.
- Clear visual hierarchy.

### Main Application Sections

1. Dashboard
   - Overview of the simulation.
   - Total processes.
   - Selected scheduling algorithm.
   - CPU utilization.
   - Average waiting time.

2. Process Manager
   - Process creation form.
   - Process table.
   - Edit and delete actions.
   - Random process generation.

3. Scheduler Configuration
   - Algorithm selector.
   - Time quantum configuration.
   - Priority scheduling mode.
   - Context-switching configuration.

4. Simulation Workspace
   - Gantt chart.
   - CPU status.
   - Ready queue visualization.
   - Running process.
   - Simulation controls.
   - Process state visualization.

5. Performance Analysis
   - Metrics table.
   - Performance charts.
   - Algorithm comparison.

## 4. Suggested Project Architecture

Organize the project using a modular structure

src
  components
    layout
    dashboard
    processes
    scheduler
    simulation
    charts
    metrics

  algorithms
    fcfs.ts
    sjf.ts
    srtf.ts
    roundRobin.ts
    priority.ts

  engine
    simulationEngine.ts
    simulationController.ts
    timeline.ts

  hooks
    useSimulation.ts
    useProcesses.ts

  types
    process.ts
    scheduler.ts
    simulation.ts

  utils
    metrics.ts
    validation.ts
    processGenerator.ts

  pages
    Dashboard.tsx
    Simulator.tsx
    Comparison.tsx

  App.tsx
  main.tsx

Keep business logic separate from UI components.

Define shared TypeScript interfaces for processes, scheduling configurations, execution segments, and simulation results.

Avoid
- Using `any`.
- Putting scheduling logic inside React components.
- Duplicating algorithm implementations.
- Hardcoding simulation results.
- Using mock metrics when real calculations are expected.

## 5. Testing Requirements

Use Vitest to test each scheduling algorithm.

Include test cases for

- Processes arriving at different times.
- Simultaneous process arrivals.
- CPU idle periods.
- Single-process execution.
- Different burst times.
- Different priorities.
- Round Robin with different quantum values.
- Preemption.
- Context-switch overhead.
- Correct waiting, turnaround, and response times.

Verify the results against manually calculated scheduling examples.

## 6. Implementation Strategy

Implement the project in the following phases

Phase 1 Project setup, architecture, TypeScript types, and process management.

Phase 2 Implement and unit-test all five scheduling algorithms.

Phase 3 Build the simulation engine and execution timeline.

Phase 4 Implement the interactive Gantt chart and simulation controls.

Phase 5 Implement performance metrics and algorithm comparison.

Phase 6 Build and polish the dashboard UI, responsiveness, and themes.

Phase 7 Perform integration testing and fix edge cases.

Do not skip testing the scheduling algorithms before connecting them to the UI.

## 7. Important Engineering Rules

- Prioritize correctness of scheduling algorithms over visual appearance.
- Follow clean code and modular architecture.
- Use strict TypeScript.
- Ensure all calculations are deterministic.
- Handle edge cases properly.
- Keep the application responsive.
- Avoid unnecessary dependencies.
- Do not implement all features in one enormous component.
- Do not leave placeholder functions or incomplete implementations.

## 8. Expected Final Result

Deliver a fully functional CPU Process Scheduling Simulator that allows users to create processes, select scheduling algorithms, configure scheduling parameters, simulate CPU execution interactively, visualize the execution timeline through a Gantt chart, calculate performance metrics, and compare scheduling algorithms.

The result should look and feel like a polished educational software product, not a basic university assignment.