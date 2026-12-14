import { Schema, model } from 'mongoose';

const workoutSchema = new Schema({
  title: { 
    type: String, 
    required: true,
    trim: true,
  },
  focus: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
  },
  minutes: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: 'Workout minutes must be a whole number',
    },
  },
  difficulty: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    enum: ['easy', 'moderate', 'hard'],
  },
});

export const Workout = model('Workout', workoutSchema);
