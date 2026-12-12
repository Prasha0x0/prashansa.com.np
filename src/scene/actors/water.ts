import { breath, glance, type Joint } from './rig';

// Short, staggered rises on the same swell. Neck turns are independent of the water.
function duck(x: number, y: number, index: number, small: boolean): Joint {
  const w = small ? 20 : 26;
  const h = small ? 9 : 13;
  return {
    name: 'duck-' + index, seconds: 5.7, phase: index * 0.19, pivot: [x, y],
    poses: [[0,0], [0.23,2,1,-1.6], [0.49,-1,2,0.4], [0.8,1,-0.4,-0.8], [1,0]],
    outline: [x-w,y-4, x+3,y-6, x+5,y-h-4, x+w,y-h-4, x+w,y-3, x+6,y+6, x-w+6,y+5],
    children: [{
      name: 'neck', seconds: 8 + index * 1.9, phase: index * 0.33,
      pivot: [x+6,y], poses: glance(index === 1 ? -10 : 13),
      outline: [x+2,y, x+3,y-h, x+9,y-h-4, x+w,y-h+1, x+w,y-4, x+12,y-1],
    }],
  };
}

export function rig(p: boolean, night: boolean): Joint[] {
  const lift = p ? 1.6 : 2.4;
  return [
    {
      name: 'boat', seconds: 9.2, margin: 6,
      pivot: p ? [638,1375] : [1270,824],
      poses: [
        [0,0], [0.19,0.32,0.6,-lift], [0.41,-0.14,0,0.6],
        [0.65,-0.3,-0.6,-lift * 0.78], [0.87,0.09,0,0.8], [1,0],
      ],
      outline: p
        ? [500,1342, ...(night ? [502,1304, 520,1306, 523,1344] : []),
           596,1352, 593,1330, 586,1322, 597,1310, 606,1311, 627,1344, 636,1320, 660,1301,
           648,1272, 673,1267, 689,1288, 704,1352, 782,1354, 755,1394, 640,1394, 625,1402, 523,1386]
        : [1003,736, ...(night ? [1016,684, 1046,683, 1049,738] : []),
           1188,754, 1184,709, 1168,698, 1185,679, 1204,680, 1245,740, 1258,697, 1313,658,
           1307,638, 1283,604, 1335,595, 1359,640, 1350,654, 1368,718, 1383,720, 1389,768, 1543,758, 1493,830, 1286,833, 1256,844, 1053,830],
      children: [
        {
          name: 'traveler', seconds: 10.8, poses: breath(p ? 0.9 : 1.6),
          pivot: p ? [671,1340] : [1330,741],
          outline: p
            ? [635,1321, 660,1301, 648,1272, 673,1266, 689,1290, 694,1336, 668,1342]
            : [1260,698, 1313,657, 1283,605, 1334,596, 1361,640, 1369,719, 1324,738],
          children: [{
            name: 'head', seconds: 15.3, poses: glance(p ? -4.6 : -3.2), phase: 0.59, margin: 5,
            pivot: p ? [670,1301] : [1323,659],
            outline: p
              ? [648,1272, 656,1270, 671,1267, 688,1286, 687,1296, 675,1302, 661,1300]
              : [1284,605, 1305,605, 1325,596, 1345,602, 1359,646, 1344,650, 1315,662],
          }],
        },
        {
          name: 'dog', seconds: 8.5, poses: glance(p ? 9 : 7.6), phase: 0.03, margin: 5,
          pivot: p ? [601,1331] : [1203,717],
          outline: p
            ? [586,1318, 601,1310, 608,1314, 614,1327, 594,1333]
            : [1169,697, 1186,681, 1201,679, 1216,689, 1223,709, 1184,720, 1180,709],
        },
      ],
    },
    ...(p ? [109, 163, 214] : [341, 415, 487]).map((x, i) => duck(x, p ? 1364 : 784, i, p)),
  ];
}
