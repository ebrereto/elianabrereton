// New starter art uses a 100-unit design space. The white trim is added
// around the complete silhouette, so overlapping shapes share a single cut.
export function drawDecal(c, name) {
  const ink='#50243a', white='#fffcf1', red='#ed304b', green='#279567';
  c.lineCap=c.lineJoin='round';
  function draw(p,fill,line=ink,width=3) {
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p);}
  }
  const shape=(d,...colors)=>draw(new Path2D(d),...colors);
  const line=(d,color=ink,width=3)=>shape(d,null,color,width);
  function oval(x,y,w,h,fill,stroke=null,angle=0){
    const p=new Path2D();p.ellipse(x,y,w,h,angle,0,Math.PI*2);draw(p,fill,stroke);
  }
  function face(cx,cy,r){
    for(const s of [-1,1]){
      oval(cx+s*r,cy,2.7,4,ink);
      oval(cx+s*(r+5),cy+6,4.7,2.8,'#ff8387');
    }
    line('M'+(cx-5)+' '+(cy+4)+'q5 7 10 0',ink,2.6);
  }
  function sparkle(x,y,size,color=white){
    c.save();c.translate(x,y);c.scale(size,size);
    shape('M0 -1 Q.13 -.1 .84 0 Q.1 .13 0 1 Q-.15 .12 -.84 0 Q-.12 -.15 0 -1Z',color,null);
    c.restore();
  }
  switch(name){
    case 'cherries':
      line('M24 69Q56 49 52 11Q76 36 72 71', '#244d40',6);
      line('M24 69Q56 49 52 11Q76 36 72 71', '#58b348',3);
      shape('M52 12Q31 -1 13 23Q40 33 52 12Z',green,'#244d40');
      line('M25 19L43 14','#97dc75');
      for(const [x,y] of [[24,68],[72,74]]){
        oval(x,y,21,20,'#d50f37','#831933');
        oval(x-2,y-3,18,15,'#ff3750');
        oval(x-8,y-8,6,3.6,white,null,-.65);
        oval(x+11,y+6,2,2,'#ffb3a5');
      }
      break;
    case 'satin bow':
      for(let s=0;s<2;s++){
        c.save();if(s){c.translate(100,0);c.scale(-1,1);}
        shape('M42 42Q42 66 17 80L34 78L41 91Q53 73 52 44Z','#f05584','#9c2252');
        shape('M53 40Q15 -4 8 19Q1 39 8 56Q13 67 49 49Z','#ff90b4','#9c2252');
        shape('M44 43Q13 33 10 54Q12 65 44 48Z','#d83871','#a72b57',2);
        line('M15 26Q16 14 26 21','#ffe7e0',5);
        line('M28 30L40 39','#ec4a7c',3);
        c.restore();
      }
      oval(50,43,11,13,'#ff659a','#952045');oval(47,37,5,2.5,'#fff4ec');
      break;
    case 'sunshine':
      for(let i=0;i<12;i++){
        const a=Math.PI*i/6;
        oval(50+Math.sin(a)*40,50-Math.cos(a)*40,4,8,'#ff8826',null,a);
      }
      oval(50,50,29,29,'#ffc526','#d56a11');
      oval(50,47,26,24,'#ffdc39');
      face(50,49,12);line('M30 40Q33 33 41 31','#fff6be',5);
      break;
    case 'strawberry':
      shape('M49 96C34 96 -6 46 16 26C27 16 75 14 86 31C100 54 63 96 49 96Z','#ff4555','#a61c40');
      shape('M79 44Q79 62 43 90Q55 100 77 69Q91 50 84 36Z','#df2247',null);
      shape('M49 18Q34 3 24 9L35 21Q18 21 11 35Q25 36 39 30L47 45L58 30Q73 38 88 31L67 20L78 6Q60 5 49 18Z','#41ab62','#235842');
      for(const [x,y] of [[24,46],[36,43],[59,45],[74,45],[32,60],[47,57],[65,60],[42,73],[56,72]])
        oval(x,y,2.1,3.5,'#ffeaa4');
      line('M19 40L21 49','#fff8da',4);
      break;
    case 'butterfly':
      line('M50 39 Q47 23 38 17 M50 39Q54 21 62 17');
      for(let s=0;s<2;s++){
        c.save();if(s){c.translate(100,0);c.scale(-1,1);}
        shape('M49 49C40 28 15 5 6 19C0 30 7 56 23 57C-3 78 30 107 49 62Z','#aa85ef','#55357d');
        shape('M40 48Q15 10 13 29Q13 49 40 48Z','#ffd0ea',null);
        oval(30,70,9,12,'#f777bb','#7344a2',.61);
        sparkle(26,34,8);oval(18,51,3,3,white);
        c.restore();
      }
      oval(50,55,5,22,'#643577');oval(50,37,6,6,'#442159');
      break;
    case 'toadstool':
      shape('M36 43C36 58 21 77 31 88C40 98 67 95 71 85C75 74 62 55 64 43Z','#fff2cd');
      shape('M5 50C7 33 27 7 50 7C72 7 94 32 95 50Q92 62 50 58Q4 62 5 50Z',red,'#921939');
      for(const [x,y,r] of [[22,43,7],[44,22,9],[58,45,7],[74,30,5]])oval(x,y,r,r,white);
      face(50,72,11);
      break;
    case 'love letter':
      shape('M10 18H90Q96 18 96 24V77Q96 83 90 83H10Q4 83 4 77V24Q4 18 10 18Z','#fff2db','#513966');
      line('M6 80L44 46M94 80L56 46','#b06d88',2.8);
      shape('M6 22L45 55Q50 60 55 55L94 22','#ffd4dc','#704267');
      shape('M50 70L34 55C23 43 40 29 50 42C60 29 77 43 66 55Z',red,'#a6224b');
      oval(39,45,4,2.4,'#fffce6',null,-.55);
      break;
    case 'ringed planet':
      c.save();c.translate(50,51);c.rotate(-.36);
      oval(0,0,32,32,'#44bbb1','#3a387e');
      line('M-20 -17Q-6 -10 17 -15M-26 -6Q-3 2 27 -6','#96f0db',6);
      shape('M-30 -9C-61 -7 -53 16 0 16C53 16 61 -7 30 -9L32 -2C49 5 -49 5 -32 -2Z','#ffcc55','#54356b');
      line('M-13 21Q-3 25 9 22','#96f0db',4);c.restore();
      sparkle(15,21,11,'#ffa12b');sparkle(88,78,9,'#a764e1');sparkle(62,31,7);
      break;
    case 'rainbow':
      for(const [i,color] of [red,'#ff9c32','#ffe263','#4dc995','#387de4','#a986eb'].entries()){
        const p=new Path2D();p.arc(50,64,42-i*5,Math.PI,2*Math.PI);draw(p,null,color,6);
      }
      for(const x of [20,80]){
        shape('M'+(x-11)+' 80a9 9 0 0 1 0 -18a11 11 0 0 1 22 0a9 9 0 0 1 0 18Z','#fffdf9','#8eb7dc',2.4);
      }
      break;
    case 'ginger cat':
      shape('M10 47L12 12Q16 5 35 25Q50 20 65 25Q84 5 88 12L90 47C109 105 -8 105 10 47Z','#ffa13f');
      shape('M16 38L18 19L30 30ZM84 38L82 19L70 30Z','#ff6882',null);
      shape('M37 26L42 40L45 24L50 43L55 24L58 40L63 26Q50 22 37 26','#bc5528',null);
      oval(50,71,23,13,'#fff0c9');
      for(const x of [31,69])oval(x,54,3.6,5.2,ink);
      line('M50 65Q44 73 38 66M50 65Q56 73 62 66M21 61L4 58M21 68L6 71M79 61L96 58M79 68L94 71');
      shape('M45 60H55L50 66Z','#df485f',ink,2);
      break;
    case 'seashell':
      shape('M32 79Q18 72 6 52Q-2 36 14 32Q14 14 31 18Q36 5 49 11Q67 3 72 20Q88 15 88 34Q107 39 89 59Q79 74 67 79L70 89Q63 95 50 88Q37 95 30 89Z','#ffa8a6','#994967');
      line('M14 33Q18 47 40 77M31 19Q30 38 45 77M50 13V76M72 20Q72 37 55 77M87 34Q80 57 61 77','#dd6489',3);
      line('M36 21Q35 33 40 45M57 19L55 36','#ffecce',4);
      oval(50,78,11,11,'#fff8f6','#c8729e');oval(53,82,5,3,'#d9c6fa');
      break;
    case 'little frog':
      shape('M9 42C4 15 30 5 43 25Q50 23 57 25C70 5 96 15 91 42C117 102 -17 102 9 42Z','#86d763','#244e41');
      oval(50,70,30,12,'#ceee94');
      for(const x of [27,73]){
        oval(x,35,13,13,white);oval(x,35,8,9,ink);oval(x-2,31,3,3,white);
        oval(x-1,56,8,4,'#ff9999');
      }
      line('M36 54Q50 68 64 54');
      break;
    default: throw Error('Missing sticker art: '+name);
  }
}
