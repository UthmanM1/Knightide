// Every movement the 3D trainer can demonstrate.
export const MOVES = [
  // general
  "breathe", "rest", "march", "armCircles", "squat", "jumpingJacks", "lunge", "torsoTwist", "reachUp",
  "seatedArmRaise", "seatedMarch", "jumpSquat", "stepUp", "singleLegBalance", "shoulderMobility",
  // floor
  "pushup", "plank", "gluteBridge", "catCow",
  // stances and sport
  "readyStance", "goalkeeperReady", "defensiveStance", "tripleThreat", "lateralShuffle", "sprintStart",
  "agilityLadder", "dynamicBalance", "pointAndCall", "reactionReach", "spatialPositioning",
  // combat
  "boxingGuard", "boxingFootwork", "shadowBoxing", "taekwondoReady", "taekwondoBalance",
  // MMA
  "mmaStance", "levelChange", "sprawl", "kneeStrike", "teep", "hipEscape",
  // grappling
  "grapplingStance", "penetrationStep", "bridgeRoll", "technicalStandup", "sitOut",
  // conditioning, strength, mobility and stance additions
  "calfRaise", "birdDog", "deadBug", "highKnees", "buttKicks", "mountainClimber", "burpee", "sumoSquat",
  "sideLunge", "hipHinge", "singleLegBridge", "quadStretch", "shoulderTaps", "skaterStep", "southpawGuard",
  // sport drills, footwork, mobility and reaction additions
  "walkingLunge", "jockeyStance", "standingStart", "decelerate", "kickSwing", "sideFootPass", "cutStep",
  "goalkeeperShuffle", "jumpLoad", "landing", "pivot", "shootingPrep", "overheadPass", "closeOut", "reboundReach",
  "directionDrill", "boxingInOut", "boxingSideStep", "guardRecovery", "maBalance", "hipCircles", "ankleRocks",
  "openBook", "aSkip", "repeatedSprint", "reactionShuffle", "backpedal", "multiFootwork", "bodyPosition",
  "crossCrawl", "firstStep", "enduranceCircuit",
] as const;
export type Move = (typeof MOVES)[number];
