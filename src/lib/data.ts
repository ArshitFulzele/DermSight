export type Analysis = {
  id: string;
  date: string;
  riskLevel: 'Low' | 'Medium' | 'High';
  urgencyScore: number;
  symptoms: string;
};

export const patient = {
  name: 'Jane Doe',
  age: 34,
};

export const pastAnalyses: Analysis[] = [
  {
    id: '1',
    date: '2024-05-26',
    riskLevel: 'Low',
    urgencyScore: 20,
    symptoms: 'Mild rash on arm',
  },
  {
    id: '2',
    date: '2024-04-15',
    riskLevel: 'Medium',
    urgencyScore: 55,
    symptoms: 'Persistent acne on face',
  },
  {
    id: '3',
    date: '2024-02-01',
    riskLevel: 'Low',
    urgencyScore: 10,
    symptoms: 'Dry scalp',
  },
];

export type Reminder = {
  id: string;
  type: 'Medicine' | 'Appointment';
  title: string;
  time: string;
  completed: boolean;
};

export const reminders: Reminder[] = [
    { id: '1', type: 'Medicine', title: 'Take Allergy Pill', time: '9:00 AM', completed: true },
    { id: '2', type: 'Appointment', title: 'Dermatologist Visit', time: '2:30 PM', completed: false },
    { id: '3', type: 'Medicine', title: 'Apply Ointment', time: '10:00 PM', completed: false },
];

export type ProgressLog = {
    id: string;
    date: string;
    status: 'Improving' | 'Same' | 'Worsening';
    notes: string;
}

export const progressLogs: ProgressLog[] = [
    { id: '1', date: '2024-05-28', status: 'Improving', notes: 'Redness has reduced slightly.'},
    { id: '2', date: '2024-05-27', status: 'Same', notes: 'No change since yesterday.'},
    { id: '3', date: '2024-05-26', status: 'Worsening', notes: 'Area seems more inflamed.'},
]
