import { describe, it, expect } from 'vitest';
import en from './en';
import arEG from './ar-eg';
import arSA from './ar-sa';
import { runScheduler } from '../engine/simulationEngine';
import { buildTrace } from '../engine/trace';
import { DEFAULT_SCHEDULER_CONFIG, type AlgorithmType } from '../types/scheduler';
import type { Process } from '../types/process';

const dicts = { en, arEG, arSA };

const mk = (pid: number, a: number, b: number, p: number): Process => ({
  pid, arrivalTime: a, burstTime: b, priority: p, remainingTime: b, state: 'new',
});

describe('translations', () => {
  it('describe every kind of scheduling event in every language', () => {
    const seen = new Set<string>();
    const workloads = [
      [mk(1, 0, 5, 2), mk(2, 1, 3, 1), mk(3, 2, 1, 3)],
      [mk(1, 0, 8, 3), mk(2, 1, 4, 1), mk(3, 2, 2, 2), mk(4, 30, 2, 1)],
    ];
    for (const ps of workloads) {
      for (const algorithm of ['fcfs', 'sjf', 'srtf', 'rr', 'priority'] as AlgorithmType[]) {
        for (const cs of [0, 1]) {
          for (const priorityMode of ['preemptive', 'non-preemptive'] as const) {
            const config = { ...DEFAULT_SCHEDULER_CONFIG, algorithm, priorityMode, enableContextSwitch: cs > 0, contextSwitchTime: cs };
            const { frames } = buildTrace(ps, runScheduler(ps, config), config);
            for (const f of frames) {
              for (const e of f.events) {
                seen.add(e.kind);
                for (const [lang, d] of Object.entries(dicts)) {
                  const text = d.narration.event(e, pid => `P${pid}`);
                  expect(text.length, `${lang} ${e.kind}`).toBeGreaterThan(10);
                  expect(text, `${lang} ${e.kind}`).not.toMatch(/undefined|NaN|\[object/);
                }
              }
            }
          }
        }
      }
    }
    // Every kind of event was produced at least once, so every sentence above was exercised.
    expect([...seen].sort()).toEqual(['arrive', 'dispatch', 'done', 'finish', 'idle', 'preempt', 'quantum', 'resume', 'switch']);
  });

  it('give the same number of tutorial steps and team members', () => {
    for (const d of [arEG, arSA]) {
      expect(d.tutorial.steps).toHaveLength(en.tutorial.steps.length);
      expect(d.team).toHaveLength(en.team.length);
      expect(d.guide.formulas).toHaveLength(en.guide.formulas.length);
    }
  });
});
