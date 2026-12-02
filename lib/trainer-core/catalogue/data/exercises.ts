// The Knightide exercise catalogue. Add exercises here as data: the engine does not change.
// JSON-compatible data (no functions, no undefined): validated by the catalogue loader, never trusted.
export const EXERCISE_DATA: unknown[] = [
 {
  "schemaVersion": 1,
  "id": "bodyweight_squat",
  "name": "Bodyweight squat",
  "description": "A squat to a controlled depth, standing tall between repetitions.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "strength",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "hamstrings"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand with feet about shoulder-width apart, toes slightly out, arms forward or across your chest.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera."
  },
  "requiredLandmarks": [
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "standing",
    "name": "Start",
    "description": "Stand tall, feet about shoulder-width apart."
   },
   {
    "id": "descending",
    "name": "Lowering",
    "description": "Hips move back and down with control."
   },
   {
    "id": "bottom",
    "name": "Bottom",
    "description": "Lowest point of the squat."
   },
   {
    "id": "ascending",
    "name": "Rising",
    "description": "Drive up through your feet to standing."
   }
  ],
  "counting": {
   "method": "reps_by_joint_angle",
   "target": {
    "reps": 12
   }
  },
  "tempo": {
   "guidance": "Lower with control (the trainer flags descents faster than about 0.3 seconds), then stand up smoothly.",
   "minDescentMs": 300
  },
  "tracking": {
   "kind": "reps",
   "angle": {
    "from": "hip",
    "at": "knee",
    "to": "ankle"
   },
   "downThresholdDeg": 100,
   "upThresholdDeg": 160,
   "minRepIntervalMs": 500
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "go_deeper",
    "text": "Your depth was shallower on the last few reps.",
    "rule": {
     "cooldownMs": 6000,
     "when": {
      "all": [
       {
        "is": "repJustCompleted"
       },
       {
        "recentDepths": {
         "count": 3,
         "op": ">",
         "value": 90
        }
       }
      ]
     }
    }
   },
   {
    "id": "slow_down",
    "text": "Try a slower descent.",
    "rule": {
     "cooldownMs": 6000,
     "when": {
      "all": [
       {
        "phase": "bottom"
       },
       {
        "is": "phaseJustEntered"
       },
       {
        "compare": {
         "fact": "lastDescentMs",
         "op": "<",
         "value": 300
        }
       }
      ]
     }
    }
   },
   {
    "id": "halfway_there",
    "text": "You're halfway to your goal.",
    "rule": {
     "cooldownMs": 600000,
     "when": {
      "all": [
       {
        "is": "repJustCompleted"
       },
       {
        "halfwayOfTarget": true
       }
      ]
     }
    }
   },
   {
    "id": "point_1",
    "text": "Keep your chest up and your heels on the floor."
   },
   {
    "id": "point_2",
    "text": "Let your knees follow the direction of your toes."
   }
  ],
  "safety": {
   "instructions": [
    "Keep your knees tracking over your toes rather than collapsing inward.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [
    "seated_squat"
   ],
   "harder": [
    "jump_squat"
   ]
  },
  "assets": [
   "bodyweight_squat.demo",
   "bodyweight_squat.start"
  ],
  "automation": {
   "level": "full",
   "rationale": "The knee angle cleanly measures the squat cycle from a side view, so the engine counts repetitions and gives depth, tempo and goal-progress cues.",
   "limitations": [
    "Depth is judged from the knee angle only, not from hip position or back posture.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "alsoUsedIn": [
   "football",
   "basketball"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "seated_squat",
  "name": "Seated squat (low-impact)",
  "description": "Sit down to a chair and stand up again with control: a gentler squat with a clear depth target.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "strength",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "glutes"
  ],
  "equipment": [
   "chair"
  ],
  "startingPosition": "Stand in front of a sturdy chair, feet about shoulder-width apart, arms across your chest.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Place the chair side-on to the camera too."
  },
  "requiredLandmarks": [
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "standing",
    "name": "Start",
    "description": "Stand tall, feet about shoulder-width apart."
   },
   {
    "id": "descending",
    "name": "Lowering",
    "description": "Hips move back and down with control."
   },
   {
    "id": "bottom",
    "name": "Bottom",
    "description": "Lowest point of the squat."
   },
   {
    "id": "ascending",
    "name": "Rising",
    "description": "Drive up through your feet to standing."
   }
  ],
  "counting": {
   "method": "reps_by_joint_angle",
   "target": {
    "reps": 10
   }
  },
  "tempo": {
   "guidance": "Lower to the chair slowly, touch lightly, then stand up smoothly."
  },
  "tracking": {
   "kind": "reps",
   "angle": {
    "from": "hip",
    "at": "knee",
    "to": "ankle"
   },
   "downThresholdDeg": 120,
   "upThresholdDeg": 160,
   "minRepIntervalMs": 500
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Lean forward slightly as you sit, and keep your feet flat."
   }
  ],
  "safety": {
   "instructions": [
    "Use a stable chair against a wall so it cannot slide.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": [
    "bodyweight_squat"
   ]
  },
  "assets": [
   "seated_squat.demo",
   "seated_squat.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The knee angle counts each sit and stand. No form feedback is given for this gentler variation.",
   "limitations": [
    "Counts repetitions only: no depth or tempo feedback.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "pushup",
  "name": "Push-up",
  "description": "A full push-up with a straight body line, lowering until the elbows bend to about a right angle.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "strength",
  "difficulty": "intermediate",
  "muscleGroups": [
   "chest",
   "triceps",
   "shoulders",
   "core"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Start in a high plank: hands under shoulders, body in one line from head to heels.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera, with your hands and feet in frame."
  },
  "requiredLandmarks": [
   "shoulder",
   "elbow",
   "wrist"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "standing",
    "name": "Start",
    "description": "Arms straight in a high plank."
   },
   {
    "id": "descending",
    "name": "Lowering",
    "description": "Elbows bend as you lower your chest."
   },
   {
    "id": "bottom",
    "name": "Bottom",
    "description": "Chest close to the floor, elbows about 90 degrees."
   },
   {
    "id": "ascending",
    "name": "Rising",
    "description": "Press back up to straight arms."
   }
  ],
  "counting": {
   "method": "reps_by_joint_angle",
   "target": {
    "reps": 10
   }
  },
  "tempo": {
   "guidance": "Lower for about two seconds and press up smoothly (the trainer flags descents faster than about 0.25 seconds).",
   "minDescentMs": 250
  },
  "tracking": {
   "kind": "reps",
   "angle": {
    "from": "shoulder",
    "at": "elbow",
    "to": "wrist"
   },
   "downThresholdDeg": 95,
   "upThresholdDeg": 160,
   "minRepIntervalMs": 500
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "slow_down",
    "text": "Try a slower descent.",
    "rule": {
     "cooldownMs": 6000,
     "when": {
      "all": [
       {
        "phase": "bottom"
       },
       {
        "is": "phaseJustEntered"
       },
       {
        "compare": {
         "fact": "lastDescentMs",
         "op": "<",
         "value": 250
        }
       }
      ]
     }
    }
   },
   {
    "id": "point_1",
    "text": "Keep your body in one straight line: do not let your hips sag or pike."
   }
  ],
  "safety": {
   "instructions": [
    "Keep your neck in line with your spine and look slightly ahead of your hands.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [
    "incline_pushup",
    "knee_pushup"
   ],
   "harder": []
  },
  "assets": [
   "pushup.demo",
   "pushup.start"
  ],
  "automation": {
   "level": "full",
   "rationale": "The elbow angle measures the push-up cycle from a side view, so the engine counts repetitions and flags a very fast descent.",
   "limitations": [
    "The elbow angle does not show whether your hips are sagging or piking.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "incline_pushup",
  "name": "Incline push-up (low-impact)",
  "description": "A push-up with your hands raised on a sturdy surface, which lowers the load.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "strength",
  "difficulty": "beginner",
  "muscleGroups": [
   "chest",
   "triceps",
   "shoulders"
  ],
  "equipment": [
   "step_or_box"
  ],
  "startingPosition": "Place your hands on a stable bench, step or counter, arms straight, body in one line.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera."
  },
  "requiredLandmarks": [
   "shoulder",
   "elbow",
   "wrist"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "standing",
    "name": "Start",
    "description": "Arms straight, hands on the raised surface."
   },
   {
    "id": "descending",
    "name": "Lowering",
    "description": "Elbows bend as your chest lowers toward the surface."
   },
   {
    "id": "bottom",
    "name": "Bottom",
    "description": "Chest close to the surface."
   },
   {
    "id": "ascending",
    "name": "Rising",
    "description": "Press back up to straight arms."
   }
  ],
  "counting": {
   "method": "reps_by_joint_angle",
   "target": {
    "reps": 10
   }
  },
  "tempo": {
   "guidance": "Lower slowly and press up smoothly."
  },
  "tracking": {
   "kind": "reps",
   "angle": {
    "from": "shoulder",
    "at": "elbow",
    "to": "wrist"
   },
   "downThresholdDeg": 110,
   "upThresholdDeg": 160,
   "minRepIntervalMs": 500
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your body in a straight line from head to heels."
   }
  ],
  "safety": {
   "instructions": [
    "Make sure the raised surface cannot slide or tip.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": [
    "knee_pushup",
    "pushup"
   ]
  },
  "assets": [
   "incline_pushup.demo",
   "incline_pushup.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The elbow angle counts each repetition. No form feedback is given for this gentler variation.",
   "limitations": [
    "Counts repetitions only: no tempo or posture feedback.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "plank",
  "name": "Plank",
  "description": "Hold a straight body line on your forearms or hands, keeping hips level with your shoulders.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "core_stability",
  "difficulty": "beginner",
  "muscleGroups": [
   "core",
   "shoulders",
   "glutes"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Place your forearms on the mat with elbows under shoulders and extend your legs, body in one line.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "hold",
    "name": "Hold",
    "description": "Body in one straight line from shoulders to ankles."
   }
  ],
  "counting": {
   "method": "hold_by_joint_angle",
   "target": {
    "holdSeconds": 30
   }
  },
  "tempo": {
   "guidance": "Hold still and breathe steadily."
  },
  "tracking": {
   "kind": "hold",
   "angle": {
    "from": "shoulder",
    "at": "hip",
    "to": "ankle"
   },
   "minDeg": 160,
   "maxDeg": 180
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "straighten_hips",
    "text": "Keep your hips in line with your shoulders.",
    "rule": {
     "cooldownMs": 5000,
     "when": {
      "all": [
       {
        "phase": "hold"
       },
       {
        "compareFacts": {
         "left": "angleDeg",
         "op": "<",
         "right": "holdMinDeg"
        }
       },
       {
        "compare": {
         "fact": "outOfBandMs",
         "op": ">=",
         "value": 1000
        }
       }
      ]
     }
    }
   },
   {
    "id": "point_1",
    "text": "Squeeze your glutes and brace your stomach as if bracing for a light tap."
   }
  ],
  "safety": {
   "instructions": [
    "Stop the hold when your form breaks down rather than pushing through.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [
    "knee_plank"
   ],
   "harder": [
    "side_plank"
   ]
  },
  "assets": [
   "plank.demo",
   "plank.start"
  ],
  "automation": {
   "level": "full",
   "rationale": "The shoulder-hip-ankle angle measures how straight the body line is, so the engine times the hold and cues a sagging or piking hip.",
   "limitations": [
    "Cannot tell whether your lower back is arching or your shoulders are over your elbows.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "alsoUsedIn": [
   "shuttertack"
  ],
  "tracks": [
   "shuttertack_locker"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "knee_plank",
  "name": "Knee plank (low-impact)",
  "description": "A plank with your knees on the mat, which shortens the lever and lowers the load.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "core_stability",
  "difficulty": "beginner",
  "muscleGroups": [
   "core",
   "shoulders"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Place forearms on the mat, elbows under shoulders, knees down, body in one line from head to knees.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "hold",
    "name": "Hold",
    "description": "Body in one line from shoulders to knees."
   }
  ],
  "counting": {
   "method": "hold_by_joint_angle",
   "target": {
    "holdSeconds": 20
   }
  },
  "tempo": {
   "guidance": "Hold still and breathe steadily."
  },
  "tracking": {
   "kind": "hold",
   "angle": {
    "from": "shoulder",
    "at": "hip",
    "to": "ankle"
   },
   "minDeg": 155,
   "maxDeg": 180
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your hips level with your shoulders and your gaze down."
   }
  ],
  "safety": {
   "instructions": [
    "Pad your knees if the floor is hard.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": [
    "plank"
   ]
  },
  "assets": [
   "knee_plank.demo",
   "knee_plank.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The body-line angle times the hold. No form feedback is given for this gentler variation.",
   "limitations": [
    "Times the hold only: no posture cues.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "reverse_lunge",
  "name": "Reverse lunge",
  "description": "Step one leg back into a lunge and return to standing. Tracked on your left (front) leg.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "strength",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "hamstrings"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand tall with feet hip-width apart, hands on hips or at your chest.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera. Do your left-leg set facing this way."
  },
  "requiredLandmarks": [
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "standing",
    "name": "Start",
    "description": "Standing tall."
   },
   {
    "id": "descending",
    "name": "Lowering",
    "description": "Step back and lower the back knee toward the floor."
   },
   {
    "id": "bottom",
    "name": "Bottom",
    "description": "Front knee bent to about 90 degrees."
   },
   {
    "id": "ascending",
    "name": "Rising",
    "description": "Push through the front foot to return."
   }
  ],
  "counting": {
   "method": "reps_by_joint_angle",
   "target": {
    "reps": 8
   },
   "notes": "Counts the repetitions of your left front leg: do the other leg as a separate set."
  },
  "tempo": {
   "guidance": "Step back with control and lower for about two seconds."
  },
  "tracking": {
   "kind": "reps",
   "angle": {
    "from": "hip",
    "at": "knee",
    "to": "ankle"
   },
   "downThresholdDeg": 110,
   "upThresholdDeg": 160,
   "minRepIntervalMs": 700
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your torso tall and your hips square to the front."
   }
  ],
  "safety": {
   "instructions": [
    "Keep your front knee over your ankle, not pushed past your toes.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "reverse_lunge.demo",
   "reverse_lunge.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The front knee angle counts each lunge on the tracked leg.",
   "limitations": [
    "Counts only the tracked (left) leg: alternating legs would be counted for one side only.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "glute_bridge",
  "name": "Glute bridge",
  "description": "Lie on your back and lift your hips until your body forms a line from shoulders to knees.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "strength",
  "difficulty": "beginner",
  "muscleGroups": [
   "glutes",
   "hamstrings",
   "core"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Lie on your back, knees bent, feet flat and hip-width apart, arms by your sides.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "standing",
    "name": "Start",
    "description": "Lying with hips on the floor (counted when you reach the top)."
   },
   {
    "id": "descending",
    "name": "Lowering",
    "description": "Lifting."
   },
   {
    "id": "bottom",
    "name": "Bottom",
    "description": "Hips on the floor between repetitions."
   },
   {
    "id": "ascending",
    "name": "Rising",
    "description": "Hips fully lifted."
   }
  ],
  "counting": {
   "method": "reps_by_joint_angle",
   "target": {
    "reps": 12
   },
   "notes": "A repetition is counted when your hips reach the top."
  },
  "tempo": {
   "guidance": "Lift for about two seconds, pause briefly at the top, and lower with control."
  },
  "tracking": {
   "kind": "reps",
   "angle": {
    "from": "shoulder",
    "at": "hip",
    "to": "knee"
   },
   "downThresholdDeg": 135,
   "upThresholdDeg": 165,
   "minRepIntervalMs": 800
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Push through your heels and keep your ribs down."
   }
  ],
  "safety": {
   "instructions": [
    "Squeeze your glutes to lift rather than arching your lower back.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "glute_bridge.demo",
   "glute_bridge.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The hip angle rises as the hips lift, so the engine counts each time the hips reach the top.",
   "limitations": [
    "Counts when the hips reach the top. It cannot tell whether you lifted with your glutes or your lower back.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "knee_pushup",
  "name": "Knee push-up",
  "description": "A push-up with your knees on the mat, which shortens the lever and lowers the load.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "strength",
  "difficulty": "beginner",
  "muscleGroups": [
   "chest",
   "triceps",
   "shoulders"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Start on hands and knees, hands under shoulders, body in one line from head to knees.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera."
  },
  "requiredLandmarks": [
   "shoulder",
   "elbow",
   "wrist"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "standing",
    "name": "Start",
    "description": "Arms straight, knees on the mat."
   },
   {
    "id": "descending",
    "name": "Lowering",
    "description": "Elbows bend as your chest lowers."
   },
   {
    "id": "bottom",
    "name": "Bottom",
    "description": "Chest close to the floor."
   },
   {
    "id": "ascending",
    "name": "Rising",
    "description": "Press back up to straight arms."
   }
  ],
  "counting": {
   "method": "reps_by_joint_angle",
   "target": {
    "reps": 10
   }
  },
  "tempo": {
   "guidance": "Lower slowly and press up smoothly."
  },
  "tracking": {
   "kind": "reps",
   "angle": {
    "from": "shoulder",
    "at": "elbow",
    "to": "wrist"
   },
   "downThresholdDeg": 100,
   "upThresholdDeg": 160,
   "minRepIntervalMs": 500
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep a straight line from your head to your knees."
   }
  ],
  "safety": {
   "instructions": [
    "Pad your knees if the floor is hard.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [
    "incline_pushup"
   ],
   "harder": [
    "pushup"
   ]
  },
  "assets": [
   "knee_pushup.demo",
   "knee_pushup.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The elbow angle counts each repetition. No form feedback is given.",
   "limitations": [
    "Counts repetitions only.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "side_plank",
  "name": "Side plank",
  "description": "Hold a straight line on one forearm and the side of your foot, hips lifted off the floor.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "core_stability",
  "difficulty": "intermediate",
  "muscleGroups": [
   "core",
   "shoulders",
   "glutes"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Lie on your left side, left forearm on the mat under your shoulder, legs stacked.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move. Lie so that your body line runs across the camera's view."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "hold",
    "name": "Hold",
    "description": "Body in one straight line from shoulders to ankles."
   }
  ],
  "counting": {
   "method": "hold_by_joint_angle",
   "target": {
    "holdSeconds": 20
   },
   "notes": "Hold each side as a separate set."
  },
  "tempo": {
   "guidance": "Hold still and breathe steadily."
  },
  "tracking": {
   "kind": "hold",
   "angle": {
    "from": "shoulder",
    "at": "hip",
    "to": "ankle"
   },
   "minDeg": 160,
   "maxDeg": 180
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Stack your shoulders and hips and keep your body in one line."
   }
  ],
  "safety": {
   "instructions": [
    "Keep your neck long and look straight ahead.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [
    "knee_plank"
   ],
   "harder": []
  },
  "assets": [
   "side_plank.demo",
   "side_plank.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The shoulder-hip-ankle angle shows how straight the body line is, so the engine can time the hold.",
   "limitations": [
    "Cannot tell which side you are on or whether your hips are stacked.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "alsoUsedIn": [
   "shuttertack"
  ],
  "tracks": [
   "shuttertack_locker"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "jump_squat",
  "name": "Jump squat",
  "description": "A squat followed by an explosive jump, landing softly back into the squat.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "power_plyometric",
  "difficulty": "advanced",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "calves"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand with feet shoulder-width apart in a quarter-squat position, arms ready to swing.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "ballistic",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "standing",
    "name": "Start",
    "description": "Standing tall after landing."
   },
   {
    "id": "descending",
    "name": "Lowering",
    "description": "Lower into the squat."
   },
   {
    "id": "bottom",
    "name": "Bottom",
    "description": "Bottom of the squat before the jump."
   },
   {
    "id": "ascending",
    "name": "Rising",
    "description": "Explode upward and land softly."
   }
  ],
  "counting": {
   "method": "manual_reps",
   "target": {
    "reps": 8
   }
  },
  "tempo": {
   "guidance": "Jump powerfully, land quietly and reset between repetitions."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Land softly and reset your stance before the next jump."
   }
  ],
  "safety": {
   "instructions": [
    "Land softly on the balls of your feet and bend your knees to absorb the impact.",
    "Only jump on a surface with some give and plenty of headroom.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "This is a high-impact movement: check with a qualified professional first if joint impact is a concern for you.",
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [
    "bodyweight_squat"
   ],
   "harder": []
  },
  "assets": [
   "jump_squat.demo",
   "jump_squat.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "The engine cannot reliably count this with one joint angle, so you count or time it yourself.",
   "limitations": [
    "A jump is too fast for the pose pipeline to count reliably, so you count your own repetitions.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "alsoUsedIn": [
   "basketball",
   "athletic_conditioning",
   "shuttertack"
  ],
  "tracks": [
   "shuttertack_slinger"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "single_leg_balance",
  "name": "Single-leg balance",
  "description": "Stand on one leg, holding steady, then swap sides.",
  "origin": "knightide_official",
  "discipline": "general_fitness",
  "category": "balance_coordination",
  "difficulty": "beginner",
  "muscleGroups": [
   "core",
   "glutes",
   "calves"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand tall, shift your weight onto one foot and lift the other knee slightly.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "hold",
    "name": "Hold",
    "description": "Standing on one leg, holding steady."
   }
  ],
  "counting": {
   "method": "timed",
   "target": {
    "durationSeconds": 20
   },
   "notes": "Time each leg as a separate hold."
  },
  "tempo": {
   "guidance": "Hold steadily without hopping or gripping with your toes."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your hips level and your standing knee soft."
   }
  ],
  "safety": {
   "instructions": [
    "Stand next to a wall or sturdy support to catch yourself if needed.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "single_leg_balance.demo",
   "single_leg_balance.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "The engine cannot reliably count this with one joint angle, so you count or time it yourself.",
   "limitations": [
    "A single joint angle cannot tell a one-legged stance from a two-footed one, so you time the hold yourself.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "alsoUsedIn": [
   "football",
   "basketball",
   "martial_arts",
   "mobility_recovery",
   "shuttertack"
  ],
  "tracks": [
   "shuttertack_tubekeeper"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "athletic_ready_stance",
  "name": "Athletic ready stance",
  "description": "A balanced, bent-knee stance from which you can move quickly in any direction.",
  "origin": "knightide_official",
  "discipline": "football",
  "category": "stance_positioning",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "calves"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand with feet slightly wider than shoulder-width, knees bent, weight on the balls of your feet, hands in front of you.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera."
  },
  "requiredLandmarks": [
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "hold",
    "name": "Hold",
    "description": "Holding a relaxed, bent-knee ready position."
   }
  ],
  "counting": {
   "method": "hold_by_joint_angle",
   "target": {
    "holdSeconds": 20
   }
  },
  "tempo": {
   "guidance": "Hold a relaxed, balanced stance without locking your knees."
  },
  "tracking": {
   "kind": "hold",
   "angle": {
    "from": "hip",
    "at": "knee",
    "to": "ankle"
   },
   "minDeg": 115,
   "maxDeg": 160
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Chest up, eyes forward, and a soft bend in the knees and hips."
   }
  ],
  "safety": {
   "instructions": [
    "Keep your weight forward over the balls of your feet, not on your heels.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "athletic_ready_stance.demo",
   "athletic_ready_stance.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The knee angle shows whether you stay in a bent-knee ready position, so the engine can time how long you hold it.",
   "limitations": [
    "Checks knee bend only: not your back angle, foot position or weight distribution.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "alsoUsedIn": [
   "basketball",
   "shuttertack"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "lateral_defensive_shuffle",
  "name": "Lateral defensive shuffle",
  "description": "Slide sideways in a low stance without crossing your feet, then change direction.",
  "origin": "knightide_official",
  "discipline": "football",
  "category": "agility_directional",
  "difficulty": "intermediate",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "hip_flexors"
  ],
  "equipment": [
   "cones"
  ],
  "startingPosition": "Stand in a low defensive stance between two cones about four metres apart.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "fast",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "ready",
    "name": "Ready",
    "description": "Low stance, weight on the balls of your feet."
   },
   {
    "id": "push",
    "name": "Push",
    "description": "Push off the inside foot to move sideways."
   },
   {
    "id": "slide",
    "name": "Slide",
    "description": "Step with the leading foot and close with the other."
   },
   {
    "id": "recover",
    "name": "Recover",
    "description": "Reset your stance and change direction."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Quick, light steps with your hips staying low."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Never let your feet cross, and keep your chest up."
   }
  ],
  "safety": {
   "instructions": [
    "Keep the space free of obstacles and slow down if you feel off balance.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "lateral_defensive_shuffle.demo",
   "lateral_defensive_shuffle.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Fast, travelling movement is not tracked: use the demonstration and practise at a pace you control.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "alsoUsedIn": [
   "basketball",
   "athletic_conditioning",
   "shuttertack"
  ],
  "tracks": [
   "shuttertack_locker"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "goalkeeper_ready_position",
  "name": "Goalkeeper ready position",
  "description": "A balanced stance with knees bent and hands ready, set to react in any direction.",
  "origin": "knightide_official",
  "discipline": "football",
  "category": "stance_positioning",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "calves"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand with feet shoulder-width apart, knees bent, weight forward on the balls of your feet, hands in front.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera."
  },
  "requiredLandmarks": [
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "hold",
    "name": "Hold",
    "description": "Holding a balanced ready position."
   }
  ],
  "counting": {
   "method": "hold_by_joint_angle",
   "target": {
    "holdSeconds": 20
   }
  },
  "tempo": {
   "guidance": "Hold a relaxed ready position and breathe steadily."
  },
  "tracking": {
   "kind": "hold",
   "angle": {
    "from": "hip",
    "at": "knee",
    "to": "ankle"
   },
   "minDeg": 110,
   "maxDeg": 150
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your hands in front and your eyes on the ball."
   }
  ],
  "safety": {
   "instructions": [
    "Keep your weight forward and your knees soft, not locked.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "goalkeeper_ready_position.demo",
   "goalkeeper_ready_position.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The knee angle shows whether you stay in a bent-knee ready position, so the engine can time how long you hold it.",
   "limitations": [
    "Checks knee bend only: not your hand position, where you are looking or your weight distribution.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "alsoUsedIn": [
   "shuttertack"
  ],
  "tracks": [
   "shuttertack_tubekeeper"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "sprint_start",
  "name": "Sprint start",
  "description": "An explosive start from a set position into a short sprint.",
  "origin": "knightide_official",
  "discipline": "football",
  "category": "speed_acceleration",
  "difficulty": "advanced",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "calves",
   "hamstrings"
  ],
  "equipment": [
   "open_space"
  ],
  "startingPosition": "Stand in a staggered stance, weight forward over your front foot, ready to push off.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "ballistic",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "set",
    "name": "Set",
    "description": "Weight forward, body still."
   },
   {
    "id": "push",
    "name": "Push",
    "description": "Drive hard off both legs."
   },
   {
    "id": "run",
    "name": "Run",
    "description": "Take quick, strong strides."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Explode out of the start and build into upright running."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Stay low for the first few steps and drive your arms."
   }
  ],
  "safety": {
   "instructions": [
    "Warm up thoroughly before sprinting and build speed progressively over sessions.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "sprint_start.demo",
   "sprint_start.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "A sprint is too fast and moves out of frame, so it cannot be tracked.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "alsoUsedIn": [
   "athletic_conditioning",
   "shuttertack"
  ],
  "tracks": [
   "shuttertack_slinger"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "basketball_defensive_stance",
  "name": "Basketball defensive stance",
  "description": "A wide, low stance with active hands, ready to slide with an opponent.",
  "origin": "knightide_official",
  "discipline": "basketball",
  "category": "stance_positioning",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "hip_flexors"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand with feet wider than shoulder-width, knees bent, back straight, one hand up and one out to the side.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera."
  },
  "requiredLandmarks": [
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "hold",
    "name": "Hold",
    "description": "Holding a low, active defensive stance."
   }
  ],
  "counting": {
   "method": "hold_by_joint_angle",
   "target": {
    "holdSeconds": 15
   }
  },
  "tempo": {
   "guidance": "Hold a low, steady stance without bobbing up and down."
  },
  "tracking": {
   "kind": "hold",
   "angle": {
    "from": "hip",
    "at": "knee",
    "to": "ankle"
   },
   "minDeg": 100,
   "maxDeg": 140
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your hips low, back straight and head up."
   }
  ],
  "safety": {
   "instructions": [
    "Rise out of the stance when your legs tire, rather than letting your knees cave inward.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [
    "athletic_ready_stance"
   ],
   "harder": []
  },
  "assets": [
   "basketball_defensive_stance.demo",
   "basketball_defensive_stance.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The knee angle shows whether you stay low, so the engine can time how long you hold the stance.",
   "limitations": [
    "Checks knee bend only: not your back, hands or foot position.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "triple_threat_stance",
  "name": "Triple-threat stance",
  "description": "A balanced stance holding the ball, ready to shoot, pass or dribble.",
  "origin": "knightide_official",
  "discipline": "basketball",
  "category": "stance_positioning",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "core"
  ],
  "equipment": [
   "ball"
  ],
  "startingPosition": "Stand with feet shoulder-width apart, knees bent, ball held at your hip with both hands.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "set",
    "name": "Set",
    "description": "Balanced stance, ball protected at your hip."
   },
   {
    "id": "read",
    "name": "Read",
    "description": "Look up and read the defender."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Hold a calm, balanced set-up."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep the ball close and your head up."
   }
  ],
  "safety": {
   "instructions": [
    "Keep your weight balanced so you can move without twisting your knee.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "triple_threat_stance.demo",
   "triple_threat_stance.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Ball handling is not tracked: this is a guided demonstration.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "vertical_jump",
  "name": "Vertical jump",
  "description": "Jump as high as you can from a standing start and land softly.",
  "origin": "knightide_official",
  "discipline": "basketball",
  "category": "power_plyometric",
  "difficulty": "advanced",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "calves"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand tall with feet shoulder-width apart, arms ready to swing.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "ballistic",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "load",
    "name": "Load",
    "description": "Bend your knees and swing your arms back."
   },
   {
    "id": "jump",
    "name": "Jump",
    "description": "Extend powerfully and reach up."
   },
   {
    "id": "land",
    "name": "Land",
    "description": "Land softly with bent knees."
   }
  ],
  "counting": {
   "method": "manual_reps",
   "target": {
    "reps": 5
   }
  },
  "tempo": {
   "guidance": "Reset fully between jumps and land quietly."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Land quietly and reset before the next jump."
   }
  ],
  "safety": {
   "instructions": [
    "Land softly on the balls of your feet with bent knees.",
    "Jump only on a surface with some give and clear headroom.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "A high-impact movement: check with a qualified professional first if joint impact is a concern for you.",
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "vertical_jump.demo",
   "vertical_jump.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "The engine cannot reliably count this with one joint angle, so you count or time it yourself.",
   "limitations": [
    "A jump is too fast for the pose pipeline to count reliably, so you count your own jumps.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "alsoUsedIn": [
   "athletic_conditioning"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "boxing_guard_stance",
  "name": "Boxing guard stance",
  "description": "A balanced fighting stance with hands up to protect your face and chin.",
  "origin": "knightide_official",
  "discipline": "boxing",
  "category": "stance_positioning",
  "difficulty": "beginner",
  "muscleGroups": [
   "shoulders",
   "core",
   "quadriceps"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand with feet shoulder-width apart, one foot slightly back, knees soft, fists up beside your chin, elbows in.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "elbow",
   "wrist",
   "hip",
   "knee"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "set",
    "name": "Set",
    "description": "Feet staggered, knees soft, weight balanced."
   },
   {
    "id": "guard",
    "name": "Guard",
    "description": "Hands up beside your chin, elbows close to your body."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Hold the stance calmly and relaxed."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your chin down and your elbows close to your ribs."
   }
  ],
  "safety": {
   "instructions": [
    "Practise without contact: do not strike a person or an object, and keep a clear space around you.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "boxing_guard_stance.demo",
   "boxing_guard_stance.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "boxing_footwork",
  "name": "Boxing footwork",
  "description": "Small, balanced steps to move around the space while keeping your stance.",
  "origin": "knightide_official",
  "discipline": "boxing",
  "category": "footwork",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "calves",
   "core"
  ],
  "equipment": [
   "open_space"
  ],
  "startingPosition": "Stand in your boxing stance with room to move in every direction.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": true
  },
  "phases": [
   {
    "id": "step",
    "name": "Step",
    "description": "Step with the leading foot."
   },
   {
    "id": "follow",
    "name": "Follow",
    "description": "Bring the trailing foot after it to restore your stance."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Light, quick steps without crossing your feet."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Push off the ball of your foot and never cross your feet."
   }
  ],
  "safety": {
   "instructions": [
    "Practise without contact: do not strike a person or an object, and keep a clear space around you.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "boxing_footwork.demo",
   "boxing_footwork.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "shadow_boxing_demo",
  "name": "Controlled shadow-boxing demonstration",
  "description": "A slow, controlled demonstration of moving and punching the air in your stance.",
  "origin": "knightide_official",
  "discipline": "boxing",
  "category": "technique_demonstration",
  "difficulty": "beginner",
  "muscleGroups": [
   "shoulders",
   "core",
   "full_body"
  ],
  "equipment": [
   "open_space"
  ],
  "startingPosition": "Stand in your boxing stance with plenty of clear space around you.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "elbow",
   "wrist",
   "hip"
  ],
  "movement": {
   "speed": "fast",
   "combatTechnique": true
  },
  "phases": [
   {
    "id": "stance",
    "name": "Stance",
    "description": "Settle into your stance."
   },
   {
    "id": "move",
    "name": "Move",
    "description": "Step around the space."
   },
   {
    "id": "throw",
    "name": "Punch the air",
    "description": "Throw slow, controlled punches into empty space."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Keep every movement slow and controlled: speed and power are not the goal."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Stay relaxed and breathe out as you throw."
   }
  ],
  "safety": {
   "instructions": [
    "Practise without contact: do not strike a person or an object, and keep a clear space around you.",
    "Keep your arms slightly soft at the end of each movement rather than snapping them straight.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "shadow_boxing_demo.demo",
   "shadow_boxing_demo.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "taekwondo_ready_stance",
  "name": "Taekwondo ready stance",
  "description": "A balanced ready stance as used in Taekwondo practice.",
  "origin": "knightide_official",
  "discipline": "martial_arts",
  "category": "stance_positioning",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "core"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand with feet about shoulder-width apart, knees slightly bent, hands up in front of your body.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "set",
    "name": "Set",
    "description": "Feet apart, knees slightly bent."
   },
   {
    "id": "ready",
    "name": "Ready",
    "description": "Hands up in front, weight balanced."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Settle into the stance calmly."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Stay relaxed and keep your weight evenly balanced."
   }
  ],
  "safety": {
   "instructions": [
    "Practise without contact: do not strike a person or an object, and keep a clear space around you.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "taekwondo_ready_stance.demo",
   "taekwondo_ready_stance.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "taekwondo_balance_drill",
  "name": "Taekwondo balance drill",
  "description": "Hold a balanced single-leg position with the other knee raised, then switch sides.",
  "origin": "knightide_official",
  "discipline": "martial_arts",
  "category": "balance_coordination",
  "difficulty": "intermediate",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "core"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand in your ready stance, then shift your weight to one leg and raise the other knee.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "hold",
    "name": "Hold",
    "description": "Balanced on one leg with the other knee raised."
   }
  ],
  "counting": {
   "method": "timed",
   "target": {
    "durationSeconds": 15
   },
   "notes": "Time each leg as a separate hold."
  },
  "tempo": {
   "guidance": "Hold steadily and lower the raised leg with control."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your standing knee soft and your hips level."
   }
  ],
  "safety": {
   "instructions": [
    "Stand near a wall or sturdy support in case you lose balance.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [
    "single_leg_balance"
   ],
   "harder": []
  },
  "assets": [
   "taekwondo_balance_drill.demo",
   "taekwondo_balance_drill.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "The engine cannot reliably count this with one joint angle, so you count or time it yourself.",
   "limitations": [
    "A single joint angle cannot tell a one-legged stance from a two-footed one, so you time the hold yourself.",
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "standing_shoulder_mobility",
  "name": "Standing shoulder mobility",
  "description": "Raise your arms overhead and lower them with control, moving within a comfortable range.",
  "origin": "knightide_official",
  "discipline": "mobility_recovery",
  "category": "mobility",
  "difficulty": "beginner",
  "muscleGroups": [
   "shoulders",
   "back"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand tall with feet hip-width apart and arms by your sides.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 1.2,
    "max": 2.5
   },
   "framing": "upper_body",
   "instructions": "Place the camera at hip height, facing you. Keep your head, shoulders and arms in frame. Face the camera."
  },
  "requiredLandmarks": [
   "hip",
   "shoulder",
   "elbow"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "standing",
    "name": "Start",
    "description": "Arms by your sides."
   },
   {
    "id": "descending",
    "name": "Lowering",
    "description": "Raise your arms toward overhead."
   },
   {
    "id": "bottom",
    "name": "Bottom",
    "description": "Arms lowered between repetitions."
   },
   {
    "id": "ascending",
    "name": "Rising",
    "description": "Arms raised overhead (counted at the top)."
   }
  ],
  "counting": {
   "method": "reps_by_joint_angle",
   "target": {
    "reps": 8
   },
   "notes": "A repetition is counted when your arm reaches overhead."
  },
  "tempo": {
   "guidance": "Raise and lower slowly, breathing steadily."
  },
  "tracking": {
   "kind": "reps",
   "angle": {
    "from": "hip",
    "at": "shoulder",
    "to": "elbow"
   },
   "downThresholdDeg": 45,
   "upThresholdDeg": 150,
   "minRepIntervalMs": 1200
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your ribs down and avoid shrugging."
   }
  ],
  "safety": {
   "instructions": [
    "Move within a range that is comfortable: do not force the end of the movement.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "standing_shoulder_mobility.demo",
   "standing_shoulder_mobility.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The shoulder angle rises as the arm goes overhead, so the engine counts each raise.",
   "limitations": [
    "Measures how high the arm goes in two dimensions only: it says nothing about the quality of your shoulder movement.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "cat_cow",
  "name": "Cat-cow movement",
  "description": "Move your spine slowly between rounding and arching on hands and knees.",
  "origin": "knightide_official",
  "discipline": "mobility_recovery",
  "category": "mobility",
  "difficulty": "beginner",
  "muscleGroups": [
   "back",
   "core"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Start on hands and knees with hands under shoulders and knees under hips.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "cow",
    "name": "Cow",
    "description": "Let your belly drop and lift your chest and tailbone."
   },
   {
    "id": "cat",
    "name": "Cat",
    "description": "Round your back and tuck your chin and tailbone."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Move with your breath: slow and smooth."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Breathe in as you arch and out as you round."
   }
  ],
  "safety": {
   "instructions": [
    "Move within a comfortable range and avoid forcing the ends of the movement.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "cat_cow.demo",
   "cat_cow.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Spine movement is not tracked or scored.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "breathing_recovery",
  "name": "Controlled breathing and recovery",
  "description": "Slow, controlled breathing to settle your heart rate between efforts.",
  "origin": "knightide_official",
  "discipline": "mobility_recovery",
  "category": "recovery_breathing",
  "difficulty": "beginner",
  "muscleGroups": [
   "core"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Sit or stand comfortably with your shoulders relaxed.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 1.2,
    "max": 2.5
   },
   "framing": "upper_body",
   "instructions": "Place the camera at hip height, facing you. Keep your head, shoulders and arms in frame."
  },
  "requiredLandmarks": [
   "nose",
   "shoulder"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "in",
    "name": "Breathe in",
    "description": "Breathe in gently through your nose."
   },
   {
    "id": "out",
    "name": "Breathe out",
    "description": "Breathe out slowly through your mouth."
   }
  ],
  "counting": {
   "method": "timed",
   "target": {
    "durationSeconds": 60
   }
  },
  "tempo": {
   "guidance": "Slow, even breaths: for example four counts in and six counts out."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Let your belly and ribs expand as you breathe in."
   }
  ],
  "safety": {
   "instructions": [
    "Breathe comfortably: stop if you feel light-headed.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "breathing_recovery.demo",
   "breathing_recovery.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "The engine cannot reliably count this with one joint angle, so you count or time it yourself.",
   "limitations": [
    "Breathing is not measured: the trainer only times the interval.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "jumping_jacks",
  "name": "Jumping jacks",
  "description": "Jump your feet apart while raising your arms overhead, then return.",
  "origin": "knightide_official",
  "discipline": "athletic_conditioning",
  "category": "conditioning",
  "difficulty": "beginner",
  "muscleGroups": [
   "full_body",
   "calves"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand tall with feet together and arms by your sides.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "fast",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "together",
    "name": "Together",
    "description": "Feet together, arms down."
   },
   {
    "id": "apart",
    "name": "Apart",
    "description": "Feet wide, arms overhead."
   }
  ],
  "counting": {
   "method": "timed",
   "target": {
    "durationSeconds": 30
   }
  },
  "tempo": {
   "guidance": "A steady rhythm you can keep up."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Land softly and keep your core braced."
   }
  ],
  "safety": {
   "instructions": [
    "Land softly on the balls of your feet and step instead of jumping if you prefer a lower impact.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "jumping_jacks.demo",
   "jumping_jacks.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "The engine cannot reliably count this with one joint angle, so you count or time it yourself.",
   "limitations": [
    "The movement is too fast to track, so it is timed instead.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "agility_ladder_movement",
  "name": "Agility ladder movement",
  "description": "Quick, precise foot patterns through the squares of a ladder.",
  "origin": "knightide_official",
  "discipline": "athletic_conditioning",
  "category": "agility_directional",
  "difficulty": "intermediate",
  "muscleGroups": [
   "calves",
   "quadriceps",
   "core"
  ],
  "equipment": [
   "agility_ladder"
  ],
  "startingPosition": "Stand at the start of a ladder laid flat on the floor.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "fast",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "step",
    "name": "Step",
    "description": "Place your feet quickly into each square."
   },
   {
    "id": "repeat",
    "name": "Repeat",
    "description": "Keep an even rhythm to the end."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Build speed only after the pattern is accurate."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Stay light on the balls of your feet and look ahead."
   }
  ],
  "safety": {
   "instructions": [
    "Lay the ladder on a flat, non-slip surface and keep the pace controlled.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "agility_ladder_movement.demo",
   "agility_ladder_movement.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Foot patterns are too fast and small to track, so this is a guided demonstration.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "alsoUsedIn": [
   "shuttertack"
  ],
  "tracks": [
   "shuttertack_drifter"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "st_explosive_start",
  "name": "Explosive start",
  "description": "A powerful first step out of a set stance, practised over a very short distance.",
  "origin": "knightide_official",
  "discipline": "shuttertack",
  "category": "speed_acceleration",
  "difficulty": "advanced",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "calves"
  ],
  "equipment": [
   "open_space"
  ],
  "startingPosition": "Stand in a staggered stance with your weight over your front foot and a clear run of about ten metres.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "ballistic",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "set",
    "name": "Set",
    "description": "Weight forward, body still and ready."
   },
   {
    "id": "drive",
    "name": "Drive",
    "description": "Push the ground back with a powerful first step."
   },
   {
    "id": "run",
    "name": "Run",
    "description": "Take quick, low steps and rise gradually."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Explode for the first few steps, then ease off."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Stay low for the first few steps and drive your arms."
   }
  ],
  "safety": {
   "instructions": [
    "Warm up thoroughly and build effort across the session; rest fully between starts.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "st_explosive_start.demo",
   "st_explosive_start.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "A Shuttertack training exercise: it prepares the movement demands of the sport and is not an official rule or drill of Shuttertack.",
    "A start is too fast to be tracked.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "tracks": [
   "shuttertack_slinger"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "st_defensive_positioning",
  "name": "Defensive positioning drill",
  "description": "Hold a stable, low position and shift to cover a space, keeping your balance.",
  "origin": "knightide_official",
  "discipline": "shuttertack",
  "category": "stance_positioning",
  "difficulty": "intermediate",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "hip_flexors"
  ],
  "equipment": [
   "cones",
   "marker_tape"
  ],
  "startingPosition": "Stand in a low, balanced stance in the middle of a marked area.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "set",
    "name": "Set",
    "description": "Low, balanced stance."
   },
   {
    "id": "shift",
    "name": "Shift",
    "description": "Slide to cover the space."
   },
   {
    "id": "hold",
    "name": "Hold",
    "description": "Settle into the new position."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Stay low and settle before the next shift."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your hips low and your weight over the balls of your feet."
   }
  ],
  "safety": {
   "instructions": [
    "Keep the area clear and rise out of the stance when your legs tire.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "st_defensive_positioning.demo",
   "st_defensive_positioning.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "A Shuttertack training exercise: it prepares the movement demands of the sport and is not an official rule or drill of Shuttertack.",
    "Positioning is not tracked.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "tracks": [
   "shuttertack_locker"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "st_spatial_positioning",
  "name": "Spatial positioning drill",
  "description": "Move to marked positions and hold a balanced stance, building awareness of where you are in a space.",
  "origin": "knightide_official",
  "discipline": "shuttertack",
  "category": "stance_positioning",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "core"
  ],
  "equipment": [
   "marker_tape",
   "cones"
  ],
  "startingPosition": "Mark several positions on the floor and stand on the first.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "move",
    "name": "Move",
    "description": "Move to the next marked position."
   },
   {
    "id": "set",
    "name": "Set",
    "description": "Settle into a balanced stance."
   },
   {
    "id": "scan",
    "name": "Scan",
    "description": "Look around to check the space."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Move calmly and settle before looking around."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Settle your feet before you look up."
   }
  ],
  "safety": {
   "instructions": [
    "Keep the area clear of obstacles.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "st_spatial_positioning.demo",
   "st_spatial_positioning.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "A Shuttertack training exercise: it prepares the movement demands of the sport and is not an official rule or drill of Shuttertack.",
    "Positioning is not tracked.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "tracks": [
   "shuttertack_drifter",
   "shuttertack_fierver"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "st_dynamic_balance",
  "name": "Dynamic balance",
  "description": "Step into a one-legged balance, hold it briefly, and step into the next.",
  "origin": "knightide_official",
  "discipline": "shuttertack",
  "category": "balance_coordination",
  "difficulty": "intermediate",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "core"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand tall with feet together next to a wall or support.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "step",
    "name": "Step",
    "description": "Step forward onto one leg."
   },
   {
    "id": "balance",
    "name": "Balance",
    "description": "Hold the one-legged position for two seconds."
   },
   {
    "id": "switch",
    "name": "Switch",
    "description": "Step into the other leg."
   }
  ],
  "counting": {
   "method": "manual_reps",
   "target": {
    "reps": 10
   },
   "notes": "Count each balanced step."
  },
  "tempo": {
   "guidance": "Slow, controlled steps with a clear pause on each leg."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Stop moving completely for a full two seconds on each leg."
   }
  ],
  "safety": {
   "instructions": [
    "Stay near a support in case you lose balance.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [
    "single_leg_balance"
   ],
   "harder": []
  },
  "assets": [
   "st_dynamic_balance.demo",
   "st_dynamic_balance.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "The engine cannot reliably count this with one joint angle, so you count or time it yourself.",
   "limitations": [
    "A Shuttertack training exercise: it prepares the movement demands of the sport and is not an official rule or drill of Shuttertack.",
    "Balance is not measured: you count your own steps.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "tracks": [
   "shuttertack_tubekeeper"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "st_communication_positioning",
  "name": "Communication and positioning drill",
  "description": "Move to positions on a call from a teammate while calling out your own position.",
  "origin": "knightide_official",
  "discipline": "shuttertack",
  "category": "stance_positioning",
  "difficulty": "beginner",
  "muscleGroups": [
   "core"
  ],
  "equipment": [
   "partner",
   "marker_tape"
  ],
  "startingPosition": "Stand with a teammate in a marked area, each on a starting marker.",
  "camera": {
   "view": "either",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you or side-on. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "call",
    "name": "Call",
    "description": "A teammate calls a position."
   },
   {
    "id": "move",
    "name": "Move",
    "description": "Move to the position and call it back."
   },
   {
    "id": "check",
    "name": "Check",
    "description": "Check the space and your teammates."
   }
  ],
  "counting": {
   "method": "timed",
   "target": {
    "durationSeconds": 120
   }
  },
  "tempo": {
   "guidance": "Move calmly, speak clearly and check the space."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Speak early, clearly and briefly."
   }
  ],
  "safety": {
   "instructions": [
    "Keep the area clear and move at a walking pace first.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "st_communication_positioning.demo",
   "st_communication_positioning.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "The engine cannot reliably count this with one joint angle, so you count or time it yourself.",
   "limitations": [
    "A Shuttertack training exercise: it prepares the movement demands of the sport and is not an official rule or drill of Shuttertack.",
    "Communication and teamwork cannot be measured by the camera: the drill is only timed.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "tracks": [
   "shuttertack_fierver"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "st_visual_reaction",
  "name": "Visual reaction drill",
  "description": "React to a visual signal, such as a partner raising a hand, with a quick movement.",
  "origin": "knightide_official",
  "discipline": "shuttertack",
  "category": "reaction_responsiveness",
  "difficulty": "intermediate",
  "muscleGroups": [
   "full_body"
  ],
  "equipment": [
   "partner"
  ],
  "startingPosition": "Stand in a ready stance facing a partner a few metres away.",
  "camera": {
   "view": "either",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you or side-on. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "fast",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "ready",
    "name": "Ready",
    "description": "Balanced ready stance."
   },
   {
    "id": "react",
    "name": "React",
    "description": "Move quickly when the signal appears."
   },
   {
    "id": "reset",
    "name": "Reset",
    "description": "Return to your stance."
   }
  ],
  "counting": {
   "method": "timed",
   "target": {
    "durationSeconds": 60
   }
  },
  "tempo": {
   "guidance": "React as quickly as you can while staying balanced."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Stay ready and light on your feet."
   }
  ],
  "safety": {
   "instructions": [
    "Keep the area clear and move only as fast as you can control.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "st_visual_reaction.demo",
   "st_visual_reaction.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "The engine cannot reliably count this with one joint angle, so you count or time it yourself.",
   "limitations": [
    "A Shuttertack training exercise: it prepares the movement demands of the sport and is not an official rule or drill of Shuttertack.",
    "The signal comes from a partner: Knightide does not yet generate visual cues.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "tracks": [
   "shuttertack_tubekeeper"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "st_step_up",
  "name": "Step-up",
  "description": "Step onto a sturdy step with one leg and stand tall, then lower back down. Tracked on your left (leading) leg.",
  "origin": "knightide_official",
  "discipline": "shuttertack",
  "category": "strength",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "glutes"
  ],
  "equipment": [
   "step_or_box"
  ],
  "startingPosition": "Stand facing a stable step or box with your left foot on it.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2.0,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move. Your left side should face the camera. Do your left-leg set facing this way."
  },
  "requiredLandmarks": [
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "slow",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "standing",
    "name": "Start",
    "description": "Standing tall on the step."
   },
   {
    "id": "descending",
    "name": "Lowering",
    "description": "Lower back down with control."
   },
   {
    "id": "bottom",
    "name": "Bottom",
    "description": "Lowered position with the leading knee bent."
   },
   {
    "id": "ascending",
    "name": "Rising",
    "description": "Drive through the leading foot to stand tall."
   }
  ],
  "counting": {
   "method": "reps_by_joint_angle",
   "target": {
    "reps": 8
   },
   "notes": "Counts the repetitions of your left leading leg: do the other leg as a separate set."
  },
  "tempo": {
   "guidance": "Step up smoothly and lower with control."
  },
  "tracking": {
   "kind": "reps",
   "angle": {
    "from": "hip",
    "at": "knee",
    "to": "ankle"
   },
   "downThresholdDeg": 115,
   "upThresholdDeg": 160,
   "minRepIntervalMs": 800
  },
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Push through your whole foot and avoid pushing off the back foot."
   }
  ],
  "safety": {
   "instructions": [
    "Use a stable step and keep your whole foot on it.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "st_step_up.demo",
   "st_step_up.start"
  ],
  "automation": {
   "level": "partial",
   "rationale": "The leading knee angle counts each step-up on the tracked leg.",
   "limitations": [
    "A Shuttertack training exercise: it prepares the movement demands of the sport and is not an official rule or drill of Shuttertack.",
    "Counts only the tracked (left) leg.",
    "Thresholds are starting values that have not been validated against real camera data.",
    "Watches one side of the body (left by default) and one joint angle, so it cannot judge the rest of your posture."
   ],
   "validation": {
    "status": "unvalidated"
   }
  },
  "tracks": [
   "shuttertack_slinger"
  ]
 },
 {
  "schemaVersion": 1,
  "id": "mma_fighting_stance",
  "name": "MMA fighting stance",
  "description": "A balanced, slightly lower stance than boxing, ready to strike, defend takedowns or move.",
  "origin": "knightide_official",
  "discipline": "mma",
  "category": "stance_positioning",
  "difficulty": "beginner",
  "muscleGroups": [
   "shoulders",
   "core",
   "quadriceps"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand with feet a little wider than shoulder-width, lead foot forward, knees bent, hands up with palms slightly open, elbows in.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "set",
    "name": "Set",
    "description": "Feet staggered and wider, knees bent, weight centred."
   },
   {
    "id": "guard",
    "name": "Guard",
    "description": "Hands high and slightly open, chin down."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Stay light on your feet with small, relaxed bounces."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your weight centred so you can move, strike or sprawl in any direction."
   },
   {
    "id": "point_2",
    "text": "Hands high, chin down, elbows close to your ribs."
   }
  ],
  "safety": {
   "instructions": [
    "Practise without contact: do not strike a person or an object, and keep a clear space around you.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "mma_fighting_stance.demo",
   "mma_fighting_stance.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "mma_level_change",
  "name": "Level change drill",
  "description": "Drop your hips from your fighting stance and take a short step forward, as if shooting for a takedown, then recover to stance.",
  "origin": "knightide_official",
  "discipline": "mma",
  "category": "footwork",
  "difficulty": "intermediate",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "core"
  ],
  "equipment": [
   "open_space"
  ],
  "startingPosition": "Start in your MMA fighting stance with a clear space of at least 2 metres in front of you.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "stance",
    "name": "Stance",
    "description": "Fighting stance, hands up."
   },
   {
    "id": "drop",
    "name": "Drop",
    "description": "Bend your knees to lower your hips, back straight, eyes forward."
   },
   {
    "id": "step",
    "name": "Step",
    "description": "Take a short step forward with your lead foot."
   },
   {
    "id": "recover",
    "name": "Recover",
    "description": "Push back up into your stance."
   }
  ],
  "counting": {
   "method": "manual_reps",
   "target": {
    "reps": 8
   }
  },
  "tempo": {
   "guidance": "Drop and step smoothly, then recover with control. Speed comes later."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Lower with your legs, not by bending your back."
   },
   {
    "id": "point_2",
    "text": "Keep your head up and your hands in front of you."
   }
  ],
  "safety": {
   "instructions": [
    "Keep the step short and controlled; do not drop to your knees on a hard floor.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "Avoid this drill if you have a knee injury that affects deep bending.",
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "mma_level_change.demo",
   "mma_level_change.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "Combat-sport movements are never assessed by the camera, so you count the repetitions yourself.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "mma_sprawl",
  "name": "Sprawl",
  "description": "From your stance, drop your hands to the mat and shoot your legs back so your hips sink, then return to your feet: the defence against a takedown.",
  "origin": "knightide_official",
  "discipline": "mma",
  "category": "conditioning",
  "difficulty": "intermediate",
  "muscleGroups": [
   "full_body",
   "core",
   "chest"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Stand in your MMA fighting stance on a mat with room behind you for your legs.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "fast",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "stance",
    "name": "Stance",
    "description": "Fighting stance, hands up."
   },
   {
    "id": "drop",
    "name": "Drop",
    "description": "Hands to the mat in front of you."
   },
   {
    "id": "sprawl",
    "name": "Sprawl",
    "description": "Legs shoot back, hips sink towards the mat."
   },
   {
    "id": "return",
    "name": "Return",
    "description": "Bring your feet under you and stand back into stance."
   }
  ],
  "counting": {
   "method": "manual_reps",
   "target": {
    "reps": 8
   }
  },
  "tempo": {
   "guidance": "Start slowly and land softly through your hands; build speed only when it feels controlled."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Land softly with your hands under your shoulders."
   },
   {
    "id": "point_2",
    "text": "Sink your hips; don't let your lower back sag."
   }
  ],
  "safety": {
   "instructions": [
    "Use a mat and land through your hands, not your knees.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "Avoid this if you have a wrist, shoulder or lower-back injury.",
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "mma_sprawl.demo",
   "mma_sprawl.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "Combat-sport movements are never assessed by the camera, so you count the repetitions yourself.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "mma_knee_strike",
  "name": "Knee strike (no contact)",
  "description": "A controlled straight knee from the rear leg, pulling the hands down as if from a clinch. Practised in the air only.",
  "origin": "knightide_official",
  "discipline": "mma",
  "category": "technique_demonstration",
  "difficulty": "intermediate",
  "muscleGroups": [
   "hip_flexors",
   "core",
   "quadriceps"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand in your MMA fighting stance with hands up.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": true
  },
  "phases": [
   {
    "id": "stance",
    "name": "Stance",
    "description": "Fighting stance."
   },
   {
    "id": "drive",
    "name": "Drive",
    "description": "Bring the rear knee up and forward while the hands draw down."
   },
   {
    "id": "return",
    "name": "Return",
    "description": "Step the foot back into your stance."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Slow and controlled. Return to your stance after every knee."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Drive the knee up and forward, staying tall through your standing leg."
   },
   {
    "id": "point_2",
    "text": "Return to your stance with your hands up."
   }
  ],
  "safety": {
   "instructions": [
    "Practise without contact: do not strike a person or an object, and keep a clear space around you.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "mma_knee_strike.demo",
   "mma_knee_strike.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "mma_teep",
  "name": "Front push kick (teep)",
  "description": "Lift the lead knee, then extend the foot forward as a controlled push, and return to your stance. Practised in the air only.",
  "origin": "knightide_official",
  "discipline": "mma",
  "category": "technique_demonstration",
  "difficulty": "intermediate",
  "muscleGroups": [
   "hip_flexors",
   "quadriceps",
   "core"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand in your MMA fighting stance with hands up.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": true
  },
  "phases": [
   {
    "id": "chamber",
    "name": "Chamber",
    "description": "Lift the lead knee."
   },
   {
    "id": "extend",
    "name": "Extend",
    "description": "Push the foot forward."
   },
   {
    "id": "return",
    "name": "Return",
    "description": "Re-chamber and step back into stance."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Slow and balanced: chamber, extend, re-chamber, set down."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Lift the knee first, then push the foot out."
   },
   {
    "id": "point_2",
    "text": "Keep your hands up and your standing knee soft."
   }
  ],
  "safety": {
   "instructions": [
    "Practise without contact: do not strike a person or an object, and keep a clear space around you.",
    "Hold a wall or chair for balance if you need to.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "mma_teep.demo",
   "mma_teep.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "mma_hip_escape",
  "name": "Hip escape (shrimp)",
  "description": "Lying on your back, push off one foot to turn onto your side and move your hips away: a core ground movement used to create space.",
  "origin": "knightide_official",
  "discipline": "mma",
  "category": "mobility",
  "difficulty": "beginner",
  "muscleGroups": [
   "core",
   "glutes",
   "hip_flexors"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Lie on your back on a mat with your knees bent and feet flat, hands in front of your chest.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "set",
    "name": "Set",
    "description": "On your back, knees bent."
   },
   {
    "id": "push",
    "name": "Push",
    "description": "Push off one foot and turn onto your side."
   },
   {
    "id": "shift",
    "name": "Shift",
    "description": "Move your hips away, then return to your back."
   }
  ],
  "counting": {
   "method": "manual_reps",
   "target": {
    "reps": 10
   }
  },
  "tempo": {
   "guidance": "Smooth and controlled, alternating sides."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Push through your foot and turn your hips, not just your shoulders."
   },
   {
    "id": "point_2",
    "text": "Keep your hands in front of your chest."
   }
  ],
  "safety": {
   "instructions": [
    "Keep your head off the mat or supported; don't strain your neck.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "mma_hip_escape.demo",
   "mma_hip_escape.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "Combat-sport movements are never assessed by the camera, so you count the repetitions yourself.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "grappling_stance",
  "name": "Grappling stance",
  "description": "A low, square wrestling stance with your hands out in front, ready to hand-fight, shoot or defend.",
  "origin": "knightide_official",
  "discipline": "grappling",
  "category": "stance_positioning",
  "difficulty": "beginner",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "core"
  ],
  "equipment": [
   "none"
  ],
  "startingPosition": "Stand with feet a little wider than shoulder-width, knees bent, hips back, chest up, hands in front of you at chest height with elbows tucked.",
  "camera": {
   "view": "front",
   "distanceMeters": {
    "min": 2,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, facing you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "set",
    "name": "Set",
    "description": "Feet wide, knees bent, hips back, weight on the balls of your feet."
   },
   {
    "id": "hands",
    "name": "Hands",
    "description": "Hands in front at chest height, elbows in, ready to hand-fight."
   }
  ],
  "counting": {
   "method": "none"
  },
  "tempo": {
   "guidance": "Hold the stance and move your hands as if hand-fighting, staying relaxed."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your hips back and your head up, eyes forward."
   },
   {
    "id": "point_2",
    "text": "Elbows tucked in to your ribs, hands active in front of you."
   }
  ],
  "safety": {
   "instructions": [
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "grappling_stance.demo",
   "grappling_stance.start"
  ],
  "automation": {
   "level": "demonstration_only",
   "rationale": "Watch and practise with the trainer's demonstration: whole-body or multi-step movement that a single joint angle cannot assess.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "Demonstration only: the trainer does not track or score this movement."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "grappling_penetration_step",
  "name": "Penetration step",
  "description": "From your stance, lower your hips and drive forward with a deep step, dropping the back knee towards the mat, then recover to your stance: the entry for most takedowns.",
  "origin": "knightide_official",
  "discipline": "grappling",
  "category": "footwork",
  "difficulty": "intermediate",
  "muscleGroups": [
   "quadriceps",
   "glutes",
   "core"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Start in your grappling stance on a mat with at least 2 metres of clear space in front of you.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "stance",
    "name": "Stance",
    "description": "Grappling stance."
   },
   {
    "id": "drop",
    "name": "Drop",
    "description": "Lower your hips by bending your knees, back straight."
   },
   {
    "id": "drive",
    "name": "Drive",
    "description": "Step deep with your lead foot and lower the back knee towards the mat."
   },
   {
    "id": "recover",
    "name": "Recover",
    "description": "Bring the back foot through and come up into your stance."
   }
  ],
  "counting": {
   "method": "manual_reps",
   "target": {
    "reps": 8
   }
  },
  "tempo": {
   "guidance": "Slow and controlled at first. Let the back knee touch the mat softly, never drop onto it."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Change levels with your legs, keeping your back straight and head up."
   },
   {
    "id": "point_2",
    "text": "Step deep with your lead foot so your knee lands under your hips."
   }
  ],
  "safety": {
   "instructions": [
    "Use a mat or soft surface and keep a clear space around you.",
    "Lower the back knee gently onto the mat; never drop onto a hard floor.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "Avoid this drill if you have a knee injury that affects kneeling or deep bending.",
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "grappling_penetration_step.demo",
   "grappling_penetration_step.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "Combat-sport movements are never assessed by the camera, so you count the repetitions yourself.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "grappling_bridge_roll",
  "name": "Bridge and roll (upa)",
  "description": "On your back, drive your hips high and turn over one shoulder as if rolling someone off you, then lower and repeat to the other side: the classic escape from underneath.",
  "origin": "knightide_official",
  "discipline": "grappling",
  "category": "core_stability",
  "difficulty": "beginner",
  "muscleGroups": [
   "glutes",
   "core",
   "hamstrings"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Lie on your back on a mat with knees bent, feet flat near your hips and hands in front of your chest.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "set",
    "name": "Set",
    "description": "On your back, feet close to your hips."
   },
   {
    "id": "bridge",
    "name": "Bridge",
    "description": "Drive your hips up through your heels."
   },
   {
    "id": "roll",
    "name": "Roll",
    "description": "Turn your hips and chest over one shoulder."
   },
   {
    "id": "return",
    "name": "Return",
    "description": "Lower with control and switch sides."
   }
  ],
  "counting": {
   "method": "manual_reps",
   "target": {
    "reps": 10
   }
  },
  "tempo": {
   "guidance": "Explosive up, controlled down, alternating sides."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Drive through your heels and lift your hips as high as you can."
   },
   {
    "id": "point_2",
    "text": "Turn over your shoulder, not your neck: keep your chin tucked."
   }
  ],
  "safety": {
   "instructions": [
    "Use a mat or soft surface and keep a clear space around you.",
    "Keep your weight on your shoulders and upper back, never on your neck.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "Avoid this if you have a neck or lower-back injury.",
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "grappling_bridge_roll.demo",
   "grappling_bridge_roll.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "Combat-sport movements are never assessed by the camera, so you count the repetitions yourself.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "grappling_technical_standup",
  "name": "Technical stand-up",
  "description": "From sitting on the mat, post one hand behind you, lift your hips and swing your leg back so you stand up safely in your stance, facing forward: how to get back to your feet.",
  "origin": "knightide_official",
  "discipline": "grappling",
  "category": "balance_coordination",
  "difficulty": "beginner",
  "muscleGroups": [
   "full_body",
   "core",
   "quadriceps"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Sit on the mat with one knee bent and that foot flat, the other leg bent on the mat, and one hand posted on the mat behind you.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "base",
    "name": "Base",
    "description": "Seated, post hand and planted foot on the mat."
   },
   {
    "id": "lift",
    "name": "Lift",
    "description": "Push through the hand and foot to lift your hips."
   },
   {
    "id": "swing",
    "name": "Swing",
    "description": "Swing the free leg back underneath you."
   },
   {
    "id": "stand",
    "name": "Stand",
    "description": "Stand up into your stance, hands up."
   }
  ],
  "counting": {
   "method": "manual_reps",
   "target": {
    "reps": 6
   }
  },
  "tempo": {
   "guidance": "Slow and deliberate. Do 3 on each side."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Lift your hips high so your leg can swing through underneath."
   },
   {
    "id": "point_2",
    "text": "Keep your free hand up in front of your face as you rise."
   }
  ],
  "safety": {
   "instructions": [
    "Use a mat or soft surface and keep a clear space around you.",
    "Post your hand flat with your fingers pointing away from you to protect your wrist.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "Avoid this if you have a wrist or shoulder injury that affects weight bearing.",
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "grappling_technical_standup.demo",
   "grappling_technical_standup.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "Combat-sport movements are never assessed by the camera, so you count the repetitions yourself.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 },
 {
  "schemaVersion": 1,
  "id": "grappling_sit_out",
  "name": "Sit-out",
  "description": "From hands and knees, thread one leg underneath you and turn your hips so you face the other way, then return to base: a wrestling escape and a great core drill.",
  "origin": "knightide_official",
  "discipline": "grappling",
  "category": "agility_directional",
  "difficulty": "intermediate",
  "muscleGroups": [
   "core",
   "shoulders",
   "hip_flexors"
  ],
  "equipment": [
   "mat"
  ],
  "startingPosition": "Start on your hands and knees on a mat, hands under shoulders and knees under hips, toes tucked.",
  "camera": {
   "view": "side",
   "distanceMeters": {
    "min": 2,
    "max": 3.5
   },
   "framing": "full_body",
   "instructions": "Place the camera at hip height, side-on to you. Keep your whole body in frame, head to feet, with room to move."
  },
  "requiredLandmarks": [
   "shoulder",
   "hip",
   "knee",
   "ankle"
  ],
  "movement": {
   "speed": "moderate",
   "combatTechnique": false
  },
  "phases": [
   {
    "id": "base",
    "name": "Base",
    "description": "Hands and knees, toes tucked."
   },
   {
    "id": "thread",
    "name": "Thread",
    "description": "Lift a knee and thread that leg through under your body."
   },
   {
    "id": "turn",
    "name": "Turn",
    "description": "Turn your hips and chest so you face the other way."
   },
   {
    "id": "return",
    "name": "Return",
    "description": "Bring the leg back and return to your base."
   }
  ],
  "counting": {
   "method": "manual_reps",
   "target": {
    "reps": 8
   }
  },
  "tempo": {
   "guidance": "Smooth and controlled, alternating sides."
  },
  "tracking": null,
  "confidence": {
   "minVisibility": 0.5
  },
  "formCues": [
   {
    "id": "point_1",
    "text": "Keep your hips low as you turn."
   },
   {
    "id": "point_2",
    "text": "Keep your weight on your hands and feet, not your knees."
   }
  ],
  "safety": {
   "instructions": [
    "Use a mat or soft surface and keep a clear space around you.",
    "Warm up first and move within a range that feels comfortable.",
    "Clear the space around you and use a non-slip surface."
   ],
   "contraindications": [
    "Avoid this if you have a wrist, shoulder or knee injury.",
    "If you have an injury or a health condition that affects this movement, check with a qualified professional before trying it."
   ],
   "stopIf": [
    "Stop if you feel pain, dizziness or unusual breathlessness."
   ]
  },
  "variations": {
   "easier": [],
   "harder": []
  },
  "assets": [
   "grappling_sit_out.demo",
   "grappling_sit_out.start"
  ],
  "automation": {
   "level": "manual",
   "rationale": "Combat-sport movements are never assessed by the camera, so you count the repetitions yourself.",
   "limitations": [
    "Combat movements are guided demonstrations only: Knightide does not score technique, power, speed or fighting effectiveness.",
    "The trainer does not track this movement: counting or timing comes from you."
   ],
   "validation": {
    "status": "unvalidated"
   }
  }
 }
];
