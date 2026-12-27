// Startup runs on a 216 × 128 pixel screen. Every frame is redrawn from scratch.
const ink = '#183f55';
const palette = {
  k:ink, p:'#146260', g:'#338677', l:'#74b596', b:'#ae6650', t:'#e79965',
  r:'#77748a', s:'#b98b83', a:'#f7bc85'
};

// A Georgian Bay white pine, rooted in a little piece of pink granite.
const pine = [
  '                         kkkk',
  '                      kkklllgkk kk',
  '                    kklggggggggkggkk',
  '                  kkggggppggggggggggkk',
  '                 kgggpppppppppggppppggk',
  '                kgpppkkkppkkppppkkpppppkk',
  '               kppkkk  kkk  kkkk  kkkppppk',
  '               kbkk   kkgggkk         kkkk',
  '              ktbkkkkkggllgggkkkk',
  '              kbkkglgggggggpgpgggkkk',
  '             ktbkggggpppppgppppgggggkk',
  '             kbkpppkkkpppkkppppppgggggkk',
  '             kbkkk    kkk  kkkpppkkppgggkk',
  '            ktbk  kkkk        kkk  kkkpppgkk',
  '            ktbkklglggkk              kkkkkkk',
  '            kbkgggggggggkkk',
  '           ktbgggppppggggggkk',
  '           kbpkkkpppppppgggggkk',
  '           kbk   kkkkpppkpppppgk',
  '          ktbk       kkk kkkppppkk',
  '          ktbk    kkkllkk   kkkkkk',
  '          ktbkkkkkglgggggkkk',
  '         kktbkkggggggppgggggkk',
  '       kklgtbggppppppppppgggggkk',
  '      kgggktbkkkkkkpppkkppppggggkk',
  '     kgppkktbk     kkk  kkkpppppppk',
  '    kppkk ktbk   kk        kkkkppppkk',
  '    kkk  kktbkkkkggkk          kkkkkk',
  '         ktbkkgggggggkkk',
  '         ktbkppppppgggggkk',
  '        kktbkkkppkkppppppgkk',
  '        ktbbk  kk  kkkkkppppk',
  '       kktbbk           kkkkk',
  '       ktbbbk',
  '      ktbbbbk',
  '     ktbbkkbbk',
  '    kbbkk  kbbkk',
  '   kkkk     kkkk'
];
const island = [
  '             kkkkkkkk',
  '         kkkkaaaasssskkk      k',
  '       kkaasssssssrrrssskk  kkpk',
  '    kkkaassrrssrrrrrrrssskkkpgpk kk',
  '  kksssrrrkkkrrrrkkkrrrkkkpppkkkkaakk',
  ' krrrkkkrraaakkkkkkkkkrrrraassssrrssskk',
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk'
];

// Each row of the lettering is one pixel tall.
const type = {
  W:['###......###','###......###','###......###','###......###','###..##..###',
     '###.####.###','###.####.###','############','.##########.','.####..####.','..###..###..'],
  E:['########','########','###.....','###.....','#######.','#######.','###.....','###.....','###.....','########','########'],
  S:['.#######.','#########','###...###','###......','########.','.#######.','......###','......###','###...###','#########','.#######.'],
  T:['#########','#########','...###...','...###...','...###...','...###...','...###...','...###...','...###...','...###...','...###...'],
  I:['#######','#######','..###..','..###..','..###..','..###..','..###..','..###..','..###..','#######','#######'],
  N:['###....###','####...###','#####..###','#####..###','######.###','##########','###.######','###..#####','###..#####','###...####','###....###'],
  D:['#######..','########.','###...###','###...###','###...###','###...###','###...###','###...###','###...###','########.','#######..']
};
const name = [...'WESTWIND'].map(letter => type[letter]);
const width = name.reduce((sum, glyph) => sum + glyph[0].length + 2, -2);

export function drawBoot(ctx, ms) {
  ctx.clearRect(0, 0, 216, 128);
  if (ms < 540) return;
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const progress = (start, duration) => Math.min(1, Math.max(0, (ms - start) / duration));
  const sprite = (rows, x, y, offset, color) => {
    rows.forEach((row, j) => {
      const left = x + (offset ? offset(j) : 0);
      for (let i = 0; i < row.length; i++) {
        const pixel = row[i];
        if (pixel !== ' ' && pixel !== '.') rect(left + i, y + j, 1, 1, color || palette[pixel]);
      }
    });
  };

  // The sun rises behind the island, clipped at the horizon.
  const sun = 86 - Math.round(progress(540, 720) * 35);
  for (let y = -14; y <= 14 && sun + y < 73; y++) {
    const r = Math.round(Math.sqrt(206 - y*y));
    rect(98 - r, sun + y, r*2, 1, y < -6 ? '#ffda7d' : y < 4 ? '#ffc16b' : y < 10 ? '#ff9b64' : '#f77f64');
  }

  // One pass only. No strokes in the settled sprite or the following menu.
  if (ms >= 960 && ms < 2110) {
    const wind = Math.round(progress(960, 1150) * 326) - 32;
    for (const [dx, y, len] of [[-5,46,22],[-32,50,11],[12,54,26],[-20,59,17]]) {
      rect(wind + dx, y, len, 1, '#87beb2');
      rect(wind + dx - 5, y, 2, 1, '#87beb2');
    }
  }

  // Snap the trunk from upright to windblown, then let the crown spring back.
  const bend = [-8,-8,-8,-7,-4,1,5,6,5,3,0,-2,-1,0];
  const lean = bend[Math.floor(progress(1010, 1040) * (bend.length - 1))];
  const cut = Math.round((1 - progress(650, 510)) * pine.length);
  sprite(pine.slice(cut), 92, 32 + cut, j => Math.round(lean * (1 - (cut + j) / pine.length) ** 1.6));
  sprite(island, 88, 66);

  let x = Math.floor((216 - width) / 2);
  name.forEach((letter, index) => {
    const age = ms - 1720 - index * 75;
    if (age >= 0) {
      const y = 81 + (age < 65 ? 3 : age < 130 ? -1 : 0);
      sprite(letter, x + 1, y + 2, null, '#78acd9');
      sprite(letter, x, y, null, ink);
    }
    x += letter[0].length + 2;
  });
}

export function startBoot(canvas, finish) {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = setTimeout(finish, 0);
    return () => clearTimeout(fallback);
  }
  const start = performance.now();
  let frame;
  function step() {
    const ms = performance.now() - start;
    drawBoot(ctx, ms);
    if (ms < 2450) frame = setTimeout(step, 1000 / 16);
  }
  step();
  const end = setTimeout(finish, 3430);
  return () => {
    clearTimeout(frame);
    clearTimeout(end);
  };
}
