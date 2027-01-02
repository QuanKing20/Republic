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
    "bytes": 24886,
    "sha256": "098b7e42d2a09b1fc142ad8741ecd00db7c2e7b527b665bcd4fbad8fe89208b4"
  },
  "legislative-office": {
    "file": "legislative-office.webp",
    "width": 1600,
    "height": 900,
    "bytes": 27174,
    "sha256": "4367c00ef8d6fab87bb09451e3c812899f888d1c994176896fb5439afff2a062"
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
    "bytes": 34356,
    "sha256": "6015ffc516b235f5cabaf9d894a38449ba8ca708c6cfb7838ad4eb7eb38bb1b6"
  },
  "senate-office": {
    "file": "senate-office.webp",
    "width": 1600,
    "height": 900,
    "bytes": 41860,
    "sha256": "f89101089c5284bf36fceab1612d3d3a7e1922e49465350dce6b9c7bd9eaba0f"
  },
  "president-office": {
    "file": "president-office.webp",
    "width": 1600,
    "height": 900,
    "bytes": 55254,
    "sha256": "c4f445798f8a718cfc1a48e9da959443434a65e920217e4cbbfb5494214c31a5"
  },
  "campaign-hq": {
    "file": "campaign-hq.webp",
    "width": 1600,
    "height": 900,
    "bytes": 57602,
    "sha256": "1fb546f7f80f2ba1c84494f868bc0c5e6fa7c3fcd4dd865a71213f718ecc1aa2"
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
    "bytes": 54328,
    "sha256": "7a5316fce228df44c2a70d149f2d8e71a884a8539a2157d47bf6cbf76258aa8d"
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
    "bytes": 147624,
    "sha256": "bcbe226b2db7971c1b7c8e0161702b4df7e662201139f72c8a42dad621602945"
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
    "bytes": 73596,
    "sha256": "08b243defcecb87a122ff9983437d6f2bea5472058b3f94125bd5327f71076b1"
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
  },
  "wide-evening": {
    "file": "wide-evening.webp",
    "width": 2400,
    "height": 1350,
    "bytes": 50024,
    "sha256": "d237975e9abe4190d70455fd9c8ddcd750934e82be8348a49282499f073e9a97"
  },
  "wide-flag": {
    "file": "wide-flag.webp",
    "width": 2400,
    "height": 1350,
    "bytes": 49870,
    "sha256": "848665a148363eba64f9889d6540beff94eeeab05c611e85050297877b574ee9"
  },
  "wide-school": {
    "file": "wide-school.webp",
    "width": 2400,
    "height": 1350,
    "bytes": 59928,
    "sha256": "51c4894d65b5eff7cea8e9704bf8cb4245cccaee691f5d645941f799da313446"
  },
  "wide-clinic": {
    "file": "wide-clinic.webp",
    "width": 2400,
    "height": 1350,
    "bytes": 39162,
    "sha256": "84cc0f660a49a8485559b72b3119bcee86d6135cb52b97662cbeb8b4de621cec"
  },
  "wide-shop": {
    "file": "wide-shop.webp",
    "width": 2400,
    "height": 1350,
    "bytes": 36000,
    "sha256": "f055667391b25679708e061a457accdb60ecf27722fcf209bb7d0626e50645a1"
  },
  "wide-hall-chairs": {
    "file": "wide-hall-chairs.webp",
    "width": 2400,
    "height": 1350,
    "bytes": 61720,
    "sha256": "742caed83e310966539c968cb126c3649438dab7a79b6e92ffdc0cb32a014544"
  },
  "wide-kitchen": {
    "file": "wide-kitchen.webp",
    "width": 2400,
    "height": 1350,
    "bytes": 53604,
    "sha256": "ab9e9f640fb882605e28e4cb242bd9b42f9835877376657f97365c5d8fae24f9"
  },
  "wide-window": {
    "file": "wide-window.webp",
    "width": 2400,
    "height": 1350,
    "bytes": 53100,
    "sha256": "8d670a8ca0117ad7a092b3d45b17c03384447a70eae9876d332f13ad82d35eaa"
  },
  "wide-span": {
    "file": "wide-span.webp",
    "width": 2400,
    "height": 1350,
    "bytes": 55696,
    "sha256": "f951ab156706545bc293a2b8bbca38fa82f72cba140ba08bfaad01255dc604af"
  }
};
