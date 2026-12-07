// Start-point mugshots and run links for uploaded results, keyed by round key (time of the winner) and ring.
// v = the run's start point in the official video (seconds), p = the falconer's start-point mugshot in /results-thumbs/podium/.
// Files starting with "_" are not routes.
const WIN = 'DZZrxvhHo5k';   // Emirates Cup final, 5 Dec 2026 (@mawroothbh)

export const MUGSHOTS = {
    '20.593': {
        'BR-1469': { v: WIN + '&t=4360s', p: '/results-thumbs/podium/final-pos-01.jpg' },   // 01:12:40  bib 34
        'BR-1676': { v: WIN + '&t=2500s', p: '/results-thumbs/podium/final-pos-02.jpg' },   // 00:41:40  bib 15
        'BR-1454': { v: WIN + '&t=1125s', p: '/results-thumbs/podium/final-pos-03.jpg' },   // 00:18:45  bib 2
        'BR-1040': { v: WIN + '&t=1265s', p: '/results-thumbs/podium/final-pos-04.jpg' },   // 00:21:05  bib 3
        'BR-1401': { v: WIN + '&t=4020s', p: '/results-thumbs/podium/final-pos-05.jpg' },   // 01:07:00  bib 31
        'AD-10953': { v: WIN + '&t=3820s', p: '/results-thumbs/podium/final-pos-06.jpg' },  // 01:03:40  bib 29
        'BR-1489': { v: WIN + '&t=4680s', p: '/results-thumbs/podium/final-pos-07.jpg' },   // 01:18:00  bib 36
        'AD-10887': { v: WIN + '&t=4140s', p: '/results-thumbs/podium/final-pos-08.jpg' },  // 01:09:00  bib 32
        'BR-1673': { v: WIN + '&t=3380s', p: '/results-thumbs/podium/final-pos-09.jpg' },   // 00:56:20  bib 25
        'BR-617': { v: WIN + '&t=2360s', p: '/results-thumbs/podium/final-pos-10.jpg' },    // 00:39:20  bib 14
    },
};
