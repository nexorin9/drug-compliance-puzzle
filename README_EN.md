# drug-compliance-puzzle
Drug Compliance Challenge - Compliance Rule Internalization Training for Pharmacy Managers

## 30-Second Demo Storyline

> Li, a pharmacist who has worked at a county hospital pharmacy for 8 years, faces a new set of conflicting rules whenever new medications arrive. "Acarbose with metformin? Dosage exceeded." "Cephalosporin with penicillin? Same class conflict." There are too many rules to memorize.
>
> One day, the department head pushes a computer toward him: "Old Li, take 15 minutes to play this game." In the game, Li needs to assemble a regimen for a diabetes patient—selecting the correct drug combination lets him pass and unlock badges, while triggering conflict traps costs points. After a few rounds, Li finds his memory of conflict rules stronger than after any training session.
>
> Three months later, the county hospital's pharmacy department becomes the first demonstration site in the entire district for "intuitive application of conflict rules"—because everyone "learned it through play."

**This is not a game. This is the pharmacy department's "muscle memory training ground."**

## Project Overview

Given a patient diagnosis and selected drug/consumable package components, players judge which items can be used together and which conflict (drug duplication, dosage exceeded, medical insurance indication restrictions), progressing through levels. The scoring-based levels help pharmacy managers internalize compliance rules through gamified training.

**Core Value**: Help hospital pharmacy managers, clinical pharmacists, and medical insurance office staff build intuitive memory of conflict rules through 30-minute gamified training, reducing errors in actual prescription review.

## Features

- **Full coverage of 5 conflict types**: Ingredient duplication, dosage exceeded, contraindication conflicts, same-class drug conflicts, medical insurance indication mismatches
- **3 difficulty progressions**: Easy (3 choose 2) → Medium (5 choose 3) → Hard (7 choose 4)
- **30 levels**: 10 levels per difficulty; passing unlocks the next difficulty
- **5 major diagnostic scenarios**: Diabetes, hypertension, post-surgical prophylaxis, oncology supportive care, pediatric dosing
- **Compliance checklist export**: Markdown/JSON dual format, print-ready for circulation and signing
- **Collectible badge system**: Unlock exclusive badges through diagnoses
- **Practice mode**: No scoring, no life cost; targeted training for weak conflict types
- **Challenge mode**: 60-second timed答题, testing reaction speed
- **Endless mode**: Unlocked after clearing all 30 levels, random question generation

## Directory Structure

```
drug-compliance-puzzle/
├── bin/
│   └── cli.js              # CLI entry script (#!/usr/bin/env node)
├── src/
│   ├── analytics/
│   │   └── GameAnalytics.ts    # In-game analytics engine
│   ├── cli/
│   │   ├── LevelUI.ts          # Level interaction interface
│   │   ├── MainMenu.ts         # Main menu
│   │   ├── PracticeMode.ts     # Practice mode
│   │   └── ResultUI.ts         # Round result interface
│   ├── data/
│   │   ├── diagnoses.ts        # 5 diagnostic sample data
│   │   ├── drugs.ts             # 20+ drug sample data (including national negotiation drug markers)
│   │   ├── exclusions.ts       # 15+ conflict rules
│   │   ├── consumables.ts      # 5+ consumable packages
│   │   └── index.ts            # Unified exports
│   ├── engine/
│   │   ├── EdgeCaseDetector.ts # Edge case detection (compliant but blocking)
│   │   ├── ExclusionEngine.ts   # Conflict rule checking engine
│   │   └── PackageEngine.ts    # Package verification engine
│   ├── export/
│   │   └── ComplianceExporter.ts # Compliance checklist exporter
│   ├── game/
│   │   ├── CollectionSystem.ts  # Collectible badge system
│   │   ├── GameStateManager.ts  # Game state management
│   │   ├── HintSystem.ts        # Layered hint system
│   │   ├── LevelGenerator.ts    # Level generator
│   │   ├── ProgressionSystem.ts  # Difficulty curve and unlock
│   │   └── ScoringEngine.ts     # Scoring engine
│   ├── i18n/
│   │   └── messages.ts          # Unified Chinese messages
│   ├── persistence/
│   │   ├── LeaderboardManager.ts # Score leaderboard
│   │   └── SaveManager.ts       # Game save
│   ├── scripts/
│   │   └── generateMockData.ts  # Test data generator
│   ├── theme/
│   │   └── colors.ts            # CLI color theme
│   ├── index.ts                 # Main entry
│   └── types.ts                 # TypeScript type definitions
├── data/                        # Runtime data (saves, exports)
├── buymeacoffee.png             # Donation QR code
├── package.json
├── tsconfig.json
└── README.md
```

## Requirements

- **Node.js**: >= 18.0.0
- **Package Manager**: npm (built into Node.js)

## Installation Steps

```bash
# 1. Enter the project directory
cd drug-compliance-puzzle

# 2. Install dependencies
npm install

# 3. Compile TypeScript
npm run build

# 4. Start the game
npm start
```

Or use npx to run directly (no compilation needed):

```bash
npm start
```

## Game Rules

### Conflict Type Descriptions

| Type | Icon | Example |
|------|------|---------|
| **Ingredient Duplication** | ⚠️ Same ingredient, different brand names | Acarbose + Voglibose (both α-glucosidase inhibitors) |
| **Dosage Exceeded** | 🔶 Single or daily dose exceeds safe threshold | Metformin regular tablet single dose exceeds 850mg |
| **Contraindication Conflict** | 🚫 Drug contraindication conflicts with patient diagnosis | Quinolones prohibited for children |
| **Same-Class Conflict** | 🔴 Same therapeutic class drugs cannot be combined | Amlodipine + Nifedipine (both CCBs) |
| **Medical Insurance Indication Mismatch** | 📋 Drug indication not within main diagnosis scope | Oncology supportive drug used for non-oncology diagnosis |

### Scoring Rules

| Scenario | Score Calculation |
|----------|-------------------|
| **Fully Correct** | 100 points + time bonus (remaining seconds × 2) |
| **Partially Correct** | (correct items / total required) × 60 - (trap items × 20) - (hints used × 10), minimum 0 points |
| **Timeout (>120 seconds)** | Above score × 0.5 |
| **Lives** | Initial 3; lose 1 per failed level; game ends at 0 |

### Ratings

| Score | Rating |
|-------|--------|
| ≥90 | S |
| 75-89 | A |
| 60-74 | B |
| 40-59 | C |
| <40 | F |

### Difficulty Curve

```
Easy difficulty (10 levels)
  └─ Clear 6 levels → Unlock
          │
Medium difficulty (10 levels)
  └─ Clear 6 levels → Unlock
          │
Hard difficulty (10 levels)
  └─ Clear all 30 levels → Unlock
          │
Endless mode (infinite random questions)
```

**Unlock condition**: Must pass 50% of the current difficulty (6 out of 10 levels).

## Output File Description

The following files are automatically generated during gameplay (stored in `data/` directory):

| File | Description |
|------|-------------|
| `savegame.json` | Current game save (auto-saved) |
| `leaderboard.json` | Score leaderboard (Top 10) |
| `collection.json` | Badge collection progress |
| `compliance-checklist-{timestamp}.md` | Compliance checklist (Markdown, printable) |
| `level-result-{timestamp}.json` | Level result details (JSON) |
| `statistics.json` | In-game statistics |
| `mock-exclusions.json` | Test conflict relationships (generated by utility script) |

### Compliance Checklist Format

The exported Markdown file contains:
- Diagnosis name
- Selected items list (drugs/consumables)
- Conflict check results (✅ Pass / ⚠️ Warning / 🚫 Error)
- Date timestamp
- Signature fields for countersigning (Pharmacy / Medical Insurance / Department Head)

## Quick Start

### 3 Steps to Get Started

**Step 1**: Start the game
```bash
npm start
```

**Step 2**: Select "New Game" → Choose difficulty (recommend starting with "Easy")

**Step 3**: Based on diagnosis and available components, select drugs/consumables that "can be used together with the regimen," click "Confirm" to score

### Controls

- **Arrow keys/Numbers**: Menu navigation
- **Space/Enter**: Confirm selection
- **H**: Get hint (point deduction)
- **Q**: Give up current level

## Disclaimer

All sample data (including drugs, diagnoses, and conflict rules) are simulated data, used for gamified training purposes only.

**This project does not replace real prescription review systems, nor does it constitute any medical advice.** For actual drug use and prescription review, please follow hospital regulations and relevant laws.
