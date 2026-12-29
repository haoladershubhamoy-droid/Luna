import { Scenario } from '../types';

export const SCENARIOS: Scenario[] = [
  {
    id: 'pet',
    name: 'Cat or Dog?',
    question: 'Is this mystery pet a dog?',
    positiveLabel: 'Dog',
    negativeLabel: 'Cat',
    inputs: [
      {
        id: 'ears',
        label: 'Floppy Ears',
        shortLabel: 'Floppy Ears',
        value: 0.9,
        description: '0 = pointy ears, 1 = long floppy ears',
      },
      {
        id: 'bark',
        label: 'Says Woof',
        shortLabel: 'Says Woof',
        value: 0.95,
        description: '0 = purrs/meows, 1 = loud barks',
      },
      {
        id: 'whiskers',
        label: 'Likes Climbing',
        shortLabel: 'Climbs High',
        value: 0.15,
        description: '0 = stays on floor, 1 = climbs shelves',
      },
    ],
    examples: [
      { name: 'Golden Puppy', inputs: [0.9, 0.95, 0.15], target: 1, targetLabel: 'Dog' },
      { name: 'Tabby Kitten', inputs: [0.1, 0.05, 0.9], target: 0, targetLabel: 'Cat' },
      { name: 'Beagle', inputs: [0.95, 0.85, 0.1], target: 1, targetLabel: 'Dog' },
      { name: 'Siamese Cat', inputs: [0.05, 0.1, 0.95], target: 0, targetLabel: 'Cat' },
    ],
    initialWeights: [-0.9, -0.6, 1.1],
    initialBias: 0.2,
    idealNote: 'To spot dogs correctly, Floppy Ears and Says Woof should grow positive while Climbs High turns negative.',
  },
  {
    id: 'rain',
    name: 'Will It Rain?',
    question: 'Should you pack an umbrella?',
    positiveLabel: 'Rain',
    negativeLabel: 'Sunny',
    inputs: [
      {
        id: 'clouds',
        label: 'Dark Clouds',
        shortLabel: 'Dark Clouds',
        value: 0.9,
        description: '0 = clear blue sky, 1 = thick gray clouds',
      },
      {
        id: 'humidity',
        label: 'Muggy Air',
        shortLabel: 'Muggy Air',
        value: 0.8,
        description: '0 = crisp dry air, 1 = heavy damp air',
      },
      {
        id: 'sun',
        label: 'Bright Sun',
        shortLabel: 'Bright Sun',
        value: 0.1,
        description: '0 = hidden sun, 1 = blazing sunshine',
      },
    ],
    examples: [
      { name: 'Stormy Afternoon', inputs: [0.9, 0.8, 0.1], target: 1, targetLabel: 'Rain' },
      { name: 'Beach Day', inputs: [0.1, 0.2, 0.95], target: 0, targetLabel: 'Sunny' },
      { name: 'Drizzly Morning', inputs: [0.85, 0.9, 0.05], target: 1, targetLabel: 'Rain' },
      { name: 'Clear Picnic', inputs: [0.15, 0.1, 0.9], target: 0, targetLabel: 'Sunny' },
    ],
    initialWeights: [-0.7, -0.4, 1.2],
    initialBias: 0.15,
    idealNote: 'Dark Clouds and Muggy Air push the umbrella chance up, while Bright Sun pushes it down.',
  },
  {
    id: 'fruit',
    name: 'Ripe Banana?',
    question: 'Is this banana ready to eat?',
    positiveLabel: 'Ripe',
    negativeLabel: 'Unripe',
    inputs: [
      {
        id: 'yellow',
        label: 'Golden Color',
        shortLabel: 'Golden Peel',
        value: 0.9,
        description: '0 = bright green, 1 = sunny yellow',
      },
      {
        id: 'soft',
        label: 'Gentle Softness',
        shortLabel: 'Soft Feel',
        value: 0.75,
        description: '0 = rock hard, 1 = gently soft',
      },
      {
        id: 'greenStem',
        label: 'Green Stem',
        shortLabel: 'Green Stem',
        value: 0.15,
        description: '0 = woody brown tip, 1 = bright green stem',
      },
    ],
    examples: [
      { name: 'Lunchbox Yellow', inputs: [0.9, 0.75, 0.15], target: 1, targetLabel: 'Ripe' },
      { name: 'Hard Green', inputs: [0.1, 0.1, 0.95], target: 0, targetLabel: 'Unripe' },
      { name: 'Freckled Sweet', inputs: [0.95, 0.9, 0.05], target: 1, targetLabel: 'Ripe' },
      { name: 'Too Early', inputs: [0.2, 0.15, 0.85], target: 0, targetLabel: 'Unripe' },
    ],
    initialWeights: [-0.8, -0.5, 0.9],
    initialBias: 0.25,
    idealNote: 'Golden Peel and Soft Feel indicate ripeness, while a bright Green Stem says wait a few days.',
  },
];

export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

export function forwardPass(
  inputs: [number, number, number],
  weights: [number, number, number],
  bias: number,
): { contributions: [number, number, number]; weightedSum: number; prediction: number } {
  const contributions: [number, number, number] = [
    inputs[0] * weights[0],
    inputs[1] * weights[1],
    inputs[2] * weights[2],
  ];
  const weightedSum = contributions[0] + contributions[1] + contributions[2] + bias;
  const prediction = sigmoid(weightedSum);
  return { contributions, weightedSum, prediction };
}

export function computeLoss(prediction: number, target: number): number {
  return Math.pow(target - prediction, 2);
}

export function computeGradients(
  inputs: [number, number, number],
  prediction: number,
  target: number,
): { error: number; dWeights: [number, number, number]; dBias: number } {
  // Using smooth gradient (target - prediction) for intuitive, responsive 12yo-friendly updates
  const error = target - prediction;
  const dWeights: [number, number, number] = [
    error * inputs[0],
    error * inputs[1],
    error * inputs[2],
  ];
  return { error, dWeights, dBias: error };
}

export function clampWeight(value: number): number {
  return Math.max(-2.5, Math.min(2.5, Number(value.toFixed(2))));
}

export function clampBias(value: number): number {
  return Math.max(-2.0, Math.min(2.0, Number(value.toFixed(2))));
}
