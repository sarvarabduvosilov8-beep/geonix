export const PROBLEM_SEED = [
  {
    "id": "p001",
    "title": "Kub hajmi",
    "topic": "volume",
    "level": "oson",
    "statement": "Qirrasi a=4 bo'lgan kubning hajmini toping.",
    "answer": 64,
    "solution": [
      "Kub hajmi V=a^3.",
      "V=4^3=64."
    ],
    "solid": {
      "kind": "box",
      "params": {
        "a": 4,
        "b": 4,
        "c": 4
      }
    }
  },
  {
    "id": "p002",
    "title": "Parallelepiped hajmi",
    "topic": "volume",
    "level": "oson",
    "statement": "O'lchamlari a=5, b=3, c=4 bo'lgan to'g'ri burchakli parallelepiped hajmini toping.",
    "answer": 60,
    "solution": [
      "V=a·b·c.",
      "V=5·3·4=60."
    ],
    "solid": {
      "kind": "box",
      "params": {
        "a": 5,
        "b": 3,
        "c": 4
      }
    }
  },
  {
    "id": "p003",
    "title": "Silindr hajmi",
    "topic": "volume",
    "level": "orta",
    "statement": "Asos radiusi r=3, balandligi h=5 bo'lgan to'g'ri silindr hajmini toping.",
    "answer": 141.3716694115407,
    "solution": [
      "V=πr^2 h.",
      "V=π·3^2·5=45π."
    ],
    "solid": {
      "kind": "cylinder",
      "params": {
        "r": 3,
        "h": 5
      }
    }
  },
  {
    "id": "p004",
    "title": "Konus hajmi",
    "topic": "volume",
    "level": "orta",
    "statement": "Asos radiusi r=3, balandligi h=6 bo'lgan konus hajmini toping.",
    "answer": 56.548667764616276,
    "solution": [
      "V=(1/3)πr^2 h.",
      "V=(1/3)π·9·6=18π."
    ],
    "solid": {
      "kind": "cone",
      "params": {
        "r": 3,
        "h": 6
      }
    }
  },
  {
    "id": "p005",
    "title": "Shar hajmi",
    "topic": "volume",
    "level": "oson",
    "statement": "Radiusi r=3 bo'lgan shar hajmini toping.",
    "answer": 113.09733552923255,
    "solution": [
      "V=(4/3)πr^3.",
      "V=(4/3)π·27=36π."
    ],
    "solid": {
      "kind": "sphere",
      "params": {
        "r": 3
      }
    }
  },
  {
    "id": "p006",
    "title": "Piramida hajmi",
    "topic": "volume",
    "level": "orta",
    "statement": "Asosi tomoni a=4 va balandligi h=6 bo'lgan to'g'ri to'rtburchakli piramida hajmini toping.",
    "answer": 32.0,
    "solution": [
      "V=(1/3)S_asos·h=(1/3)·16·6=32."
    ],
    "solid": {
      "kind": "pyramid",
      "params": {
        "n": 4,
        "a": 4,
        "h": 6
      }
    }
  },
  {
    "id": "p007",
    "title": "Kub sirti",
    "topic": "surface_area",
    "level": "oson",
    "statement": "Qirrasi a=3 bo'lgan kubning to'la sirt yuzasini toping.",
    "answer": 54,
    "solution": [
      "S=6a^2.",
      "S=6·9=54."
    ],
    "solid": {
      "kind": "box",
      "params": {
        "a": 3,
        "b": 3,
        "c": 3
      }
    }
  },
  {
    "id": "p008",
    "title": "Silindr sirti",
    "topic": "surface_area",
    "level": "orta",
    "statement": "Asos radiusi r=2, balandligi h=5 bo'lgan to'g'ri silindrning to'la sirt yuzasini toping.",
    "answer": 87.96459430051421,
    "solution": [
      "S=2πr(r+h).",
      "S=2π·2·7=28π."
    ],
    "solid": {
      "kind": "cylinder",
      "params": {
        "r": 2,
        "h": 5
      }
    }
  },
  {
    "id": "p009",
    "title": "Konus sirti",
    "topic": "surface_area",
    "level": "orta",
    "statement": "Asos radiusi r=3 va yon qirrasi l=5 bo'lgan konusning to'la sirt yuzasini toping.",
    "answer": 75.39822368615503,
    "solution": [
      "S=πr(r+l).",
      "S=π·3·8=24π."
    ],
    "solid": {
      "kind": "cone",
      "params": {
        "r": 3,
        "h": 4
      }
    }
  },
  {
    "id": "p010",
    "title": "Shar sirti",
    "topic": "surface_area",
    "level": "oson",
    "statement": "Radiusi r=4 bo'lgan sharning sirt yuzasini toping.",
    "answer": 201.06192982974676,
    "solution": [
      "S=4πr^2.",
      "S=4π·16=64π."
    ],
    "solid": {
      "kind": "sphere",
      "params": {
        "r": 4
      }
    }
  },
  {
    "id": "p011",
    "title": "Piramida sirti",
    "topic": "surface_area",
    "level": "qiyin",
    "statement": "Asosi tomoni a=4 va yon qirrasi l=5 bo'lgan to'g'ri to'rtburchakli piramidaning to'la sirt yuzasini toping.",
    "answer": 56.0,
    "solution": [
      "S_asos=16, yon yuzalar 4 ta uchburchak, har biri (4·5)/2=10.",
      "S=16+40=56."
    ],
    "solid": {
      "kind": "pyramid",
      "params": {
        "n": 4,
        "a": 4,
        "h": 3
      }
    }
  },
  {
    "id": "p012",
    "title": "Kesik konus hajmi",
    "topic": "volume",
    "level": "qiyin",
    "statement": "Kesik konus: pastki radius R=4, yuqori radius r=2, balandlik h=5. Hajmini toping.",
    "answer": 146.60765716752368,
    "solution": [
      "V=(πh/3)(R^2+Rr+r^2).",
      "V=(π·5/3)(16+8+4)= (5π/3)·28 = 140π/3."
    ],
    "solid": {
      "kind": "frustumCone",
      "params": {
        "r1": 4,
        "r2": 2,
        "h": 5
      }
    }
  },
  {
    "id": "p013",
    "title": "Uchburchak yuzasi",
    "topic": "planimetry",
    "level": "oson",
    "statement": "Asosi 8 va balandligi 5 bo'lgan uchburchak yuzasini toping.",
    "answer": 20.0,
    "solution": [
      "S=(1/2)·a·h.",
      "S=0.5·8·5=20."
    ],
    "solid": null
  },
  {
    "id": "p014",
    "title": "Aylana yuzasi",
    "topic": "planimetry",
    "level": "oson",
    "statement": "Radiusi r=6 bo'lgan aylana yuzasini toping.",
    "answer": 113.09733552923255,
    "solution": [
      "S=πr^2.",
      "S=36π."
    ],
    "solid": null
  },
  {
    "id": "p015",
    "title": "Trapetsiya yuzasi",
    "topic": "planimetry",
    "level": "orta",
    "statement": "Trapetsiya asoslari 5 va 9, balandligi 4. Yuzasini toping.",
    "answer": 28.0,
    "solution": [
      "S=(a+b)/2·h.",
      "S=7·4=28."
    ],
    "solid": null
  },
  {
    "id": "p016",
    "title": "Pifagor teoremasi",
    "topic": "planimetry",
    "level": "oson",
    "statement": "To'g'ri burchakli uchburchak katetlari 3 va 4. Gipotenuzani toping.",
    "answer": 5,
    "solution": [
      "c^2=a^2+b^2=9+16=25.",
      "c=5."
    ],
    "solid": null
  },
  {
    "id": "p017",
    "title": "Kosinuslar teoremasi",
    "topic": "planimetry",
    "level": "qiyin",
    "statement": "Uchburchak tomonlari a=5, b=6 va ular orasidagi burchak 60°. qarshisidagi c tomonni toping.",
    "answer": 5.5677643628300215,
    "solution": [
      "c^2=a^2+b^2-2ab cos C.",
      "c^2=25+36-30=31.",
      "c=√31."
    ],
    "solid": null
  },
  {
    "id": "p018",
    "title": "Doira uzunligi",
    "topic": "planimetry",
    "level": "oson",
    "statement": "Radiusi r=7 bo'lgan doira uzunligini toping.",
    "answer": 43.982297150257104,
    "solution": [
      "L=2πr.",
      "L=14π."
    ],
    "solid": null
  },
  {
    "id": "p019",
    "title": "Kub qirrasi",
    "topic": "stereometry",
    "level": "oson",
    "statement": "Hajmi 27 bo'lgan kubning qirrasini toping.",
    "answer": 3,
    "solution": [
      "V=a^3=27.",
      "a=3."
    ],
    "solid": {
      "kind": "box",
      "params": {
        "a": 3,
        "b": 3,
        "c": 3
      }
    }
  },
  {
    "id": "p020",
    "title": "Parallelepiped diagonal",
    "topic": "stereometry",
    "level": "orta",
    "statement": "O'lchamlari 3,4,5 bo'lgan parallelepiped asosiy diagonalini toping.",
    "answer": 7.0710678118654755,
    "solution": [
      "d=√(a^2+b^2+c^2).",
      "d=√50=5√2."
    ],
    "solid": {
      "kind": "box",
      "params": {
        "a": 3,
        "b": 4,
        "c": 5
      }
    }
  },
  {
    "id": "p021",
    "title": "Piramida balandligi",
    "topic": "stereometry",
    "level": "orta",
    "statement": "Asosi tomoni 6 va hajmi 72 bo'lgan to'g'ri to'rtburchakli piramida balandligini toping.",
    "answer": 6.0,
    "solution": [
      "V=(1/3)·36·h=12h=72.",
      "h=6."
    ],
    "solid": {
      "kind": "pyramid",
      "params": {
        "n": 4,
        "a": 6,
        "h": 6
      }
    }
  },
  {
    "id": "p022",
    "title": "Silindr balandligi",
    "topic": "stereometry",
    "level": "oson",
    "statement": "Asos radiusi 2 va hajmi 8π bo'lgan silindr balandligini toping.",
    "answer": 2.0,
    "solution": [
      "V=πr^2 h=4π h=8π.",
      "h=2."
    ],
    "solid": {
      "kind": "cylinder",
      "params": {
        "r": 2,
        "h": 2
      }
    }
  },
  {
    "id": "p023",
    "title": "Shar radiusi",
    "topic": "stereometry",
    "level": "orta",
    "statement": "Hajmi (4/3)π·125 bo'lgan shar radiusini toping.",
    "answer": 5,
    "solution": [
      "(4/3)πr^3=(4/3)π·125.",
      "r=5."
    ],
    "solid": {
      "kind": "sphere",
      "params": {
        "r": 5
      }
    }
  },
  {
    "id": "p024",
    "title": "Konus yon sirti",
    "topic": "stereometry",
    "level": "qiyin",
    "statement": "Asos radiusi 3 va balandligi 4 bo'lgan konusning yon sirt yuzasini toping.",
    "answer": 47.12388980384689,
    "solution": [
      "l=√(r^2+h^2)=5.",
      "S_yon=πrl=15π."
    ],
    "solid": {
      "kind": "cone",
      "params": {
        "r": 3,
        "h": 4
      }
    }
  },
  {
    "id": "p025",
    "title": "Kub kesimi (markaziy)",
    "topic": "cross_section",
    "level": "orta",
    "statement": "Qirrasi a=2 bo'lgan kubni markaziy tekislik bilan kesganda hosil bo'lgan to'rtburchak yuzasini toping.",
    "answer": 4,
    "solution": [
      "Kesim 2x2 kvadrat.",
      "S=4."
    ],
    "solid": {
      "kind": "box",
      "params": {
        "a": 2,
        "b": 2,
        "c": 2
      }
    }
  },
  {
    "id": "p026",
    "title": "Piramida kesimi",
    "topic": "cross_section",
    "level": "qiyin",
    "statement": "Asosi tomoni 6 va balandligi 9 bo'lgan piramidani asosga parallel, balandlikning 1/3 qismida kesganda kichik piramida hajmini toping.",
    "answer": 4.0,
    "solution": [
      "Kichik piramida o'xshash, k=1/3.",
      "V_kichik=V_katta/27= (6^2*9/3)/27 = 2."
    ],
    "solid": {
      "kind": "pyramid",
      "params": {
        "n": 4,
        "a": 6,
        "h": 9
      }
    }
  },
  {
    "id": "p027",
    "title": "Silindr kesimi",
    "topic": "cross_section",
    "level": "oson",
    "statement": "Radiusi 3 bo'lgan silindrni diametral tekislik bilan kesganda hosil bo'lgan to'rtburchak yuzasini toping.",
    "answer": 12,
    "solution": [
      "Kesim 2r × h = 6 × 2 = 12."
    ],
    "solid": {
      "kind": "cylinder",
      "params": {
        "r": 3,
        "h": 2
      }
    }
  },
  {
    "id": "p028",
    "title": "Konus kesimi",
    "topic": "cross_section",
    "level": "orta",
    "statement": "Konusni asosiga parallel tekislik bilan, balandlikning yarmida kesganda kichik konus hajmining katta konusga nisbatini toping.",
    "answer": 0.125,
    "solution": [
      "O'xshashlik koeffitsienti k=1/2.",
      "Hajm nisbati k^3=1/8."
    ],
    "solid": {
      "kind": "cone",
      "params": {
        "r": 4,
        "h": 8
      }
    }
  },
  {
    "id": "p029",
    "title": "Prizma kesimi",
    "topic": "cross_section",
    "level": "oson",
    "statement": "Asosi tomoni 4 va balandligi 5 bo'lgan prizmani asosga parallel tekislik bilan kesganda kesim yuzasini toping.",
    "answer": 16,
    "solution": [
      "Kesim asosga teng.",
      "S=4^2=16."
    ],
    "solid": {
      "kind": "prism",
      "params": {
        "n": 4,
        "a": 4,
        "h": 5
      }
    }
  },
  {
    "id": "p030",
    "title": "Oktaedr kesimi",
    "topic": "cross_section",
    "level": "qiyin",
    "statement": "Qirrasi 2 bo'lgan oktaedrni markaziy tekislik bilan kesganda hosil bo'lgan kvadrat yuzasini toping.",
    "answer": 8,
    "solution": [
      "Kesim kvadrat, tomoni 2√2.",
      "S=8."
    ],
    "solid": {
      "kind": "octa",
      "params": {
        "a": 2
      }
    }
  },
  {
    "id": "p031",
    "title": "Nuqtalar orasidagi masofa",
    "topic": "coordinates_vectors",
    "level": "oson",
    "statement": "A(1,2,3) va B(4,6,8) nuqtalar orasidagi masofani toping.",
    "answer": 7.0710678118654755,
    "solution": [
      "d=√((4-1)^2+(6-2)^2+(8-3)^2).",
      "d=√(9+16+25)=√50."
    ],
    "solid": null
  },
  {
    "id": "p032",
    "title": "Vektor uzunligi",
    "topic": "coordinates_vectors",
    "level": "oson",
    "statement": "v=(3,4,0) vektorining uzunligini toping.",
    "answer": 5,
    "solution": [
      "|v|=√(9+16+0)=5."
    ],
    "solid": null
  },
  {
    "id": "p033",
    "title": "Skalyar ko'paytma",
    "topic": "coordinates_vectors",
    "level": "orta",
    "statement": "a=(1,2,3) va b=(4,0,2) vektorlarining skalyar ko'paytmasini toping.",
    "answer": 10,
    "solution": [
      "a·b=4+0+6=10."
    ],
    "solid": null
  },
  {
    "id": "p034",
    "title": "Vektorlar burchagi",
    "topic": "coordinates_vectors",
    "level": "qiyin",
    "statement": "a=(1,0,0) va b=(1,1,0) vektorlari orasidagi burchak (gradus) kosinusini toping.",
    "answer": 0.7071067811865475,
    "solution": [
      "cos θ=(a·b)/(|a||b|)=1/√2."
    ],
    "solid": null
  },
  {
    "id": "p035",
    "title": "Tekislik tenglamasi",
    "topic": "coordinates_vectors",
    "level": "qiyin",
    "statement": "Normali n=(1,2,3) va A(1,1,1) nuqtadan o'tuvchi tekislikning d (n·r=d) qiymatini toping.",
    "answer": 6,
    "solution": [
      "d=n·A=1+2+3=6."
    ],
    "solid": null
  },
  {
    "id": "p036",
    "title": "Kesishma nuqtasi",
    "topic": "coordinates_vectors",
    "level": "orta",
    "statement": "x=2, y=3 to'g'ri chiziqlarning z koordinatasini x+y+z=10 shartidan toping.",
    "answer": 5,
    "solution": [
      "z=10-2-3=5."
    ],
    "solid": null
  },
  {
    "id": "p037",
    "title": "Burchak kosinusi",
    "topic": "angles",
    "level": "oson",
    "statement": "To'g'ri burchakli uchburchakda katetlar 3 va 4. O'tkir burchak kosinusini toping.",
    "answer": 0.8,
    "solution": [
      "Gipotenuza 5.",
      "cos=4/5."
    ],
    "solid": null
  },
  {
    "id": "p038",
    "title": "Burchak sinusi",
    "topic": "angles",
    "level": "oson",
    "statement": "To'g'ri burchakli uchburchakda katetlar 3 va 4. O'tkir burchak sinusini toping.",
    "answer": 0.6,
    "solution": [
      "Gipotenuza 5.",
      "sin=3/5."
    ],
    "solid": null
  },
  {
    "id": "p039",
    "title": "Uchburchak burchaklari",
    "topic": "angles",
    "level": "orta",
    "statement": "Uchburchak burchaklari 40° va 60°. Uchinchi burchakni toping.",
    "answer": 80,
    "solution": [
      "180-40-60=80."
    ],
    "solid": null
  },
  {
    "id": "p040",
    "title": "Konustagi burchak",
    "topic": "angles",
    "level": "orta",
    "statement": "Konus asos radiusi r=3, balandligi h=4. Asos bilan yon sirt orasidagi burchakning tangensini toping.",
    "answer": 1.3333333333333333,
    "solution": [
      "tan α=h/r=4/3."
    ],
    "solid": {
      "kind": "cone",
      "params": {
        "r": 3,
        "h": 4
      }
    }
  },
  {
    "id": "p041",
    "title": "Piramida burchagi",
    "topic": "angles",
    "level": "qiyin",
    "statement": "To'g'ri to'rtburchakli piramida asosi tomoni 6 va balandligi 4. Asos diagonali bilan yon qirra orasidagi burchak kosinusini toping.",
    "answer": 0.6859943405700353,
    "solution": [
      "Yon qirra l=√(4^2+(3√2)^2)=√34.",
      "cos=4/√34."
    ],
    "solid": {
      "kind": "pyramid",
      "params": {
        "n": 4,
        "a": 6,
        "h": 4
      }
    }
  },
  {
    "id": "p042",
    "title": "Diedr burchagi",
    "topic": "angles",
    "level": "qiyin",
    "statement": "Ikki tekislik orasidagi burchakning kosinusi 1/2. Burchakni toping (gradus).",
    "answer": 60,
    "solution": [
      "arccos(1/2)=60°."
    ],
    "solid": null
  },
  {
    "id": "p043",
    "title": "Proyeksiya uzunligi",
    "topic": "projections",
    "level": "oson",
    "statement": "Uzunligi 5 bo'lgan kesma gorizontal tekislikka 30° burchak ostida proyeksiyalangan. Proyeksiya uzunligini toping.",
    "answer": 4.330127018922194,
    "solution": [
      "L'=L cos 30°.",
      "L'=5·√3/2."
    ],
    "solid": null
  },
  {
    "id": "p044",
    "title": "Soya uzunligi",
    "topic": "projections",
    "level": "orta",
    "statement": "Balandligi 6 m bo'lgan tayoq quyosh nurlari 45° ostida tushganda soya uzunligini toping.",
    "answer": 6,
    "solution": [
      "tan 45°=h/s.",
      "s=6."
    ],
    "solid": null
  },
  {
    "id": "p045",
    "title": "Hajm proyeksiyasi",
    "topic": "projections",
    "level": "qiyin",
    "statement": "Kub hajmi 8 va u proyeksiya tekisligiga 45° burchak ostida aylantirilgan. Proyeksiya yuzasini emas, hajmni toping (hajm o'zgarmaydi).",
    "answer": 8,
    "solution": [
      "Aylanish hajmni o'zgartirmaydi.",
      "V=8."
    ],
    "solid": {
      "kind": "box",
      "params": {
        "a": 2,
        "b": 2,
        "c": 2
      }
    }
  },
  {
    "id": "p046",
    "title": "Koordinata proyeksiyasi",
    "topic": "projections",
    "level": "orta",
    "statement": "Vektor (3,4,0) ning x o'qiga proyeksiyasi uzunligini toping.",
    "answer": 3,
    "solution": [
      "Proj_x = |v·i|/|i| = 3."
    ],
    "solid": null
  },
  {
    "id": "p047",
    "title": "Silindr proyeksiyasi",
    "topic": "projections",
    "level": "qiyin",
    "statement": "Radiusi 2 va balandligi 5 bo'lgan silindrning asos tekisligiga proyeksiyasi yuzasini toping.",
    "answer": 12.566370614359172,
    "solution": [
      "Proyeksiya doira.",
      "S=πr^2=4π."
    ],
    "solid": {
      "kind": "cylinder",
      "params": {
        "r": 2,
        "h": 5
      }
    }
  },
  {
    "id": "p048",
    "title": "Piramida proyeksiyasi",
    "topic": "projections",
    "level": "qiyin",
    "statement": "Asosi tomoni 4 bo'lgan piramidaning asos tekisligiga proyeksiyasi yuzasini toping.",
    "answer": 16,
    "solution": [
      "Proyeksiya asos.",
      "S=16."
    ],
    "solid": {
      "kind": "pyramid",
      "params": {
        "n": 4,
        "a": 4,
        "h": 5
      }
    }
  }
];
