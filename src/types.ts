export type LearningStage = 'guess' | 'check' | 'tweak';

export interface ScenarioInput {
  id: string;
  label: string;
  shortLabel: string;
  value: number; // 0 to 1
  description: string;
}

export interface ScenarioExample {
  name: string;
  inputs: [number, number, number];
  target: number; // 0 or 1
  targetLabel: string;
}

export interface Scenario {
  id: string;
  name: string;
  question: string;
  positiveLabel: string;
  negativeLabel: string;
  inputs: [ScenarioInput, ScenarioInput, ScenarioInput];
  examples: ScenarioExample[];
  initialWeights: [number, number, number];
  initialBias: number;
  idealNote: string;
}

export interface ExplanationStep {
  title: string;
  summary: string;
  analogyLine: string;
  keyIdea: string;
}

export interface ExplanationResponse {
  model: string;
  topic: string;
  analogy: string;
  level: string;
  headline: string;
  steps: ExplanationStep[];
  oneLiner: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}
