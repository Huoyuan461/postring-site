// Demo seed data — mirrors the iOS app's DemoSeed (15 pets, 14 species + breeding).
// Dates are relative to "now" so the demo always looks alive.
window.RC_SEED = (function () {
  var uid = function () {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  };
  var DAY = 86400000;
  var now = Date.now();
  var daysAgo = function (n, h) { return new Date(now - n * DAY + (h || 0) * 3600000).toISOString(); };
  var monthsAgo = function (m) { return new Date(now - m * 30.4 * DAY).toISOString(); };

  function pet(o) {
    var p = {
      id: uid(), name: o.name, species: o.species, sex: o.sex || '未知',
      color: o.color, birthDate: monthsAgo(o.ageMo), acquiredDate: monthsAgo(o.ageMo),
      notes: '', photo: null, feedingIntervalDays: o.feed || RC_DATA.SPECIES[o.species].feedInterval,
      count: o.count || 1, lampChangedDate: o.lamp ? daysAgo(60) : null,
      lampIntervalDays: o.lamp ? 90 : null,
      feedings: [], sheds: [], measurements: [], climates: [],
      waterChanges: [], vetVisits: [], medications: [], photos: [],
      createdAt: monthsAgo(o.ageMo)
    };
    // feeding history: one successful feeding per interval for the last 8 weeks
    var interval = p.feedingIntervalDays;
    var last = Math.floor(Math.random() * interval);
    for (var d = last; d <= 56; d += interval) {
      p.feedings.push({ date: daysAgo(d, 9), preyCount: o.prey || 1,
        preyType: o.food || '', refused: false, supplement: '无', note: '' });
    }
    // one refusal in the past for a couple of pets
    if (o.refusedAt != null) {
      p.feedings.push({ date: daysAgo(o.refusedAt, 9), preyCount: 0,
        preyType: o.food || '', refused: true, supplement: '无', note: '' });
    }
    p.feedings.sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
    // sheds: completed ones + optionally one in progress
    var sheds = o.sheds || 0;
    for (var i = 0; i < sheds; i++) {
      var s = 30 + i * 25;
      p.sheds.push({ startedAt: daysAgo(s + 3), completedAt: daysAgo(s), note: '' });
    }
    if (o.sheddingNow) p.sheds.push({ startedAt: daysAgo(2), completedAt: null, note: '' });
    // measurements: explicit points or synthesized from the growth band
    if (o.points) {
      o.points.forEach(function (pt) {
        p.measurements.push({ date: monthsAgo(pt[0]), weightGrams: pt[1] != null ? pt[1] : null,
          lengthCm: pt[2] != null ? pt[2] : null, count: pt[3] != null ? pt[3] : null, note: '' });
      });
    }
    if (o.water) o.water.forEach(function (w) {
      p.waterChanges.push({ date: daysAgo(w[0]), note: w[1] });
    });
    return p;
  }

  function build() {
    var pets = [];
    var gecko = pet({ name: '沙丘', species: 'leopardGecko', sex: '公', color: 'white', ageMo: 16,
      feed: 3, prey: 2, food: '面包虫', sheds: 4, sheddingNow: true,
      points: [[16, 38, 15.2], [12, 46, 17.0], [8, 53, 18.4], [4, 58, 19.5], [0, 62.4, 20.3]] });
    // climate history for 沙丘 only (30 days, 08:00)
    for (var i = 0; i < 30; i++) {
      gecko.climates.push({ date: daysAgo(i, 8), temperatureC: 28 + (i * 7) % 6,
        humidityPct: 35 + (i * 5) % 10, note: '' });
    }
    gecko.vetVisits.push({ date: daysAgo(23), clinic: '长春小动物医院', reason: '年度体检',
      diagnosis: '健康', treatment: '驱虫', cost: 120 });
    gecko.medications.push({ name: '益生菌', dose: '1包', frequency: '每天1次',
      startDate: daysAgo(10), endDate: daysAgo(-10), note: '调理肠胃' });
    pets.push(gecko);

    pets.push(pet({ name: '岩岩', species: 'beardedDragon', sex: '母', color: 'white', ageMo: 22,
      feed: 1, prey: 3, food: '蟋蟀', sheds: 3, lamp: true,
      points: [[22, 30, 18], [12, 150, 30], [0, 268, 45.2]] }));
    pets.push(pet({ name: '赤尾', species: 'cornSnake', sex: '公', color: 'orangeRed', ageMo: 31,
      feed: 7, prey: 1, food: '小白鼠', sheds: 5,
      points: [[31, 8, 30], [18, 120, 65], [0, 340, 95]] }));
    pets.push(pet({ name: '墨墨', species: 'cornSnake', sex: '母', color: 'black', ageMo: 10,
      feed: 7, prey: 1, food: '小白鼠', sheds: 2, refusedAt: 5,
      points: [[4, 60, 50], [2, 85, 58], [0, 110, 65]] }));
    pets.push(pet({ name: '红红', species: 'ranchu', sex: '未知', color: 'black', ageMo: 6,
      feed: 1, prey: 0, food: '金鱼饲料', count: 3,
      points: [[6, null, null, 2], [3, null, null, 3], [0, null, null, 3]],
      water: [[4, '换水三分之一'], [1, '换水一半']] }));
    pets.push(pet({ name: '龟龟', species: 'waterTurtle', sex: '公', color: 'gold', ageMo: 12,
      feed: 1, prey: 2, food: '龟粮', sheds: 0, water: [[2, '换水一半']] }));
    pets.push(pet({ name: '慢慢', species: 'tortoise', sex: '母', color: 'black', ageMo: 18,
      feed: 1, prey: 1, food: '菜叶', sheds: 3 }));
    pets.push(pet({ name: '果果', species: 'crestedGecko', sex: '母', color: 'red', ageMo: 8,
      feed: 2, prey: 1, food: '果泥', sheds: 2 }));
    pets.push(pet({ name: '团团', species: 'ballPython', sex: '公', color: 'yellow', ageMo: 20,
      feed: 10, prey: 1, food: '小白鼠', sheds: 3 }));
    pets.push(pet({ name: '泡泡', species: 'smallFish', sex: '未知', color: 'red', ageMo: 3,
      feed: 1, prey: 0, food: '鱼饲料', count: 6,
      points: [[3, null, null, 8], [1, null, null, 7], [0, null, null, 6]] }));
    pets.push(pet({ name: '织织', species: 'spider', sex: '母', color: 'blue', ageMo: 9,
      feed: 7, prey: 1, food: '蟋蟀', sheds: 2 }));
    pets.push(pet({ name: '节节', species: 'millipede', sex: '未知', color: 'yellow', ageMo: 5,
      feed: 2, prey: 1, food: '腐叶', sheds: 1 }));
    pets.push(pet({ name: '绿绿', species: 'treeFrog', sex: '公', color: 'green', ageMo: 9,
      feed: 2, prey: 3, food: '蟋蟀', sheds: 1 }));
    pets.push(pet({ name: '癞癞', species: 'toad', sex: '母', color: 'brown', ageMo: 12,
      feed: 2, prey: 2, food: '蟋蟀', sheds: 1 }));
    pets.push(pet({ name: '呱呱', species: 'bigFrog', sex: '公', color: 'green', ageMo: 14,
      feed: 2, prey: 2, food: '小鱼', sheds: 1 }));

    // breeding: 赤尾 x 墨墨
    var sire = pets[2], dam = pets[3];
    var pairs = [{
      id: uid(), sireId: sire.id, damId: dam.id, sireName: sire.name, damName: dam.name,
      pairingDate: daysAgo(100), notes: '第一次配对',
      clutches: [
        { id: uid(), laidDate: daysAgo(90), eggCount: 2, fertileCount: 2, incubationDays: 60,
          hatchlings: [
            { id: uid(), name: '小赤', sex: '公', hatchDate: daysAgo(30), linkedPetId: null },
            { id: uid(), name: '小墨', sex: '母', hatchDate: daysAgo(30), linkedPetId: null }
          ] },
        { id: uid(), laidDate: daysAgo(20), eggCount: 8, fertileCount: 6, incubationDays: 60, hatchlings: [] }
      ]
    }];
    return { pets: pets, pairs: pairs };
  }
  return { build: build };
})();
