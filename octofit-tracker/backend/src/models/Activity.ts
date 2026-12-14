import { Schema, model } from 'mongoose';

const activitySchema = new Schema({
  user: {
     type: Schema.Types.ObjectId, 
     ref: 'User',
     required: true,
     },
  team: { 
    type: Schema.Types.ObjectId, 
    ref: 'Team',
    required: true,
    },
  type: {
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
    message: '{VALUE} Activity minutes must be a whole number',
    },
  },
  points: {
    type: Number, 
    required: true,
  min: 0,
  validate: {
    validator: Number.isInteger,
    message: '{VALUE} Activity points must be a whole number',    
  },
},
  occurredAt: {
    type: Date,
    required: true,
    default: Date.now,
    validate: {
      validator: (value: Date) => value instanceof Date && !Number.isNaN(value.getTime()),
      message: 'Invalid activity date',
    },
  },
});

export const Activity = model('Activity', activitySchema);
