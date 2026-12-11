export const LESSON_SEED = [
  {
    "id": "l001",
    "title": "Uzunlik, yuza va hajm",
    "topic": "measurement",
    "level": "oson",
    "steps": [
      {
        "text": "Kubning qirrasi a. Hajm V=a^3. Sliderni suring va hajm qanday o'zgarishini kuzating.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 4,
            "b": 4,
            "c": 4
          },
          "sliders": [
            {
              "key": "a",
              "label": "qirra a",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Parallelepiped hajmi V=a·b·c. Eni va balandlikni o'zgartiring.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 5,
            "b": 3,
            "c": 4
          },
          "sliders": [
            {
              "key": "b",
              "label": "eni b",
              "min": 1,
              "max": 8,
              "step": 0.1
            },
            {
              "key": "c",
              "label": "balandlik c",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Silindr hajmi V=πr^2 h. Radius slayderi yuzani kvadratik o'zgartiradi.",
        "demo": {
          "type": "solid",
          "kind": "cylinder",
          "params": {
            "r": 2.5,
            "h": 6
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius r",
              "min": 0.5,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Konus hajmi V=(1/3)πr^2 h. Silindr bilan solishtiring.",
        "demo": {
          "type": "solid",
          "kind": "cone",
          "params": {
            "r": 3,
            "h": 6
          },
          "sliders": [
            {
              "key": "h",
              "label": "balandlik h",
              "min": 1,
              "max": 10,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Shar hajmi V=(4/3)πr^3. Radius kubik ta'sir qiladi.",
        "demo": {
          "type": "solid",
          "kind": "sphere",
          "params": {
            "r": 3
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius r",
              "min": 1,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Piramida hajmi V=(1/3)S_asos·h.",
        "demo": {
          "type": "solid",
          "kind": "pyramid",
          "params": {
            "n": 4,
            "a": 4,
            "h": 6
          },
          "sliders": [
            {
              "key": "h",
              "label": "balandlik h",
              "min": 1,
              "max": 10,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Kub sirt yuzasi S=6a^2.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 3,
            "b": 3,
            "c": 3
          },
          "sliders": [
            {
              "key": "a",
              "label": "qirra a",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Silindr to'la sirti S=2πr(r+h).",
        "demo": {
          "type": "solid",
          "kind": "cylinder",
          "params": {
            "r": 2,
            "h": 5
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius r",
              "min": 0.5,
              "max": 4,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      }
    ]
  },
  {
    "id": "l002",
    "title": "Kesimlar",
    "topic": "cross_section",
    "level": "orta",
    "steps": [
      {
        "text": "Kubni markaziy tekislik bilan kesing: kesim kvadrat.",
        "demo": {
          "type": "section",
          "kind": "box",
          "params": {
            "a": 4,
            "b": 4,
            "c": 4
          },
          "plane": {
            "theta": 90,
            "phi": 0,
            "offset": 0
          },
          "sliders": [
            {
              "key": "offset",
              "target": "plane",
              "label": "siljish",
              "min": -2,
              "max": 2,
              "step": 0.1
            }
          ]
        }
      },
      {
        "text": "Tekislikni siljitib kesim qanday o'zgarishini kuzating.",
        "demo": {
          "type": "section",
          "kind": "box",
          "params": {
            "a": 4,
            "b": 4,
            "c": 4
          },
          "plane": {
            "theta": 90,
            "phi": 45,
            "offset": 0
          },
          "sliders": [
            {
              "key": "offset",
              "target": "plane",
              "label": "siljish",
              "min": -2,
              "max": 2,
              "step": 0.1
            },
            {
              "key": "theta",
              "target": "plane",
              "label": "nishab θ",
              "min": 0,
              "max": 90,
              "step": 1
            }
          ]
        }
      },
      {
        "text": "Silindr diametral kesimi: to'rtburchak.",
        "demo": {
          "type": "section",
          "kind": "cylinder",
          "params": {
            "r": 3,
            "h": 5
          },
          "plane": {
            "theta": 90,
            "phi": 0,
            "offset": 0
          },
          "sliders": [
            {
              "key": "offset",
              "target": "plane",
              "label": "siljish",
              "min": -2.5,
              "max": 2.5,
              "step": 0.1
            }
          ]
        }
      },
      {
        "text": "Konusni asosga parallel kesish: kichik konus o'xshash.",
        "demo": {
          "type": "section",
          "kind": "cone",
          "params": {
            "r": 4,
            "h": 8
          },
          "plane": {
            "theta": 0,
            "phi": 0,
            "offset": 0
          },
          "sliders": [
            {
              "key": "offset",
              "target": "plane",
              "label": "balandlik",
              "min": -3,
              "max": 3,
              "step": 0.1
            }
          ]
        }
      },
      {
        "text": "Piramidani asosga parallel kesish.",
        "demo": {
          "type": "section",
          "kind": "pyramid",
          "params": {
            "n": 4,
            "a": 6,
            "h": 9
          },
          "plane": {
            "theta": 0,
            "phi": 0,
            "offset": 0
          },
          "sliders": [
            {
              "key": "offset",
              "target": "plane",
              "label": "balandlik",
              "min": -4,
              "max": 4,
              "step": 0.1
            }
          ]
        }
      },
      {
        "text": "Kesik konus kesimi: trapetsiya.",
        "demo": {
          "type": "section",
          "kind": "frustumCone",
          "params": {
            "r1": 4,
            "r2": 2,
            "h": 5
          },
          "plane": {
            "theta": 90,
            "phi": 0,
            "offset": 0
          },
          "sliders": [
            {
              "key": "offset",
              "target": "plane",
              "label": "siljish",
              "min": -2.5,
              "max": 2.5,
              "step": 0.1
            }
          ]
        }
      },
      {
        "text": "Oktaedr markaziy kesimi: kvadrat.",
        "demo": {
          "type": "section",
          "kind": "octa",
          "params": {
            "a": 4
          },
          "plane": {
            "theta": 90,
            "phi": 0,
            "offset": 0
          },
          "sliders": [
            {
              "key": "offset",
              "target": "plane",
              "label": "siljish",
              "min": -1.5,
              "max": 1.5,
              "step": 0.1
            }
          ]
        }
      },
      {
        "text": "Kesim yuzasi kesish joyiga bog'liq.",
        "demo": {
          "type": "section",
          "kind": "sphere",
          "params": {
            "r": 3
          },
          "plane": {
            "theta": 90,
            "phi": 0,
            "offset": 0
          },
          "sliders": [
            {
              "key": "offset",
              "target": "plane",
              "label": "siljish",
              "min": -2.5,
              "max": 2.5,
              "step": 0.1
            }
          ]
        }
      }
    ]
  },
  {
    "id": "l003",
    "title": "Proyeksiya",
    "topic": "projection",
    "level": "orta",
    "steps": [
      {
        "text": "Kesma proyeksiyasi: L'=L cos θ.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 5,
            "b": 2,
            "c": 2
          },
          "sliders": [
            {
              "key": "a",
              "label": "uzunlik L",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "length"
        }
      },
      {
        "text": "Balandlik va soya: tan α=h/s.",
        "demo": {
          "type": "solid",
          "kind": "cone",
          "params": {
            "r": 3,
            "h": 6
          },
          "sliders": [
            {
              "key": "h",
              "label": "balandlik h",
              "min": 1,
              "max": 10,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      },
      {
        "text": "Silindr proyeksiyasi doira.",
        "demo": {
          "type": "solid",
          "kind": "cylinder",
          "params": {
            "r": 2,
            "h": 5
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius r",
              "min": 0.5,
              "max": 4,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Piramida proyeksiyasi asosga teng.",
        "demo": {
          "type": "solid",
          "kind": "pyramid",
          "params": {
            "n": 4,
            "a": 4,
            "h": 5
          },
          "sliders": [
            {
              "key": "a",
              "label": "asos qirrasi a",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Kub proyeksiyasi kvadrat.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 4,
            "b": 4,
            "c": 4
          },
          "sliders": [
            {
              "key": "a",
              "label": "qirra a",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Proyeksiya o'lchami burchakka bog'liq.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 6,
            "b": 2,
            "c": 2
          },
          "sliders": [
            {
              "key": "a",
              "label": "uzunlik",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "length"
        }
      },
      {
        "text": "Hajm aylanishda o'zgarmaydi.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 2,
            "b": 2,
            "c": 2
          },
          "sliders": [
            {
              "key": "a",
              "label": "qirra a",
              "min": 1,
              "max": 4,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Proyeksiya yuzasi cos θ ga bog'liq.",
        "demo": {
          "type": "solid",
          "kind": "cylinder",
          "params": {
            "r": 2,
            "h": 5
          },
          "sliders": [
            {
              "key": "h",
              "label": "balandlik h",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      }
    ]
  },
  {
    "id": "l004",
    "title": "Koordinatalar",
    "topic": "coordinates",
    "level": "orta",
    "steps": [
      {
        "text": "Nuqtalar orasidagi masofa d=√(Δx^2+Δy^2+Δz^2).",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 3,
            "b": 4,
            "c": 5
          },
          "sliders": [
            {
              "key": "a",
              "label": "Δx",
              "min": 1,
              "max": 6,
              "step": 0.1
            },
            {
              "key": "b",
              "label": "Δy",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "length"
        }
      },
      {
        "text": "Vektor uzunligi |v|=√(x^2+y^2+z^2).",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 3,
            "b": 4,
            "c": 0
          },
          "sliders": [
            {
              "key": "a",
              "label": "x",
              "min": 0,
              "max": 6,
              "step": 0.1
            },
            {
              "key": "b",
              "label": "y",
              "min": 0,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "length"
        }
      },
      {
        "text": "Skalyar ko'paytma a·b.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 1,
            "b": 2,
            "c": 3
          },
          "sliders": [
            {
              "key": "a",
              "label": "a_x",
              "min": 0,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      },
      {
        "text": "Vektorlar burchagi cos θ=(a·b)/(|a||b|).",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 1,
            "b": 1,
            "c": 0
          },
          "sliders": [
            {
              "key": "b",
              "label": "b_y",
              "min": 0,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      },
      {
        "text": "Tekislik tenglamasi n·r=d.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 2,
            "b": 2,
            "c": 2
          },
          "sliders": [
            {
              "key": "a",
              "label": "normal x",
              "min": 1,
              "max": 4,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      },
      {
        "text": "Kesishma nuqtasi tenglamalardan topiladi.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 2,
            "b": 3,
            "c": 5
          },
          "sliders": [
            {
              "key": "c",
              "label": "z",
              "min": 0,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      },
      {
        "text": "Koordinata o'qlari bo'yicha proyeksiya.",
        "demo": {
          "type": "solid",
          "kind": "cylinder",
          "params": {
            "r": 2,
            "h": 5
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius",
              "min": 0.5,
              "max": 4,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Masofa formulasi 3D da qo'llanadi.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 3,
            "b": 4,
            "c": 5
          },
          "sliders": [
            {
              "key": "c",
              "label": "Δz",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "length"
        }
      }
    ]
  },
  {
    "id": "l005",
    "title": "Burchaklar",
    "topic": "angles",
    "level": "orta",
    "steps": [
      {
        "text": "To'g'ri burchakli uchburchak: sin, cos, tan.",
        "demo": {
          "type": "solid",
          "kind": "pyramid",
          "params": {
            "n": 3,
            "a": 3,
            "h": 4
          },
          "sliders": [
            {
              "key": "h",
              "label": "balandlik",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      },
      {
        "text": "Burchak kosinusi katetlar nisbati.",
        "demo": {
          "type": "solid",
          "kind": "cone",
          "params": {
            "r": 3,
            "h": 4
          },
          "sliders": [
            {
              "key": "h",
              "label": "balandlik h",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      },
      {
        "text": "Uchburchak burchaklari yig'indisi 180°.",
        "demo": {
          "type": "solid",
          "kind": "pyramid",
          "params": {
            "n": 3,
            "a": 4,
            "h": 4
          },
          "sliders": [
            {
              "key": "a",
              "label": "asos",
              "min": 2,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      },
      {
        "text": "Konusda asos va yon sirt burchagi.",
        "demo": {
          "type": "solid",
          "kind": "cone",
          "params": {
            "r": 3,
            "h": 4
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius r",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      },
      {
        "text": "Piramidada asos diagonali va yon qirra burchagi.",
        "demo": {
          "type": "solid",
          "kind": "pyramid",
          "params": {
            "n": 4,
            "a": 6,
            "h": 4
          },
          "sliders": [
            {
              "key": "h",
              "label": "balandlik",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      },
      {
        "text": "Diedr burchagi ikki tekislik orasida.",
        "demo": {
          "type": "section",
          "kind": "box",
          "params": {
            "a": 4,
            "b": 4,
            "c": 4
          },
          "plane": {
            "theta": 45,
            "phi": 0,
            "offset": 0
          },
          "sliders": [
            {
              "key": "theta",
              "target": "plane",
              "label": "nishab θ",
              "min": 0,
              "max": 90,
              "step": 1
            }
          ]
        }
      },
      {
        "text": "Burchak o'lchovi gradus va radian.",
        "demo": {
          "type": "solid",
          "kind": "sphere",
          "params": {
            "r": 3
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius",
              "min": 1,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      },
      {
        "text": "Tangens = qarshi/yonbosh katet.",
        "demo": {
          "type": "solid",
          "kind": "cone",
          "params": {
            "r": 4,
            "h": 3
          },
          "sliders": [
            {
              "key": "h",
              "label": "balandlik",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "none"
        }
      }
    ]
  },
  {
    "id": "l006",
    "title": "Aylanish jismlari",
    "topic": "solids_of_revolution",
    "level": "qiyin",
    "steps": [
      {
        "text": "Silindr: to'g'ri to'rtburchak aylanishi.",
        "demo": {
          "type": "solid",
          "kind": "cylinder",
          "params": {
            "r": 2.5,
            "h": 6
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius r",
              "min": 0.5,
              "max": 5,
              "step": 0.1
            },
            {
              "key": "h",
              "label": "h",
              "min": 1,
              "max": 10,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Konus: to'g'ri uchburchak aylanishi.",
        "demo": {
          "type": "solid",
          "kind": "cone",
          "params": {
            "r": 3,
            "h": 6
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius r",
              "min": 0.5,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Shar: yarim doira aylanishi.",
        "demo": {
          "type": "solid",
          "kind": "sphere",
          "params": {
            "r": 3
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius r",
              "min": 1,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Kesik konus: trapetsiya aylanishi.",
        "demo": {
          "type": "solid",
          "kind": "frustumCone",
          "params": {
            "r1": 4,
            "r2": 2,
            "h": 5
          },
          "sliders": [
            {
              "key": "r2",
              "label": "yuqori radius",
              "min": 0.2,
              "max": 3,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Aylanish radiusi hajmga kvadratik ta'sir qiladi.",
        "demo": {
          "type": "solid",
          "kind": "cylinder",
          "params": {
            "r": 2,
            "h": 5
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius r",
              "min": 0.5,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Balandlik hajmga chiziqli ta'sir qiladi.",
        "demo": {
          "type": "solid",
          "kind": "cone",
          "params": {
            "r": 3,
            "h": 5
          },
          "sliders": [
            {
              "key": "h",
              "label": "balandlik h",
              "min": 1,
              "max": 10,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Sirt yuzasi aylanishdan hosil bo'ladi.",
        "demo": {
          "type": "solid",
          "kind": "sphere",
          "params": {
            "r": 3
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius",
              "min": 1,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Aylanish o'qi muhim.",
        "demo": {
          "type": "solid",
          "kind": "cylinder",
          "params": {
            "r": 2,
            "h": 5
          },
          "sliders": [
            {
              "key": "h",
              "label": "balandlik",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      }
    ]
  },
  {
    "id": "l007",
    "title": "Yoyilmalar (razvyortka)",
    "topic": "nets",
    "level": "orta",
    "steps": [
      {
        "text": "Kub yoyilmasi: 6 ta kvadrat.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 3,
            "b": 3,
            "c": 3
          },
          "sliders": [
            {
              "key": "a",
              "label": "qirra a",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Parallelepiped yoyilmasi: 6 ta to'rtburchak.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 5,
            "b": 3,
            "c": 4
          },
          "sliders": [
            {
              "key": "a",
              "label": "a",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Silindr yoyilmasi: to'rtburchak + 2 doira.",
        "demo": {
          "type": "solid",
          "kind": "cylinder",
          "params": {
            "r": 2,
            "h": 5
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius",
              "min": 0.5,
              "max": 4,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Konus yoyilmasi: sektor + doira.",
        "demo": {
          "type": "solid",
          "kind": "cone",
          "params": {
            "r": 3,
            "h": 5
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius",
              "min": 0.5,
              "max": 4,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Piramida yoyilmasi: asos + uchburchaklar.",
        "demo": {
          "type": "solid",
          "kind": "pyramid",
          "params": {
            "n": 4,
            "a": 4,
            "h": 5
          },
          "sliders": [
            {
              "key": "a",
              "label": "asos qirrasi",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Yoyilma yuzasi jism sirtiga teng.",
        "demo": {
          "type": "solid",
          "kind": "sphere",
          "params": {
            "r": 3
          },
          "sliders": [
            {
              "key": "r",
              "label": "radius",
              "min": 1,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Prizma yoyilmasi: asoslar + yon to'rtburchaklar.",
        "demo": {
          "type": "solid",
          "kind": "prism",
          "params": {
            "n": 6,
            "a": 3,
            "h": 5
          },
          "sliders": [
            {
              "key": "a",
              "label": "qirra a",
              "min": 1,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      },
      {
        "text": "Yoyilma orqali hajm emas, yuza hisoblanadi.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 4,
            "b": 4,
            "c": 4
          },
          "sliders": [
            {
              "key": "a",
              "label": "qirra",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "area"
        }
      }
    ]
  },
  {
    "id": "l008",
    "title": "Hajm formulalari",
    "topic": "volume_formulas",
    "level": "qiyin",
    "steps": [
      {
        "text": "Kub: V=a^3.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 4,
            "b": 4,
            "c": 4
          },
          "sliders": [
            {
              "key": "a",
              "label": "a",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Parallelepiped: V=abc.",
        "demo": {
          "type": "solid",
          "kind": "box",
          "params": {
            "a": 5,
            "b": 3,
            "c": 4
          },
          "sliders": [
            {
              "key": "b",
              "label": "b",
              "min": 1,
              "max": 6,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Prizma: V=S_asos·h.",
        "demo": {
          "type": "solid",
          "kind": "prism",
          "params": {
            "n": 6,
            "a": 3,
            "h": 5
          },
          "sliders": [
            {
              "key": "h",
              "label": "h",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Piramida: V=(1/3)S_asos·h.",
        "demo": {
          "type": "solid",
          "kind": "pyramid",
          "params": {
            "n": 4,
            "a": 4,
            "h": 6
          },
          "sliders": [
            {
              "key": "h",
              "label": "h",
              "min": 1,
              "max": 10,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Silindr: V=πr^2 h.",
        "demo": {
          "type": "solid",
          "kind": "cylinder",
          "params": {
            "r": 2.5,
            "h": 6
          },
          "sliders": [
            {
              "key": "r",
              "label": "r",
              "min": 0.5,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Konus: V=(1/3)πr^2 h.",
        "demo": {
          "type": "solid",
          "kind": "cone",
          "params": {
            "r": 3,
            "h": 6
          },
          "sliders": [
            {
              "key": "r",
              "label": "r",
              "min": 0.5,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Shar: V=(4/3)πr^3.",
        "demo": {
          "type": "solid",
          "kind": "sphere",
          "params": {
            "r": 3
          },
          "sliders": [
            {
              "key": "r",
              "label": "r",
              "min": 0.5,
              "max": 5,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      },
      {
        "text": "Kesik konus: V=(πh/3)(R^2+Rr+r^2).",
        "demo": {
          "type": "solid",
          "kind": "frustumCone",
          "params": {
            "r1": 4,
            "r2": 2,
            "h": 5
          },
          "sliders": [
            {
              "key": "h",
              "label": "h",
              "min": 1,
              "max": 8,
              "step": 0.1
            }
          ],
          "metric": "volume"
        }
      }
    ]
  }
];
