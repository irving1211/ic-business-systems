// Phone-size variants of the three demo stills (originals stay in images/home).
const sharp = require('D:/AgenticHub/tools/worldgen/node_modules/sharp');
(async () => {
  for (const n of ['school', 'dental', 'industrial']) {
    const i = await sharp(__dirname + '/../../images/home/demo-' + n + '-desktop.webp').resize(900, 563).webp({ quality: 74 }).toFile(__dirname + '/../../images/work2/demo-' + n + '-900.webp');
    console.log(n, i.size);
  }
})();
