/*
 * 旅行数据化配置：新增旅行只需在此数组加一项。
 * season: summer | autumn | winter（决定详情页画风与地图配色）
 * mapX / mapY: 手绘地图上的坐标（0-360 x，0-210 y）
 * landmarks: 城市景点元素（详情页使用，可自由增删）
 */
window.TRIPS = [
  {
    slug: 'guangzhou-2026-08-14',
    title: 'picnic和OAO广州行',
    date: '2026-08-14',
    city: '广州',
    season: 'summer',
    emoji: '🌉',
    mapX: 95, mapY: 100,
    landmarks: ['广州塔', '珠江', '早茶']
  },
  {
    slug: 'xiamen-2026-10-02',
    title: 'picnic国庆厦门行',
    date: '2026-10-02',
    city: '厦门',
    season: 'autumn',
    emoji: '🌊',
    mapX: 175, mapY: 60,
    landmarks: ['鼓浪屿', '环岛路', '曾厝垵']
  },
  {
    slug: 'chengdu-2026-11-28',
    title: 'OAO生日成都行',
    date: '2026-11-28',
    city: '成都',
    season: 'autumn',
    emoji: '🐼',
    mapX: 255, mapY: 130,
    landmarks: ['熊猫基地', '太古里', '火锅']
  },
  {
    slug: 'xiamen-2026-12-24',
    title: '纪念日picnic厦门行',
    date: '2026-12-24',
    city: '厦门',
    season: 'winter',
    emoji: '🎄',
    mapX: 328, mapY: 70,
    landmarks: ['鼓浪屿', '平安夜', '环岛路']
  }
];
