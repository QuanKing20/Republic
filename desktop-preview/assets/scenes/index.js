// Original office and candidate scene art manifest.
const SCENE_PAINT = {
  "citizen-office": {
    "file": "citizen-office.webp",
    "width": 1600,
    "height": 900,
    "bytes": 26402,
    "sha256": "2fc22bf56fc3ebfab5427c0c1fc26eb664411717961d1d36333c1bd1ebe62757"
  },
  "governor-office": {
    "file": "governor-office.webp",
    "width": 1600,
    "height": 900,
    "bytes": 23698,
    "sha256": "b13c966ca6072f9c27c81e7a3da97ad4e8ab5f4ce7770b9c6c4ebfee4d99670e"
  },
  "legislative-office": {
    "file": "legislative-office.webp",
    "width": 1600,
    "height": 900,
    "bytes": 27490,
    "sha256": "5dabbcfc9ca269ad0b488916281ec8fc4277f36bd52aac39f3c653470494fb0d"
  },
  "justice-institution": {
    "file": "justice-institution.webp",
    "width": 1600,
    "height": 900,
    "bytes": 45684,
    "sha256": "19b06505517786a5d1cad6037ecd8eec54202575381bd6aacdfbb4e932ff8ea8"
  },
  "press-desk": {
    "file": "press-desk.webp",
    "width": 1600,
    "height": 900,
    "bytes": 30734,
    "sha256": "eae08767e7ecd4838bd78dcdca9096b51db795085c92d32546f10f518a5b342b"
  },
  "house-office": {
    "file": "house-office.webp",
    "width": 1600,
    "height": 900,
    "bytes": 32066,
    "sha256": "fcb4af79945825f9cdcb3e7440b16ff317bae46ec6fe8e6aaf4e13dd9a17d612"
  },
  "senate-office": {
    "file": "senate-office.webp",
    "width": 1600,
    "height": 900,
    "bytes": 40846,
    "sha256": "3cdaf520443f78116565447a9ecbe1eaa6894322575c097b87a2900a3a4ccb88"
  },
  "president-office": {
    "file": "president-office.webp",
    "width": 1600,
    "height": 900,
    "bytes": 32532,
    "sha256": "ece9b94808b987695bef176f733b5c0c2c11a24fff055301dab8e9eb9aa0c088"
  },
  "campaign-hq": {
    "file": "campaign-hq.webp",
    "width": 1600,
    "height": 900,
    "bytes": 35942,
    "sha256": "54480248cc6f90ddfa1cd64b98ddc91bce1e7ab089eab95c6306a74b5242c7a5"
  },
  "legislative-chamber": {
    "file": "legislative-chamber.webp",
    "width": 1600,
    "height": 900,
    "bytes": 31304,
    "sha256": "a335d0e12842d27e5c2475d27551015d5f09adba6b8d79005007bc488703f828"
  },
  "judicial-chamber": {
    "file": "judicial-chamber.webp",
    "width": 1600,
    "height": 900,
    "bytes": 19860,
    "sha256": "9c064224cc037d0ed983fd94a4d281135b97c0b74e7b64400c87bed6475bc449"
  },
  "news-room": {
    "file": "news-room.webp",
    "width": 1600,
    "height": 900,
    "bytes": 23136,
    "sha256": "1629d71c86926d18001c01c8e73f205416be1afd34e878f1ee2c4bbe7e409cde"
  },
  "archives": {
    "file": "archives.webp",
    "width": 1600,
    "height": 900,
    "bytes": 115608,
    "sha256": "76abe514dfb902b60d1252f91092622ab28ae51b3b2deb73e48e2d495ed8cd27"
  },
  "national-atlas": {
    "file": "national-atlas.webp",
    "width": 1600,
    "height": 900,
    "bytes": 48984,
    "sha256": "b2a8812b7881096d5afa2795004d4d710c195e1cc90c7ecec60cfb1af71d1083"
  },
  "economic-office": {
    "file": "economic-office.webp",
    "width": 1600,
    "height": 900,
    "bytes": 36418,
    "sha256": "7d7e7a734f08c459b17248fdc0872908adb540d1261a36764dc22f8fb038f29b"
  },
  "power-grid": {
    "file": "power-grid.webp",
    "width": 1600,
    "height": 900,
    "bytes": 56366,
    "sha256": "03a1e82d0b4b98bb72b2ed2ce3443f1d8098f8351b9d4a8591c2966b4e772cf7"
  },
  "drafting-room": {
    "file": "drafting-room.webp",
    "width": 1600,
    "height": 900,
    "bytes": 31018,
    "sha256": "85ff05dcd273e97efe1d1e1dc14d0e0772e1bcdb2199818e3798c64f422a3194"
  },
  "law-library": {
    "file": "law-library.webp",
    "width": 1600,
    "height": 900,
    "bytes": 57188,
    "sha256": "17687a7941c2a8b0b83c879e2765647cd49fed8263686a7c33da7396cc6ff6d7"
  },
  "people-hall": {
    "file": "people-hall.webp",
    "width": 1600,
    "height": 900,
    "bytes": 51496,
    "sha256": "40564963e0e104ae79b469e862defda53d8f78eb6d90224aa52193425bc90cc9"
  },
  "situation-room": {
    "file": "situation-room.webp",
    "width": 1600,
    "height": 900,
    "bytes": 25368,
    "sha256": "7febfd2df5a90b870c96eb5443d67e039daf5cbb1923b161c302c7f3168bb0a3"
  },
  "wide-legislator": {
    "file": "wide-legislator.webp",
    "width": 2400,
    "height": 300,
    "bytes": 111396,
    "sha256": "50b1e5276527fd4628fb9c5620d28f3f058559ecf6a6f1f3e4688aef053cb060"
  },
  "wide-governor": {
    "file": "wide-governor.webp",
    "width": 2400,
    "height": 300,
    "bytes": 105858,
    "sha256": "5516ec9aab459f6467a484e17e3d1ff0fd6cfa067fdfa33afa620def51b3da8b"
  },
  "wide-president": {
    "file": "wide-president.webp",
    "width": 2400,
    "height": 300,
    "bytes": 49662,
    "sha256": "8630a6aae8ae1cba8332bbfa26d7219c7dbdff084645b9669ec6b2580daa0706"
  },
  "wide-desk": {
    "file": "wide-desk.webp",
    "width": 1600,
    "height": 1000,
    "bytes": 212968,
    "sha256": "2f4c8744ddedcd029dccd3b4c81ee1cd6bcecf8e5e0d755b81df978dd20dd5f6"
  },
  "wide-paper": {
    "file": "wide-paper.webp",
    "width": 900,
    "height": 900,
    "bytes": 19044,
    "sha256": "858ed6229dcfa76118a5399c00b7c49ee35a50ee3d3431b7665700ce1fd7c312"
  },
  "wide-hall": {
    "file": "wide-hall.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 299810,
    "sha256": "266f4e3ad8ac6e4de01ddc1bc557baac7f39b5a282f617ba34c1d6b52901eb33"
  },
  "wide-street": {
    "file": "wide-street.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 76384,
    "sha256": "a966f25d7c653802cb274f00207a1e8b1decb9836e4fbb98d7882ea2a7707b77"
  },
  "wide-plant": {
    "file": "wide-plant.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 178210,
    "sha256": "07c3299bea0c2ba1dac8c6c257c87ec65647b84951e3172e477067afe0298cc8"
  },
  "wide-river": {
    "file": "wide-river.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 100054,
    "sha256": "162d09c28a4acf180b9cd7755edf29cf853d5638950fbbaf7a61c596eb894074"
  },
  "wide-corridor": {
    "file": "wide-corridor.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 73328,
    "sha256": "8c8d2597403fb28904104349c07b2d851c6b8a5e320050741d167150d7f2a98a"
  },
  "wide-court": {
    "file": "wide-court.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 223274,
    "sha256": "db91abfb0462af39606feeb6aabd19ef0ec967ffde913862a0318de76260dece"
  },
  "wide-sea": {
    "file": "wide-sea.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 151190,
    "sha256": "314beb4f5a596fb8b2ad66163e19effb5f183f43cf0d3677a9424bc892dd2441"
  },
  "wide-power": {
    "file": "wide-power.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 227466,
    "sha256": "d692fa345d3c89b831acbb68d4f5a5846a1e9f429bcb89a8406a11aa00f6fbcc"
  },
  "wide-justice": {
    "file": "wide-justice.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 204450,
    "sha256": "b660bedd98e84716955fa882599e0a13fff108461cb4387e5016c5f490985a89"
  },
  "wide-address": {
    "file": "wide-address.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 263716,
    "sha256": "349c4249c0d214a3c31f5346fe387f0564564c0e55ee4a37b3db247e1b292969"
  },
  "wide-economy": {
    "file": "wide-economy.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 117322,
    "sha256": "fd508341d5304df0406f46785cc67aa3274d0c1adc50459b4b54a381f8651c6f"
  },
  "wide-race": {
    "file": "wide-race.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 315746,
    "sha256": "178e012382f062353f692aa6bc91be5f9e1cbf42cb1b21ba4b81473a88c6cd57"
  },
  "wide-law": {
    "file": "wide-law.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 225572,
    "sha256": "853dc091a4d957f7fc6058bbec01bd946b2479eb8f054562fb36b5dd7c09509d"
  },
  "wide-press": {
    "file": "wide-press.webp",
    "width": 2400,
    "height": 300,
    "bytes": 58938,
    "sha256": "e70b5105616a093bdac0f6b7f9deb34a33fff65eaef3a3a8013857654ea1f377"
  },
  "wide-atlas": {
    "file": "wide-atlas.webp",
    "width": 2400,
    "height": 300,
    "bytes": 54122,
    "sha256": "25209f8d837e1c2d9d2bc338a873de8506888e9aa07f9524efa376b1b56936c9"
  },
  "wide-draft": {
    "file": "wide-draft.webp",
    "width": 2400,
    "height": 300,
    "bytes": 74022,
    "sha256": "167fa92e3fade3ecd06f75d02b299c898bff17a7d0601c4cf2279d946be4ebd3"
  },
  "start-dawn": {
    "file": "start-dawn.webp",
    "width": 1920,
    "height": 1034,
    "bytes": 57412,
    "sha256": "1410bb6c44722ae494b82309fd5e802dfd72bb944099fba00d617387b5eee4a3"
  },
  "start-chamber": {
    "file": "start-chamber.webp",
    "width": 1920,
    "height": 1034,
    "bytes": 70968,
    "sha256": "ba5a537fe9fcf81105838532c7def98c35754cb1424b327377c1e90788d5a4e4"
  },
  "start-hall": {
    "file": "start-hall.webp",
    "width": 1920,
    "height": 1034,
    "bytes": 65730,
    "sha256": "48cce3b824348001026933b8357b390be5093601fc2693294059b0708ae7ee32"
  },
  "start-desk": {
    "file": "start-desk.webp",
    "width": 1920,
    "height": 1034,
    "bytes": 53378,
    "sha256": "fbe54fd855be404a821557018d874499c4da47e3141d442c50aab1ed805c97c1"
  },
  "start-desk-new": {
    "file": "start-desk-new.webp",
    "width": 1920,
    "height": 1034,
    "bytes": 67232,
    "sha256": "bd4eff92f4d80d341eaa09b23bff17886c2f28d2a99cc0f7ea263296d105ba87"
  },
  "start-office": {
    "file": "start-office.webp",
    "width": 1920,
    "height": 1034,
    "bytes": 28736,
    "sha256": "1bc8aa7ce20647272bf3a9af817324658d41035222f86da19dcadf23cf136de5"
  },
  "start-street": {
    "file": "start-street.webp",
    "width": 2880,
    "height": 1551,
    "bytes": 98922,
    "sha256": "5a474992943051da1a98c19cb93ddb535427f0baf90dcde4b3d5ed075889a889"
  },
  "wide-home": {
    "file": "wide-home.webp",
    "width": 2400,
    "height": 300,
    "bytes": 46624,
    "sha256": "342e71b1b00249f0e672be505a8402272cb49f4c451f3a45cb45fc11232880d5"
  },
  "wide-chamber": {
    "file": "wide-chamber.webp",
    "width": 2400,
    "height": 300,
    "bytes": 83298,
    "sha256": "9c312e9a08d7e34cf85032f66feda303f2082c8da33fc30f6b06a81ad965c545"
  },
  "wide-campaign": {
    "file": "wide-campaign.webp",
    "width": 2700,
    "height": 1140,
    "bytes": 205694,
    "sha256": "c54c2cc523fb7c1150a9719a101c750a0187d0f669ba5d65f1e108fc0b3b95d3"
  },
  "wide-archive": {
    "file": "wide-archive.webp",
    "width": 2400,
    "height": 300,
    "bytes": 88104,
    "sha256": "1acedf7f9db5901c7c08b8dac30cd254d0370a805a46949109e67e6085799656"
  },
  "wide-district": {
    "file": "wide-district.webp",
    "width": 2400,
    "height": 660,
    "bytes": 104202,
    "sha256": "f342e85d400e65dba45ce232eb40735be4fd68f0d2649af831e7c73e9d86283e"
  },
  "wide-cabinet": {
    "file": "wide-cabinet.webp",
    "width": 2400,
    "height": 300,
    "bytes": 47682,
    "sha256": "6e1e24f04ef1f83f1f8cb9a33fec87797ed2b09c01a5312895b4c252c7356955"
  }
};
