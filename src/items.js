import { ELEMENTS, MAX_LEVEL } from "./data.js?v=hero-merge-v1";

export const ITEM_LINES = [
  {
    "id": "item_01",
    "family": "element_grant",
    "tags": [
      "element",
      "identity",
      "grantElement",
      "fire"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "owner",
    "effect": {
      "type": "grantElement",
      "element": "fire"
    },
    "scaling": {
      "type": "table",
      "values": [
        1,
        2,
        3,
        3,
        3
      ],
      "unlocks": {
        "4": {
          "add": "applyStatus",
          "status": "burn",
          "chance": 0.25
        },
        "5": {
          "add": "improveStatus",
          "status": "burn",
          "chance": 0.45
        }
      }
    },
    "nameKey": "item.item_01.name",
    "descKey": "item.item_01.desc",
    "iconId": "item_01"
  },
  {
    "id": "item_02",
    "family": "element_grant",
    "tags": [
      "element",
      "identity",
      "grantElement",
      "water"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "owner",
    "effect": {
      "type": "grantElement",
      "element": "water"
    },
    "scaling": {
      "type": "table",
      "values": [
        1,
        2,
        3,
        3,
        3
      ],
      "unlocks": {
        "4": {
          "add": "applyStatus",
          "status": "freeze",
          "chance": 0.25
        },
        "5": {
          "add": "improveStatus",
          "status": "freeze",
          "chance": 0.45
        }
      }
    },
    "nameKey": "item.item_02.name",
    "descKey": "item.item_02.desc",
    "iconId": "item_02"
  },
  {
    "id": "item_03",
    "family": "element_grant",
    "tags": [
      "element",
      "identity",
      "grantElement",
      "earth"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "owner",
    "effect": {
      "type": "grantElement",
      "element": "earth"
    },
    "scaling": {
      "type": "table",
      "values": [
        1,
        2,
        3,
        3,
        3
      ],
      "unlocks": {
        "4": {
          "add": "applyStatus",
          "status": "stone",
          "chance": 0.25
        },
        "5": {
          "add": "improveStatus",
          "status": "stone",
          "chance": 0.45
        }
      }
    },
    "nameKey": "item.item_03.name",
    "descKey": "item.item_03.desc",
    "iconId": "item_03"
  },
  {
    "id": "item_04",
    "family": "element_grant",
    "tags": [
      "element",
      "identity",
      "grantElement",
      "air"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "owner",
    "effect": {
      "type": "grantElement",
      "element": "air"
    },
    "scaling": {
      "type": "table",
      "values": [
        1,
        2,
        3,
        3,
        3
      ],
      "unlocks": {
        "4": {
          "add": "applyStatus",
          "status": "shock",
          "chance": 0.25
        },
        "5": {
          "add": "improveStatus",
          "status": "shock",
          "chance": 0.45
        }
      }
    },
    "nameKey": "item.item_04.name",
    "descKey": "item.item_04.desc",
    "iconId": "item_04"
  },
  {
    "id": "item_05",
    "family": "stat_boost",
    "tags": [
      "stat",
      "status",
      "payoff",
      "fire",
      "statModifier",
      "burn"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "enemyHasStatus",
      "status": "burn"
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "damage",
      "operation": "multiply",
      "value": 0.12
    },
    "scaling": {
      "type": "table",
      "values": [
        0.12,
        0.214,
        0.338,
        0.49,
        0.67
      ]
    },
    "nameKey": "item.item_05.name",
    "descKey": "item.item_05.desc",
    "iconId": "item_05"
  },
  {
    "id": "item_09",
    "family": "stat_boost",
    "tags": [
      "stat",
      "element",
      "self_synergy",
      "fire",
      "statModifier"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "ownerHasElement",
      "element": "fire"
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "damage",
      "operation": "multiply",
      "value": 0.12
    },
    "scaling": {
      "type": "table",
      "values": [
        0.12,
        0.214,
        0.338,
        0.49,
        0.67
      ]
    },
    "nameKey": "item.item_09.name",
    "descKey": "item.item_09.desc",
    "iconId": "item_09"
  },
  {
    "id": "item_13",
    "family": "stat_boost",
    "tags": [
      "stat",
      "element",
      "team",
      "support",
      "fire",
      "statModifier"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "teamHasElement",
      "element": "fire"
    },
    "target": "allHeroes",
    "effect": {
      "type": "statModifier",
      "stat": "damage",
      "operation": "multiply",
      "value": 0.08
    },
    "scaling": {
      "type": "table",
      "values": [
        0.08,
        0.174,
        0.298,
        0.45,
        0.63
      ]
    },
    "nameKey": "item.item_13.name",
    "descKey": "item.item_13.desc",
    "iconId": "item_13"
  },
  {
    "id": "item_34",
    "family": "gold_bonus",
    "tags": [
      "economy",
      "gold",
      "mark",
      "payoff",
      "goldBonus",
      "markReward",
      "burn",
      "crit"
    ],
    "trigger": {
      "type": "onCrit",
      "chance": 0.35
    },
    "condition": {
      "type": "enemyHasStatus",
      "status": "burn"
    },
    "target": "economy",
    "effect": {
      "type": "goldBonus",
      "mode": "markReward",
      "value": 0.22
    },
    "scaling": {
      "type": "phi",
      "base": 0.22,
      "values": [
        0.22,
        0.356,
        0.576,
        0.932,
        1.508
      ]
    },
    "nameKey": "item.item_34.name",
    "descKey": "item.item_34.desc",
    "iconId": "item_34"
  },
  {
    "id": "item_06",
    "family": "stat_boost",
    "tags": [
      "stat",
      "status",
      "payoff",
      "water",
      "statModifier",
      "freeze",
      "speed"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "enemyHasStatus",
      "status": "freeze"
    },
    "target": "allHeroes",
    "effect": {
      "type": "statModifier",
      "stat": "attackSpeed",
      "operation": "multiply",
      "value": 0.08
    },
    "scaling": {
      "type": "table",
      "values": [
        0.08,
        0.174,
        0.298,
        0.45,
        0.63
      ]
    },
    "nameKey": "item.item_06.name",
    "descKey": "item.item_06.desc",
    "iconId": "item_06"
  },
  {
    "id": "item_10",
    "family": "stat_boost",
    "tags": [
      "stat",
      "element",
      "self_synergy",
      "water",
      "statModifier",
      "crit"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "ownerHasElement",
      "element": "water"
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "critChance",
      "operation": "multiply",
      "value": 0.06
    },
    "scaling": {
      "type": "table",
      "values": [
        0.06,
        0.154,
        0.278,
        0.43,
        0.61
      ]
    },
    "nameKey": "item.item_10.name",
    "descKey": "item.item_10.desc",
    "iconId": "item_10"
  },
  {
    "id": "item_14",
    "family": "stat_boost",
    "tags": [
      "stat",
      "element",
      "team",
      "support",
      "water",
      "statModifier",
      "speed"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "teamHasElement",
      "element": "water"
    },
    "target": "allHeroes",
    "effect": {
      "type": "statModifier",
      "stat": "attackSpeed",
      "operation": "multiply",
      "value": 0.06
    },
    "scaling": {
      "type": "table",
      "values": [
        0.06,
        0.154,
        0.278,
        0.43,
        0.61
      ]
    },
    "nameKey": "item.item_14.name",
    "descKey": "item.item_14.desc",
    "iconId": "item_14"
  },
  {
    "id": "item_32",
    "family": "direct_damage",
    "tags": [
      "combat",
      "damage",
      "status",
      "freeze",
      "payoff"
    ],
    "trigger": {
      "type": "onAttack",
      "chance": 0.25
    },
    "condition": {
      "type": "enemyHasStatus",
      "status": "freeze"
    },
    "target": "enemy",
    "effect": {
      "type": "damage",
      "valueProfile": "sourceDamage",
      "value": 1.5
    },
    "scaling": {
      "type": "phi",
      "base": 1.5,
      "values": [
        1.5,
        2.427,
        3.927,
        6.354,
        10.281
      ]
    },
    "nameKey": "item.item_32.name",
    "descKey": "item.item_32.desc",
    "iconId": "item_32"
  },
  {
    "id": "item_07",
    "family": "stat_boost",
    "tags": [
      "stat",
      "status",
      "payoff",
      "earth",
      "statModifier",
      "stone",
      "crit"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "enemyHasStatus",
      "status": "stone"
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "critChance",
      "operation": "multiply",
      "value": 0.07
    },
    "scaling": {
      "type": "table",
      "values": [
        0.07,
        0.164,
        0.288,
        0.44,
        0.62
      ]
    },
    "nameKey": "item.item_07.name",
    "descKey": "item.item_07.desc",
    "iconId": "item_07"
  },
  {
    "id": "item_11",
    "family": "stat_boost",
    "tags": [
      "stat",
      "element",
      "self_synergy",
      "earth",
      "statModifier",
      "speed"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "ownerHasElement",
      "element": "earth"
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "attackSpeed",
      "operation": "multiply",
      "value": 0.08
    },
    "scaling": {
      "type": "table",
      "values": [
        0.08,
        0.174,
        0.298,
        0.45,
        0.63
      ]
    },
    "nameKey": "item.item_11.name",
    "descKey": "item.item_11.desc",
    "iconId": "item_11"
  },
  {
    "id": "item_15",
    "family": "stat_boost",
    "tags": [
      "stat",
      "element",
      "team",
      "support",
      "earth",
      "statModifier",
      "crit"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "teamHasElement",
      "element": "earth"
    },
    "target": "allHeroes",
    "effect": {
      "type": "statModifier",
      "stat": "critChance",
      "operation": "multiply",
      "value": 0.04
    },
    "scaling": {
      "type": "table",
      "values": [
        0.04,
        0.134,
        0.258,
        0.41,
        0.59
      ]
    },
    "nameKey": "item.item_15.name",
    "descKey": "item.item_15.desc",
    "iconId": "item_15"
  },
  {
    "id": "item_08",
    "family": "stat_boost",
    "tags": [
      "stat",
      "status",
      "payoff",
      "air",
      "statModifier",
      "shock",
      "crit"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "enemyHasStatus",
      "status": "shock"
    },
    "target": "allHeroes",
    "effect": {
      "type": "statModifier",
      "stat": "critDamage",
      "operation": "multiply",
      "value": 0.16
    },
    "scaling": {
      "type": "table",
      "values": [
        0.16,
        0.254,
        0.378,
        0.53,
        0.71
      ]
    },
    "nameKey": "item.item_08.name",
    "descKey": "item.item_08.desc",
    "iconId": "item_08"
  },
  {
    "id": "item_12",
    "family": "stat_boost",
    "tags": [
      "stat",
      "element",
      "self_synergy",
      "air",
      "statModifier",
      "crit"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "ownerHasElement",
      "element": "air"
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "critDamage",
      "operation": "multiply",
      "value": 0.16
    },
    "scaling": {
      "type": "table",
      "values": [
        0.16,
        0.254,
        0.378,
        0.53,
        0.71
      ]
    },
    "nameKey": "item.item_12.name",
    "descKey": "item.item_12.desc",
    "iconId": "item_12"
  },
  {
    "id": "item_16",
    "family": "stat_boost",
    "tags": [
      "stat",
      "element",
      "team",
      "support",
      "air",
      "statModifier"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "teamHasElement",
      "element": "air"
    },
    "target": "allHeroes",
    "effect": {
      "type": "statModifier",
      "stat": "bossDamage",
      "operation": "multiply",
      "value": 0.1
    },
    "scaling": {
      "type": "table",
      "values": [
        0.1,
        0.194,
        0.318,
        0.47,
        0.65
      ]
    },
    "nameKey": "item.item_16.name",
    "descKey": "item.item_16.desc",
    "iconId": "item_16"
  },
  {
    "id": "item_27",
    "family": "team_click",
    "tags": [
      "click",
      "team",
      "combat",
      "autoAttack"
    ],
    "trigger": {
      "type": "onClick",
      "chance": 0.2
    },
    "condition": {
      "type": "none"
    },
    "target": "allHeroes",
    "effect": {
      "type": "forceAttack",
      "attack": "auto",
      "value": 1
    },
    "scaling": {
      "type": "table",
      "values": [
        0.2,
        0.28,
        0.38,
        0.5,
        0.65
      ]
    },
    "nameKey": "item.item_27.name",
    "descKey": "item.item_27.desc",
    "iconId": "item_27"
  },
  {
    "id": "item_17",
    "family": "stat_boost",
    "tags": [
      "stat",
      "crit",
      "statModifier"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "critChance",
      "operation": "multiply",
      "value": 0.06
    },
    "scaling": {
      "type": "table",
      "values": [
        0.06,
        0.154,
        0.278,
        0.43,
        0.61
      ]
    },
    "nameKey": "item.item_17.name",
    "descKey": "item.item_17.desc",
    "iconId": "item_17"
  },
  {
    "id": "item_18",
    "family": "stat_boost",
    "tags": [
      "stat",
      "crit",
      "statModifier"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "critDamage",
      "operation": "multiply",
      "value": 0.18
    },
    "scaling": {
      "type": "table",
      "values": [
        0.18,
        0.274,
        0.398,
        0.55,
        0.73
      ]
    },
    "nameKey": "item.item_18.name",
    "descKey": "item.item_18.desc",
    "iconId": "item_18"
  },
  {
    "id": "item_19",
    "family": "extra_hit",
    "tags": [
      "combat",
      "proc",
      "crit",
      "payoff",
      "extraHit"
    ],
    "trigger": {
      "type": "onCrit",
      "chance": 0.35
    },
    "condition": {
      "type": "none"
    },
    "target": "enemy",
    "effect": {
      "type": "extraHit",
      "value": 0.7
    },
    "scaling": {
      "type": "phi",
      "base": 0.7,
      "values": [
        0.7,
        1.133,
        1.833,
        2.965,
        4.797
      ]
    },
    "nameKey": "item.item_19.name",
    "descKey": "item.item_19.desc",
    "iconId": "item_19"
  },
  {
    "id": "item_20",
    "family": "direct_damage",
    "tags": [
      "combat",
      "damage",
      "crit",
      "rhythm"
    ],
    "trigger": {
      "type": "onCrit",
      "chance": 1,
      "counter": {
        "add": 1,
        "threshold": 5,
        "consume": true
      }
    },
    "condition": {
      "type": "none"
    },
    "target": "enemy",
    "effect": {
      "type": "damage",
      "valueProfile": "bigPayoff",
      "value": 2.2
    },
    "scaling": {
      "type": "phi",
      "base": 2.2,
      "values": [
        2.2,
        3.56,
        5.759,
        9.319,
        15.078
      ]
    },
    "nameKey": "item.item_20.name",
    "descKey": "item.item_20.desc",
    "iconId": "item_20"
  },
  {
    "id": "item_24",
    "family": "stacking",
    "tags": [
      "combat",
      "stack",
      "crit",
      "stackingStat",
      "critDamage"
    ],
    "trigger": {
      "type": "onCrit",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "owner",
    "effect": {
      "type": "stackingStat",
      "stat": "critDamage",
      "stackGain": "onTrigger",
      "valuePerStack": 0.012,
      "maxStacks": 20
    },
    "scaling": {
      "type": "table",
      "values": [
        0.012,
        0.018,
        0.026,
        0.036,
        0.048
      ]
    },
    "nameKey": "item.item_24.name",
    "descKey": "item.item_24.desc",
    "iconId": "item_24"
  },
  {
    "id": "item_21",
    "family": "stat_boost",
    "tags": [
      "stat",
      "speed",
      "statModifier"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "attackSpeed",
      "operation": "multiply",
      "value": 0.1
    },
    "scaling": {
      "type": "table",
      "values": [
        0.1,
        0.194,
        0.318,
        0.47,
        0.65
      ]
    },
    "nameKey": "item.item_21.name",
    "descKey": "item.item_21.desc",
    "iconId": "item_21"
  },
  {
    "id": "item_22",
    "family": "direct_damage",
    "tags": [
      "combat",
      "damage",
      "rhythm"
    ],
    "trigger": {
      "type": "onAttack",
      "chance": 1,
      "counter": {
        "add": 1,
        "threshold": 5,
        "consume": true
      }
    },
    "condition": {
      "type": "none"
    },
    "target": "enemy",
    "effect": {
      "type": "damage",
      "valueProfile": "sourceDamage",
      "value": 0.8
    },
    "scaling": {
      "type": "phi",
      "base": 0.8,
      "values": [
        0.8,
        1.294,
        2.094,
        3.389,
        5.483
      ]
    },
    "nameKey": "item.item_22.name",
    "descKey": "item.item_22.desc",
    "iconId": "item_22"
  },
  {
    "id": "item_23",
    "family": "stacking",
    "tags": [
      "combat",
      "stack",
      "speed",
      "stackingStat"
    ],
    "trigger": {
      "type": "onAttack",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "owner",
    "effect": {
      "type": "stackingStat",
      "stat": "attackSpeed",
      "stackGain": "onTrigger",
      "valuePerStack": 0.005,
      "maxStacks": 30
    },
    "scaling": {
      "type": "table",
      "values": [
        0.005,
        0.009,
        0.013,
        0.019,
        0.026
      ]
    },
    "nameKey": "item.item_23.name",
    "descKey": "item.item_23.desc",
    "iconId": "item_23"
  },
  {
    "id": "item_25",
    "family": "extra_hit",
    "tags": [
      "combat",
      "proc",
      "extraHit"
    ],
    "trigger": {
      "type": "onAttack",
      "chance": 0.25
    },
    "condition": {
      "type": "none"
    },
    "target": "enemy",
    "effect": {
      "type": "extraHit",
      "value": 0.55
    },
    "scaling": {
      "type": "phi",
      "base": 0.55,
      "values": [
        0.55,
        0.89,
        1.44,
        2.33,
        3.769
      ]
    },
    "nameKey": "item.item_25.name",
    "descKey": "item.item_25.desc",
    "iconId": "item_25"
  },
  {
    "id": "item_26",
    "family": "shrapnel",
    "tags": [
      "combat",
      "multi_hit",
      "proc",
      "multiHit"
    ],
    "trigger": {
      "type": "onAttack",
      "chance": 0.2
    },
    "condition": {
      "type": "none"
    },
    "target": "enemy",
    "effect": {
      "type": "multiHit",
      "hits": 3,
      "valueProfile": "smallHit",
      "value": 0.15
    },
    "scaling": {
      "type": "phi",
      "base": 0.15,
      "values": [
        0.15,
        0.243,
        0.393,
        0.635,
        1.028
      ]
    },
    "nameKey": "item.item_26.name",
    "descKey": "item.item_26.desc",
    "iconId": "item_26"
  },
  {
    "id": "item_28",
    "family": "proc_charge",
    "tags": [
      "charge",
      "proc",
      "adjacent",
      "relay",
      "damage"
    ],
    "trigger": {
      "type": "onItemProc",
      "source": "adjacent",
      "chance": 1,
      "counter": {
        "add": 1,
        "threshold": 4,
        "consume": true
      }
    },
    "condition": {
      "type": "none"
    },
    "target": "enemy",
    "effect": {
      "type": "damage",
      "valueProfile": "sourceDamage",
      "value": 0.65
    },
    "scaling": {
      "type": "phi",
      "base": 0.65,
      "values": [
        0.65,
        1.052,
        1.702,
        2.753,
        4.455
      ]
    },
    "nameKey": "item.item_28.name",
    "descKey": "item.item_28.desc",
    "iconId": "item_28"
  },
  {
    "id": "item_31",
    "family": "direct_damage",
    "tags": [
      "combat",
      "damage",
      "boss",
      "proc"
    ],
    "trigger": {
      "type": "onAttack",
      "chance": 0.25
    },
    "condition": {
      "type": "isBoss",
      "value": true
    },
    "target": "enemy",
    "effect": {
      "type": "damage",
      "valueProfile": "sourceDamage",
      "value": 2
    },
    "scaling": {
      "type": "phi",
      "base": 2,
      "values": [
        2,
        3.236,
        5.236,
        8.472,
        13.708
      ]
    },
    "nameKey": "item.item_31.name",
    "descKey": "item.item_31.desc",
    "iconId": "item_31"
  },
  {
    "id": "item_33",
    "family": "gold_bonus",
    "tags": [
      "economy",
      "gold",
      "click",
      "goldBonus",
      "perClick"
    ],
    "trigger": {
      "type": "onClick",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "economy",
    "effect": {
      "type": "goldBonus",
      "mode": "perClick",
      "value": 1
    },
    "scaling": {
      "type": "table",
      "values": [
        1,
        2,
        3,
        4,
        5
      ]
    },
    "nameKey": "item.item_33.name",
    "descKey": "item.item_33.desc",
    "iconId": "item_33"
  },
  {
    "id": "item_35",
    "family": "gold_bonus",
    "tags": [
      "economy",
      "gold",
      "stack",
      "goldBonus",
      "stackToReward"
    ],
    "trigger": {
      "type": "onAttack",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "economy",
    "effect": {
      "type": "goldBonus",
      "mode": "stackToReward",
      "stackGain": "onTrigger",
      "valuePerStack": 0.03,
      "maxStacks": 15
    },
    "scaling": {
      "type": "table",
      "values": [
        0.03,
        0.042,
        0.057,
        0.076,
        0.099
      ]
    },
    "nameKey": "item.item_35.name",
    "descKey": "item.item_35.desc",
    "iconId": "item_35"
  },
  {
    "id": "item_36",
    "family": "gold_bonus",
    "tags": [
      "economy",
      "gold",
      "boss",
      "payoff",
      "goldBonus",
      "markReward"
    ],
    "trigger": {
      "type": "onAttack",
      "chance": 0.4
    },
    "condition": {
      "type": "isBoss",
      "value": true
    },
    "target": "economy",
    "effect": {
      "type": "goldBonus",
      "mode": "markReward",
      "value": 0.3
    },
    "scaling": {
      "type": "phi",
      "base": 0.3,
      "values": [
        0.3,
        0.485,
        0.785,
        1.271,
        2.056
      ]
    },
    "nameKey": "item.item_36.name",
    "descKey": "item.item_36.desc",
    "iconId": "item_36"
  },
  {
    "id": "item_37",
    "family": "stat_boost",
    "tags": [
      "combat",
      "damage",
      "statModifier"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "damage",
      "operation": "multiply",
      "value": 0.12
    },
    "scaling": {
      "type": "table",
      "values": [
        0.12,
        0.214,
        0.338,
        0.49,
        0.67
      ]
    },
    "nameKey": "item.item_37.name",
    "descKey": "item.item_37.desc",
    "iconId": "item_37"
  },
  {
    "id": "item_38",
    "family": "stat_boost",
    "tags": [
      "combat",
      "speed",
      "statModifier"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "none"
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "attackSpeed",
      "operation": "multiply",
      "value": 0.08
    },
    "scaling": {
      "type": "table",
      "values": [
        0.08,
        0.174,
        0.298,
        0.45,
        0.63
      ]
    },
    "nameKey": "item.item_38.name",
    "descKey": "item.item_38.desc",
    "iconId": "item_38"
  },
  {
    "id": "item_39",
    "family": "tag_synergy",
    "tags": [
      "category",
      "support",
      "statModifier",
      "proc",
      "crit"
    ],
    "trigger": {
      "type": "always",
      "chance": 1
    },
    "condition": {
      "type": "sameTagCount",
      "tag": "proc",
      "min": 2
    },
    "target": "owner",
    "effect": {
      "type": "statModifier",
      "stat": "critChance",
      "operation": "multiply",
      "value": 0.05,
      "per": "sameTagItem"
    },
    "scaling": {
      "type": "table",
      "values": [
        0.05,
        0.144,
        0.268,
        0.42,
        0.6
      ]
    },
    "nameKey": "item.item_39.name",
    "descKey": "item.item_39.desc",
    "iconId": "item_39"
  },
  {
    "id": "set_a_41",
    "family": "extra_hit",
    "tags": [
      "combo",
      "set_direct_chain",
      "direct_combo",
      "step_1",
      "extraHit",
      "double_hit"
    ],
    "trigger": {
      "type": "onAttack",
      "chance": 0.25
    },
    "condition": {
      "type": "none"
    },
    "target": "enemy",
    "effect": {
      "type": "extraHit",
      "value": 1
    },
    "scaling": {
      "type": "phi",
      "base": 1,
      "values": [
        1,
        1.618,
        2.618,
        4.236,
        6.854
      ]
    },
    "nameKey": "item.set_a_41.name",
    "descKey": "item.set_a_41.desc",
    "iconId": "set_a_41"
  },
  {
    "id": "set_a_42",
    "family": "direct_damage",
    "tags": [
      "combo",
      "set_direct_chain",
      "direct_combo",
      "step_2",
      "damage",
      "heavy_hit"
    ],
    "trigger": {
      "type": "onItemProc",
      "source": "set_a_41",
      "chance": 0.35
    },
    "condition": {
      "type": "none"
    },
    "target": "enemy",
    "effect": {
      "type": "damage",
      "valueProfile": "bigPayoff",
      "value": 3
    },
    "scaling": {
      "type": "phi",
      "base": 3,
      "values": [
        3,
        4.854,
        7.854,
        12.707,
        20.561
      ]
    },
    "nameKey": "item.set_a_42.name",
    "descKey": "item.set_a_42.desc",
    "iconId": "set_a_42"
  },
  {
    "id": "set_a_43",
    "family": "direct_damage",
    "tags": [
      "combo",
      "set_direct_chain",
      "direct_combo",
      "step_3",
      "damage",
      "finisher"
    ],
    "trigger": {
      "type": "onItemProc",
      "source": "set_a_42",
      "chance": 0.2
    },
    "condition": {
      "type": "none"
    },
    "target": "enemy",
    "effect": {
      "type": "damage",
      "valueProfile": "bigPayoff",
      "value": 8
    },
    "scaling": {
      "type": "phi",
      "base": 8,
      "values": [
        8,
        12.944,
        20.944,
        33.888,
        54.833
      ]
    },
    "nameKey": "item.set_a_43.name",
    "descKey": "item.set_a_43.desc",
    "iconId": "set_a_43"
  },
  {
    "id": "set_b_44",
    "family": "direct_damage",
    "tags": [
      "combo",
      "set_element_chain",
      "element_combo",
      "step_1",
      "damage",
      "double_damage",
      "element"
    ],
    "trigger": {
      "type": "onAttack",
      "chance": 0.25
    },
    "condition": {
      "type": "ownerHasElement",
      "element": "any"
    },
    "target": "enemy",
    "effect": {
      "type": "damage",
      "valueProfile": "sourceDamage",
      "value": 1
    },
    "scaling": {
      "type": "phi",
      "base": 1,
      "values": [
        1,
        1.618,
        2.618,
        4.236,
        6.854
      ]
    },
    "nameKey": "item.set_b_44.name",
    "descKey": "item.set_b_44.desc",
    "iconId": "set_b_44"
  },
  {
    "id": "set_b_45",
    "family": "direct_damage",
    "tags": [
      "combo",
      "set_element_chain",
      "element_combo",
      "step_2",
      "damage",
      "heavy_hit"
    ],
    "trigger": {
      "type": "onItemProc",
      "source": "set_b_44",
      "chance": 0.35
    },
    "condition": {
      "type": "none"
    },
    "target": "enemy",
    "effect": {
      "type": "damage",
      "valueProfile": "bigPayoff",
      "value": 3
    },
    "scaling": {
      "type": "phi",
      "base": 3,
      "values": [
        3,
        4.854,
        7.854,
        12.707,
        20.561
      ]
    },
    "nameKey": "item.set_b_45.name",
    "descKey": "item.set_b_45.desc",
    "iconId": "set_b_45"
  },
  {
    "id": "set_b_46",
    "family": "direct_damage",
    "tags": [
      "combo",
      "set_element_chain",
      "element_combo",
      "step_3",
      "damage",
      "dot",
      "element"
    ],
    "trigger": {
      "type": "onItemProc",
      "source": "set_b_45",
      "chance": 0.25
    },
    "condition": {
      "type": "none"
    },
    "target": "enemy",
    "effect": {
      "type": "damage",
      "valueProfile": "dotTotal",
      "delivery": "damageOverTime",
      "elementSource": "owner",
      "value": 8
    },
    "scaling": {
      "type": "phi",
      "base": 8,
      "values": [
        8,
        12.944,
        20.944,
        33.888,
        54.833
      ]
    },
    "nameKey": "item.set_b_46.name",
    "descKey": "item.set_b_46.desc",
    "iconId": "set_b_46"
  }
];

export const ITEM_LOOT_META = {
  item_01: { role: "source", phase: "early", prerequisites: [], supports: ["fire", "element"], setId: null, setStep: null, immediateValue: 2 },
  item_02: { role: "source", phase: "early", prerequisites: [], supports: ["water", "element"], setId: null, setStep: null, immediateValue: 2 },
  item_03: { role: "source", phase: "early", prerequisites: [], supports: ["earth", "element"], setId: null, setStep: null, immediateValue: 2 },
  item_04: { role: "source", phase: "early", prerequisites: [], supports: ["air", "element"], setId: null, setStep: null, immediateValue: 2 },
  item_05: { role: "payoff", phase: "mid", prerequisites: ["burn_source"], supports: ["fire", "burn", "damage"], setId: null, setStep: null, immediateValue: 0 },
  item_06: { role: "payoff", phase: "mid", prerequisites: ["freeze_source"], supports: ["water", "freeze", "speed"], setId: null, setStep: null, immediateValue: 0 },
  item_07: { role: "payoff", phase: "mid", prerequisites: ["stone_source"], supports: ["earth", "stone", "crit"], setId: null, setStep: null, immediateValue: 0 },
  item_08: { role: "payoff", phase: "mid", prerequisites: ["shock_source"], supports: ["air", "shock", "crit"], setId: null, setStep: null, immediateValue: 0 },
  item_09: { role: "bridge", phase: "mid", prerequisites: ["element_source"], supports: ["fire", "damage"], setId: null, setStep: null, immediateValue: 1 },
  item_10: { role: "bridge", phase: "mid", prerequisites: ["element_source"], supports: ["water", "crit"], setId: null, setStep: null, immediateValue: 1 },
  item_11: { role: "bridge", phase: "mid", prerequisites: ["element_source"], supports: ["earth", "speed"], setId: null, setStep: null, immediateValue: 1 },
  item_12: { role: "bridge", phase: "mid", prerequisites: ["element_source"], supports: ["air", "crit"], setId: null, setStep: null, immediateValue: 1 },
  item_13: { role: "bridge", phase: "mid", prerequisites: ["element_source"], supports: ["fire", "team", "damage"], setId: null, setStep: null, immediateValue: 1 },
  item_14: { role: "bridge", phase: "mid", prerequisites: ["element_source"], supports: ["water", "team", "speed"], setId: null, setStep: null, immediateValue: 1 },
  item_15: { role: "bridge", phase: "mid", prerequisites: ["element_source"], supports: ["earth", "team", "crit"], setId: null, setStep: null, immediateValue: 1 },
  item_16: { role: "bridge", phase: "mid", prerequisites: ["element_source"], supports: ["air", "team", "boss"], setId: null, setStep: null, immediateValue: 1 },
  item_17: { role: "foundation", phase: "early", prerequisites: [], supports: ["crit"], setId: null, setStep: null, immediateValue: 2 },
  item_18: { role: "foundation", phase: "early", prerequisites: [], supports: ["crit"], setId: null, setStep: null, immediateValue: 2 },
  item_19: { role: "bridge", phase: "early", prerequisites: ["crit_source"], supports: ["crit", "proc", "damage"], setId: null, setStep: null, immediateValue: 1 },
  item_20: { role: "payoff", phase: "mid", prerequisites: ["crit_source"], supports: ["crit", "damage"], setId: null, setStep: null, immediateValue: 0 },
  item_21: { role: "foundation", phase: "early", prerequisites: [], supports: ["speed"], setId: null, setStep: null, immediateValue: 2 },
  item_22: { role: "foundation", phase: "early", prerequisites: [], supports: ["damage"], setId: null, setStep: null, immediateValue: 2 },
  item_23: { role: "bridge", phase: "early", prerequisites: [], supports: ["stack", "speed"], setId: null, setStep: null, immediateValue: 1 },
  item_24: { role: "bridge", phase: "mid", prerequisites: ["crit_source"], supports: ["crit", "stack"], setId: null, setStep: null, immediateValue: 1 },
  item_25: { role: "foundation", phase: "early", prerequisites: [], supports: ["proc", "damage"], setId: null, setStep: null, immediateValue: 2 },
  item_26: { role: "foundation", phase: "early", prerequisites: [], supports: ["proc", "damage"], setId: null, setStep: null, immediateValue: 2 },
  item_27: { role: "wildcard", phase: "early", prerequisites: [], supports: ["click", "team"], setId: null, setStep: null, immediateValue: 1 },
  item_28: { role: "bridge", phase: "mid", prerequisites: ["proc_source"], supports: ["proc", "damage"], setId: null, setStep: null, immediateValue: 0 },
  item_31: { role: "payoff", phase: "mid", prerequisites: [], supports: ["boss", "damage"], setId: null, setStep: null, immediateValue: 1 },
  item_32: { role: "payoff", phase: "mid", prerequisites: ["freeze_source"], supports: ["water", "freeze", "damage"], setId: null, setStep: null, immediateValue: 0 },
  item_33: { role: "foundation", phase: "early", prerequisites: [], supports: ["gold", "click"], setId: null, setStep: null, immediateValue: 2 },
  item_34: { role: "payoff", phase: "mid", prerequisites: ["burn_source", "crit_source"], supports: ["fire", "burn", "crit", "gold"], setId: null, setStep: null, immediateValue: 0 },
  item_35: { role: "bridge", phase: "mid", prerequisites: [], supports: ["gold", "stack"], setId: null, setStep: null, immediateValue: 1 },
  item_36: { role: "payoff", phase: "mid", prerequisites: [], supports: ["boss", "gold"], setId: null, setStep: null, immediateValue: 1 },
  item_37: { role: "foundation", phase: "early", prerequisites: [], supports: ["damage"], setId: null, setStep: null, immediateValue: 2 },
  item_38: { role: "foundation", phase: "early", prerequisites: [], supports: ["speed"], setId: null, setStep: null, immediateValue: 0, retired: true },
  item_39: { role: "payoff", phase: "mid", prerequisites: ["proc_source"], supports: ["proc", "crit"], setId: null, setStep: null, immediateValue: 0 },
  set_a_41: { role: "source", phase: "early", prerequisites: [], supports: ["proc", "damage"], setId: "set_direct_chain", setStep: 1, immediateValue: 1 },
  set_a_42: { role: "bridge", phase: "mid", prerequisites: ["set_direct_chain_step_1"], supports: ["proc", "damage"], setId: "set_direct_chain", setStep: 2, immediateValue: 0 },
  set_a_43: { role: "finisher", phase: "late", prerequisites: ["set_direct_chain_step_2"], supports: ["proc", "damage"], setId: "set_direct_chain", setStep: 3, immediateValue: 0 },
  set_b_44: { role: "source", phase: "mid", prerequisites: ["element_source"], supports: ["element", "damage"], setId: "set_element_chain", setStep: 1, immediateValue: 1 },
  set_b_45: { role: "bridge", phase: "mid", prerequisites: ["set_element_chain_step_1"], supports: ["element", "damage"], setId: "set_element_chain", setStep: 2, immediateValue: 0 },
  set_b_46: { role: "finisher", phase: "late", prerequisites: ["set_element_chain_step_2"], supports: ["element", "dot", "damage"], setId: "set_element_chain", setStep: 3, immediateValue: 0 },
};

ITEM_LINES.forEach((item) => {
  item.lootMeta = ITEM_LOOT_META[item.id] || {
    role: "wildcard",
    phase: "early",
    prerequisites: [],
    supports: item.tags || [],
    setId: null,
    setStep: null,
    immediateValue: 1,
  };
});

export const ITEMS = Object.fromEntries(ITEM_LINES.map((item) => [item.id, item]));
export const ITEM_ICON_FRAMES = {
  "item_01": {
    "x": 0,
    "y": 0,
    "w": 179,
    "h": 179
  },
  "item_02": {
    "x": 179,
    "y": 0,
    "w": 179,
    "h": 179
  },
  "item_03": {
    "x": 358,
    "y": 0,
    "w": 179,
    "h": 179
  },
  "item_04": {
    "x": 537,
    "y": 0,
    "w": 179,
    "h": 179
  },
  "item_05": {
    "x": 716,
    "y": 0,
    "w": 179,
    "h": 179
  },
  "item_09": {
    "x": 895,
    "y": 0,
    "w": 179,
    "h": 179
  },
  "item_13": {
    "x": 1074,
    "y": 0,
    "w": 179,
    "h": 179
  },
  "item_34": {
    "x": 0,
    "y": 179,
    "w": 179,
    "h": 179
  },
  "item_06": {
    "x": 179,
    "y": 179,
    "w": 179,
    "h": 179
  },
  "item_10": {
    "x": 358,
    "y": 179,
    "w": 179,
    "h": 179
  },
  "item_14": {
    "x": 537,
    "y": 179,
    "w": 179,
    "h": 179
  },
  "item_32": {
    "x": 716,
    "y": 179,
    "w": 179,
    "h": 179
  },
  "item_07": {
    "x": 895,
    "y": 179,
    "w": 179,
    "h": 179
  },
  "item_11": {
    "x": 1074,
    "y": 179,
    "w": 179,
    "h": 179
  },
  "item_15": {
    "x": 0,
    "y": 358,
    "w": 179,
    "h": 179
  },
  "item_08": {
    "x": 179,
    "y": 358,
    "w": 179,
    "h": 179
  },
  "item_12": {
    "x": 358,
    "y": 358,
    "w": 179,
    "h": 179
  },
  "item_16": {
    "x": 537,
    "y": 358,
    "w": 179,
    "h": 179
  },
  "item_27": {
    "x": 716,
    "y": 358,
    "w": 179,
    "h": 179
  },
  "item_17": {
    "x": 895,
    "y": 358,
    "w": 179,
    "h": 179
  },
  "item_18": {
    "x": 1074,
    "y": 358,
    "w": 179,
    "h": 179
  },
  "item_19": {
    "x": 0,
    "y": 537,
    "w": 179,
    "h": 179
  },
  "item_20": {
    "x": 179,
    "y": 537,
    "w": 179,
    "h": 179
  },
  "item_24": {
    "x": 358,
    "y": 537,
    "w": 179,
    "h": 179
  },
  "item_21": {
    "x": 537,
    "y": 537,
    "w": 179,
    "h": 179
  },
  "item_22": {
    "x": 716,
    "y": 537,
    "w": 179,
    "h": 179
  },
  "item_23": {
    "x": 895,
    "y": 537,
    "w": 179,
    "h": 179
  },
  "item_25": {
    "x": 1074,
    "y": 537,
    "w": 179,
    "h": 179
  },
  "item_26": {
    "x": 0,
    "y": 716,
    "w": 179,
    "h": 179
  },
  "item_28": {
    "x": 179,
    "y": 716,
    "w": 179,
    "h": 179
  },
  "item_31": {
    "x": 358,
    "y": 716,
    "w": 179,
    "h": 179
  },
  "item_33": {
    "x": 537,
    "y": 716,
    "w": 179,
    "h": 179
  },
  "item_35": {
    "x": 716,
    "y": 716,
    "w": 179,
    "h": 179
  },
  "item_36": {
    "x": 895,
    "y": 716,
    "w": 179,
    "h": 179
  },
  "item_37": {
    "x": 1074,
    "y": 716,
    "w": 179,
    "h": 179
  },
  "item_38": {
    "x": 0,
    "y": 895,
    "w": 179,
    "h": 179
  },
  "item_39": {
    "x": 179,
    "y": 895,
    "w": 179,
    "h": 179
  },
  "set_a_41": {
    "x": 358,
    "y": 895,
    "w": 179,
    "h": 179
  },
  "set_a_42": {
    "x": 537,
    "y": 895,
    "w": 179,
    "h": 179
  },
  "set_a_43": {
    "x": 716,
    "y": 895,
    "w": 179,
    "h": 179
  },
  "set_b_44": {
    "x": 895,
    "y": 895,
    "w": 179,
    "h": 179
  },
  "set_b_45": {
    "x": 1074,
    "y": 895,
    "w": 179,
    "h": 179
  },
  "set_b_46": {
    "x": 0,
    "y": 1074,
    "w": 179,
    "h": 179
  }
};

export const ITEM_CATEGORIES = {
  element: (item) => isElementItem(item),
  combat: (item) => itemTags(item).includes("combat") || itemTags(item).includes("damage"),
  economy: (item) => itemTags(item).includes("economy") || item.effect?.type === "goldBonus",
  support: (item) => item.target === "allHeroes" || itemTags(item).includes("team"),
};

const ITEM_POWER_SCALE = {
  statModifier: 2.25,
  stackingStat: 2.5,
  extraHit: 2.5,
  damage: 2.5,
  multiHit: 2.5,
  goldBonus: 2,
  procChanceModifier: 2,
};

export function isElementItem(itemOrDef) {
  const def = resolveItem(itemOrDef);
  return def?.effect?.type === "grantElement" && Boolean(ELEMENTS[def.effect.element]);
}

export function itemLevelValue(itemOrDef, level = 1) {
  const def = resolveItem(itemOrDef);
  if (!def?.scaling) return scaleItemValue(def, def?.effect?.value ?? 0);
  const safeLevel = Math.max(1, Math.min(MAX_LEVEL, Number(level) || 1));
  if (Array.isArray(def.scaling.values)) return scaleItemValue(def, def.scaling.values[safeLevel - 1] ?? def.scaling.values[0] ?? 0);
  if (def.scaling.type === "phi") {
    const value = Number((Number(def.scaling.base || def.effect?.value || 0) * Math.pow(1.618, safeLevel - 1)).toFixed(3));
    return scaleItemValue(def, value);
  }
  return scaleItemValue(def, def.scaling.base ?? def.effect?.value ?? 0);
}

function scaleItemValue(def, value) {
  const effectType = def?.effect?.type;
  if (!effectType || effectType === "grantElement") return value;
  const scaled = value * (ITEM_POWER_SCALE[effectType] || 1);
  return Number(scaled.toFixed(3));
}

export function itemTags(itemOrDef) {
  const def = resolveItem(itemOrDef);
  return Array.isArray(def?.tags) ? def.tags : [];
}

export function itemIconFrame(itemOrDef) {
  const def = resolveItem(itemOrDef);
  return def?.iconId || def?.id || null;
}

export function itemColor(itemOrDef) {
  const def = resolveItem(itemOrDef);
  if (!def) return "#f4e4a4";
  if (isElementItem(def)) return ELEMENTS[def.effect.element]?.color || "#7fe7dc";
  const tags = itemTags(def);
  if (tags.includes("economy")) return "#e4c04f";
  if (tags.includes("speed")) return "#79d4d1";
  if (tags.includes("crit")) return "#ff9b57";
  if (tags.includes("damage") || def.effect?.type === "damage" || def.effect?.type === "extraHit") return "#ff8a5c";
  if (tags.includes("team") || def.target === "allHeroes") return "#8dd5ff";
  if (tags.includes("stack")) return "#b9ed70";
  return "#f4e4a4";
}

function resolveItem(itemOrDef) {
  if (!itemOrDef) return null;
  if (itemOrDef.itemId) return ITEMS[itemOrDef.itemId] || null;
  if (itemOrDef.id && ITEMS[itemOrDef.id]) return ITEMS[itemOrDef.id];
  return itemOrDef;
}
